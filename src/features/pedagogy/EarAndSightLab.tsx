import { Ear, Eye, Play, RefreshCw, RotateCcw, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { playBassReferenceMidi } from '../../lib/bassTonePlayer';

interface IntervalOption {
  id: string;
  label: string;
  semitones: number;
  level: 'base' | 'full';
  shapeTip: string;
  useTip: string;
}

const INTERVAL_OPTIONS: IntervalOption[] = [
  {
    id: 'm2',
    label: '2nde mineure (½ ton)',
    semitones: 1,
    level: 'full',
    shapeTip: '1 case au-dessus sur la même corde',
    useTip: 'Approche chromatique d’un demi-ton (walking bass, transitions).',
  },
  {
    id: 'M2',
    label: '2nde majeure (1 ton)',
    semitones: 2,
    level: 'base',
    shapeTip: '2 cases au-dessus sur la même corde',
    useTip: 'Degré 1→2 de la gamme majeure, passage naturel entre deux notes voisines.',
  },
  {
    id: 'm3',
    label: '3ce mineure',
    semitones: 3,
    level: 'base',
    shapeTip: '3 cases au-dessus ou -2 cases, +1 corde',
    useTip: 'Signature des accords mineurs, du blues et de la pentatonique mineure.',
  },
  {
    id: 'M3',
    label: '3ce majeure',
    semitones: 4,
    level: 'base',
    shapeTip: '-1 case, +1 corde (ex. E3 → A2)',
    useTip: 'Signature lumineuse des accords majeurs et triades.',
  },
  {
    id: 'P4',
    label: '4te juste',
    semitones: 5,
    level: 'base',
    shapeTip: 'Même case, +1 corde (ex. E3 → A3)',
    useTip: 'Passage d’accord I → IV omniprésent (blues, rock, pop, soul).',
  },
  {
    id: 'P5',
    label: '5te juste',
    semitones: 7,
    level: 'base',
    shapeTip: '+2 cases, +1 corde (ex. E3 → A5)',
    useTip: 'Pilier n°1 de la basse (fondamentale–quinte), fonctionne sur majeur et mineur.',
  },
  {
    id: 'M6',
    label: '6te majeure',
    semitones: 9,
    level: 'full',
    shapeTip: '-1 case, +2 cordes',
    useTip: 'Couleur funk/dorien et lignes Motown ou blues majeures.',
  },
  {
    id: 'm7',
    label: '7e mineure',
    semitones: 10,
    level: 'full',
    shapeTip: 'Même case, +2 cordes (ex. E3 → D3)',
    useTip: 'Boîte fondamentale–7e mineure–octave dans le funk, le blues et le reggae.',
  },
  {
    id: 'P8',
    label: 'Octave juste',
    semitones: 12,
    level: 'base',
    shapeTip: '+2 cases, +2 cordes (ex. E3 → D5)',
    useTip: 'Boîte disco, slap/pop et doublement d’énergie sur la même note.',
  },
];

interface ClefNote {
  id: string;
  labelFr: string;
  letter: string;
  writtenOctave: number;
  midi: number; // sounding MIDI (bass sounds 1 octave lower than written)
  staffStep: number; // 0 = bottom line (G2 written), +1 = space above, 6 = 4th line (F3 written)
  fretHint: string;
  level: 'open' | 'first_pos';
}

// Written bass clef (bass guitar sounds 1 octave lower than written — international convention)
const BASS_CLEF_NOTES: ClefNote[] = [
  { id: 'E1', labelFr: 'Mi', letter: 'E', writtenOctave: 2, midi: 28, staffStep: -2, fretHint: 'Corde Mi à vide (0)', level: 'open' },
  { id: 'F1', labelFr: 'Fa', letter: 'F', writtenOctave: 2, midi: 29, staffStep: -1, fretHint: 'Corde Mi, case 1', level: 'first_pos' },
  { id: 'G1', labelFr: 'Sol', letter: 'G', writtenOctave: 2, midi: 31, staffStep: 0, fretHint: 'Corde Mi, case 3 (1re ligne)', level: 'first_pos' },
  { id: 'A1', labelFr: 'La', letter: 'A', writtenOctave: 2, midi: 33, staffStep: 1, fretHint: 'Corde La à vide (0) (1er interligne)', level: 'open' },
  { id: 'B1', labelFr: 'Si', letter: 'B', writtenOctave: 2, midi: 35, staffStep: 2, fretHint: 'Corde La, case 2 (2e ligne)', level: 'first_pos' },
  { id: 'C2', labelFr: 'Do', letter: 'C', writtenOctave: 3, midi: 36, staffStep: 3, fretHint: 'Corde La, case 3 (2e interligne)', level: 'first_pos' },
  { id: 'D2', labelFr: 'Ré', letter: 'D', writtenOctave: 3, midi: 38, staffStep: 4, fretHint: 'Corde Ré à vide (0) (3e ligne centrale)', level: 'open' },
  { id: 'E2', labelFr: 'Mi', letter: 'E', writtenOctave: 3, midi: 40, staffStep: 5, fretHint: 'Corde Ré, case 2 (3e interligne)', level: 'first_pos' },
  { id: 'F2', labelFr: 'Fa', letter: 'F', writtenOctave: 3, midi: 41, staffStep: 6, fretHint: 'Corde Ré, case 3 (4e ligne — entre les 2 points)', level: 'first_pos' },
  { id: 'G2', labelFr: 'Sol', letter: 'G', writtenOctave: 3, midi: 43, staffStep: 7, fretHint: 'Corde Sol à vide (0) (4e interligne)', level: 'open' },
];

const UNIQUE_NOTE_CHOICES = [
  { labelFr: 'Do', letter: 'C' },
  { labelFr: 'Ré', letter: 'D' },
  { labelFr: 'Mi', letter: 'E' },
  { labelFr: 'Fa', letter: 'F' },
  { labelFr: 'Sol', letter: 'G' },
  { labelFr: 'La', letter: 'A' },
  { labelFr: 'Si', letter: 'B' },
];

const STATS_KEY = 'basscours_ear_sight_stats_v1';

interface LabStats {
  earCorrect: number;
  earTotal: number;
  clefCorrect: number;
  clefTotal: number;
}

function loadStats(): LabStats {
  if (typeof localStorage === 'undefined') {
    return { earCorrect: 0, earTotal: 0, clefCorrect: 0, clefTotal: 0 };
  }
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { earCorrect: 0, earTotal: 0, clefCorrect: 0, clefTotal: 0 };
    const p = JSON.parse(raw) as Partial<LabStats>;
    return {
      earCorrect: Number(p.earCorrect) || 0,
      earTotal: Number(p.earTotal) || 0,
      clefCorrect: Number(p.clefCorrect) || 0,
      clefTotal: Number(p.clefTotal) || 0,
    };
  } catch {
    return { earCorrect: 0, earTotal: 0, clefCorrect: 0, clefTotal: 0 };
  }
}

