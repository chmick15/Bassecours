import * as alphaTab from '@coderline/alphatab';
import { readTempos, type SongsterrExportFile } from './songsterrJson';

interface Curve { points?: { position?: number; tone?: number }[] }
interface Stroke { direction?: string; duration?: number }
interface EffectNote {
  rest?: boolean; dead?: boolean; ghost?: boolean; fret?: number; string?: number; slide?: string | boolean; bend?: Curve;
  vibrato?: boolean; wideVibrato?: boolean; leftHandVibrato?: string | boolean;
  accentuated?: number | boolean; harmonic?: string; harmonicFret?: number; trill?: { auxiliaryFret?: number }; pickScrape?: string;
}
interface EffectBeat {
  slapping?: boolean; popping?: boolean; tapping?: boolean; deadSlapped?: boolean; rest?: boolean; notes?: EffectNote[];
  pickStroke?: string; brushStroke?: Stroke; arpeggio?: Stroke; tremolo?: [number, number]; tremoloBar?: Curve;
  velocity?: string; vibratoWithTremoloBar?: string | boolean; beamStart?: boolean; beamStop?: boolean; graceNote?: unknown; gradualVelocity?: string; fadeIn?: boolean;
}

const { AccentuationType, BarLineStyle, BeatBeamingMode, BendPoint, BendType, BrushType, CrescendoType, DynamicValue, FadeType, HarmonicType, PickStroke, SlideInType, SlideOutType, TripletFeel, VibratoType, WhammyType } = alphaTab.model;

const HARMONICS: Record<string, alphaTab.model.HarmonicType> = {
  natural: HarmonicType.Natural, artificial: HarmonicType.Artificial, pinch: HarmonicType.Pinch, tapped: HarmonicType.Tap, semi: HarmonicType.Semi, feedback: HarmonicType.Feedback,
};
const FEELS: Record<string, alphaTab.model.TripletFeel> = {
  '8th': TripletFeel.Triplet8th, '16th': TripletFeel.Triplet16th, dotted8th: TripletFeel.Dotted8th, dotted16th: TripletFeel.Dotted16th, scottish8th: TripletFeel.Scottish8th, scottish16th: TripletFeel.Scottish16th,
};

/** Relie la note à la suivante sur la même corde. MusicXML perd ce lien quand il part d'une appoggiature. */
function linkSlide(note: alphaTab.model.Note, type: alphaTab.model.SlideOutType): void {
  let target = note.slideTarget;
  for (let beat = note.beat.nextBeat, steps = 0; !target && note.isStringed && beat && !beat.isRest && steps < 4; beat = beat.nextBeat, steps++) {
    target = beat.notes.find((x) => x.string === note.string) ?? null;
  }
  if (!target) return;
  note.slideOutType = type;
  note.slideTarget = target;
  target.slideOrigin = note;
}

/** Un glissé tire son nom de son trajet : seul « legato » mène à la note suivante sans la rejouer. */
function applySlide(note: alphaTab.model.Note, kind: string): void {
  // « belowshift » arrive par en dessous, puis repart vers la note suivante.
  if (/below/.test(kind)) note.slideInType = SlideInType.IntoFromBelow;
  else if (/above/.test(kind)) note.slideInType = SlideInType.IntoFromAbove;
  if (/legato|shift/.test(kind)) linkSlide(note, /legato/.test(kind) ? SlideOutType.Legato : SlideOutType.Shift);
  else if (/down/.test(kind)) note.slideOutType = SlideOutType.OutDown;
  else if (/up/.test(kind)) note.slideOutType = SlideOutType.OutUp;
}

/** 100 vaut un ton ; alphaTab compte en quarts de ton. */
const curve = (c?: Curve) => (c?.points ?? []).map((p) => new BendPoint(Math.max(0, Math.min(60, p.position ?? 0)), Math.round((p.tone ?? 0) / 25)));

