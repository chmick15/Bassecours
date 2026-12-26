/**
 * Contrôle d'une capture Songsterr, sans rien envoyer sur Internet :
 *   npm run verifier-har -- ~/Desktop/men.har            affiche ce que le fichier contient et ce que la conversion garde
 *   npm run verifier-har -- ~/Desktop/men.har --json     écrit aussi le morceau à côté, au format JSON de Bass_Cours
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as alphaTab from '@coderline/alphatab';
import { applySongEffects } from '../src/lib/songEffects';
import { parseSongsterrHar } from '../src/lib/songsterrHarParser';
import { computePlayedBarStartSeconds, trackKeepsStrings, type SongsterrExportFile } from '../src/lib/songsterrJson';

type Any = Record<string, any>;
const { model } = alphaTab;

/** Compare chaque note d'origine à celle que le lecteur a reçue. */
export function compareSong(song: SongsterrExportFile, musicXml: string) {
  const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(musicXml), new alphaTab.Settings());
  applySongEffects(score, song);
  const seen: Record<string, [number, number]> = {};
  const check = (name: string, ok: boolean) => { const c = (seen[name] ??= [0, 0]); c[1]++; if (ok) c[0]++; };
  let sig = [4, 4];
  song.tracks.forEach((track, t) => {
    const staff = score.tracks[t]?.staves[0];
    const drums = staff?.isPercussion;
    track.measures?.forEach((m: Any, mi) => {
      if (!m) return;
      const master = score.masterBars[mi];
      if (m.signature) sig = m.signature;
      if (t === 0) {
        check('métrique', master.timeSignatureNumerator === sig[0] && master.timeSignatureDenominator === sig[1]);
        if (m.repeatStart) check('reprise', master.isRepeatStart);
        if (m.repeat >= 2) check('reprise', master.repeatCount === m.repeat);
        if (m.marker?.text) check('nom de partie', Boolean(master.section));
        if (m.doubleBarline) check('double barre', master.isDoubleBar || staff.bars[mi].barLineRight === model.BarLineStyle.LightLight);
        if (m.tripletFeel && m.tripletFeel !== 'off') check('swing', master.tripletFeel !== model.TripletFeel.NoTripletFeel);
      }
      (m.voices ?? []).forEach((v: Any, vi: number) => {
        const from: Any[] = v.beats ?? [];
        if (vi > 0 && !from.some((b) => b.notes?.some((n: Any) => !n.rest))) return;
        const to = staff?.bars[mi]?.voices[vi]?.beats ?? [];
        check('nombre de temps écrits', from.length === to.length);
        if (from.length !== to.length) return;
        let at = 0;
        from.forEach((b, i) => {
          const beat = to[i];
          const grace = Boolean(b.graceNote || b.grace);
          const whole = from.length === 1 && b.rest;
          if (!grace && !whole) {
            check('position dans la mesure', Math.abs(beat.displayStart - at) <= 4);
            const len = (b.duration[0] / b.duration[1]) * 3840;
            check('durée', Math.abs(beat.displayDuration - len) <= 2);
            at += len;
          }
          if (b.rest) { check('silence', beat.isRest); return; }
          const notes: Any[] = (b.notes ?? []).filter((n: Any) => !n.rest);
          check('notes par temps', notes.length === beat.notes.length);
          if (grace) check('appoggiature', beat.graceType === (b.graceNote === 'onBeat' ? model.GraceType.OnBeat : model.GraceType.BeforeBeat));
          if (b.pickStroke) check('sens du médiator', beat.pickStroke === (b.pickStroke === 'up' ? model.PickStroke.Up : model.PickStroke.Down));
          if (b.brushStroke) check('balayé', beat.brushType === (b.brushStroke.direction === 'up' ? model.BrushType.BrushUp : model.BrushType.BrushDown));
          if (b.arpeggio) check('arpège', beat.brushType === (b.arpeggio.direction === 'up' ? model.BrushType.ArpeggioUp : model.BrushType.ArpeggioDown));
          if (b.tremolo) check('trémolo', beat.isTremolo);
          if (b.tapping) check('tapping', beat.tap);
          if (b.slapping) check('slap', beat.slap);
          if (b.popping) check('pop', beat.pop);
          if (b.tremoloBar?.points?.some((p: Any) => p.tone !== 0)) check('levier de vibrato', beat.hasWhammyBar);
          if (b.vibratoWithTremoloBar) check('vibrato au levier', beat.vibrato !== model.VibratoType.None);
          if (b.gradualVelocity) check('crescendo', beat.crescendo !== model.CrescendoType.None);
          if (b.velocity) check('nuance', beat.dynamics === (model.DynamicValue as Any)[b.velocity.toUpperCase()]);
          if (b.chord?.text) check('nom d’accord', beat.hasChord || (beat.text ?? '').includes(b.chord.text));
          if (b.text?.text) check('texte', (beat.text ?? '').includes(b.text.text.trim()));
          if (b.tuplet && !grace) check('triolet et autres', beat.tupletNumerator === b.tuplet);
          for (const n of notes) {
            if (drums) { check('batterie', beat.notes.length === notes.length); continue; }
            const strings = track.tuning?.length ?? 0;
            const same = beat.notes.length === 1 ? beat.notes[0] : beat.notes.find((x) => x.isStringed ? strings - x.string === n.string : x.realValue === (track.tuning?.[n.string] ?? 0) + (track.capo ?? 0) + (n.fret ?? 0));
            check('hauteur', Boolean(same) && (n.harmonic ? true : same!.realValueWithoutHarmonic === (track.tuning?.[n.string] ?? 0) + (track.capo ?? 0) + (n.fret ?? 0)));
            if (trackKeepsStrings(track)) check('corde et case', Boolean(same?.isStringed) && strings - same!.string === n.string && same!.fret === (n.fret ?? 0));
            if (!same) continue;
            if (n.tie) check('liaison', same.isTieDestination);
            if (n.dead) check('note étouffée', same.isDead);
            if (n.ghost) check('note fantôme', same.isGhost);
            if (n.staccato) check('staccato', same.isStaccato);
            if (n.accentuated) check(n.accentuated === 2 ? 'accent fort' : 'accent', same.accentuated === (n.accentuated === 2 ? model.AccentuationType.Heavy : model.AccentuationType.Normal));
            if (n.hp && same.isStringed) check('hammer et pull-off', same.isHammerPullOrigin || !nextOnString(from, i, n));
            if (n.harmonic) check('harmonique', same.harmonicType !== model.HarmonicType.None);
            if (n.bend) check('bend', same.hasBend);
            if (n.trill) check('trille', same.isTrill);
            if (n.slide && same.isStringed) check('glissé', same.slideInType !== 0 || same.slideOutType !== 0 || (/legato|shift/.test(n.slide) && !nextOnString(from, i, n)));
            const vib = n.leftHandVibrato ?? (n.wideVibrato ? 'wide' : n.vibrato ? 'slight' : undefined);
            if (vib) check('vibrato', same.vibrato === (vib === 'wide' ? model.VibratoType.Wide : model.VibratoType.Slight));
            if (n.palmMute || b.palmMute) check('palm mute', same.isPalmMute);
            if (n.letRing || b.letRing) check('laisser sonner', same.isLetRing);
          }
        });
      });
    });
  });
  return { score, seen };
}

