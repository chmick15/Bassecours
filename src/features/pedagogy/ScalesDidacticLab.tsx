import {
  CheckCircle2,
  Compass,
  Play,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { playBassReferenceMidi } from '../../lib/bassTonePlayer';
import type { StructuredExercise, StructuredNotion } from './structuredCurriculum';

export interface ScaleDefinition {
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
    whenToUse: 'Pop, soul, funk majeur, lignes chantantes et fondation de toute la théorie harmonique.',
    bassTip: 'Mémorise la position du majeur (doigt 2) sur la fondamentale : tu couvres toute l’octave sans démancher.',
    fingerPatternNote: 'Doigté mobile : 2–4 (corde E) · 1–2–4 (corde A) · 1–3–4 (corde D).',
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
    whenToUse: 'La gamme n°1 en rock, blues, funk et soul : aucune « mauvaise note » sur un accord mineur ou blues.',
    bassTip: 'Visualise la boîte de 4 cases : 2 notes par corde seulement ! Idéale pour improviser dès le début.',
    fingerPatternNote: 'Doigté boîte : 1–4 (corde E) · 1–3 (corde A) · 1–3 (corde D, octave).',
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
    whenToUse: 'Rock alternatif, metal, ballades mineures, pop moderne (progression i–VI–III–VII).',
    bassTip: 'C’est une pentatonique mineure enrichie de la 2nde et de la ♭6 : repère les demi-tons (2–♭3 et 5–♭6).',
    fingerPatternNote: 'Doigté mobile : 1–3–4 (corde E) · 1–3–4 (corde A) · 1–3 (corde D).',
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
    whenToUse: 'Soul, Motown, pop, country, grooves lumineux sur accords majeurs.',
    bassTip: 'Indispensable pour créer des lignes rondes et mélodiques qui évitent toute tension.',
    fingerPatternNote: 'Doigté mobile : 2–4 (corde E) · 1–4 (corde A) · 1–4 (corde D).',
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
    whenToUse: 'Blues 12 mesures, rock-blues, fills de transition vers la quinte.',
    bassTip: 'La « note bleue » (♭5) sert de note de passage vers la 4 ou la 5 — ne reste pas bloqué dessus sans la résoudre !',
    fingerPatternNote: 'Doigté : 1–4 (corde E) · 1–2–3 (chromatique 4–♭5–5 sur A) · 1–3 (corde D).',
    suggestedBpm: { min: 66, target: 104 },
  },
  {
    id: 'dorian',
    name: 'Mode Dorien',
    shortName: 'Dorien',
    formulaIntervals: 'T – ½ – T – T – T – ½ – T',
    degrees: ['1', '2', '♭3', '4', '5', '6', '♭7'],
    semitones: [0, 2, 3, 5, 7, 9, 10],
    colorMood: 'Funk, jazz-funk, classe et fluide',
    whenToUse: 'Funk, acid-jazz, disco, groove mineur lumineux (la sixte majeure « 6 » fait toute la différence !).',
    bassTip: 'Compare Mineure naturelle (♭6) et Dorien (6 naturelle) : cette seule note transforme un rock sombre en funk.',
    fingerPatternNote: 'Doigté : 1–3–4 (corde E) · 1–3 (corde A) · 1–2–4 (corde D).',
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
    whenToUse: 'Accords de dominante (7e), blues rock, funk et grooves sur un seul accord.',
    bassTip: 'C’est une gamme majeure avec une septième mineure (♭7) : idéale sur un groove E7, A7 ou G7.',
    fingerPatternNote: 'Doigté : 2–4 (corde E) · 1–2–4 (corde A) · 1–2–4 (corde D).',
    suggestedBpm: { min: 66, target: 104 },
  },
];

