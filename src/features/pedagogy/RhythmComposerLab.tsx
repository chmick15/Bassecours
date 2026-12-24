import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Music,
  Play,
  Plus,
  Square,
  Trash2,
  Undo2,
  Volume2,
} from 'lucide-react';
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

export type RhythmTimeSig = '4/4' | '3/4' | '6/8' | '12/8';

export type RhythmDenom = 1 | 2 | 4 | 8 | 16;

export interface RhythmToken {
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

export interface RhythmBarData {
  id: string;
  tokens: RhythmToken[];
}

export interface SavedCustomRhythm {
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
  symbol: string;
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
    hint: 'Simple · 1 e & a 2 e & a 3 e & a 4 e & a',
  },
  '3/4': {
    num: 3,
    den: 4,
    capacityQuarter: 3,
    clickCount: 3,
    clickStepQuarter: 1,
    hint: 'Simple · 1 & 2 & 3 &',
  },
  '6/8': {
    num: 6,
    den: 8,
    capacityQuarter: 3,
    clickCount: 2,
    clickStepQuarter: 1.5,
    hint: 'Composé · 2 temps ternaires (1 & a · 2 & a)',
  },
  '12/8': {
    num: 12,
    den: 8,
    capacityQuarter: 6,
    clickCount: 4,
    clickStepQuarter: 1.5,
    hint: 'Composé / Shuffle · 4 temps ternaires (1 & a · 2 & a · 3 & a · 4 & a)',
  },
};

const RHYTHM_PALETTE: RhythmElementDef[] = [
  { id: 'n-1', label: 'Ronde', symbol: '𝅝', beats: 4, kind: 'note', denom: 1, sourceNote: '4 temps' },
  { id: 'n-2d', label: 'Blanche p.', symbol: '𝅗𝅥.', beats: 3, kind: 'note', denom: 2, dotted: true, sourceNote: '3 temps (+50 %)' },
  { id: 'n-2', label: 'Blanche', symbol: '𝅗𝅥', beats: 2, kind: 'note', denom: 2, sourceNote: '2 temps' },
  { id: 'n-4d', label: 'Noire p.', symbol: '♩.', beats: 1.5, kind: 'note', denom: 4, dotted: true, sourceNote: '1,5 temps' },
  { id: 'n-4', label: 'Noire', symbol: '♩', beats: 1, kind: 'note', denom: 4, sourceNote: '1 temps' },
  { id: 'n-8d', label: 'Croche p.', symbol: '♪.', beats: 0.75, kind: 'note', denom: 8, dotted: true, sourceNote: '0,75 temps' },
  { id: 'n-8', label: 'Croche', symbol: '♪', beats: 0.5, kind: 'note', denom: 8, sourceNote: '½ temps' },
  { id: 'n-16', label: 'Double', symbol: '♬', beats: 0.25, kind: 'note', denom: 16, sourceNote: '¼ temps' },
  {
    id: 'n-8tu3',
    label: 'Triolet ×3',
    symbol: '³♪',
    beats: 1,
    kind: 'note',
    denom: 8,
    tuplet3Count: 3,
    sourceNote: '3 croches = 1 t',
  },
  { id: 'r-4', label: 'Soupir', symbol: '𝄽', beats: 1, kind: 'rest', denom: 4, sourceNote: 'silence 1 t' },
  { id: 'r-8', label: 'Demi-s.', symbol: '𝄾', beats: 0.5, kind: 'rest', denom: 8, sourceNote: 'silence ½ t' },
  { id: 'r-16', label: 'Quart-s.', symbol: '𝄿', beats: 0.25, kind: 'rest', denom: 16, sourceNote: 'silence ¼ t' },
];

let uidCounter = 1;
function nextId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

export function tokenQuarterDuration(tok: RhythmToken): number {
  const base = 4 / tok.denom;
  const dotted = tok.dotted ? 1.5 : 1;
  const tup = tok.tuplet3 ? 2 / 3 : 1;
  return base * dotted * tup;
}