const nextOnString = (beats: Any[], i: number, n: Any) => beats.slice(i + 1).some((b) => b.notes?.some((x: Any) => !x.rest && x.string === n.string));

/** Début de chaque mesure jouée, selon l'horloge du lecteur lui-même. */
export function playerBarStarts(score: alphaTab.model.Score): number[] {
  const midi = new alphaTab.midi.MidiFile();
  const generator = new alphaTab.midi.MidiFileGenerator(score, new alphaTab.Settings(), new alphaTab.midi.AlphaSynthMidiFileHandler(midi, true));
  generator.generate();
  const bars = generator.tickLookup.masterBars;
  const tempos = bars.flatMap((b) => b.tempoChanges).sort((a, b) => a.tick - b.tick);
  const at = (tick: number) => {
    let sec = 0, last = 0, bpm = tempos[0]?.tempo ?? score.tempo;
    for (const c of tempos) { if (c.tick >= tick) break; sec += ((c.tick - last) / 960) * (60 / bpm); last = c.tick; bpm = c.tempo; }
    return sec + ((tick - last) / 960) * (60 / bpm);
  };
  return bars.map((b) => at(b.start));
}

/** Le son vu dans la capture : quels morceaux de fichier, et combien de secondes (Songsterr range une seconde par page). */
function soundReport(text: string, songId?: number): string[] {
  const files = new Map<string, { total: number; got: number; pages: number; seconds: Set<number> }>();
  for (const e of (JSON.parse(text)?.log?.entries ?? []) as Any[]) {
    const m = String(e.request?.url).match(/\/(\d+)\/\d+\/(v\d[^/]*)\/\d+\/((?:[a-z]+\/)?[^/]+)\.opus(\.index)?(?:\?|$)/i);
    const body = e.response?.content?.text;
    if (!m || Number(m[1]) !== songId || !body) continue;
    const bytes = Buffer.from(body, e.response.content.encoding === 'base64' ? 'base64' : 'latin1');
    const file = files.get(`${m[2]}/${m[3]}`) ?? { total: 0, got: 0, pages: 0, seconds: new Set<number>() };
    files.set(`${m[2]}/${m[3]}`, file);
    if (m[4]) { file.pages = bytes.length / 4; continue; }
    const range = (e.response.headers ?? []).find((h: Any) => /^content-range$/i.test(h.name))?.value;
    file.total = Number(range?.split('/')[1]) || bytes.length;
    file.got += bytes.length;
    for (let o = 0; o + 27 < bytes.length && bytes.toString('latin1', o, o + 4) === 'OggS';) {
      const parts = bytes[o + 26];
      const end = Number(bytes.readBigInt64LE(o + 6)) / 48000;
      if (end > 0) file.seconds.add(end);
      o += 27 + parts + bytes.subarray(o + 27, o + 27 + parts).reduce((a, b) => a + b, 0);
    }
  }
  return [...files].map(([name, f]) => `${name} : ${f.seconds.size} s reçues${f.pages ? ` sur ${f.pages - 1}` : ''} (${Math.round((100 * f.got) / f.total)} % du fichier)`);
}