const ROOT_OPTIONS: Array<{ label: string; noteFr: string; midi: number; stringNum: 4 | 3; fret: number }> = [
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

const NOTE_NAMES_FR = ['Do', 'Do#', 'Ré', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si'];

const SCALES_STORAGE_KEY = 'basscours_mastered_scales_v1';

export function loadMasteredScaleIds(): string[] {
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

export function saveMasteredScaleIds(ids: string[]): void {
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
function buildErgonomicScalePositions(
  scale: ScaleDefinition,
  root: (typeof ROOT_OPTIONS)[number]
): FretPos[] {
  const targetMidis = [...scale.semitones.map((s) => root.midi + s), root.midi + 12];
  const minBox = root.fret === 0 ? 0 : Math.max(0, root.fret - 2);
  const maxBox = root.fret === 0 ? 4 : root.fret + 4;

  return targetMidis.map((midi, idx) => {
    const isOctave = idx === targetMidis.length - 1;
    const degree = isOctave ? '8' : scale.degrees[idx] ?? '•';
    let best: { stringNum: 1 | 2 | 3 | 4; fret: number; score: number } | null = null;

    for (const s of [4, 3, 2, 1] as const) {
      const fret = midi - STRING_OPEN_MIDI[s];
      if (fret < 0 || fret > 17) continue;
      let score = 0;
      if (fret >= minBox && fret <= maxBox) score += 100;
      score -= Math.abs(fret - root.fret) * 4;
      if (root.fret === 0 && fret === 0) score += 25;
      if (!best || score > best.score) {
        best = { stringNum: s, fret, score };
      }
    }

    const chosen = best ?? { stringNum: root.stringNum, fret: Math.max(0, midi - STRING_OPEN_MIDI[root.stringNum]) };
    return {
      midi,
      fret: chosen.fret,
      stringNum: chosen.stringNum,
      degree,
      noteFr: NOTE_NAMES_FR[((midi % 12) + 12) % 12],
      isRoot: idx === 0 || isOctave,
    };
  });
}

type ScaleExerciseKind = 'updown' | 'thirds' | 'arpeggio' | 'groove';

function buildScaleExerciseAlphaTex(
  scale: ScaleDefinition,
  root: (typeof ROOT_OPTIONS)[number],
  positions: FretPos[],
  kind: ScaleExerciseKind,
  bpm: number
): string {
  const safeTitle = `${scale.shortName} de ${root.noteFr} — ${
    kind === 'updown'
      ? 'Montee & descente'
      : kind === 'thirds'
      ? 'Sequence en tierces'
      : kind === 'arpeggio'
      ? 'Arpege & octave'
      : 'Groove musical'
  }`;

  const tok = (p: FretPos, dur?: number) => `${p.fret}.${p.stringNum}${dur ? `.${dur}` : ''}`;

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
    const color = findDeg(['♭7', '7', '6'], fifth);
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
  onLaunchExercise: (exercise: StructuredExercise, notion: StructuredNotion) => void;
  onMasteryChange?: () => void;
  externalScaleId?: string | null;
}

export function ScalesDidacticLab({
  onLaunchExercise,
  onMasteryChange,
  externalScaleId,
}: ScalesDidacticLabProps) {
  const [selectedScaleId, setSelectedScaleId] = useState<string>(BASS_SCALES_CATALOG[0].id);
  const [selectedRootLabel, setSelectedRootLabel] = useState<string>('G');
  const [displayMode, setDisplayMode] = useState<'degrees' | 'notes'>('degrees');
  const [masteredIds, setMasteredIds] = useState<string[]>(() => loadMasteredScaleIds());

  useEffect(() => {
    if (!externalScaleId) return;
    if (BASS_SCALES_CATALOG.some((s) => s.id === externalScaleId)) {
      setSelectedScaleId(externalScaleId);
    }
  }, [externalScaleId]);

  const activeScale = useMemo(
    () => BASS_SCALES_CATALOG.find((s) => s.id === selectedScaleId) ?? BASS_SCALES_CATALOG[0],
    [selectedScaleId]
  );

  const activeRoot = useMemo(
    () => ROOT_OPTIONS.find((r) => r.label === selectedRootLabel) ?? ROOT_OPTIONS[2],
    [selectedRootLabel]
  );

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
      onMasteryChange?.();
      return next;
    });
  };

  const launchScaleExercise = (kind: ScaleExerciseKind, label: string) => {
    const alphaTex = buildScaleExerciseAlphaTex(
      activeScale,
      activeRoot,
      positions,
      kind,
      activeScale.suggestedBpm.min
    );
    const ex: StructuredExercise = {
      id: `scale-${activeScale.id}-${activeRoot.label}-${kind}`,
      notion_id:
        activeScale.id === 'minor-pentatonic'
          ? 'notion-05-minor-pentatonic'
          : 'notion-06-major-scale-form',
      title: `${activeScale.shortName} de ${activeRoot.noteFr} · ${label}`,
      description: `${activeScale.name} (${activeScale.formulaIntervals}). ${activeScale.fingerPatternNote}`,
      alphaTex,
      targetBpm: activeScale.suggestedBpm.target,
      minBpm: activeScale.suggestedBpm.min,
      loopBars: 4,
      type: 'gamme',
      maxRhythmSubdivision: kind === 'groove' ? 'sixteenth' : 'eighth',
      repetitions: '4 boucles lentes en nommant chaque degré (1, 3, 5, 8…) puis décale d’une case',
      validationHint: 'Son net sans frise, doigtés réguliers et résolution sur la fondamentale.',
      positionMains: activeScale.fingerPatternNote,
    };
    const notion: StructuredNotion = {
      id: ex.notion_id,
      title: activeScale.name,
      description: activeScale.whenToUse,
      month: activeScale.id === 'major' || activeScale.id === 'minor-pentatonic' ? 1 : 3,
      weekRange: 'Gammes',
      prerequisites: [],
      exerciseIds: [ex.id],
      validationCriteria: 'Monter, descendre et improviser une phrase courte dans 2 tonalités.',
      styleTags: ['gammes', 'théorie'],
      linkedWeeks: [],
      maxRhythmSubdivision: kind === 'groove' ? 'sixteenth' : 'eighth',
      autonomyCodes: ['C', 'D'],
      includesBassClef: true,
    };
    onLaunchExercise(ex, notion);
  };

  const isMastered = masteredIds.includes(activeScale.id);

  return (
    <section id="scales-didactic-lab" className="rounded-xl border border-emerald-500/35 bg-[#11161d] p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
            <Compass className="h-3.5 w-3.5" />
            Atelier Gammes Didactiques · Maîtriser le manche
          </div>
          <h3 className="mt-0.5 font-['Outfit'] text-base font-bold text-white">
            Comprendre, écouter et jouer les gammes essentielles de la basse
          </h3>
          <p className="mt-0.5 text-xs text-[#a3b3c6]">
            {masteredIds.length}/{BASS_SCALES_CATALOG.length} gammes maîtrisées — chaque gamme validée enrichit aussi ton score « % jouable » dans la bibliothèque.
          </p>
        </div>

        <button
          type="button"
          onClick={() => toggleMastered(activeScale.id)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
            isMastered
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
              : 'border-[#334459] bg-[#16202c] text-[#c7d6e6] hover:border-emerald-400/60 hover:text-white'
          }`}
        >
          <CheckCircle2 className={`h-3.5 w-3.5 ${isMastered ? 'text-emerald-300' : 'text-[#6e8299]'}`} />
          {isMastered ? 'Gamme maîtrisée' : 'Marquer maîtrisée'}
        </button>
      </div>

      {/* Scale picker */}
      <div className="flex flex-wrap gap-1.5">
        {BASS_SCALES_CATALOG.map((scale) => {
          const active = scale.id === activeScale.id;
          const done = masteredIds.includes(scale.id);
          return (
            <button
              key={scale.id}
              type="button"
              onClick={() => setSelectedScaleId(scale.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-emerald-400 bg-emerald-500/25 text-white'
                  : 'border-[#273342] bg-[#0d1218] text-[#b4c4d6] hover:border-emerald-500/45 hover:text-white'
              }`}
            >
              {done && <CheckCircle2 className="h-3 w-3 text-emerald-300" />}
              {scale.shortName}
            </button>
          );
        })}
      </div>

      {/* Key selector + Display toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#243040] bg-[#0c1016] px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium text-[#8ea1b5]">Tonalité :</span>
          {ROOT_OPTIONS.map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={() => {
                setSelectedRootLabel(r.label);
                playBassReferenceMidi(r.midi, 0.7, 0.24);
              }}
              className={`rounded-md border px-2 py-1 font-['JetBrains_Mono'] text-[11px] font-semibold transition-colors ${
                selectedRootLabel === r.label
                  ? 'border-[#8a4fd1] bg-[#663399] text-white'
                  : 'border-[#273342] bg-[#141a24] text-[#b4c4d6] hover:text-white'
              }`}
            >
              {r.noteFr}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-[#273342] bg-[#141a24] p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setDisplayMode('degrees')}
              className={`rounded px-2 py-1 font-semibold ${
                displayMode === 'degrees' ? 'bg-emerald-600 text-white' : 'text-[#9ab0c4]'
              }`}
            >
              Degrés (1·3·5)
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('notes')}
              className={`rounded px-2 py-1 font-semibold ${
                displayMode === 'notes' ? 'bg-emerald-600 text-white' : 'text-[#9ab0c4]'
              }`}
            >
              Notes (Do·Ré…)
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              positions.forEach((p, idx) => {
                window.setTimeout(() => playBassReferenceMidi(p.midi, 0.55, 0.22), idx * 280);
              });
            }}
            className="inline-flex items-center gap-1 rounded-md border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
          >
            <Volume2 className="h-3 w-3" />
            Écouter
          </button>
        </div>
      </div>

      {/* Interactive Fretboard Diagram (click any dot to hear!) */}
      <div className="overflow-x-auto rounded-lg border border-[#243040] bg-[#090d12] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-white">
            {activeScale.name} en {activeRoot.noteFr} ({activeRoot.label}) ·{' '}
            <span className="font-['JetBrains_Mono'] text-emerald-300">{activeScale.formulaIntervals}</span>
          </span>
          <span className="text-[#8ea1b5]">Clique sur une pastille pour entendre la note</span>
        </div>

        <table className="w-full min-w-[420px] border-collapse font-['JetBrains_Mono'] text-[11px]">
          <thead>
            <tr>
              <th className="w-12 pb-1 text-left text-[10px] text-[#7c8fa3]">Corde</th>
              {fretWindow.map((fret) => (
                <th key={fret} className="pb-1 text-center text-[10px] text-[#7c8fa3]">
                  {fret === 0 ? 'À vide' : `c.${fret}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {([1, 2, 3, 4] as const).map((sNum) => {
              const sLabel = sNum === 1 ? 'G' : sNum === 2 ? 'D' : sNum === 3 ? 'A' : 'E';
              const sColor = sNum === 4 ? 'bg-[#364152]' : 'bg-[#2a3340]';
              return (
                <tr key={sNum}>
                  <td className="py-1.5 pr-2 font-bold text-[#c7d6e6]">{sLabel}</td>
                  {fretWindow.map((fret) => {
                    const match = positions.find((p) => p.stringNum === sNum && p.fret === fret);
                    return (
                      <td
                        key={fret}
                        className="relative h-9 border-r border-[#243040] px-1 text-center align-middle"
                      >
                        <div className={`pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 ${sColor}`} />
                        {match && (
                          <button
                            type="button"
                            onClick={() => playBassReferenceMidi(match.midi, 0.75, 0.25)}
                            className={`relative z-10 inline-flex h-7 min-w-[28px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold shadow transition-transform hover:scale-110 ${
                              match.isRoot
                                ? 'border border-[#e3c28d] bg-[#663399] text-white'
                                : 'border border-emerald-400/70 bg-emerald-600/90 text-white'
                            }`}
                            title={`${match.noteFr} (degré ${match.degree}) — case ${match.fret}`}
                          >
                            {displayMode === 'degrees' ? match.degree : match.noteFr}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Didactic explanation cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
        <div className="rounded-lg border border-[#243040] bg-[#0c1016] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
            Couleur & usage
          </div>
          <p className="mt-1 font-medium text-white">{activeScale.colorMood}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#a3b3c6]">{activeScale.whenToUse}</p>
        </div>
        <div className="rounded-lg border border-[#243040] bg-[#0c1016] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-[#c9a7eb]">
            Astuce pédagogique
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#c9d4e0]">{activeScale.bassTip}</p>
        </div>
        <div className="rounded-lg border border-[#243040] bg-[#0c1016] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-[#e3c28d]">
            Doigtés main gauche
          </div>
          <p className="mt-1 font-['JetBrains_Mono'] text-[11px] leading-relaxed text-[#ede9f5]">
            {activeScale.fingerPatternNote}
          </p>
          {activeRoot.fret === 0 && (
            <p className="mt-1.5 text-[10px] leading-relaxed text-amber-200/90">
              En {activeRoot.noteFr} à vide (case 0), remplace le doigt grave par la corde à vide (0) et reste en cases 1 à 4.
            </p>
          )}
        </div>
      </div>

      {/* 4 playable didactic exercises generated directly from the selected scale & key */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { kind: 'updown' as const, label: 'Monter & descendre', desc: 'Ancrer la forme en noires larges' },
          { kind: 'thirds' as const, label: 'Séquence en tierces', desc: '1-3 · 2-4 · 3-5 pour maîtriser l’oreille' },
          { kind: 'arpeggio' as const, label: 'Arpège 1–3–5–8', desc: 'Les notes fortes de l’accord' },
          { kind: 'groove' as const, label: 'Groove musical', desc: '2 doubles + croche & noire pointée' },
        ].map((item) => (
          <button
            key={item.kind}
            type="button"
            onClick={() => launchScaleExercise(item.kind, item.label)}
            className="group flex flex-col justify-between rounded-lg border border-[#273342] bg-[#141c26] p-3 text-left transition-colors hover:border-emerald-400/70 hover:bg-[#192431]"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white">
                <span>{item.label}</span>
                <Play className="h-3.5 w-3.5 text-emerald-300 transition-transform group-hover:translate-x-0.5" />
              </div>
              <p className="mt-1 text-[10px] leading-relaxed text-[#9cb0c4]">{item.desc}</p>
            </div>
            <div className="mt-2 font-['JetBrains_Mono'] text-[10px] text-emerald-300">
              {activeScale.shortName} {activeRoot.noteFr} · {activeScale.suggestedBpm.min}→{activeScale.suggestedBpm.target} BPM
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