function applyBeat(to: alphaTab.model.Beat, from: EffectBeat): number {
  let done = 0;
  // S et P : le pouce frappe, l'index tire. La partition les affiche, et le son les suit.
  to.slap = Boolean(from.slapping);
  to.pop = Boolean(from.popping);
  if (from.gradualVelocity) { to.crescendo = from.gradualVelocity === 'crescendo' ? CrescendoType.Crescendo : CrescendoType.Decrescendo; done++; }
  if (from.rest) return done;
  if (from.tapping) { to.tap = true; done++; }
  if (from.deadSlapped) { to.deadSlapped = true; done++; }
  if (from.fadeIn) { to.fade = FadeType.FadeIn; done++; }
  if (from.pickStroke) { to.pickStroke = from.pickStroke === 'up' ? PickStroke.Up : PickStroke.Down; done++; }
  const stroke = from.brushStroke ?? from.arpeggio;
  if (stroke) {
    const up = stroke.direction === 'up';
    to.brushType = from.brushStroke ? (up ? BrushType.BrushUp : BrushType.BrushDown) : up ? BrushType.ArpeggioUp : BrushType.ArpeggioDown;
    if (stroke.duration) to.brushDuration = stroke.duration;
    done++;
  }
  if (from.tremolo?.[1]) {
    const effect = new alphaTab.model.TremoloPickingEffect();
    effect.marks = Math.max(1, Math.min(5, Math.round(Math.log2(from.tremolo[1])) - 2));
    to.tremoloPicking = effect;
    done++;
  }
  const bar = curve(from.tremoloBar);
  // Un seul point : le levier reste à cette hauteur pendant toute la note.
  if (bar.length === 1 && bar[0].value !== 0) bar.push(new BendPoint(60, bar[0].value));
  if (bar.length > 1 && !to.hasWhammyBar) {
    to.whammyBarType = WhammyType.Custom;
    for (const p of bar) to.addWhammyBarPoint(p);
    done++;
  }
  if (from.vibratoWithTremoloBar) { to.vibrato = from.vibratoWithTremoloBar === 'wide' ? VibratoType.Wide : VibratoType.Slight; done++; }
  return done;
}

function applyNote(note: alphaTab.model.Note, n: EffectNote): number {
  let done = 0;
  if (n.ghost) note.isGhost = true;
  if (n.dead) note.isDead = true;
  if (typeof n.slide === 'string') { applySlide(note, n.slide.toLowerCase()); done++; }
  if (n.leftHandVibrato || n.wideVibrato || n.vibrato) { note.vibrato = n.leftHandVibrato === 'wide' || n.wideVibrato ? VibratoType.Wide : VibratoType.Slight; done++; }
  if (n.accentuated === 2) { note.accentuated = AccentuationType.Heavy; done++; }
  if (n.pickScrape) { note.slideOutType = n.pickScrape === 'up' ? SlideOutType.PickSlideUp : SlideOutType.PickSlideDown; done++; }
  if (n.harmonic && HARMONICS[n.harmonic] !== undefined) {
    note.harmonicType = HARMONICS[n.harmonic];
    // Sans case d'harmonique écrite, seule la naturelle se déduit : c'est la case jouée.
    note.harmonicValue = n.harmonicFret ?? (n.harmonic === 'natural' ? n.fret ?? 0 : 0);
    done++;
  }
  if (typeof n.trill?.auxiliaryFret === 'number' && note.isStringed) { note.trillValue = note.stringTuning + n.trill.auxiliaryFret; done++; }
  const points = curve(n.bend);
  if (points.length > 1 && !note.hasBend) {
    note.bendType = BendType.Custom;
    for (const p of points) note.addBendPoint(p);
    done++;
  }
  return done;
}

/** Les notes que la tablature relie par une barre : « 10, 7, 5 » en deux croches pointées et une croche restent ensemble. */
function applyBeams(to: alphaTab.model.Beat[], from: EffectBeat[]): void {
  // Numéro de groupe de chaque temps ; 0 : aucun.
  let group = 0;
  let open = false;
  const groups = from.map((beat) => {
    if (beat.beamStart) { open = true; group++; }
    const own = open ? group : 0;
    if (beat.beamStop) open = false;
    return own;
  });
  to.forEach((beat, i) => {
    // Une appoggiature a sa propre barre : alphaTab s'en charge.
    if (from[i].graceNote || from[i + 1]?.graceNote) return;
    // alphaTab lit la consigne sur la dernière NOTE du groupe, jamais sur le silence qui la suit.
    let next = i + 1;
    while (next < to.length && to[next].isRest && groups[next] === groups[i]) next++;
    const linked = groups[i] > 0 && next < to.length && groups[next] === groups[i] && to[next].duration >= alphaTab.model.Duration.Eighth;
    beat.beamingMode = linked ? BeatBeamingMode.ForceMergeWithNext : BeatBeamingMode.ForceSplitToNext;
  });
}