function saveStats(stats: LabStats): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore quota errors
  }
}

const ROOT_MIDIS = [28, 31, 33, 36]; // E1, G1, A1, C2

function BassClefStaffSvg({ note, showGuide }: { note: ClefNote; showGuide: boolean }) {
  // Bottom line (step 0) y = 96; each diatonic step = 7px (line spacing = 14px)
  const stepToY = (step: number) => 96 - step * 7;
  const lines = [0, 2, 4, 6, 8]; // 5 staff lines (G2, B2, D3, F3, A3 written)
  const noteY = stepToY(note.staffStep);
  const noteX = 165;

  return (
    <svg
      viewBox="0 0 280 130"
      className="h-32 w-full max-w-[300px] rounded-lg border border-[#2b253d] bg-[#0b0912]"
      role="img"
      aria-label={`Portée en clé de fa affichant une note à identifier`}
    >
      {/* 5 staff lines */}
      {lines.map((st) => (
        <line
          key={st}
          x1="18"
          y1={stepToY(st)}
          x2="262"
          y2={stepToY(st)}
          stroke={showGuide && st === 6 ? '#c9a7eb' : '#4a4166'}
          strokeWidth={showGuide && st === 6 ? 1.8 : 1.1}
        />
      ))}

      {/* Bass clef glyph (Unicode F-clef centered precisely on 4th line y = 54) */}
      <text
        x="28"
        y="76"
        fill="#d7b8f7"
        fontSize="60"
        fontFamily="'Bravura', 'Times New Roman', serif"
      >
        𝄢
      </text>

      {/* Optional F3 line marker (4th line between the two dots) */}
      {showGuide && (
        <text x="220" y={stepToY(6) + 3} fill="#c9a7eb" fontSize="9" fontFamily="monospace">
          Fa (4e)
        </text>
      )}

      {/* Ledger line below staff for E1 (written E2, step -2) */}
      {note.staffStep <= -2 && (
        <line
          x1={noteX - 18}
          y1={stepToY(-2)}
          x2={noteX + 18}
          y2={stepToY(-2)}
          stroke="#e3d1f7"
          strokeWidth="1.4"
        />
      )}

      {/* Note head */}
      <ellipse
        cx={noteX}
        cy={noteY}
        rx="9.5"
        ry="6.6"
        transform={`rotate(-16 ${noteX} ${noteY})`}
        fill="#e3c28d"
        stroke="#fff7e6"
        strokeWidth="1"
      />
      {/* Stem (up if below middle line, down if on/above middle line) */}
      {note.staffStep < 4 ? (
        <line x1={noteX + 8.5} y1={noteY} x2={noteX + 8.5} y2={noteY - 40} stroke="#e3c28d" strokeWidth="1.8" />
      ) : (
        <line x1={noteX - 8.5} y1={noteY} x2={noteX - 8.5} y2={noteY + 40} stroke="#e3c28d" strokeWidth="1.8" />
      )}
    </svg>
  );
}

