import { Check, Play, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { playBassReferenceMidi } from '../../lib/bassTonePlayer';
import type { ActiveCourseExerciseContext } from './courseModel';

interface ScaleDefinition {
  id: string;
  name: string;
  shortName: string;
  formulaIntervals: string; // e.g. "T – T – ½ – T – T – T – ½"
  degrees: string[]; // e.g. ['1', '2', '3', '4', '5', '6', '7']
  semitones: number[]; // relative to root, ascending within 1 octave
  colorMood: string;
  whenToUse: string;
  bassTip: string;
  fingerPatternNote: string;
  suggestedBpm: { min: number; target: number };
}

export const BASS_SCALES_CATALOG: ScaleDefinition[] = [
  {
    id: 'major',
    name: 'Gamme majeure (Ionien)',
    shortName: 'Majeure',
    formulaIntervals: 'T – T – ½ – T – T – T – ½',
    degrees: ['1', '2', '3', '4', '5', '6', '7'],
    semitones: [0, 2, 4, 5, 7, 9, 11],
    colorMood: 'Lumineuse, stable, joyeuse',
    whenToUse: 'Pop, soul, funk majeur, lignes chantantes. C’est aussi la gamme qui sert à numéroter les accords.',
    bassTip: 'Mémorise la position du majeur (doigt 2) sur la fondamentale : tu couvres toute l’octave sans déplacer la main.',
    fingerPatternNote: '2–4 (corde de Mi) · 1–2–4 (corde de La) · 1–3–4 (corde de Ré).',
    suggestedBpm: { min: 64, target: 108 },
  },
  {
    id: 'minor-pentatonic',
    name: 'Pentatonique mineure',
    shortName: 'Penta mineure',
    formulaIntervals: '1½T – T – T – 1½T – T',
    degrees: ['1', '♭3', '4', '5', '♭7'],
    semitones: [0, 3, 5, 7, 10],
    colorMood: 'Énergique, directe, groovy',
    whenToUse: 'Très utilisée en rock, blues, funk et soul. Bon point de départ pour improviser sur un accord mineur ou un blues.',
    bassTip: 'Visualise la boîte de 4 cases : 2 notes par corde seulement ! Idéale pour improviser dès le début.',
    fingerPatternNote: '1–4 (corde de Mi) · 1–3 (corde de La) · 1–3 (corde de Ré, octave).',
    suggestedBpm: { min: 68, target: 112 },
  },
  {
    id: 'natural-minor',
    name: 'Gamme mineure naturelle (Éolien)',
    shortName: 'Mineure nat.',
    formulaIntervals: 'T – ½ – T – T – ½ – T – T',
    degrees: ['1', '2', '♭3', '4', '5', '♭6', '♭7'],
    semitones: [0, 2, 3, 5, 7, 8, 10],
    colorMood: 'Mélancolique, rock, dramatique',
    whenToUse: 'Rock alternatif, metal, ballades mineures, pop moderne.',
    bassTip: 'C’est une pentatonique mineure enrichie du 2 et du ♭6 : repère les demi-tons (2–♭3 et 5–♭6).',
    fingerPatternNote: '1–3–4 (corde de Mi) · 1–3–4 (corde de La) · 1–3 (corde de Ré).',
    suggestedBpm: { min: 64, target: 104 },
  },
  {
    id: 'major-pentatonic',
    name: 'Pentatonique majeure',
    shortName: 'Penta majeure',
    formulaIntervals: 'T – T – 1½T – T – 1½T',
    degrees: ['1', '2', '3', '5', '6'],
    semitones: [0, 2, 4, 7, 9],
    colorMood: 'Chaleureuse, Motown, optimiste',
    whenToUse: 'Soul, Motown, pop, country, sur des accords majeurs.',
    bassTip: 'Cinq notes qui vont bien sur tout l’accord : facile à faire chanter.',
    fingerPatternNote: '2–4 (corde de Mi) · 1–4 (corde de La) · 1–4 (corde de Ré).',
    suggestedBpm: { min: 68, target: 108 },
  },
  {
    id: 'blues-minor',
    name: 'Gamme blues mineure',
    shortName: 'Blues',
    formulaIntervals: '1½T – T – ½ – ½ – 1½T – T',
    degrees: ['1', '♭3', '4', '♭5', '5', '♭7'],
    semitones: [0, 3, 5, 6, 7, 10],
    colorMood: 'Cru, mordant, bluesy',
    whenToUse: 'Blues 12 mesures, rock-blues, petites phrases de liaison vers la quinte.',
    bassTip: 'La « note bleue » (♭5) sert de note de passage vers la 4 ou la 5 : ne t’y arrête pas.',
    fingerPatternNote: '1–4 (corde de Mi) · 1–2–3 (chromatique 4–♭5–5 sur La) · 1–3 (corde de Ré).',
    suggestedBpm: { min: 66, target: 104 },
  },
  {
    id: 'dorian',
    name: 'Mode dorien',
    shortName: 'Dorien',
    formulaIntervals: 'T – ½ – T – T – T – ½ – T',
    degrees: ['1', '2', '♭3', '4', '5', '6', '♭7'],
    semitones: [0, 2, 3, 5, 7, 9, 10],
    colorMood: 'Funk, jazz-funk, classe et fluide',
    whenToUse: 'Funk, acid-jazz, disco, groove mineur lumineux (la sixte majeure, « 6 », le distingue du mineur naturel).',
    bassTip: 'Compare Mineure naturelle (♭6) et Dorien (6 naturelle) : une seule note change toute la couleur.',
    fingerPatternNote: '1–3–4 (corde de Mi) · 1–3 (corde de La) · 1–2–4 (corde de Ré).',
    suggestedBpm: { min: 66, target: 102 },
  },
  {
    id: 'mixolydian',
    name: 'Mode Mixolydien',
    shortName: 'Mixolydien',
    formulaIntervals: 'T – T – ½ – T – T – ½ – T',
    degrees: ['1', '2', '3', '4', '5', '6', '♭7'],
    semitones: [0, 2, 4, 5, 7, 9, 10],
    colorMood: 'Bluesy-majeur, rock classique',
    whenToUse: 'Accords de septième, blues rock, funk et grooves sur un seul accord.',
    bassTip: 'C’est une gamme majeure avec une septième mineure (♭7) : idéale sur Mi7, La7 ou Sol7.',
    fingerPatternNote: '2–4 (corde de Mi) · 1–2–4 (corde de La) · 1–2–4 (corde de Ré).',
    suggestedBpm: { min: 66, target: 104 },
  },
];

export const ROOT_OPTIONS: Array<{ label: string; noteFr: string; midi: number; stringNum: 4 | 3; fret: number }> = [
  { label: 'E', noteFr: 'Mi', midi: 28, stringNum: 4, fret: 0 },
  { label: 'F', noteFr: 'Fa', midi: 29, stringNum: 4, fret: 1 },
  { label: 'G', noteFr: 'Sol', midi: 31, stringNum: 4, fret: 3 },
  { label: 'A', noteFr: 'La', midi: 33, stringNum: 4, fret: 5 },
  { label: 'B', noteFr: 'Si', midi: 35, stringNum: 4, fret: 7 },
  { label: 'C', noteFr: 'Do', midi: 36, stringNum: 3, fret: 3 },
  { label: 'D', noteFr: 'Ré', midi: 38, stringNum: 3, fret: 5 },
];

// alphaTab string order: 4=E1(28), 3=A1(33), 2=D2(38), 1=G2(43)
const STRING_OPEN_MIDI: Record<1 | 2 | 3 | 4, number> = {
  1: 43,
  2: 38,
  3: 33,
  4: 28,
};

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTERS_FR = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];