/** Tempo, swing et doubles barres : ce qui vaut pour toute la mesure. */
function applyMeasures(score: alphaTab.model.Score, data: SongsterrExportFile): void {
  const tempos = readTempos(data.tracks, data.song?.timeSignature);
  // Un changement en milieu de mesure n'a pas de place sûre dans MusicXML : on le pose directement.
  for (const { measure, position, bpm } of tempos) {
    const master = score.masterBars[measure];
    if (!master || position === 0) continue;
    const at = position / master.calculateDuration();
    if (at < 1) master.tempoAutomations.push(alphaTab.model.Automation.buildTempoAutomation(false, at, bpm, 2, true));
  }
  let feel: string | undefined;
  score.masterBars.forEach((master, m) => {
    feel = data.tracks.map((t) => t.measures?.[m]?.tripletFeel).find(Boolean) ?? feel;
    master.tripletFeel = (feel && FEELS[feel]) || TripletFeel.NoTripletFeel;
    if (data.tracks.some((t) => t.measures?.[m]?.doubleBarline)) {
      for (const track of score.tracks) for (const staff of track.staves) {
        const bar = staff.bars[m];
        if (bar && !master.isRepeatEnd) bar.barLineRight = BarLineStyle.LightLight;
      }
    }
  });
}

/**
 * Remet dans la partition ce que MusicXML ne sait pas dire à alphaTab : la sorte de glissé, la corde tirée, l'harmonique,
 * le sens du médiator, le swing, le tempo en milieu de mesure…
 * Une mesure dont les temps ne se correspondent pas un à un est laissée telle quelle. Rend le nombre d'effets posés.
 */
export function applySongEffects(score: alphaTab.model.Score, data: SongsterrExportFile): number {
  let done = 0;
  applyMeasures(score, data);
  data.tracks.forEach((track, t) => {
    const bars = score.tracks[t]?.staves[0]?.bars;
    if (!bars) return;
    const drums = bars[0]?.staff.isPercussion;
    const beamed = track.measures?.some((x) => x?.voices?.some((y) => (y.beats as EffectBeat[] | undefined)?.some((b) => b.beamStart)));
    const loudness: Record<number, alphaTab.model.DynamicValue> = {};
    track.measures?.forEach((measure, m) => (measure?.voices ?? []).forEach((voice, v) => {
      const from = (voice.beats ?? []) as EffectBeat[];
      const to = bars[m]?.voices[v]?.beats ?? [];
      if (from.length !== to.length) return;
      if (beamed) applyBeams(to, from);
      from.forEach((beat, i) => {
        done += applyBeat(to[i], beat);
        // La première voix reçoit déjà ses nuances par MusicXML ; une nuance dure jusqu'à la suivante.
        if (v > 0) {
          const said = beat.velocity && DynamicValue[beat.velocity.toUpperCase() as keyof typeof DynamicValue];
          if (typeof said === 'number') loudness[v] = said;
          if (loudness[v] !== undefined) to[i].dynamics = loudness[v];
        }
        const notes = beat.rest ? [] : (beat.notes ?? []).filter((n) => !n.rest);
        notes.forEach((n, k) => {
          // Même nombre de notes : même ordre. Sinon, on ne reconnaît une note qu'à sa corde et sa case.
          const strings = to[i].voice.bar.staff.tuning.length;
          const note = to[i].notes.length === notes.length && (drums || !to[i].notes[k].isStringed || strings - to[i].notes[k].string === n.string)
            ? to[i].notes[k]
            : to[i].notes.find((x) => x.isStringed && x.fret === n.fret && strings - x.string === n.string);
          if (note) done += applyNote(note, n);
        });
      });
    }));
  });
  return done;
}
