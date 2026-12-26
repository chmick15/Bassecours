import { ArrowLeft, ArrowRight, ExternalLink, Play, Plus, Square, Trash2, Undo2, Volume2 } from 'lucide-react';
import { RhythmGlyph } from '../../components/RhythmGlyph';
import { useEffect, useMemo, useRef, useState } from 'react';
import type * as alphaTab from '@coderline/alphatab';
import { playBassReferenceMidi } from '../../lib/bassTonePlayer';
import {
  DEFAULT_METRONOME_CONFIG,
  MetronomePattern,
  playMetronomeClick,
} from '../../lib/customMetronome';
import { OPEN_STRING_OPTIONS, OpenStringNum } from './alphaTexPedagogy';
import type { ActiveCourseExerciseContext } from './courseModel';
import { VERIFIED_RHYTHM_SOURCES } from './verifiedSources';

type RhythmTimeSig = '4/4' | '3/4' | '6/8' | '12/8';

type RhythmDenom = 1 | 2 | 4 | 8 | 16;

interface RhythmToken {
  id: string;
  kind: 'note' | 'rest';
  denom: RhythmDenom;
  dotted?: boolean;
  tuplet3?: boolean;
  ghost?: boolean;
  accent?: boolean;
  tie?: boolean;
  /** alphaTex string number: 4=E, 3=A, 2=D, 1=G */
  stringNum?: OpenStringNum;
  fret?: number;
}

interface RhythmBarData {
  id: string;
  tokens: RhythmToken[];
}

interface SavedCustomRhythm {
  id: string;
  name: string;
  timeSig: RhythmTimeSig;
  bpm: number;
  stringNum: OpenStringNum;
  keepPitches: boolean;
  bars: RhythmBarData[];
  createdAt: number;
}

interface RhythmElementDef {
  id: string;
  label: string;
  beats: number;
  kind: 'note' | 'rest';
  denom: RhythmDenom;
  dotted?: boolean;
  tuplet3Count?: number;
  sourceNote: string;
}

const CUSTOM_RHYTHMS_KEY = 'basscours.customRhythms.v1';

// Standard 4-string bass open string MIDI pitches (E1, A1, D2, G2)
const OPEN_STRING_MIDI: Record<OpenStringNum, number> = {
  4: 28,
  3: 33,
  2: 38,
  1: 43,
};

const TIME_SIG_META: Record<
  RhythmTimeSig,
  { num: number; den: number; capacityQuarter: number; clickCount: number; clickStepQuarter: number; hint: string }
> = {
  '4/4': {
    num: 4,
    den: 4,
    capacityQuarter: 4,
    clickCount: 4,
    clickStepQuarter: 1,
    hint: 'Compte : 1 e et a · 2 e et a · 3 e et a · 4 e et a',
  },
  '3/4': {
    num: 3,
    den: 4,
    capacityQuarter: 3,
    clickCount: 3,
    clickStepQuarter: 1,
    hint: 'Compte : 1 et · 2 et · 3 et',
  },
  '6/8': {
    num: 6,
    den: 8,
    capacityQuarter: 3,
    clickCount: 2,
    clickStepQuarter: 1.5,
    hint: 'Deux temps divisés en trois : 1-2-3 · 4-5-6',
  },
  '12/8': {
    num: 12,
    den: 8,
    capacityQuarter: 6,
    clickCount: 4,
    clickStepQuarter: 1.5,
    hint: 'Quatre temps divisés en trois : 1-o-let · 2-o-let · 3-o-let · 4-o-let',
  },
};

const RHYTHM_PALETTE: RhythmElementDef[] = [
  { id: 'n-1', label: 'Ronde', beats: 4, kind: 'note', denom: 1, sourceNote: '4 temps' },
  { id: 'n-2d', label: 'Blanche pointée', beats: 3, kind: 'note', denom: 2, dotted: true, sourceNote: '3 temps' },
  { id: 'n-2', label: 'Blanche', beats: 2, kind: 'note', denom: 2, sourceNote: '2 temps' },
  { id: 'n-4d', label: 'Noire pointée', beats: 1.5, kind: 'note', denom: 4, dotted: true, sourceNote: '1½ temps' },
  { id: 'n-4', label: 'Noire', beats: 1, kind: 'note', denom: 4, sourceNote: '1 temps' },
  { id: 'n-8d', label: 'Croche pointée', beats: 0.75, kind: 'note', denom: 8, dotted: true, sourceNote: '¾ de temps' },
  { id: 'n-8', label: 'Croche', beats: 0.5, kind: 'note', denom: 8, sourceNote: '½ temps' },
  { id: 'n-16', label: 'Double croche', beats: 0.25, kind: 'note', denom: 16, sourceNote: '¼ de temps' },
  {
    id: 'n-8tu3',
    label: 'Triolet',
   
    beats: 1,
    kind: 'note',
    denom: 8,
    tuplet3Count: 3,
    sourceNote: '3 notes en 1 temps',
  },
  { id: 'r-4', label: 'Soupir', beats: 1, kind: 'rest', denom: 4, sourceNote: '1 temps' },
  { id: 'r-8', label: 'Demi-soupir', beats: 0.5, kind: 'rest', denom: 8, sourceNote: '½ temps' },
  { id: 'r-16', label: 'Quart de soupir', beats: 0.25, kind: 'rest', denom: 16, sourceNote: '¼ de temps' },
];