if (process.argv[1]?.endsWith('verifier-har.ts')) {
  const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (files.length === 0) { console.log('Donne le chemin d’un fichier : npm run verifier-har -- ~/Desktop/men.har'); process.exit(1); }
  for (const file of files) {
    console.log(`\n══ ${file}`);
    const text = readFileSync(file, 'utf8');
    for (const c of parseSongsterrHar(text, file)) {
      const { score, seen } = compareSong(c.songJson, c.musicXml);
      const own = computePlayedBarStartSeconds(c.songJson.tracks, c.measureCount, c.songJson.song.timeSignature, c.tempoBpm);
      const player = playerBarStarts(score);
      const gap = player.length === own.unrolledBarStartSec.length ? Math.max(...player.map((s, i) => Math.abs(s - own.unrolledBarStartSec[i]))) : NaN;
      console.log(`\n${c.artist} — ${c.title} (n°${c.songId}, révision ${c.revisionId})`);
      console.log(`  ${c.trackCount} pistes, ${c.measureCount} mesures écrites, ${player.length} jouées, basse : ${c.bassTrackName ?? 'aucune'}`);
      console.log(`  Horloge : ${Number.isNaN(gap) ? `ordre de lecture différent (${own.unrolledBarStartSec.length} contre ${player.length})` : `écart maximal ${Math.round(gap * 1000)} ms avec le lecteur`}`);
      for (const [name, [ok, all]] of Object.entries(seen)) console.log(`  ${ok === all ? '✓' : '✗'} ${name} : ${ok}/${all}`);
      console.log(`  Vidéos : ${c.youtubeVideos.length}, avec repères : ${Object.keys(c.videoSyncPoints ?? {}).length}`);
      const main = c.videoSyncPoints?.[c.youtubeVideos[0]?.videoId]?.filter((p) => p.label !== 'fin') ?? [];
      if (main.length > 1) {
        const rates = main.slice(1).map((p, i) => (p.tabSec - main[i].tabSec) / (p.ytSec - main[i].ytSec)).sort((a, b) => a - b);
        const rate = rates[rates.length >> 1];
        console.log(`  Vidéo principale : ${main.length} repères pour ${player.length} mesures jouées, ${Math.round(c.tempoBpm * rate * 10) / 10} à la noire (écrit ${c.tempoBpm}), ${rates.filter((r) => Math.abs(r / rate - 1) < 0.05).length}/${rates.length} mesures régulières à 5 % près`);
      }
      if (c.songJson.song.autoChords) console.log(`  Accords estimés par Songsterr : ${c.songJson.song.autoChords.length}`);
      if (/"log"\s*:/.test(text.slice(0, 200))) for (const line of soundReport(text, c.songId)) console.log(`  Son ${line}`);
      for (const w of c.warnings ?? []) console.log(`  ! ${w}`);
      if (process.argv.includes('--json')) {
        const out = file.replace(/\.(har|txt|json)$/i, '') + `-${c.songId}.basscours.json`;
        writeFileSync(out, JSON.stringify(c.songJson, null, 1));
        console.log(`  Écrit : ${out}`);
      }
    }
  }
}