export function EarAndSightLab() {
  const [mode, setMode] = useState<'ear' | 'clef'>('ear');
  const [intervalLevel, setIntervalLevel] = useState<'base' | 'full'>('base');
  const [playStyle, setPlayStyle] = useState<'melodic' | 'harmonic'>('melodic');
  const [clefPool, setClefPool] = useState<'open' | 'first_pos'>('first_pos');
  const [showClefGuide, setShowClefGuide] = useState(true);
  const [stats, setStats] = useState<LabStats>(() => loadStats());

  const activeIntervals = useMemo(
    () =>
      intervalLevel === 'base'
        ? INTERVAL_OPTIONS.filter((i) => i.level === 'base')
        : INTERVAL_OPTIONS,
    [intervalLevel]
  );

  const activeClefNotes = useMemo(
    () =>
      clefPool === 'open'
        ? BASS_CLEF_NOTES.filter((n) => n.level === 'open')
        : BASS_CLEF_NOTES,
    [clefPool]
  );

  const [currentEar, setCurrentEar] = useState<{ rootMidi: number; interval: IntervalOption }>(() => ({
    rootMidi: 31,
    interval: INTERVAL_OPTIONS.find((i) => i.id === 'P5')!,
  }));
  const [earAnswerId, setEarAnswerId] = useState<string | null>(null);

  const [currentNote, setCurrentNote] = useState<ClefNote>(
    () => BASS_CLEF_NOTES.find((n) => n.id === 'F2')!
  );
  const [clefAnswerLetter, setClefAnswerLetter] = useState<string | null>(null);

  useEffect(() => {
    saveStats(stats);
  }, [stats]);

  const playInterval = useCallback(
    (rootMidi: number, semitones: number, style: 'melodic' | 'harmonic') => {
      playBassReferenceMidi(rootMidi, 0.85, 0.55);
      const delayMs = style === 'melodic' ? 480 : 0;
      window.setTimeout(() => {
        playBassReferenceMidi(rootMidi + semitones, 0.85, 0.65);
      }, delayMs);
    },
    []
  );

  const pickNextEar = useCallback(
    (autoPlay = true) => {
      const pool = activeIntervals;
      const rootMidi = ROOT_MIDIS[Math.floor(Math.random() * ROOT_MIDIS.length)];
      const interval = pool[Math.floor(Math.random() * pool.length)];
      setCurrentEar({ rootMidi, interval });
      setEarAnswerId(null);
      if (autoPlay) playInterval(rootMidi, interval.semitones, playStyle);
    },
    [activeIntervals, playInterval, playStyle]
  );

  const pickNextClef = useCallback(
    (autoPlay = false) => {
      const pool = activeClefNotes;
      let next = pool[Math.floor(Math.random() * pool.length)];
      if (pool.length > 1 && next.id === currentNote.id) {
        next = pool[(pool.indexOf(next) + 1) % pool.length];
      }
      setCurrentNote(next);
      setClefAnswerLetter(null);
      if (autoPlay) playBassReferenceMidi(next.midi, 0.85, 0.55);
    },
    [activeClefNotes, currentNote.id]
  );

  const handleEarGuess = (opt: IntervalOption) => {
    if (earAnswerId) return;
    setEarAnswerId(opt.id);
    const ok = opt.id === currentEar.interval.id;
    setStats((prev) => ({
      ...prev,
      earCorrect: prev.earCorrect + (ok ? 1 : 0),
      earTotal: prev.earTotal + 1,
    }));
  };

  const handleClefGuess = (letter: string) => {
    if (clefAnswerLetter) return;
    setClefAnswerLetter(letter);
    playBassReferenceMidi(currentNote.midi, 0.85, 0.55);
    const ok = letter === currentNote.letter;
    setStats((prev) => ({
      ...prev,
      clefCorrect: prev.clefCorrect + (ok ? 1 : 0),
      clefTotal: prev.clefTotal + 1,
    }));
  };

  const earPct = stats.earTotal > 0 ? Math.round((stats.earCorrect / stats.earTotal) * 100) : null;
  const clefPct = stats.clefTotal > 0 ? Math.round((stats.clefCorrect / stats.clefTotal) * 100) : null;

  return (
    <section className="rounded-xl border border-[#3a2f59] bg-[#120e1c] p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-[#c9a7eb]">
            <Ear className="h-3.5 w-3.5" />
            Atelier interactif · Oreille &amp; Clé de fa (sans tablature)
          </div>
          <h3 className="mt-0.5 font-['Outfit'] text-base font-bold text-white">
            Entraînement actif d’oreille et lecture directe en clé de fa
          </h3>
          <p className="mt-0.5 text-xs text-[#a39bb8]">
            Justifié par la pédagogie musicale (StudyBass / Hal Leonard) : reconnaître les intervalles à l’oreille et lire la clé de fa libère progressivement de la dépendance à la tablature.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#2b253d] bg-[#0d0b12] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setMode('ear')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'ear' ? 'bg-[#663399] text-white' : 'text-[#a39bb8] hover:text-white'
            }`}
          >
            <Ear className="h-3.5 w-3.5" />
            Intervalles ({earPct !== null ? `${earPct}%` : '—'})
          </button>
          <button
            type="button"
            onClick={() => setMode('clef')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'clef' ? 'bg-[#663399] text-white' : 'text-[#a39bb8] hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Clé de fa ({clefPct !== null ? `${clefPct}%` : '—'})
          </button>
        </div>
      </div>

      {mode === 'ear' && (
        <div className="space-y-3 rounded-xl border border-[#2b253d] bg-[#0d0b12]/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  playInterval(currentEar.rootMidi, currentEar.interval.semitones, playStyle)
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#663399] px-3 py-1.5 font-semibold text-white hover:bg-[#7b42b5]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Écouter l’intervalle
              </button>
              <button
                type="button"
                onClick={() => pickNextEar(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3a3154] bg-[#161320] px-3 py-1.5 text-[#e3d1f7] hover:border-[#8a4fd1] hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Nouveau
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#a39bb8]">
              <select
                value={intervalLevel}
                onChange={(e) => setIntervalLevel(e.target.value as 'base' | 'full')}
                className="rounded border border-[#2b253d] bg-[#161320] px-2 py-1 text-white"
              >
                <option value="base">Essentiels (6 intervalles)</option>
                <option value="full">Complets (9 intervalles)</option>
              </select>
              <select
                value={playStyle}
                onChange={(e) => setPlayStyle(e.target.value as 'melodic' | 'harmonic')}
                className="rounded border border-[#2b253d] bg-[#161320] px-2 py-1 text-white"
              >
                <option value="melodic">Successif (mélodique)</option>
                <option value="harmonic">Simultané (harmonique)</option>
              </select>
              <button
                type="button"
                onClick={() => setStats((prev) => ({ ...prev, earCorrect: 0, earTotal: 0 }))}
                title="Réinitialiser le score d’oreille"
                className="rounded border border-[#2b253d] bg-[#161320] p-1 text-[#8f86a8] hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {activeIntervals.map((opt) => {
              const chosen = earAnswerId === opt.id;
              const isCorrect = opt.id === currentEar.interval.id;
              let cls =
                'border-[#2b253d] bg-[#161320] text-[#d6cfe6] hover:border-[#8a4fd1] hover:text-white';
              if (earAnswerId) {
                if (isCorrect) cls = 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200';
                else if (chosen) cls = 'border-rose-500/60 bg-rose-500/20 text-rose-200';
                else cls = 'border-[#241e33] bg-[#0f0c18] text-[#6d6582]';
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleEarGuess(opt)}
                  className={`rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors ${cls}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {earAnswerId && (
            <div className="rounded-lg border border-[#3a3154] bg-[#161320] p-3 text-xs text-[#d6cfe6] space-y-1">
              <div className="font-semibold text-white">
                {earAnswerId === currentEar.interval.id ? 'Exact ! ' : 'Réponse attendue : '}
                <span className="text-[#e3c28d]">{currentEar.interval.label}</span>
              </div>
              <div className="text-[11px] text-[#b8b0cc]">
                <strong>Repère manche :</strong> {currentEar.interval.shapeTip}
              </div>
              <div className="text-[11px] text-[#a39bb8]">
                <strong>Usage musical :</strong> {currentEar.interval.useTip}
              </div>
            </div>
          )}

          <div className="text-[11px] text-[#8f86a8]">
            Score : <span className="font-mono text-white">{stats.earCorrect}</span> /{' '}
            <span className="font-mono text-white">{stats.earTotal}</span>
            {earPct !== null ? ` (${earPct}%)` : ''} · Astuce : chante toujours la 1re puis la 2e note avant de cliquer.
          </div>
        </div>
      )}

      {mode === 'clef' && (
        <div className="space-y-3 rounded-xl border border-[#2b253d] bg-[#0d0b12]/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#a39bb8]">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={clefPool}
                onChange={(e) => setClefPool(e.target.value as 'open' | 'first_pos')}
                className="rounded border border-[#2b253d] bg-[#161320] px-2 py-1 text-white"
              >
                <option value="open">Cordes à vide (Mi, La, Ré, Sol)</option>
                <option value="first_pos">1re position complète (cases 0–3)</option>
              </select>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[#c6bed8]">
                <input
                  type="checkbox"
                  checked={showClefGuide}
                  onChange={(e) => setShowClefGuide(e.target.checked)}
                  className="accent-[#663399]"
                />
                Repère ligne Fa (4e)
              </label>
            </div>
            <button
              type="button"
              onClick={() => setStats((prev) => ({ ...prev, clefCorrect: 0, clefTotal: 0 }))}
              title="Réinitialiser le score de lecture"
              className="rounded border border-[#2b253d] bg-[#161320] p-1 text-[#8f86a8] hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-3 md:flex-row md:items-start">
            <BassClefStaffSvg note={currentNote} showGuide={showClefGuide} />

            <div className="flex-1 space-y-2.5 w-full">
              <div className="text-[11px] text-[#a39bb8]">
                Convention basse : les notes sont écrites <strong>une octave au-dessus</strong> du son réel. La ligne entre les deux points de la clé de fa est toujours un <strong className="text-[#e3d1f7]">Fa</strong>.
              </div>
              <div className="flex flex-wrap gap-1.5">
                {UNIQUE_NOTE_CHOICES.map((choice) => {
                  const chosen = clefAnswerLetter === choice.letter;
                  const isCorrect = choice.letter === currentNote.letter;
                  let cls =
                    'border-[#2b253d] bg-[#161320] text-[#d6cfe6] hover:border-[#8a4fd1] hover:text-white';
                  if (clefAnswerLetter) {
                    if (isCorrect) cls = 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200';
                    else if (chosen) cls = 'border-rose-500/60 bg-rose-500/20 text-rose-200';
                    else cls = 'border-[#241e33] bg-[#0f0c18] text-[#6d6582]';
                  }
                  return (
                    <button
                      key={choice.letter}
                      type="button"
                      onClick={() => handleClefGuess(choice.letter)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${cls}`}
                    >
                      {choice.labelFr} ({choice.letter})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => playBassReferenceMidi(currentNote.midi, 0.85, 0.55)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#3a3154] bg-[#161320] px-2.5 py-1 text-[11px] text-[#e3d1f7] hover:text-white"
                >
                  <Play className="h-3 w-3" />
                  Entendre la note
                </button>
                <button
                  type="button"
                  onClick={() => pickNextClef(false)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#663399] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#7b42b5]"
                >
                  <RefreshCw className="h-3 w-3" />
                  Note suivante
                </button>
              </div>

              {clefAnswerLetter && (
                <div className="rounded-lg border border-[#3a3154] bg-[#161320] p-2.5 text-[11px] text-[#d6cfe6]">
                  <strong className={clefAnswerLetter === currentNote.letter ? 'text-emerald-300' : 'text-amber-200'}>
                    {clefAnswerLetter === currentNote.letter ? 'Bien lu ! ' : 'À retenir : '}
                    {currentNote.labelFr} ({currentNote.letter})
                  </strong>{' '}
                  — {currentNote.fretHint}
                </div>
              )}

              <div className="text-[11px] text-[#8f86a8]">
                Score : <span className="font-mono text-white">{stats.clefCorrect}</span> /{' '}
                <span className="font-mono text-white">{stats.clefTotal}</span>
                {clefPct !== null ? ` (${clefPct}%)` : ''}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