let uidCounter = 1;
function nextId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

function tokenQuarterDuration(tok: RhythmToken): number {
  const base = 4 / tok.denom;
  const dotted = tok.dotted ? 1.5 : 1;
  const tup = tok.tuplet3 ? 2 / 3 : 1;
  return base * dotted * tup;
}

function decomposeQuarterRest(remaining: number): RhythmToken[] {
  const eps = 0.02;
  let left = remaining;
  const rests: RhythmToken[] = [];
  const options: Array<{ q: number; denom: RhythmDenom; dotted?: boolean }> = [
    { q: 4, denom: 1 },
    { q: 3, denom: 2, dotted: true },
    { q: 2, denom: 2 },
    { q: 1.5, denom: 4, dotted: true },
    { q: 1, denom: 4 },
    { q: 0.75, denom: 8, dotted: true },
    { q: 0.5, denom: 8 },
    { q: 0.25, denom: 16 },
  ];
  let guard = 0;
  while (left > eps && guard < 16) {
    guard += 1;
    const pick = options.find((o) => o.q <= left + eps) ?? options[options.length - 1];
    rests.push({
      id: nextId('pad'),
      kind: 'rest',
      denom: pick.denom,
      dotted: pick.dotted,
    });
    left -= pick.q;
  }
  return rests;
}

/**
 * Compiles composer rhythm bars into strict, valid alphaTex syntax playable
 * in alphaTab with full notation, TAB rhythm stems, dots, ties, triplets and rests.
 */