/** Une gamme utilise chaque lettre une fois : la 3ce de Mi est un Sol (Sol#), jamais un Lab. */
function noteName(rootLabel: string, degree: string, midi: number): string {
  const step = (LETTERS.indexOf(rootLabel[0]) + Number.parseInt(degree.replace(/\D/g, ''), 10) - 1) % 7;
  const diff = ((midi - LETTER_PC[step] + 6 + 144) % 12) - 6;
  return `${LETTERS_FR[step]}${diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff)}`;
}

const SCALES_STORAGE_KEY = 'basscours_mastered_scales_v1';

function loadMasteredScaleIds(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SCALES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveMasteredScaleIds(ids: string[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SCALES_STORAGE_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    // ignore storage errors
  }
}

interface FretPos {
  midi: number;
  fret: number;
  stringNum: 1 | 2 | 3 | 4;
  degree: string;
  noteFr: string;
  isRoot: boolean;
}

/**
 * Picks a clean ergonomic bass position (lowest compact fret box starting from rootFret)
 * for each scale note including the octave.
 */
export function buildErgonomicScalePositions(
  scale: ScaleDefinition,
  root: (typeof ROOT_OPTIONS)[number]
): FretPos[] {
  const targetMidis = [...scale.semitones.map((s) => root.midi + s), root.midi + 12];
  // Même règle que les exercices du cours : une fenêtre de 5 cases autour de la fondamentale, corde la plus grave d'abord.
  const low = Math.max(0, root.fret - 1);

  return targetMidis.map((midi, idx) => {
    const isOctave = idx === targetMidis.length - 1;
    const degree = isOctave ? '8' : scale.degrees[idx] ?? '•';
    const stringNum = ([4, 3, 2, 1] as const).find((s) => midi - STRING_OPEN_MIDI[s] >= low && midi - STRING_OPEN_MIDI[s] <= low + 4) ?? root.stringNum;
    return {
      midi,
      fret: midi - STRING_OPEN_MIDI[stringNum],
      stringNum,
      degree,
      noteFr: noteName(root.label, degree, midi),
      isRoot: idx === 0 || isOctave,
    };
  });
}

type ScaleExerciseKind = 'updown' | 'thirds' | 'arpeggio' | 'groove';

/** Dans une gamme de 5 ou 6 notes, sauter une note ne donne pas des tierces. */
const skipName = (scale: { degrees: string[] }) => (scale.degrees.length < 7 ? 'Une note sur deux' : 'En tierces');

export function buildScaleExerciseAlphaTex(
  scale: ScaleDefinition,
  root: (typeof ROOT_OPTIONS)[number],
  positions: FretPos[],
  kind: ScaleExerciseKind,
  bpm: number
): string {
  const safeTitle = `${scale.shortName} de ${root.noteFr} — ${
    kind === 'updown'
      ? 'Monter et descendre'
      : kind === 'thirds'
      ? skipName(scale)
      : kind === 'arpeggio'
      ? 'Arpège'
      : 'Petit groove'
  }`;

  // Un bémol s'écrit bémol : sans cette indication, la portée afficherait le dièse équivalent.
  const tok = (p: FretPos, dur?: number) => `${p.fret}.${p.stringNum}${/b$/.test(p.noteFr) ? '{acc b}' : ''}${dur ? `.${dur}` : ''}`;

  let bars: string[] = [];
  const asc = positions;
  const desc = [...positions].reverse();

  if (kind === 'updown') {
    // Elongated readable bars: 4 notes per bar in quarters, then 8th-note run!
    const b1 = asc.slice(0, 4).map((p, i) => tok(p, i === 0 ? 4 : undefined)).join(' ');
    const b2 = asc.slice(4, 8).map((p, i) => tok(p, i === 0 ? 4 : undefined));
    while (b2.length < 4) b2.push(tok(asc[asc.length - 1]));
    const b3 = desc.slice(0, 4).map((p, i) => tok(p, i === 0 ? 4 : undefined)).join(' ');
    const b4 = desc.slice(4, 8).map((p, i) => tok(p, i === 0 ? 4 : undefined));
    while (b4.length < 4) b4.push(tok(asc[0]));
    bars = [b1, b2.join(' '), b3, b4.join(' ')];
  } else if (kind === 'thirds') {
    // 1-3, 2-4, 3-5, 4-6... classic didactic sequence
    const pairs: FretPos[] = [];
    for (let i = 0; i < asc.length - 2; i++) {
      pairs.push(asc[i], asc[i + 2]);
    }
    const barChunks: string[] = [];
    for (let i = 0; i < pairs.length; i += 4) {
      const chunk = pairs.slice(i, i + 4);
      while (chunk.length < 4) chunk.push(asc[0]);
      barChunks.push(chunk.map((p, ci) => tok(p, ci === 0 ? 4 : undefined)).join(' '));
    }
    bars = barChunks.slice(0, 4);
  } else if (kind === 'arpeggio') {
    // True harmonic chord tones (Root - 3rd/b3 - 5th - Octave) regardless of scale length (5, 6, or 7 notes)
    const findDeg = (targets: string[], fallback: FretPos) =>
      asc.find((p) => targets.includes(p.degree)) ?? fallback;
    const r = asc[0];
    const third = findDeg(['3', '♭3'], asc[1] ?? r);
    const fifth = findDeg(['5'], asc[asc.length - 2] ?? r);
    const oct = asc[asc.length - 1];
    bars = [
      `${tok(r, 4)} ${tok(third)} ${tok(fifth)} ${tok(oct)}`,
      `${tok(oct, 4)} ${tok(fifth)} ${tok(third)} ${tok(r)}`,
      `${tok(r, 4)}{d} ${tok(fifth, 8)} ${tok(oct, 4)} ${tok(fifth, 4)}`,
      `${tok(r, 4)} ${tok(third)} ${tok(fifth)} ${tok(r, 4)}`,
    ];
  } else {
    // Groove with dotted quarter + 2 sixteenths + eighth + rest using true degrees!
    const findDeg = (targets: string[], fallback: FretPos) =>
      asc.find((p) => targets.includes(p.degree)) ?? fallback;
    const r = asc[0];
    const third = findDeg(['3', '♭3'], asc[1] ?? r);
    const step = findDeg(['2', '♭3', '3'], asc[1] ?? r);
    const fifth = findDeg(['5'], asc[asc.length - 2] ?? r);
    const color = ['♭7', '7', '6'].map((d) => asc.find((p) => p.degree === d)).find(Boolean) ?? fifth;
    const oct = asc[asc.length - 1];
    bars = [
      `${tok(r, 4)}{d} ${tok(third, 8)} ${tok(fifth, 4)} ${tok(r, 4)}`,
      `${tok(r, 8)} ${tok(r, 16)} ${tok(step, 16)} ${tok(third, 8)} ${tok(fifth, 8)} ${tok(oct, 4)} r.4`,
      `${tok(oct, 4)}{d} ${tok(color, 8)} ${tok(fifth, 8)} ${tok(third, 8)} ${tok(r, 4)}`,
      `${tok(r, 16)} ${tok(r, 16)} ${tok(third, 8)} ${tok(fifth, 4)} ${tok(r, 2)}`,
    ];
  }

  return [
    `\\title "${safeTitle}"`,
    `\\tempo ${bpm}`,
    `\\instrument 33`,
    `\\tuning G2 D2 A1 E1`,
    '.',
    bars.join(' | '),
  ].join('\n');
}

interface ScalesDidacticLabProps {
  onLaunchExercise: (ctx: ActiveCourseExerciseContext, bpm: number) => void;
}

export function ScalesDidacticLab({
  onLaunchExercise,
}: ScalesDidacticLabProps) {
  const [selectedScaleId, setSelectedScaleId] = useState<string>(BASS_SCALES_CATALOG[0].id);
  const [selectedRootLabel, setSelectedRootLabel] = useState<string>('G');
  const [displayMode, setDisplayMode] = useState<'degrees' | 'notes'>('degrees');
  const [masteredIds, setMasteredIds] = useState<string[]>(() => loadMasteredScaleIds());

  const activeScale = useMemo(
    () => BASS_SCALES_CATALOG.find((s) => s.id === selectedScaleId) ?? BASS_SCALES_CATALOG[0],
    [selectedScaleId]
  );

  const activeRoot = useMemo(
    () => ROOT_OPTIONS.find((r) => r.label === selectedRootLabel) ?? ROOT_OPTIONS[2],
    [selectedRootLabel]
  );

  const previewTimers = useRef<number[]>([]);
  useEffect(() => () => previewTimers.current.forEach((t) => window.clearTimeout(t)), []);

  const positions = useMemo(
    () => buildErgonomicScalePositions(activeScale, activeRoot),
    [activeScale, activeRoot]
  );

  const fretWindow = useMemo(() => {
    const frets = positions.map((p) => p.fret);
    const min = Math.max(0, Math.min(...frets) - 1);
    const max = Math.max(min + 5, Math.max(...frets) + 1);
    return Array.from({ length: max - min + 1 }, (_, i) => min + i);
  }, [positions]);

  const toggleMastered = (id: string) => {
    setMasteredIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveMasteredScaleIds(next);
      return next;
    });
  };

  // La forme part de la corde de Mi. En Do et en Ré, elle commence une corde plus haut ; en Mi et en Fa, les cordes à vide changent les doigts.
  const fingers = positions.some((p) => p.fret === 0)
    ? 'Avec les cordes à vide, suis les cases du dessin : un doigt par case.'
    : activeRoot.stringNum === 3
    ? activeScale.fingerPatternNote.replace(/\b(Mi|La|Ré)(?=[),])/g, (c) => ({ Mi: 'La', La: 'Ré', Ré: 'Sol' })[c]!)
    : activeScale.fingerPatternNote;

  const launchScaleExercise = (kind: ScaleExerciseKind, label: string) => {
    const alphaTex = buildScaleExerciseAlphaTex(
      activeScale,
      activeRoot,
      positions,
      kind,
      activeScale.suggestedBpm.min
    );
    const { min, target } = activeScale.suggestedBpm;
    onLaunchExercise({
      weekNum: 0,
      sessionId: 'OUTIL-gammes',
      exerciseName: `${activeScale.shortName} de ${activeRoot.noteFr} · ${label}`,
      description: `Doigts : ${fingers}`,
      paliers: [0, 1, 2, 3].map((i) => Math.round(min + ((target - min) * i) / 3)),
      activeBpm: min,
      alphaTex,
    }, min);
  };

  const isMastered = masteredIds.includes(activeScale.id);
  const listen = () => {
    previewTimers.current.forEach((t) => window.clearTimeout(t));
    previewTimers.current = positions.map((p, idx) => window.setTimeout(() => playBassReferenceMidi(p.midi, 0.55, 0.4), idx * 320));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Gamme">
        {BASS_SCALES_CATALOG.map((scale) => (
          <button key={scale.id} type="button" className="btn btn-secondary" aria-pressed={scale.id === activeScale.id} onClick={() => setSelectedScaleId(scale.id)}>
            {masteredIds.includes(scale.id) && <Check aria-label="Maîtrisée" className="h-4 w-4 text-success" />}
            {scale.shortName}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Note de départ">
        <span className="mr-1 text-base text-muted">À partir de</span>
        {ROOT_OPTIONS.map((r) => (
          <button key={r.label} type="button" className="btn btn-secondary min-w-14 px-3" aria-pressed={selectedRootLabel === r.label} onClick={() => { setSelectedRootLabel(r.label); playBassReferenceMidi(r.midi, 0.7, 0.4); }}>{r.noteFr}</button>
        ))}
      </div>

      <section className="card" aria-label="Dessin de la gamme">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="min-w-0 flex-1 text-section font-bold text-white">{activeScale.name} de {activeRoot.noteFr}</h2>
          <button type="button" className="btn btn-primary" onClick={listen}><Volume2 className="h-5 w-5" /> Écouter</button>
          <button type="button" className="btn btn-quiet" onClick={() => setDisplayMode((m) => (m === 'degrees' ? 'notes' : 'degrees'))}>{displayMode === 'degrees' ? 'Voir les notes' : 'Voir les degrés'}</button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[440px] border-collapse text-center">
            <thead>
              <tr className="text-sm text-muted">
                <th className="w-12 pb-2 text-left font-normal">Corde</th>
                {fretWindow.map((fret) => <th key={fret} className="pb-2 font-normal">{fret === 0 ? 'à vide' : `case ${fret}`}</th>)}
              </tr>
            </thead>
            <tbody>
              {([1, 2, 3, 4] as const).map((s) => (
                <tr key={s}>
                  <td className="pr-2 text-left text-base font-semibold text-ink">{['Sol', 'Ré', 'La', 'Mi'][s - 1]}</td>
                  {fretWindow.map((fret) => {
                    const match = positions.find((p) => p.stringNum === s && p.fret === fret);
                    return (
                      <td key={fret} className="relative h-12 border-r border-line align-middle">
                        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-control/50" />
                        {match && (
                          <button
                            type="button" onClick={() => playBassReferenceMidi(match.midi, 0.75, 0.4)}
                            aria-label={`${match.noteFr}, degré ${match.degree}, corde de ${['Sol', 'Ré', 'La', 'Mi'][s - 1]}, ${fret === 0 ? 'à vide' : `case ${fret}`}`}
                            className={`relative z-10 inline-flex h-11 min-w-11 items-center justify-center rounded-full px-2 text-base font-bold ${match.isRoot ? 'bg-accent text-white ring-2 ring-accent-ink' : 'bg-raised text-white ring-1 ring-control'}`}
                          >
                            {displayMode === 'degrees' ? match.degree : match.noteFr}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-base text-muted">Violet : la fondamentale et son octave. Touche une note pour l’entendre.</p>
        <dl className="mt-5 space-y-2 text-base leading-relaxed">
          {[
            ['Écarts', `${activeScale.formulaIntervals.replace(/½T/g, '½').replace(/T/g, '1')} (en tons)`],
            ['Doigts', fingers],
            ['Couleur', activeScale.colorMood],
            ['Pour jouer', activeScale.whenToUse],
            ['Conseil', activeScale.bassTip],
          ].map(([label, text]) => (
            <div key={label} className="sm:flex sm:gap-3">
              <dt className="shrink-0 text-sm text-muted sm:w-24 sm:pt-0.5">{label}</dt>
              <dd className="text-ink">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2 className="text-section font-bold text-white">À jouer</h2>
        <ul className="mt-2 divide-y divide-line rounded-card bg-surface px-5">
          {([
            ['updown', 'Monter et descendre', 'Une note par temps, pour ancrer la forme.'],
            ['thirds', skipName(activeScale), activeScale.degrees.length < 7 ? 'Saute une note de la gamme, puis reviens en arrière.' : 'Une note sur deux : 1-3, 2-4, 3-5…'],
            ['arpeggio', 'Arpège', 'Les notes de l’accord : fondamentale, tierce, quinte, octave.'],
            ['groove', 'Petit groove', 'La gamme dans un vrai rythme.'],
          ] as const).map(([kind, label, text]) => (
            <li key={kind}>
              <button type="button" onClick={() => launchScaleExercise(kind, label)} className="flex min-h-16 w-full items-center gap-4 py-3 text-left">
                <Play className="h-5 w-5 shrink-0 text-accent-ink" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold text-white">{label}</span>
                  <span className="block text-sm text-muted">{text}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <button type="button" className="btn btn-quiet -ml-2" onClick={() => toggleMastered(activeScale.id)}>
        <Check className={`h-5 w-5 ${isMastered ? 'text-success' : ''}`} /> {isMastered ? 'Je connais cette gamme' : 'Marquer comme connue'}
      </button>
    </div>
  );
}