function tokenDisplaySymbol(tok: RhythmToken): string {
  if (tok.kind === 'rest') {
    if (tok.denom === 1) return '𝄻';
    if (tok.denom === 2) return '𝄼';
    if (tok.denom === 4) return tok.dotted ? '𝄽.' : '𝄽';
    if (tok.denom === 8) return tok.dotted ? '𝄾.' : '𝄾';
    return '𝄿';
  }
  const base =
    tok.denom === 1
      ? '𝅝'
      : tok.denom === 2
      ? '𝅗𝅥'
      : tok.denom === 4
      ? '♩'
      : tok.denom === 8
      ? '♪'
      : '♬';
  return `${tok.tuplet3 ? '³' : ''}${tok.ghost ? '×' : base}${tok.dotted ? '.' : ''}`;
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
export function buildComposerAlphaTex(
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

export const RHYTHM_COMPOSER_PRESETS: RhythmPreset[] = [
  {
    id: 'quarters-rests',
    label: 'Noires & silences propres',
    timeSig: '4/4',
    bpm: 76,
    source: 'musictheory.net',
    description: 'Alterne noires pleines et soupirs nets pour maîtriser l’étouffement sur les temps.',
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
    label: 'Croches égales rock/pop',
    timeSig: '4/4',
    bpm: 88,
    source: 'Hal Leonard Bass Method (Ed Friedland)',
    description: 'Pulsation de 8 croches régulières « 1 & 2 & 3 & 4 & » en alternance index–majeur.',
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
    label: 'Noire pointée + croche (Soul)',
    timeSig: '4/4',
    bpm: 92,
    source: 'Hal Leonard Bass Method (Ed Friedland)',
    description: 'Figure « ♩. ♪ » (3 croches tenues + relance sur le « & ») typique des grooves soul/pop.',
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
    label: 'Syncopes & notes mortes funk',
    timeSig: '4/4',
    bpm: 84,
    source: 'Open Music Theory & Carol Kaye',
    description: 'Mélange accents sur les temps, doubles-croches et notes mortes (X) sèches.',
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
    label: 'Shuffle ternaire (12/8)',
    timeSig: '12/8',
    bpm: 96,
    source: 'Open Music Theory (Compound Meter)',
    description: 'Mesure composée à 4 temps ternaires (noire + croche par temps : « 1 & a »).',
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
  defaultOpen?: boolean;
  onExtractCurrentSongBars?: (
    startBar1Based: number,
    endBar1Based: number
  ) => { bars: RhythmBarData[]; timeSig: RhythmTimeSig; bpm: number; label: string } | null;
}

export function RhythmComposerLab({
  onLaunchExercise,
  currentSongTitle,
  currentSongTotalBars = 0,
  defaultOpen = false,
  onExtractCurrentSongBars,
}: RhythmComposerLabProps) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const [title, setTitle] = useState('Mon rythme personnalisé');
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
        `Mesure ${safeActiveBarIdx + 1} presque pleine (${usedInActiveBar.toFixed(2).replace('.00', '')}/${meta.capacityQuarter} t). Ajoute une nouvelle mesure ou retire un élément.`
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
      setStatusMessage('Maximum 4 mesures par exercice personnalisé pour boucler efficacement.');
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
    setStatusMessage(`« ${cleanName} » sauvegardé localement.`);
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
      setStatusMessage('Aucun morceau actif à extraire. Ouvre un morceau dans le lecteur.');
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
      `${extracted.bars.length} mesure(s) importée(s) depuis « ${extracted.label} ». Tu peux maintenant simplifier, passer sur corde à vide ou boucler !`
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
    const metaString =
      OPEN_STRING_OPTIONS.find((o) => o.stringNum === stringNum)?.noteFr ?? 'Mi';
    const ctx: ActiveCourseExerciseContext = {
      weekNum: 0,
      weekTitle: 'Compositeur Rythmique',
      sessionId: 'RYTHME-COMPOSE',
      sessionTitle: `${timeSig} · ${bpm} BPM`,
      exerciseName: title.trim() || 'Rythme personnalisé',
      description: `Exercice rythmique composé en ${timeSig} (${bars.length} mesure(s)). Travaille avec le métronome et le décompte automatique avant d’accélérer.`,
      tablature: null,
      noteTab: `${timeSig} · ${keepPitches ? 'Notes conservées' : `Corde à vide ${metaString}`}`,
      repetitions: '3 boucles propres par palier',
      critereReussite: `Placement exact sur le métronome (${metronomePattern === 'backbeat_24' ? 'backbeat 2 & 4' : metronomePattern === 'downbeat_only' ? 'temps 1 seul' : 'tous les temps'}) et silences nets à ${bpm} BPM.`,
      paliers: [Math.max(40, bpm - 16), Math.max(45, bpm - 8), bpm, Math.min(180, bpm + 10)],
      activeBpm: bpm,
      rappelSecurite: 'Respiration fluide, épaules basses et alternance index–majeur régulière.',
      positionMains: keepPitches
        ? 'Main gauche proche des frettes, main droite régulière.'
        : `Main droite en alternance index–majeur stricte sur la corde ${metaString} à vide.`,
      alphaTex,
      stageRole: 'base',
    };
    onLaunchExercise(ctx, bpm);
  };

  const fillPct = Math.min(100, Math.round((usedInActiveBar / meta.capacityQuarter) * 100));
  const isExactFull = Math.abs(usedInActiveBar - meta.capacityQuarter) < 0.03;

  return (
    <section className="overflow-hidden rounded-xl border border-indigo-500/35 bg-[#12111d]">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-indigo-500/10"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Music className="h-4 w-4 shrink-0 text-indigo-300" />
            <h3 className="text-sm font-semibold text-white">
              Atelier Compositeur de Rythme &amp; Métronome
            </h3>
            <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-200">
              Interactif
            </span>
          </div>
          <p className="mt-0.5 text-xs text-indigo-100/75">
            Écris ton propre rythme brique par brique, importe un passage d’un morceau et travaille-le avec le métronome.
          </p>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-indigo-200" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-indigo-200" />
        )}
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-indigo-500/25 px-4 py-4">
          {/* Top bar: Title, Time Signature, BPM, Target String, Metronome mode */}
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#2a2740] bg-[#0c0b14] p-3 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <label className="block text-[10px] font-medium uppercase tracking-wide text-[#a39bb8]">
                Titre de l’exercice
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#2f2a47] bg-[#161426] px-2.5 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
                placeholder="Ex. Mon groove syncopé"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[10px] font-medium uppercase tracking-wide text-[#a39bb8]">
                Signature
              </label>
              <select
                value={timeSig}
                onChange={(e) => setTimeSig(e.target.value as RhythmTimeSig)}
                className="mt-1 w-full rounded-md border border-[#2f2a47] bg-[#161426] px-2 py-1.5 text-xs font-semibold text-white focus:border-indigo-400 focus:outline-none"
              >
                <option value="4/4">4/4</option>
                <option value="3/4">3/4</option>
                <option value="6/8">6/8</option>
                <option value="12/8">12/8</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[10px] font-medium uppercase tracking-wide text-[#a39bb8]">
                Tempo ({bpm} BPM)
              </label>
              <input
                type="range"
                min={40}
                max={180}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="mt-2.5 w-full accent-indigo-400"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[10px] font-medium uppercase tracking-wide text-[#a39bb8]">
                Métronome
              </label>
              <select
                value={metronomePattern}
                onChange={(e) => setMetronomePattern(e.target.value as MetronomePattern)}
                className="mt-1 w-full rounded-md border border-[#2f2a47] bg-[#161426] px-2 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
              >
                <option value="all">Tous les temps</option>
                <option value="backbeat_24">Backbeat 2 &amp; 4</option>
                <option value="downbeat_only">Temps 1 seul</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[10px] font-medium uppercase tracking-wide text-[#a39bb8]">
                Corde à vide
              </label>
              <div className="mt-1 flex rounded-md border border-[#2f2a47] bg-[#161426] p-0.5">
                {OPEN_STRING_OPTIONS.map((opt) => (
                  <button
                    key={opt.stringNum}
                    type="button"
                    onClick={() => {
                      setStringNum(opt.stringNum);
                      setKeepPitches(false);
                    }}
                    className={`flex-1 rounded py-1 text-[10px] font-semibold transition-colors ${
                      !keepPitches && stringNum === opt.stringNum
                        ? 'bg-indigo-600 text-white'
                        : 'text-[#a39bb8] hover:text-white'
                    }`}
                  >
                    {opt.noteFr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Import rhythm from currently open song + Presets */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            {onExtractCurrentSongBars && (
              <div className="flex flex-wrap items-end gap-2 rounded-lg border border-emerald-500/25 bg-[#0e1715] p-2.5 lg:col-span-5">
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                    Importer d’un morceau ouvert
                  </div>
                  <div className="truncate text-[11px] text-emerald-100/80">
                    {currentSongTitle
                      ? `${currentSongTitle}${currentSongTotalBars > 0 ? ` (${currentSongTotalBars} m.)` : ''}`
                      : 'Ouvre un morceau dans le Lecteur'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-[#9ec4bd]">m.</span>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, currentSongTotalBars || 999)}
                    value={extractStart}
                    onChange={(e) => setExtractStart(Number(e.target.value) || 1)}
                    className="w-12 rounded border border-emerald-500/35 bg-[#0a1211] px-1.5 py-1 text-center font-mono text-[11px] text-white"
                  />
                  <span className="text-[10px] text-[#9ec4bd]">à</span>
                  <input
                    type="number"
                    min={extractStart}
                    max={Math.max(extractStart, currentSongTotalBars || 999)}
                    value={extractEnd}
                    onChange={(e) => setExtractEnd(Number(e.target.value) || extractStart)}
                    className="w-12 rounded border border-emerald-500/35 bg-[#0a1211] px-1.5 py-1 text-center font-mono text-[11px] text-white"
                  />
                  <button
                    type="button"
                    onClick={handleExtractFromSong}
                    className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-500"
                  >
                    Extraire
                  </button>
                </div>
              </div>
            )}

            <div
              className={`rounded-lg border border-[#2a2740] bg-[#0e0d18] p-2.5 ${
                onExtractCurrentSongBars ? 'lg:col-span-7' : 'lg:col-span-12'
              }`}
            >
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-200/80">
                Modèles classiques sourcés (charger en 1 clic)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {RHYTHM_COMPOSER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      stopPreview();
                      setHistory((prev) => [...prev.slice(-19), bars]);
                      setTimeSig(preset.timeSig);
                      setBpm(preset.bpm);
                      setTitle(preset.label);
                      setBars(preset.buildBars());
                      setActiveBarIdx(0);
                      setSelectedTokenId(null);
                      setKeepPitches(false);
                      setStatusMessage(`${preset.description} — Source : ${preset.source}`);
                    }}
                    className="rounded-md border border-[#342f54] bg-[#18162a] px-2 py-1 text-[11px] font-medium text-[#d8d3f2] transition-colors hover:border-indigo-400 hover:text-white"
                    title={`${preset.description} (${preset.source})`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Element building blocks palette */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-white">
                Clique pour ajouter un élément à la mesure {safeActiveBarIdx + 1} :
              </span>
              <span className="font-mono text-[10px] text-indigo-200/80">{meta.hint}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12">
              {RHYTHM_PALETTE.map((def) => (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => handleAddElement(def)}
                  className={`flex flex-col items-center justify-center rounded-lg border px-1.5 py-2 text-center transition-colors ${
                    def.kind === 'rest'
                      ? 'border-[#333044] bg-[#141320] text-[#b4aecb] hover:border-amber-400/60 hover:text-white'
                      : 'border-indigo-500/30 bg-[#18162b] text-white hover:border-indigo-400 hover:bg-indigo-500/20'
                  }`}
                  title={`${def.label} — ${def.sourceNote}`}
                >
                  <span className="text-base leading-none">{def.symbol}</span>
                  <span className="mt-1 text-[10px] font-medium leading-tight">{def.label}</span>
                  <span className="font-mono text-[9px] text-[#9c94b8]">{def.sourceNote}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Editable Measure Grid */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {bars.map((b, bi) => {
                  const used = b.tokens.reduce((s, t) => s + tokenQuarterDuration(t), 0);
                  const active = bi === safeActiveBarIdx;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setActiveBarIdx(bi);
                        setSelectedTokenId(null);
                      }}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-indigo-400 bg-indigo-600/30 text-white'
                          : 'border-[#2f2a47] bg-[#151323] text-[#b8b0cc] hover:text-white'
                      }`}
                    >
                      Mesure {bi + 1} · {used.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}/{meta.capacityQuarter}
                    </button>
                  );
                })}
                {bars.length < 4 && (
                  <button
                    type="button"
                    onClick={handleAddBar}
                    className="inline-flex items-center gap-1 rounded-md border border-dashed border-indigo-400/50 px-2 py-1 text-[11px] text-indigo-200 hover:bg-indigo-500/10"
                  >
                    <Plus className="h-3 w-3" />
                    Mesure
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="inline-flex items-center gap-1 rounded border border-[#2f2a47] bg-[#151323] px-2 py-1 text-[#c6bed8] hover:text-white disabled:opacity-40"
                >
                  <Undo2 className="h-3 w-3" />
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleDuplicateBar}
                  disabled={bars.length >= 4}
                  className="rounded border border-[#2f2a47] bg-[#151323] px-2 py-1 text-[#c6bed8] hover:text-white disabled:opacity-40"
                >
                  Dupliquer
                </button>
                <button
                  type="button"
                  onClick={handleClearBar}
                  className="rounded border border-[#2f2a47] bg-[#151323] px-2 py-1 text-[#c6bed8] hover:text-white"
                >
                  Vider
                </button>
                {bars.length > 1 && (
                  <button
                    type="button"
                    onClick={handleRemoveBar}
                    className="rounded border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-rose-200 hover:bg-rose-500/20"
                  >
                    Suppr. m.{safeActiveBarIdx + 1}
                  </button>
                )}
              </div>
            </div>

            {/* Active measure fill meter */}
            <div className="space-y-1">
              <div className="h-2 overflow-hidden rounded-full bg-[#1a1829]">
                <div
                  className={`h-full transition-all duration-150 ${
                    isExactFull ? 'bg-emerald-400' : usedInActiveBar > meta.capacityQuarter ? 'bg-rose-400' : 'bg-indigo-400'
                  }`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px]">
                <span className={isExactFull ? 'text-emerald-300' : 'text-[#a39bb8]'}>
                  {isExactFull
                    ? `Mesure complète (${meta.capacityQuarter} temps)`
                    : `Remplissage : ${usedInActiveBar.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')} / ${meta.capacityQuarter} temps (le reste sera complété en silences sur la partition)`}
                </span>
                {keepPitches && (
                  <button
                    type="button"
                    onClick={() => setKeepPitches(false)}
                    className="text-emerald-300 underline hover:text-emerald-200"
                  >
                    Notes du morceau actives — passer en corde à vide
                  </button>
                )}
              </div>
            </div>

            {/* Tokens timeline strip */}
            <div className="flex min-h-[68px] flex-wrap items-stretch gap-1.5 rounded-lg border border-[#2a2740] bg-[#0a0912] p-2">
              {activeBar && activeBar.tokens.length > 0 ? (
                activeBar.tokens.map((tok) => {
                  const isSel = tok.id === selectedTokenId;
                  const isPlaying = playingTokenKey === `${safeActiveBarIdx}:${tok.id}`;
                  const q = tokenQuarterDuration(tok);
                  return (
                    <button
                      key={tok.id}
                      type="button"
                      onClick={() => setSelectedTokenId(isSel ? null : tok.id)}
                      style={{ flexGrow: Math.max(1, Math.round(q * 4)) }}
                      className={`flex min-w-[44px] flex-col items-center justify-center rounded-md border px-2 py-1.5 transition-all ${
                        isPlaying
                          ? 'scale-[1.03] border-emerald-300 bg-emerald-500/30 text-white shadow-[0_0_10px_rgba(52,211,153,0.4)]'
                          : isSel
                          ? 'border-indigo-300 bg-indigo-500/30 text-white'
                          : tok.kind === 'rest'
                          ? 'border-[#2f2c40] bg-[#141320] text-[#9d96b6] hover:border-amber-400/50'
                          : 'border-indigo-500/35 bg-[#1b1830] text-white hover:border-indigo-400'
                      }`}
                      title="Cliquer pour modifier (accent, note morte, liaison, supprimer)"
                    >
                      <span className="text-lg leading-none">
                        {tok.accent && tok.kind === 'note' ? '>' : ''}
                        {tokenDisplaySymbol(tok)}
                        {tok.tie && tok.kind === 'note' ? '⌒' : ''}
                      </span>
                      <span className="mt-0.5 font-mono text-[9px] text-[#b4adc9]">
                        {tok.kind === 'note' && keepPitches && typeof tok.fret === 'number'
                          ? `c.${tok.fret}`
                          : `${q.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}t`}
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="flex w-full items-center justify-center text-xs text-[#7d7696]">
                  Mesure vide — clique sur les éléments rythmiques ci-dessus pour écrire ton motif.
                </div>
              )}
            </div>

            {/* Selected token modifiers */}
            {selectedToken && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-400/40 bg-indigo-500/10 px-3 py-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-indigo-200">Élément sélectionné :</span>
                  {selectedToken.kind === 'note' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleUpdateSelectedToken({ accent: !selectedToken.accent })}
                        className={`rounded border px-2 py-0.5 font-medium ${
                          selectedToken.accent
                            ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                            : 'border-[#3a3558] text-[#c8c1de]'
                        }`}
                      >
                        Accent (&gt;)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateSelectedToken({ ghost: !selectedToken.ghost })}
                        className={`rounded border px-2 py-0.5 font-medium ${
                          selectedToken.ghost
                            ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                            : 'border-[#3a3558] text-[#c8c1de]'
                        }`}
                      >
                        Note morte (X)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateSelectedToken({ tie: !selectedToken.tie })}
                        className={`rounded border px-2 py-0.5 font-medium ${
                          selectedToken.tie
                            ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                            : 'border-[#3a3558] text-[#c8c1de]'
                        }`}
                      >
                        Liée (⌒)
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateSelectedToken({
                        kind: selectedToken.kind === 'note' ? 'rest' : 'note',
                      })
                    }
                    className="rounded border border-[#3a3558] px-2 py-0.5 text-[#c8c1de] hover:text-white"
                  >
                    {selectedToken.kind === 'note' ? 'Convertir en silence' : 'Convertir en note'}
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMoveSelected(-1)}
                    className="rounded border border-[#3a3558] p-1 text-[#c8c1de] hover:text-white"
                    title="Déplacer à gauche"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveSelected(1)}
                    className="rounded border border-[#3a3558] p-1 text-[#c8c1de] hover:text-white"
                    title="Déplacer à droite"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    className="rounded border border-rose-500/40 bg-rose-500/15 p-1 text-rose-200 hover:bg-rose-500/30"
                    title="Supprimer cet élément"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {statusMessage && (
            <p className="rounded-md border border-indigo-400/30 bg-indigo-500/10 px-3 py-1.5 text-[11px] text-indigo-100">
              {statusMessage}
            </p>
          )}

          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-indigo-500/20 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={isPreviewPlaying ? stopPreview : startLoopPreview}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white transition-colors ${
                  isPreviewPlaying
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : 'bg-indigo-600 hover:bg-indigo-500'
                }`}
              >
                {isPreviewPlaying ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" />
                    Stop écoute
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    Écouter en boucle + métronome
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleOpenInAlphaTab}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Ouvrir sur la partition + métronome
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveCustomRhythm}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#363152] bg-[#171526] px-3 py-2 text-xs font-medium text-[#d7d1f0] hover:border-indigo-400 hover:text-white"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Sauvegarder
            </button>
          </div>

          {/* Saved custom rhythms */}
          {savedRhythms.length > 0 && (
            <div className="space-y-1.5 rounded-lg border border-[#2a2740] bg-[#0e0d18] p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#a39bb8]">
                Mes rythmes sauvegardés ({savedRhythms.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {savedRhythms.map((item) => (
                  <div
                    key={item.id}
                    className="inline-flex items-center gap-1 rounded-md border border-[#342f54] bg-[#18162a] pl-2 pr-1 py-1 text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        stopPreview();
                        setTitle(item.name);
                        setTimeSig(item.timeSig);
                        setBpm(item.bpm);
                        setStringNum(item.stringNum);
                        setKeepPitches(item.keepPitches);
                        setBars(item.bars);
                        setActiveBarIdx(0);
                        setSelectedTokenId(null);
                      }}
                      className="font-medium text-[#e0dcfa] hover:text-white"
                    >
                      {item.name} ({item.timeSig} · {item.bpm})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(item.id)}
                      className="rounded p-0.5 text-[#7e779c] hover:text-rose-300"
                      title="Supprimer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Verified pedagogical sources */}
          <div className="rounded-lg border border-[#27243a] bg-[#0b0a12] p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-[#a39bb8]">
              Sources vérifiées de la méthode rythmique
            </div>
            <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {VERIFIED_RHYTHM_SOURCES.map((src) => (
                <a
                  key={src.id}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-start justify-between gap-2 rounded border border-[#242136] bg-[#12111d] px-2.5 py-1.5 text-[10px] transition-colors hover:border-indigo-400/50"
                >
                  <span className="min-w-0">
                    <span className="font-semibold text-indigo-200 group-hover:text-white">
                      {src.title}
                    </span>
                    <span className="block text-[#9e96b8]">{src.focus}</span>
                  </span>
                  <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-[#7d7698] group-hover:text-indigo-300" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