function buildComposerAlphaTex(
  bars: RhythmBarData[],
  timeSig: RhythmTimeSig,
  bpm: number,
  title: string,
  defaultStringNum: OpenStringNum = 4,
  keepPitches = false
): string {
  const meta = TIME_SIG_META[timeSig];
  const safeTitle = title.replace(/["\\]/g, "'").slice(0, 64);
  const safeBpm = Math.max(40, Math.min(200, Math.round(bpm)));

  const texBars = bars.map((bar) => {
    const used = bar.tokens.reduce((sum, t) => sum + tokenQuarterDuration(t), 0);
    const pad = meta.capacityQuarter - used;
    const effective =
      pad > 0.05 ? [...bar.tokens, ...decomposeQuarterRest(pad)] : bar.tokens;

    if (effective.length === 0) {
      return 'r.1';
    }

    const parts = effective.map((tok) => {
      const props: string[] = [];
      if (tok.dotted) props.push('d');
      if (tok.tuplet3) props.push('tu 3');
      if (tok.kind === 'note' && tok.accent && !tok.tie) {
        props.push('dy f');
      }
      const propStr = props.length > 0 ? `{${props.join(' ')}}` : '';
      if (tok.kind === 'rest') {
        return `r.${tok.denom}${propStr}`;
      }
      const targetString = keepPitches && tok.stringNum ? tok.stringNum : defaultStringNum;
      const targetFret = keepPitches && typeof tok.fret === 'number' ? Math.max(0, tok.fret) : 0;
      if (tok.tie) {
        return `-.${targetString}.${tok.denom}${propStr}`;
      }
      if (tok.ghost) {
        return `x.${targetString}.${tok.denom}${propStr}`;
      }
      return `${targetFret}.${targetString}.${tok.denom}${propStr}`;
    });

    return parts.join(' ');
  });

  return [
    `\\title "${safeTitle}"`,
    `\\tempo ${safeBpm}`,
    `\\instrument 33`,
    `\\tuning G2 D2 A1 E1`,
    `\\ts (${meta.num} ${meta.den})`,
    '.',
    texBars.join(' | '),
  ].join('\n');
}

function inferTimeSigFromMasterBar(mb: alphaTab.model.MasterBar | undefined): RhythmTimeSig {
  const num = Number(mb?.timeSignatureNumerator ?? 4) || 4;
  const den = Number(mb?.timeSignatureDenominator ?? 4) || 4;
  if (num === 3 && den === 4) return '3/4';
  if (num === 6 && den === 8) return '6/8';
  if (num === 12 && den === 8) return '12/8';
  return '4/4';
}

/**
 * Extracts 1 to 4 bars from any loaded alphaTab Score (bass track) into editable
 * RhythmComposer tokens, preserving rests, dots, triplets, ghost notes, ties and pitches.
 */
export function extractRhythmBarsFromScore(
  score: alphaTab.model.Score | null,
  focusTrackIndex: number,
  startBar1Based: number,
  endBar1Based: number
): { bars: RhythmBarData[]; timeSig: RhythmTimeSig; bpm: number; label: string } | null {
  if (!score?.tracks?.length) return null;
  const track = score.tracks[focusTrackIndex] ?? score.tracks[0];
  const srcBars = track?.staves?.[0]?.bars ?? [];
  if (srcBars.length === 0) return null;

  const startIdx = Math.max(0, Math.min(srcBars.length - 1, Math.floor(startBar1Based - 1)));
  const maxEnd = Math.min(srcBars.length - 1, startIdx + 3);
  const endIdx = Math.max(startIdx, Math.min(maxEnd, Math.floor(endBar1Based - 1)));
  const timeSig = inferTimeSigFromMasterBar(score.masterBars?.[startIdx]);
  const validDenoms = new Set<number>([1, 2, 4, 8, 16]);

  const bars: RhythmBarData[] = [];
  for (let bi = startIdx; bi <= endIdx; bi++) {
    const srcBar = srcBars[bi];
    const beats = (srcBar?.voices?.[0]?.beats ?? []).filter((b) => !b?.isEmpty);
    const tokens: RhythmToken[] = [];
    for (const beat of beats) {
      const rawDenom = Number(beat.duration ?? 4);
      const denom = (validDenoms.has(rawDenom) ? rawDenom : 4) as RhythmDenom;
      const dotted = (beat.dots ?? 0) > 0;
      const tuplet3 = beat.tupletNumerator === 3;
      if (beat.isRest) {
        tokens.push({ id: nextId('imp'), kind: 'rest', denom, dotted, tuplet3 });
        continue;
      }
      const primaryNote = beat.notes?.[0];
      const rawString = Number(primaryNote?.string ?? 4);
      const stringNum = ([1, 2, 3, 4].includes(rawString) ? rawString : 4) as OpenStringNum;
      const fret = typeof primaryNote?.fret === 'number' && primaryNote.fret >= 0 ? primaryNote.fret : 0;
      const isGhost = Boolean(primaryNote?.isDead);
      const isTie = Boolean(primaryNote?.isTieDestination);
      tokens.push({
        id: nextId('imp'),
        kind: 'note',
        denom,
        dotted,
        tuplet3,
        ghost: isGhost,
        tie: isTie,
        stringNum,
        fret,
      });
    }
    bars.push({ id: nextId('bar'), tokens });
  }

  const label =
    startIdx === endIdx
      ? `${score.title || 'Morceau'} (m.${startIdx + 1})`
      : `${score.title || 'Morceau'} (m.${startIdx + 1}–${endIdx + 1})`;
  return {
    bars,
    timeSig,
    bpm: Math.max(40, Math.min(180, Math.round(score.tempo || 88))),
    label,
  };
}

interface RhythmPreset {
  id: string;
  label: string;
  timeSig: RhythmTimeSig;
  bpm: number;
  source: string;
  description: string;
  buildBars: () => RhythmBarData[];
}

const makeTok = (
  kind: 'note' | 'rest',
  denom: RhythmDenom,
  extra?: Partial<RhythmToken>
): RhythmToken => ({
  id: nextId('p'),
  kind,
  denom,
  ...extra,
});

const RHYTHM_COMPOSER_PRESETS: RhythmPreset[] = [
  {
    id: 'quarters-rests',
    label: 'Noires et silences',
    timeSig: '4/4',
    bpm: 76,
    source: 'musictheory.net',
    description: 'Des noires et des soupirs : coupe chaque note net.',
    buildBars: () => [
      {
        id: nextId('bar'),
        tokens: [makeTok('note', 4), makeTok('note', 4), makeTok('rest', 4), makeTok('note', 4)],
      },
      {
        id: nextId('bar'),
        tokens: [makeTok('note', 4), makeTok('rest', 4), makeTok('note', 4), makeTok('note', 4)],
      },
    ],
  },
  {
    id: 'rock-eighths',
    label: 'Croches rock',
    timeSig: '4/4',
    bpm: 88,
    source: 'Figure courante, écrite pour Bass Cours',
    description: 'Huit croches égales : 1 et 2 et 3 et 4 et. Alterne index et majeur.',
    buildBars: () => [
      {
        id: nextId('bar'),
        tokens: Array.from({ length: 8 }, (_, idx) =>
          makeTok('note', 8, { accent: idx % 2 === 0 })
        ),
      },
    ],
  },
  {
    id: 'motown-dotted',
    label: 'Noire pointée, croche',
    timeSig: '4/4',
    bpm: 92,
    source: 'Figure courante, écrite pour Bass Cours',
    description: 'Une note longue, puis une courte sur le « et » : très courant en soul et en pop.',
    buildBars: () => [
      {
        id: nextId('bar'),
        tokens: [
          makeTok('note', 4, { dotted: true, accent: true }),
          makeTok('note', 8),
          makeTok('note', 4, { dotted: true, accent: true }),
          makeTok('note', 8),
        ],
      },
    ],
  },
  {
    id: 'funk-syncopation',
    label: 'Funk et notes fantômes',
    timeSig: '4/4',
    bpm: 84,
    source: 'Figure courante, écrite pour Bass Cours',
    description: 'Des accents, des doubles croches et des notes fantômes.',
    buildBars: () => [
      {
        id: nextId('bar'),
        tokens: [
          makeTok('note', 8, { accent: true }),
          makeTok('rest', 8),
          makeTok('note', 16, { ghost: true }),
          makeTok('note', 16, { ghost: true }),
          makeTok('note', 8),
          makeTok('rest', 8),
          makeTok('note', 8, { accent: true }),
          makeTok('note', 8),
          makeTok('note', 8),
        ],
      },
    ],
  },
  {
    id: 'shuffle-12-8',
    label: 'Shuffle en 12/8',
    timeSig: '12/8',
    bpm: 96,
    source: 'Open Music Theory (Compound Meter)',
    description: 'Long, court, sur chaque temps.',
    buildBars: () => [
      {
        id: nextId('bar'),
        tokens: [
          makeTok('note', 4, { accent: true }),
          makeTok('note', 8),
          makeTok('note', 4),
          makeTok('note', 8),
          makeTok('note', 4, { accent: true }),
          makeTok('note', 8),
          makeTok('note', 4),
          makeTok('note', 8),
        ],
      },
    ],
  },
];

function loadSavedCustomRhythms(): SavedCustomRhythm[] {
  try {
    const raw = localStorage.getItem(CUSTOM_RHYTHMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCustomRhythmsToStorage(list: SavedCustomRhythm[]): void {
  try {
    localStorage.setItem(CUSTOM_RHYTHMS_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
}

export interface RhythmComposerLabProps {
  onLaunchExercise: (ctx: ActiveCourseExerciseContext, initialBpm?: number) => void;
  currentSongTitle?: string;
  currentSongTotalBars?: number;
  onExtractCurrentSongBars?: (
    startBar1Based: number,
    endBar1Based: number
  ) => { bars: RhythmBarData[]; timeSig: RhythmTimeSig; bpm: number; label: string } | null;
}

export function RhythmComposerLab({
  onLaunchExercise,
  currentSongTitle,
  currentSongTotalBars = 0,
  onExtractCurrentSongBars,
}: RhythmComposerLabProps) {
  const [title, setTitle] = useState('Mon rythme');
  const [timeSig, setTimeSig] = useState<RhythmTimeSig>('4/4');
  const [bpm, setBpm] = useState(84);
  const [stringNum, setStringNum] = useState<OpenStringNum>(4);
  const [keepPitches, setKeepPitches] = useState(false);
  const [metronomePattern, setMetronomePattern] = useState<MetronomePattern>('all');
  const [bars, setBars] = useState<RhythmBarData[]>(() => RHYTHM_COMPOSER_PRESETS[2].buildBars());
  const [activeBarIdx, setActiveBarIdx] = useState(0);
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [history, setHistory] = useState<RhythmBarData[][]>([]);
  const [savedRhythms, setSavedRhythms] = useState<SavedCustomRhythm[]>(() =>
    loadSavedCustomRhythms()
  );
  const [extractStart, setExtractStart] = useState(1);
  const [extractEnd, setExtractEnd] = useState(Math.min(2, Math.max(1, currentSongTotalBars || 2)));
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Live Web Audio loop preview state
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [playingTokenKey, setPlayingTokenKey] = useState<string | null>(null);
  const previewTimersRef = useRef<number[]>([]);
  const previewLoopRef = useRef<number | null>(null);

  const meta = TIME_SIG_META[timeSig];
  const safeActiveBarIdx = Math.min(activeBarIdx, Math.max(0, bars.length - 1));
  const activeBar = bars[safeActiveBarIdx];
  const usedInActiveBar = useMemo(
    () => (activeBar ? activeBar.tokens.reduce((sum, t) => sum + tokenQuarterDuration(t), 0) : 0),
    [activeBar]
  );

  const stopPreview = () => {
    for (const id of previewTimersRef.current) {
      window.clearTimeout(id);
    }
    previewTimersRef.current = [];
    if (previewLoopRef.current !== null) {
      window.clearTimeout(previewLoopRef.current);
      previewLoopRef.current = null;
    }
    setIsPreviewPlaying(false);
    setPlayingTokenKey(null);
  };

  useEffect(() => {
    return () => stopPreview();
  }, []);

  useEffect(() => {
    if (currentSongTotalBars > 0) {
      setExtractStart((s) => Math.max(1, Math.min(currentSongTotalBars, s)));
      setExtractEnd((e) => Math.max(1, Math.min(currentSongTotalBars, e)));
    }
  }, [currentSongTotalBars]);

  const mutateBars = (nextBars: RhythmBarData[]) => {
    setHistory((prev) => [...prev.slice(-19), bars]);
    setBars(nextBars);
    setStatusMessage(null);
  };

  const handleAddElement = (def: RhythmElementDef) => {
    const bar = bars[safeActiveBarIdx];
    if (!bar) return;
    const count = def.tuplet3Count ?? 1;
    const incomingBeats = def.beats;
    if (usedInActiveBar + incomingBeats > meta.capacityQuarter + 0.02) {
      setStatusMessage(
        `Il ne reste pas assez de place dans la mesure ${safeActiveBarIdx + 1}. Ajoute une mesure, ou retire une note.`
      );
      return;
    }
    const newTokens: RhythmToken[] = Array.from({ length: count }, () => ({
      id: nextId('tok'),
      kind: def.kind,
      denom: def.denom,
      dotted: def.dotted,
      tuplet3: Boolean(def.tuplet3Count),
      stringNum,
      fret: 0,
    }));
    const next = bars.map((b, i) =>
      i === safeActiveBarIdx ? { ...b, tokens: [...b.tokens, ...newTokens] } : b
    );
    mutateBars(next);
    setSelectedTokenId(newTokens[0].id);
  };

  const selectedToken = useMemo(() => {
    if (!selectedTokenId || !activeBar) return null;
    return activeBar.tokens.find((t) => t.id === selectedTokenId) ?? null;
  }, [activeBar, selectedTokenId]);

  const handleUpdateSelectedToken = (patch: Partial<RhythmToken>) => {
    if (!selectedTokenId) return;
    const next = bars.map((b, i) =>
      i === safeActiveBarIdx
        ? {
            ...b,
            tokens: b.tokens.map((t) => (t.id === selectedTokenId ? { ...t, ...patch } : t)),
          }
        : b
    );
    mutateBars(next);
  };

  const handleDeleteSelected = () => {
    if (!selectedTokenId) return;
    const next = bars.map((b, i) =>
      i === safeActiveBarIdx
        ? { ...b, tokens: b.tokens.filter((t) => t.id !== selectedTokenId) }
        : b
    );
    mutateBars(next);
    setSelectedTokenId(null);
  };

  const handleMoveSelected = (dir: -1 | 1) => {
    if (!selectedTokenId || !activeBar) return;
    const idx = activeBar.tokens.findIndex((t) => t.id === selectedTokenId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= activeBar.tokens.length) return;
    const tokens = [...activeBar.tokens];
    const [item] = tokens.splice(idx, 1);
    tokens.splice(target, 0, item);
    mutateBars(bars.map((b, i) => (i === safeActiveBarIdx ? { ...b, tokens } : b)));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBars(prev);
    setActiveBarIdx((i) => Math.min(i, Math.max(0, prev.length - 1)));
  };

  const handleAddBar = () => {
    if (bars.length >= 4) {
      setStatusMessage('4 mesures au maximum.');
      return;
    }
    const next = [...bars, { id: nextId('bar'), tokens: [] }];
    mutateBars(next);
    setActiveBarIdx(next.length - 1);
    setSelectedTokenId(null);
  };

  const handleDuplicateBar = () => {
    if (bars.length >= 4 || !activeBar) return;
    const copy: RhythmBarData = {
      id: nextId('bar'),
      tokens: activeBar.tokens.map((t) => ({ ...t, id: nextId('dup') })),
    };
    const next = [...bars];
    next.splice(safeActiveBarIdx + 1, 0, copy);
    mutateBars(next);
    setActiveBarIdx(safeActiveBarIdx + 1);
  };

  const handleClearBar = () => {
    mutateBars(bars.map((b, i) => (i === safeActiveBarIdx ? { ...b, tokens: [] } : b)));
    setSelectedTokenId(null);
  };

  const handleRemoveBar = () => {
    if (bars.length <= 1) return;
    const next = bars.filter((_, i) => i !== safeActiveBarIdx);
    mutateBars(next);
    setActiveBarIdx(Math.max(0, safeActiveBarIdx - 1));
    setSelectedTokenId(null);
  };

  const handleSaveCustomRhythm = () => {
    const cleanName = title.trim() || `Rythme ${new Date().toLocaleDateString('fr-FR')}`;
    const entry: SavedCustomRhythm = {
      id: nextId('save'),
      name: cleanName,
      timeSig,
      bpm,
      stringNum,
      keepPitches,
      bars,
      createdAt: Date.now(),
    };
    const next = [entry, ...savedRhythms].slice(0, 20);
    setSavedRhythms(next);
    saveCustomRhythmsToStorage(next);
    setStatusMessage(`« ${cleanName} » est gardé dans tes rythmes.`);
  };

  const handleDeleteSaved = (id: string) => {
    const next = savedRhythms.filter((r) => r.id !== id);
    setSavedRhythms(next);
    saveCustomRhythmsToStorage(next);
  };

  const handleExtractFromSong = () => {
    if (!onExtractCurrentSongBars) return;
    const start = Math.max(1, Math.floor(extractStart));
    const end = Math.max(start, Math.min(start + 3, Math.floor(extractEnd)));
    const extracted = onExtractCurrentSongBars(start, end);
    if (!extracted || extracted.bars.length === 0) {
      setStatusMessage('Ouvre d’abord un morceau dans le lecteur.');
      return;
    }
    stopPreview();
    setHistory((prev) => [...prev.slice(-19), bars]);
    setTimeSig(extracted.timeSig);
    setBpm(extracted.bpm);
    setTitle(extracted.label);
    setBars(extracted.bars);
    setActiveBarIdx(0);
    setSelectedTokenId(null);
    setKeepPitches(true);
    setStatusMessage(
      `Rythme repris de « ${extracted.label} ». Simplifie-le, ou joue-le sur une corde à vide.`
    );
  };

  const startLoopPreview = () => {
    stopPreview();
    setIsPreviewPlaying(true);
    const quarterSec = 60 / Math.max(40, bpm);
    const barQuarter = meta.capacityQuarter;
    const totalCycleMs = Math.round(bars.length * barQuarter * quarterSec * 1000);
    const metroCfg = { ...DEFAULT_METRONOME_CONFIG, pattern: metronomePattern };

    const scheduleOneCycle = () => {
      const timers: number[] = [];

      for (let bi = 0; bi < bars.length; bi++) {
        const barOffsetSec = bi * barQuarter * quarterSec;

        // Metronome clicks matching selected pattern (all / 2&4 / downbeat only)
        for (let ci = 0; ci < meta.clickCount; ci++) {
          const shouldClick =
            metronomePattern === 'all' ||
            (metronomePattern === 'downbeat_only' && ci === 0) ||
            (metronomePattern === 'backbeat_24' && (ci === 1 || ci === 3 || meta.clickCount < 4));
          if (!shouldClick) continue;
          const tSec = barOffsetSec + ci * meta.clickStepQuarter * quarterSec;
          const kind = ci === 0 ? 'downbeat' : 'beat';
          const tid = window.setTimeout(() => {
            playMetronomeClick(metroCfg, kind);
          }, Math.max(0, Math.round(tSec * 1000)));
          timers.push(tid);
        }

        // Notes / ghost notes / visual cursor
        let cursorQuarter = 0;
        for (const tok of bars[bi].tokens) {
          const tokQuarter = tokenQuarterDuration(tok);
          const tMs = Math.max(0, Math.round((barOffsetSec + cursorQuarter * quarterSec) * 1000));
          const durSec = Math.max(0.08, tokQuarter * quarterSec * 0.85);
          const tid = window.setTimeout(() => {
            setPlayingTokenKey(`${bi}:${tok.id}`);
            if (tok.kind === 'note' && !tok.tie) {
              if (tok.ghost) {
                playMetronomeClick(
                  { ...DEFAULT_METRONOME_CONFIG, sound: 'hihat', volume: 0.55 },
                  'subdivision'
                );
              } else {
                const sNum = keepPitches && tok.stringNum ? tok.stringNum : stringNum;
                const fret = keepPitches && typeof tok.fret === 'number' ? tok.fret : 0;
                const midi = OPEN_STRING_MIDI[sNum] + fret;
                playBassReferenceMidi(midi, durSec, tok.accent ? 0.34 : 0.24);
              }
            }
          }, tMs);
          timers.push(tid);
          cursorQuarter += tokQuarter;
        }
      }

      previewTimersRef.current = timers;
      previewLoopRef.current = window.setTimeout(scheduleOneCycle, Math.max(250, totalCycleMs));
    };

    scheduleOneCycle();
  };

  const handleOpenInAlphaTab = () => {
    stopPreview();
    const alphaTex = buildComposerAlphaTex(bars, timeSig, bpm, title, stringNum, keepPitches);
    const ctx: ActiveCourseExerciseContext = {
      weekNum: 0,
      sessionId: 'RYTHME-COMPOSE',
      exerciseName: title.trim() || 'Rythme personnalisé',
      description: `Ton rythme, en ${timeSig}, sur ${bars.length} mesure${bars.length > 1 ? 's' : ''}. Commence à la vitesse la plus lente.`,
      paliers: [Math.max(40, bpm - 16), Math.max(45, bpm - 8), bpm, Math.min(180, bpm + 10)],
      activeBpm: bpm,
      alphaTex,
    };
    onLaunchExercise(ctx, bpm);
  };

  const isExactFull = Math.abs(usedInActiveBar - meta.capacityQuarter) < 0.03;
  const beats = (q: number) => q.toFixed(2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
  const loadPreset = (preset: RhythmPreset) => {
    stopPreview();
    setHistory((prev) => [...prev.slice(-19), bars]);
    setTimeSig(preset.timeSig);
    setBpm(preset.bpm);
    setTitle(preset.label);
    setBars(preset.buildBars());
    setActiveBarIdx(0);
    setSelectedTokenId(null);
    setKeepPitches(false);
    setStatusMessage(preset.description);
  };
  const openSaved = (item: SavedCustomRhythm) => {
    stopPreview();
    setTitle(item.name);
    setTimeSig(item.timeSig);
    setBpm(item.bpm);
    setStringNum(item.stringNum);
    setKeepPitches(item.keepPitches);
    setBars(item.bars);
    setActiveBarIdx(0);
    setSelectedTokenId(null);
  };

  return (
    <div className="space-y-7">
      <section>
        <h2 className="text-section font-bold text-white">Partir d’un modèle</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {RHYTHM_COMPOSER_PRESETS.map((preset) => <button key={preset.id} type="button" className="btn btn-secondary" onClick={() => loadPreset(preset)}>{preset.label}</button>)}
        </div>
        {savedRhythms.length > 0 && (
          <>
            <h3 className="mt-4 text-lead font-semibold text-white">Tes rythmes</h3>
            <ul className="mt-1 divide-y divide-line">
              {savedRhythms.map((item) => (
                <li key={item.id} className="flex items-center gap-2">
                  <button type="button" onClick={() => openSaved(item)} className="min-h-12 min-w-0 flex-1 truncate text-left text-base text-ink hover:text-white">{item.name} <span className="text-sm text-muted">{item.timeSig}, {item.bpm} BPM</span></button>
                  <button type="button" className="btn btn-quiet min-w-11" aria-label={`Supprimer « ${item.name} »`} onClick={() => handleDeleteSaved(item.id)}><Trash2 className="h-5 w-5" /></button>
                </li>
              ))}
            </ul>
          </>
        )}
        {onExtractCurrentSongBars && currentSongTotalBars > 0 && (
          <details className="mt-3">
            <summary className="inline-flex min-h-11 cursor-pointer items-center text-base font-semibold text-accent-ink">Reprendre le rythme de « {currentSongTitle} »</summary>
            <div className="flex flex-wrap items-center gap-2 text-base text-ink">
              <label className="flex items-center gap-2">De la mesure <input type="number" min={1} max={currentSongTotalBars} value={extractStart} onChange={(e) => setExtractStart(Number(e.target.value) || 1)} className="field w-20" /></label>
              <label className="flex items-center gap-2">à la mesure <input type="number" min={extractStart} max={currentSongTotalBars} value={extractEnd} onChange={(e) => setExtractEnd(Number(e.target.value) || extractStart)} className="field w-20" /></label>
              <button type="button" className="btn btn-secondary" onClick={handleExtractFromSong}>Reprendre</button>
            </div>
          </details>
        )}
      </section>

      <section className="card">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Mesures">
          {bars.map((b, bi) => (
            <button key={b.id} type="button" className="btn btn-secondary" aria-pressed={bi === safeActiveBarIdx} onClick={() => { setActiveBarIdx(bi); setSelectedTokenId(null); }}>Mesure {bi + 1}</button>
          ))}
          {bars.length < 4 && <button type="button" className="btn btn-quiet" onClick={handleAddBar}><Plus className="h-5 w-5" /> Ajouter</button>}
          <button type="button" className="btn btn-quiet ml-auto" onClick={handleUndo} disabled={history.length === 0}><Undo2 className="h-5 w-5" /> Annuler</button>
        </div>

        <div className="mt-4 flex min-h-[92px] flex-wrap items-stretch gap-2 rounded-xl bg-bg p-2">
          {activeBar && activeBar.tokens.length > 0 ? activeBar.tokens.map((tok) => {
            const selected = tok.id === selectedTokenId;
            const playing = playingTokenKey === `${safeActiveBarIdx}:${tok.id}`;
            const q = tokenQuarterDuration(tok);
            return (
              <button
                key={tok.id} type="button" aria-pressed={selected}
                aria-label={`${tok.kind === 'rest' ? 'Silence' : tok.ghost ? 'Note fantôme' : 'Note'}, ${beats(q)} temps${tok.accent ? ', accentuée' : ''}${tok.tie ? ', tenue' : ''}`}
                onClick={() => setSelectedTokenId(selected ? null : tok.id)}
                style={{ flexGrow: Math.max(1, Math.round(q * 4)) }}
                className={`flex min-w-12 flex-col items-center justify-center rounded-lg px-1 py-1 ${playing ? 'bg-accent text-white ring-2 ring-accent-ink' : selected ? 'bg-raised text-white ring-2 ring-accent-ink' : tok.kind === 'rest' ? 'bg-surface text-muted' : 'bg-raised text-white'}`}
              >
                <RhythmGlyph kind={tok.kind} denom={tok.denom} dotted={tok.dotted} triplet={tok.tuplet3} muted={tok.ghost} />
                <span className="text-sm text-muted">{tok.accent ? 'fort' : tok.tie ? 'tenue' : tok.kind === 'note' && keepPitches && typeof tok.fret === 'number' ? `case ${tok.fret}` : `${beats(q)} t.`}</span>
              </button>
            );
          }) : <p className="flex w-full items-center justify-center text-base text-muted">Mesure vide. Touche une figure ci-dessous pour l’ajouter.</p>}
        </div>
        <p className={`mt-2 text-base ${isExactFull ? 'text-success' : 'text-muted'}`}>
          {isExactFull ? 'La mesure est pleine.' : `${beats(usedInActiveBar)} temps sur ${meta.capacityQuarter}. Le reste sera du silence.`}
        </p>

        {selectedToken && (
          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Changer la figure choisie">
            {selectedToken.kind === 'note' && (
              <>
                <button type="button" className="btn btn-secondary" aria-pressed={Boolean(selectedToken.accent)} onClick={() => handleUpdateSelectedToken({ accent: !selectedToken.accent })}>Plus fort</button>
                <button type="button" className="btn btn-secondary" aria-pressed={Boolean(selectedToken.ghost)} onClick={() => handleUpdateSelectedToken({ ghost: !selectedToken.ghost })}>Étouffée</button>
                <button type="button" className="btn btn-secondary" aria-pressed={Boolean(selectedToken.tie)} onClick={() => handleUpdateSelectedToken({ tie: !selectedToken.tie })}>Tenir la note d’avant</button>
              </>
            )}
            <button type="button" className="btn btn-secondary" onClick={() => handleUpdateSelectedToken({ kind: selectedToken.kind === 'note' ? 'rest' : 'note' })}>{selectedToken.kind === 'note' ? 'En silence' : 'En note'}</button>
            <button type="button" className="btn btn-quiet min-w-11" aria-label="Déplacer à gauche" onClick={() => handleMoveSelected(-1)}><ArrowLeft className="h-5 w-5" /></button>
            <button type="button" className="btn btn-quiet min-w-11" aria-label="Déplacer à droite" onClick={() => handleMoveSelected(1)}><ArrowRight className="h-5 w-5" /></button>
            <button type="button" className="btn btn-quiet min-w-11" aria-label="Supprimer cette figure" onClick={handleDeleteSelected}><Trash2 className="h-5 w-5" /></button>
          </div>
        )}

        <h2 className="mt-5 text-lead font-semibold text-white">Ajouter une figure</h2>
        {(['note', 'rest'] as const).map((kind) => (
          <div key={kind} className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9" role="group" aria-label={kind === 'note' ? 'Notes' : 'Silences'}>
            {RHYTHM_PALETTE.filter((d) => d.kind === kind).map((def) => (
              <button key={def.id} type="button" onClick={() => handleAddElement(def)} className={`flex min-h-24 flex-col items-center justify-start rounded-xl bg-raised px-1 py-2 text-center hover:bg-line ${kind === 'rest' ? 'text-muted' : 'text-white'}`}>
                <RhythmGlyph kind={def.kind} denom={def.denom} dotted={def.dotted} triplet={Boolean(def.tuplet3Count)} />
                <span className="text-sm leading-tight text-ink">{def.label}</span>
                <span className="text-sm leading-tight text-muted">{def.sourceNote}</span>
              </button>
            ))}
          </div>
        ))}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet -ml-2" onClick={handleDuplicateBar} disabled={bars.length >= 4}>Copier la mesure</button>
          <button type="button" className="btn btn-quiet" onClick={handleClearBar}>Vider la mesure</button>
          {bars.length > 1 && <button type="button" className="btn btn-quiet" onClick={handleRemoveBar}>Supprimer la mesure</button>}
        </div>
      </section>

      {statusMessage && <p role="status" className="rounded-xl bg-raised px-5 py-3 text-base leading-relaxed text-ink">{statusMessage}</p>}

      <section className="grid gap-4 sm:grid-cols-2">
        <label className="block text-base text-muted">Mesure
          <select value={timeSig} onChange={(e) => setTimeSig(e.target.value as RhythmTimeSig)} className="field mt-1 block w-full">
            <option value="4/4">4/4</option><option value="3/4">3/4</option><option value="6/8">6/8</option><option value="12/8">12/8</option>
          </select>
          <span className="mt-1 block text-sm">{meta.hint}</span>
        </label>
        <label className="block text-base text-muted">Vitesse : <strong className="text-white">{bpm} BPM</strong>
          <input type="range" min={40} max={180} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="mt-3 block w-full accent-accent" />
        </label>
        <div role="group" aria-label="Corde à jouer">
          <p className="text-base text-muted">Corde à vide</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {OPEN_STRING_OPTIONS.map((opt) => <button key={opt.stringNum} type="button" className="btn btn-secondary min-w-14 px-3" aria-pressed={!keepPitches && stringNum === opt.stringNum} onClick={() => { setStringNum(opt.stringNum); setKeepPitches(false); }}>{opt.noteFr}</button>)}
          </div>
          {keepPitches && <p className="mt-1 text-sm text-muted">Pour l’instant : les notes du morceau. Touche une corde pour ne garder que le rythme.</p>}
        </div>
        <label className="block text-base text-muted">Le clic tombe sur
          <select value={metronomePattern} onChange={(e) => setMetronomePattern(e.target.value as MetronomePattern)} className="field mt-1 block w-full">
            <option value="all">tous les temps</option><option value="backbeat_24">les temps 2 et 4</option><option value="downbeat_only">le temps 1</option>
          </select>
        </label>
        <label className="block text-base text-muted sm:col-span-2">Nom du rythme
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="field mt-1 block w-full" />
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" onClick={handleOpenInAlphaTab}><Play className="h-5 w-5" /> Jouer avec la tablature</button>
        <button type="button" className="btn btn-secondary" onClick={isPreviewPlaying ? stopPreview : startLoopPreview}>{isPreviewPlaying ? <><Square className="h-5 w-5" /> Arrêter</> : <><Volume2 className="h-5 w-5" /> Écouter en boucle</>}</button>
        <button type="button" className="btn btn-quiet" onClick={handleSaveCustomRhythm}>Garder ce rythme</button>
      </div>

      <details>
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-base font-semibold text-accent-ink">Pour aller plus loin</summary>
        <ul className="divide-y divide-line">
          {VERIFIED_RHYTHM_SOURCES.map((src) => (
            <li key={src.id} className="py-3">
              <a href={src.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-base font-semibold text-accent-ink underline">{src.title} <ExternalLink className="h-4 w-4" /></a>
              <p className="text-base text-muted">{src.focus}</p>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
