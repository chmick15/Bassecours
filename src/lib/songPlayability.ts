import type { LibrarySong } from './libraryStore';
import type { SongsterrExportFile, SongsterrTrack } from './songsterrJson';
import { getValidatedNotionIds, getReachedMonthLevel } from '../features/pedagogy/structuredCurriculum';
import { loadStructuredProgress, StructuredProgressState } from '../features/pedagogy/structuredProgressStore';
import { loadCourseProgress, CourseProgressState } from '../features/pedagogy/courseProgressStore';
import { BASS_SCALES_CATALOG, loadMasteredScaleIds } from '../features/pedagogy/ScalesDidacticLab';

export type RhythmLevel = 'quarter' | 'eighth' | 'dotted_sync' | 'triplet' | 'sixteenth';

export type LearnedTechniqueKey =
  | 'eighths'
  | 'dotted_sync'
  | 'triplets'
  | 'sixteenths'
  | 'slides'
  | 'hammer_pull'
  | 'slap_dead'
  | 'odd_meter';

export const LEARNED_TECHNIQUE_OPTIONS: Array<{ key: LearnedTechniqueKey; label: string }> = [
  { key: 'eighths', label: 'Croches régulières' },
  { key: 'dotted_sync', label: 'Noires pointées & syncopes' },
  { key: 'triplets', label: 'Triolets / ternaire' },
  { key: 'sixteenths', label: 'Doubles-croches & galop' },
  { key: 'slides', label: 'Slides / glissés' },
  { key: 'hammer_pull', label: 'Hammer-on / Pull-off' },
  { key: 'slap_dead', label: 'Ghost notes / slap' },
  { key: 'odd_meter', label: 'Mesures asymétriques' },
];

const LS_MANUAL_TECHNIQUES_KEY = 'basscours_learned_techniques_v1';

export function loadManualLearnedTechniques(): LearnedTechniqueKey[] {
  try {
    const raw = localStorage.getItem(LS_MANUAL_TECHNIQUES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const allowed = new Set<string>(LEARNED_TECHNIQUE_OPTIONS.map((o) => o.key));
    return parsed.filter((k): k is LearnedTechniqueKey => typeof k === 'string' && allowed.has(k));
  } catch {
    return [];
  }
}

export function saveManualLearnedTechniques(keys: LearnedTechniqueKey[]): void {
  try {
    localStorage.setItem(LS_MANUAL_TECHNIQUES_KEY, JSON.stringify([...new Set(keys)]));
  } catch {
    // Ignore storage quota errors
  }
}

const RHYTHM_RANK: Record<RhythmLevel, number> = {
  quarter: 1,
  eighth: 2,
  dotted_sync: 3,
  triplet: 4,
  sixteenth: 5,
};

export interface LearnerPlayabilityProfile {
  reachedMonth: number; // 1..6
  validatedNotionsCount: number;
  scalesMasteredCount: number;
  learnedTechniques: LearnedTechniqueKey[];
  maxRhythmLevel: RhythmLevel;
  comfortableBpm: number;
  maxFret: number;
  canSlides: boolean;
  canHammerPull: boolean;
  canSlapDead: boolean;
  canOddMeter: boolean;
  label: string;
}

export interface SongPlayabilityBlocker {
  key: string;
  label: string;
  barCount: number;
}

export interface SongPlayabilityBreakdown {
  difficultyScore: number; // 0..100
  tempoScore: number; // 0..100
  techniquesScore: number; // 0..100
  difficultyWeight: number; // 0.35
  tempoWeight: number; // 0.30
  techniquesWeight: number; // 0.35
  learnedTechniquesCount: number;
  totalRequiredTechniques: number;
  scalesMasteredCount: number;
  effectiveSongBpm: number;
  comfortableBpm: number;
}

export interface SongPlayabilityResult {
  percentPlayable: number;
  playableBars: number;
  partialBars: number;
  hardBars: number;
  totalBars: number;
  isExactFromScore: boolean;
  basisLabel: string;
  blockers: SongPlayabilityBlocker[];
  bestPlayableRange: { startBar: number; endBar: number; length: number } | null;
  breakdown: SongPlayabilityBreakdown;
  rhythmProfile: {
    quarters: number;
    eighths: number;
    dottedOrSync: number;
    triplets: number;
    sixteenths: number;
    maxBpm: number;
    maxFret: number;
    oddMeter: boolean;
  };
}

/**
 * Derives the learner's real musical skill ceiling from saved pedagogy progress
 * (Programme 6 mois + Parcours 26 semaines + Gammes maîtrisées + techniques déclarées).
 */
export function buildLearnerPlayabilityProfile(
  structured?: StructuredProgressState,
  course?: CourseProgressState
): LearnerPlayabilityProfile {
  const sProg = structured ?? loadStructuredProgress();
  const cProg = course ?? loadCourseProgress();
  const manualTechniques = new Set<LearnedTechniqueKey>(loadManualLearnedTechniques());
  const masteredScales = loadMasteredScaleIds();
  const scalesMasteredCount = masteredScales.length;

  const validated = getValidatedNotionIds(sProg);
  const completedSessionEntries = Object.entries(cProg.sessions ?? {}).filter(
    ([, entry]) => Boolean(entry?.declared?.completed)
  );
  let maxCompletedWeek = 0;
  for (const [key] of completedSessionEntries) {
    const m = key.match(/^S(\d+)/i);
    if (m) {
      const wn = Number(m[1]);
      if (Number.isFinite(wn) && wn > maxCompletedWeek) maxCompletedWeek = wn;
    }
  }
  const reachedMonth = Math.max(
    getReachedMonthLevel(sProg),
    maxCompletedWeek >= 21 ? 6 :
    maxCompletedWeek >= 17 ? 5 :
    maxCompletedWeek >= 13 ? 4 :
    maxCompletedWeek >= 9 ? 3 :
    maxCompletedWeek >= 5 ? 2 : 1
  );

  const hasAny = (patterns: RegExp[]) =>
    [...validated].some((id) => patterns.some((re) => re.test(id)));

  const hasEighth =
    manualTechniques.has('eighths') ||
    (reachedMonth >= 1 && (validated.size >= 2 || completedSessionEntries.length >= 2 || hasAny([/rythm|croche|m1-n2/i])));
  const hasDottedSync =
    manualTechniques.has('dotted_sync') ||
    reachedMonth >= 2 ||
    hasAny([/syncop|pointe|contretemps|m2-n1|m2-n2|m2-n3/i]);
  const hasTriplet =
    manualTechniques.has('triplets') ||
    reachedMonth >= 3 ||
    hasAny([/triolet|ternaire|shuffle|swing|m3/i]);
  const hasSixteenth =
    manualTechniques.has('sixteenths') ||
    reachedMonth >= 4 ||
    hasAny([/double|seizi|16th|galop|funk|m4-n2|m4-n4/i]);

  let maxRhythmLevel: RhythmLevel = 'quarter';
  if (hasSixteenth) maxRhythmLevel = 'sixteenth';
  else if (hasTriplet) maxRhythmLevel = 'triplet';
  else if (hasDottedSync) maxRhythmLevel = 'dotted_sync';
  else if (hasEighth) maxRhythmLevel = 'eighth';

  const recordedBpms = Object.values(sProg.notions ?? {})
    .map((n) => n?.bestBpm ?? 0)
    .filter((b) => Number.isFinite(b) && b >= 40 && b <= 220);
  const maxRecordedBpm = recordedBpms.length > 0 ? Math.max(...recordedBpms) : 0;

  const monthBpmBase = [0, 92, 108, 120, 132, 145, 160][reachedMonth] ?? 92;
  // Mastering scales increases fretboard fluency slightly
  const scaleBpmBonus = Math.min(12, scalesMasteredCount * 2);
  const comfortableBpm = Math.max(monthBpmBase + scaleBpmBonus, maxRecordedBpm);

  const maxFret =
    reachedMonth >= 5 ? 24 :
    reachedMonth >= 3 || scalesMasteredCount >= 3 ? 14 :
    reachedMonth >= 2 || scalesMasteredCount >= 1 ? 9 : 7;

  const canSlides = manualTechniques.has('slides') || reachedMonth >= 2 || hasAny([/slide|gliss|m2/i]);
  const canHammerPull = manualTechniques.has('hammer_pull') || reachedMonth >= 3 || hasAny([/hammer|pull|legato|liaison|m3/i]);
  const canSlapDead = manualTechniques.has('slap_dead') || reachedMonth >= 2 || hasAny([/slap|ghost|muet|dead|m1-n4|m2-n4/i]);
  const canOddMeter = manualTechniques.has('odd_meter') || reachedMonth >= 5 || hasAny([/impair|7\/4|5\/4|asym|m5/i]);

  const learnedTechniques: LearnedTechniqueKey[] = [];
  if (hasEighth) learnedTechniques.push('eighths');
  if (hasDottedSync) learnedTechniques.push('dotted_sync');
  if (hasTriplet) learnedTechniques.push('triplets');
  if (hasSixteenth) learnedTechniques.push('sixteenths');
  if (canSlides) learnedTechniques.push('slides');
  if (canHammerPull) learnedTechniques.push('hammer_pull');
  if (canSlapDead) learnedTechniques.push('slap_dead');
  if (canOddMeter) learnedTechniques.push('odd_meter');

  const monthLabels: Record<number, string> = {
    1: 'Débutant (Mois 1)',
    2: 'Groove & Syncopes (Mois 2)',
    3: 'Tonalités & Articulations (Mois 3)',
    4: 'Doubles croches & Slap (Mois 4)',
    5: 'Mesures complexes & Solo (Mois 5)',
    6: 'Autonome (Mois 6)',
  };

  return {
    reachedMonth,
    validatedNotionsCount: validated.size,
    scalesMasteredCount,
    learnedTechniques,
    maxRhythmLevel,
    comfortableBpm,
    maxFret,
    canSlides,
    canHammerPull,
    canSlapDead,
    canOddMeter,
    label: monthLabels[reachedMonth] ?? 'Débutant (Mois 1)',
  };
}

function findPrimaryBassTrack(parsed: SongsterrExportFile): SongsterrTrack | null {
  const tracks = parsed.tracks ?? [];
  if (tracks.length === 0) return null;

  const noteCount = (t: SongsterrTrack) =>
    (t.measures ?? []).reduce(
      (sum, m) =>
        sum +
        (m.voices?.[0]?.beats ?? []).reduce(
          (bs, b) =>
            bs + (b.notes ?? []).filter((n) => n && !n.rest && typeof n.fret === 'number').length,
          0
        ),
      0
    );

  const ranked = tracks
    .map((t) => {
      const id = t.instrumentId ?? -1;
      const text = `${t.instrument ?? ''} ${t.name ?? ''}`;
      const isBass = (id >= 32 && id <= 39) || /bass|basse|stingray/i.test(text);
      const isDrum = id === 1024 || /drum|batterie/i.test(text);
      if (isDrum) return { t, score: -1 };
      const notes = noteCount(t);
      const fourStrBonus = t.tuning?.length === 4 ? 10000 : 0;
      const score = isBass ? 100000 + fourStrBonus + notes : notes * 0.1;
      return { t, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return ranked[0]?.t ?? null;
}

const parsedPayloadCache = new Map<string, SongsterrExportFile | null>();

function getParsedSongPayload(song: LibrarySong): SongsterrExportFile | null {
  if (!song.songsterrJsonPayload) return null;
  const cacheKey = `${song.id}:${song.songsterrJsonPayload.length}`;
  if (parsedPayloadCache.has(cacheKey)) {
    return parsedPayloadCache.get(cacheKey) ?? null;
  }
  try {
    const parsed = JSON.parse(song.songsterrJsonPayload) as SongsterrExportFile;
    if (parsed?.format === 'local-music-player.songsterr-import' && Array.isArray(parsed.tracks)) {
      parsedPayloadCache.set(cacheKey, parsed);
      return parsed;
    }
  } catch {
    // Ignore invalid JSON payload
  }
  parsedPayloadCache.set(cacheKey, null);
  return null;
}

function durationFractionRatio(dur?: [number, number]): number {
  if (!Array.isArray(dur) || !dur[1]) return 0.25;
  return dur[0] / dur[1];
}

function computeBestPlayableRange(
  statuses: Array<'playable' | 'partial' | 'hard'>,
  hasNotes: boolean[]
): { startBar: number; endBar: number; length: number } | null {
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;

  for (let i = 0; i < statuses.length; i++) {
    if (statuses[i] === 'playable' && hasNotes[i]) {
      if (curStart === -1) curStart = i;
      curLen++;
      if (curLen > bestLen) {
        bestLen = curLen;
        bestStart = curStart;
      }
    } else if (statuses[i] === 'playable' && curStart !== -1 && curLen > 0) {
      // Allow short rest bars inside a contiguous playable section
      curLen++;
    } else {
      curStart = -1;
      curLen = 0;
    }
  }

  if (bestStart === -1 || bestLen < 2) return null;
  return {
    startBar: bestStart + 1,
    endBar: bestStart + bestLen,
    length: bestLen,
  };
}

function computeTempoCriterionScore(effectiveSongBpm: number, comfortableBpm: number): number {
  const bpm = Math.max(40, Math.round(effectiveSongBpm || 100));
  const comfort = Math.max(40, Math.round(comfortableBpm || 92));
  if (bpm <= comfort) return 100;
  const overRatio = (bpm - comfort) / comfort;
  // Drop smoothly: +25% over comfort ~ 55/100, +60% over comfort ~ 15/100
  return Math.max(10, Math.min(100, Math.round(100 - overRatio * 155)));
}

function computeDifficultyCriterionScore(
  difficulty: LibrarySong['difficulty'],
  reachedMonth: number,
  scalesMasteredCount: number
): number {
  const baseByDiff: Record<LibrarySong['difficulty'], number> = {
    Débutant: 85,
    Intermédiaire: 52,
    Confirmé: 24,
  };
  const monthGain = (reachedMonth - 1) * 14;
  const scaleGain = Math.min(12, scalesMasteredCount * 2);
  return Math.max(10, Math.min(100, Math.round((baseByDiff[difficulty] ?? 50) + monthGain + scaleGain)));
}

const WEIGHT_DIFFICULTY = 0.35;
const WEIGHT_TEMPO = 0.30;
const WEIGHT_TECHNIQUES = 0.35;

/**
 * Analyzes EVERY measure of a song's real bass track against the learner's profile
 * using 3 weighted criteria:
 *  - Difficulté du morceau (35%)
 *  - Tempo / BPM (30%)
 *  - Techniques déjà apprises & gammes maîtrisées (35%)
 */
export function computeSongPlayability(
  song: LibrarySong,
  profile?: LearnerPlayabilityProfile
): SongPlayabilityResult {
  const learner = profile ?? buildLearnerPlayabilityProfile();
  const parsed = getParsedSongPayload(song);
  const bassTrack = parsed ? findPrimaryBassTrack(parsed) : null;

  if (!parsed || !bassTrack || !Array.isArray(bassTrack.measures) || bassTrack.measures.length === 0) {
    const effectiveBpm = song.tempoBpm || 110;
    const difficultyScore = computeDifficultyCriterionScore(
      song.difficulty,
      learner.reachedMonth,
      learner.scalesMasteredCount
    );
    const tempoScore = computeTempoCriterionScore(effectiveBpm, learner.comfortableBpm);

    // Estimate required techniques count from song difficulty label
    const requiredKeys: LearnedTechniqueKey[] =
      song.difficulty === 'Débutant'
        ? ['eighths']
        : song.difficulty === 'Intermédiaire'
        ? ['eighths', 'dotted_sync', 'slides']
        : ['eighths', 'dotted_sync', 'triplets', 'sixteenths', 'slides', 'hammer_pull'];
    const learnedSet = new Set<LearnedTechniqueKey>(learner.learnedTechniques);
    const matchedTechCount = requiredKeys.filter((k) => learnedSet.has(k)).length;
    const scaleBonusPct = Math.min(15, (learner.scalesMasteredCount / Math.max(1, BASS_SCALES_CATALOG.length)) * 15);
    const techniquesScore = Math.max(
      10,
      Math.min(100, Math.round((matchedTechCount / Math.max(1, requiredKeys.length)) * 85 + scaleBonusPct))
    );

    const pct = Math.max(
      5,
      Math.min(
        100,
        Math.round(
          difficultyScore * WEIGHT_DIFFICULTY +
            tempoScore * WEIGHT_TEMPO +
            techniquesScore * WEIGHT_TECHNIQUES
        )
      )
    );

    const blockers: SongPlayabilityBlocker[] = [];
    if (tempoScore < 75) {
      blockers.push({ key: 'tempo', label: `Tempo élevé (${effectiveBpm} BPM)`, barCount: 0 });
    }
    if (matchedTechCount < requiredKeys.length) {
      blockers.push({
        key: 'techniques',
        label: `${requiredKeys.length - matchedTechCount} technique(s) à acquérir`,
        barCount: 0,
      });
    }

    return {
      percentPlayable: pct,
      playableBars: 0,
      partialBars: 0,
      hardBars: 0,
      totalBars: 0,
      isExactFromScore: false,
      basisLabel: `Difficulté ${difficultyScore}% · Tempo ${tempoScore}% · Techniques ${techniquesScore}%`,
      blockers,
      bestPlayableRange: null,
      breakdown: {
        difficultyScore,
        tempoScore,
        techniquesScore,
        difficultyWeight: WEIGHT_DIFFICULTY,
        tempoWeight: WEIGHT_TEMPO,
        techniquesWeight: WEIGHT_TECHNIQUES,
        learnedTechniquesCount: matchedTechCount,
        totalRequiredTechniques: requiredKeys.length,
        scalesMasteredCount: learner.scalesMasteredCount,
        effectiveSongBpm: effectiveBpm,
        comfortableBpm: learner.comfortableBpm,
      },
      rhythmProfile: {
        quarters: 0,
        eighths: 0,
        dottedOrSync: 0,
        triplets: 0,
        sixteenths: 0,
        maxBpm: effectiveBpm,
        maxFret: 0,
        oddMeter: false,
      },
    };
  }

  // Carry forward tempo changes across all tracks (Songsterr often puts tempo automations on track 0)
  const tempoByBar = new Map<number, number>();
  for (const tr of parsed.tracks) {
    for (const tc of tr.automations?.tempo ?? []) {
      if (typeof tc.measure === 'number' && typeof tc.bpm === 'number' && tc.bpm > 15) {
        if (!tempoByBar.has(tc.measure)) {
          tempoByBar.set(tc.measure, Math.round(tc.bpm));
        }
      }
    }
  }

  let activeTempo = tempoByBar.get(0) ?? parsed.song?.tempoBpm ?? song.tempoBpm ?? 120;
  let activeSig: [number, number] = parsed.song?.timeSignature ?? [4, 4];

  const blockerCounts = new Map<string, { label: string; count: number }>();
  const addBlocker = (key: string, label: string) => {
    const prev = blockerCounts.get(key);
    if (prev) prev.count++;
    else blockerCounts.set(key, { label, count: 1 });
  };

  const statuses: Array<'playable' | 'partial' | 'hard'> = [];
  const hasNotesArr: boolean[] = [];

  let playableBars = 0;
  let partialBars = 0;
  let hardBars = 0;
  let totalScoreWeight = 0;

  let qBars = 0;
  let eBars = 0;
  let dBars = 0;
  let tBars = 0;
  let sBars = 0;
  let maxBpm = activeTempo;
  let bpmSum = 0;
  let bpmSamples = 0;
  let maxFretSeen = 0;
  let sawOddMeter = false;

  const requiredTechniquesSet = new Set<LearnedTechniqueKey>();

  const measures = bassTrack.measures;
  for (let mi = 0; mi < measures.length; mi++) {
    const m = measures[mi];
    if (tempoByBar.has(mi)) activeTempo = tempoByBar.get(mi)!;
    if (activeTempo > maxBpm) maxBpm = activeTempo;
    bpmSum += activeTempo;
    bpmSamples++;

    if (Array.isArray(m.signature) && m.signature.length === 2 && m.signature[0] > 0 && m.signature[1] > 0) {
      activeSig = [m.signature[0], m.signature[1]];
    }
    const isOddMeter = ![4, 2, 3].includes(activeSig[0]) && !(activeSig[0] === 6 && activeSig[1] === 8);
    if (isOddMeter) {
      sawOddMeter = true;
      requiredTechniquesSet.add('odd_meter');
    }

    const beats = m.voices?.[0]?.beats ?? [];
    let barMaxRhythm: RhythmLevel = 'quarter';
    let barHasNotes = false;
    let barMaxFret = 0;
    let barHasSlide = false;
    let barHasHp = false;
    let barHasSlapDead = false;
    let barHasRest = false;
    let barHasDotted = false;
    let barHasTriplet = false;
    let barHasSixteenth = false;

    for (const beat of beats) {
      if (beat.graceNote || beat.grace) continue;
      const notes = beat.notes ?? [];
      const activeNotes = notes.filter((n) => n && !n.rest && typeof n.fret === 'number');
      const isRestBeat = Boolean(beat.rest || activeNotes.length === 0);

      if (isRestBeat) {
        barHasRest = true;
        continue;
      }

      barHasNotes = true;
      const frac = durationFractionRatio(beat.duration);

      if (beat.tuplet && beat.tuplet >= 3) {
        barHasTriplet = true;
        requiredTechniquesSet.add('triplets');
        if (RHYTHM_RANK.triplet > RHYTHM_RANK[barMaxRhythm]) barMaxRhythm = 'triplet';
      } else if (frac <= 0.072) {
        barHasSixteenth = true;
        requiredTechniquesSet.add('sixteenths');
        if (RHYTHM_RANK.sixteenth > RHYTHM_RANK[barMaxRhythm]) barMaxRhythm = 'sixteenth';
      } else if (beat.dots && beat.dots > 0 && frac >= 0.17) {
        barHasDotted = true;
        requiredTechniquesSet.add('dotted_sync');
        if (RHYTHM_RANK.dotted_sync > RHYTHM_RANK[barMaxRhythm]) barMaxRhythm = 'dotted_sync';
      } else if (frac < 0.22) {
        if (barHasRest && frac <= 0.13) {
          barHasDotted = true;
          requiredTechniquesSet.add('dotted_sync');
          if (RHYTHM_RANK.dotted_sync > RHYTHM_RANK[barMaxRhythm]) barMaxRhythm = 'dotted_sync';
        } else {
          requiredTechniquesSet.add('eighths');
          if (RHYTHM_RANK.eighth > RHYTHM_RANK[barMaxRhythm]) barMaxRhythm = 'eighth';
        }
      }

      for (const n of activeNotes) {
        const fret = Math.max(0, Math.round(n.fret ?? 0));
        if (fret > barMaxFret) barMaxFret = fret;
        if (n.slide) {
          barHasSlide = true;
          requiredTechniquesSet.add('slides');
        }
        if (n.hp) {
          barHasHp = true;
          requiredTechniquesSet.add('hammer_pull');
        }
        if (n.dead || n.ghost) {
          barHasSlapDead = true;
          requiredTechniquesSet.add('slap_dead');
        }
      }
    }

    hasNotesArr.push(barHasNotes);
    if (barMaxFret > maxFretSeen) maxFretSeen = barMaxFret;

    if (!barHasNotes) {
      statuses.push('playable');
      playableBars++;
      totalScoreWeight += 1;
      continue;
    }

    if (barHasSixteenth) sBars++;
    else if (barHasTriplet) tBars++;
    else if (barHasDotted) dBars++;
    else if (barMaxRhythm === 'eighth') eBars++;
    else qBars++;

    const rhythmGap = RHYTHM_RANK[barMaxRhythm] - RHYTHM_RANK[learner.maxRhythmLevel];
    const tempoRatio = activeTempo / Math.max(40, learner.comfortableBpm);

    let hardIssues = 0;
    let minorIssues = 0;

    if (rhythmGap >= 2) {
      hardIssues++;
      addBlocker(
        barMaxRhythm,
        barMaxRhythm === 'sixteenth'
          ? 'Doubles croches'
          : barMaxRhythm === 'triplet'
          ? 'Triolets / ternaire'
          : 'Noires pointées / syncopes'
      );
    } else if (rhythmGap === 1) {
      minorIssues++;
      addBlocker(
        barMaxRhythm,
        barMaxRhythm === 'sixteenth'
          ? 'Doubles croches'
          : barMaxRhythm === 'triplet'
          ? 'Triolets / ternaire'
          : barMaxRhythm === 'dotted_sync'
          ? 'Noires pointées / syncopes'
          : 'Croches régulières'
      );
    }

    if (isOddMeter && !learner.canOddMeter) {
      hardIssues++;
      addBlocker('odd_meter', `Mesure asymétrique (${activeSig[0]}/${activeSig[1]})`);
    }

    if (tempoRatio > 1.32) {
      hardIssues++;
      addBlocker('tempo', `Tempo élevé (${activeTempo} BPM)`);
    } else if (tempoRatio > 1.12) {
      minorIssues++;
      addBlocker('tempo', `Tempo soutenu (${activeTempo} BPM)`);
    }

    if (barMaxFret > learner.maxFret + 4) {
      hardIssues++;
      addBlocker('frets', `Démanchés aigus (case ${barMaxFret})`);
    } else if (barMaxFret > learner.maxFret) {
      minorIssues++;
      addBlocker('frets', `Cases hautes (> ${learner.maxFret})`);
    }

    if (barHasSlide && !learner.canSlides) {
      minorIssues++;
      addBlocker('slide', 'Slides / glissés');
    }
    if (barHasHp && !learner.canHammerPull) {
      minorIssues++;
      addBlocker('hp', 'Hammer-on / Pull-off');
    }
    if (barHasSlapDead && !learner.canSlapDead) {
      minorIssues++;
      addBlocker('slap_dead', 'Notes mortes / ghost notes');
    }

    if (hardIssues > 0 || minorIssues >= 3) {
      statuses.push('hard');
      hardBars++;
    } else if (minorIssues >= 1) {
      statuses.push('partial');
      partialBars++;
      totalScoreWeight += 0.5;
    } else {
      statuses.push('playable');
      playableBars++;
      totalScoreWeight += 1;
    }
  }

  const totalBars = measures.length;
  const barDifficultyScore = Math.max(
    0,
    Math.min(100, Math.round((totalScoreWeight / Math.max(1, totalBars)) * 100))
  );
  const labelDifficultyScore = computeDifficultyCriterionScore(
    song.difficulty,
    learner.reachedMonth,
    learner.scalesMasteredCount
  );
  // Combine measured bar playability (70%) + global song difficulty tier (30%)
  const difficultyScore = Math.round(barDifficultyScore * 0.7 + labelDifficultyScore * 0.3);

  const avgBpm = bpmSamples > 0 ? Math.round(bpmSum / bpmSamples) : activeTempo;
  const effectiveSongBpm = Math.round(avgBpm * 0.65 + maxBpm * 0.35);
  const tempoScore = computeTempoCriterionScore(effectiveSongBpm, learner.comfortableBpm);

  const requiredTechniques = [...requiredTechniquesSet];
  const learnedSet = new Set<LearnedTechniqueKey>(learner.learnedTechniques);
  const learnedTechniquesCount =
    requiredTechniques.length === 0
      ? 1
      : requiredTechniques.filter((k) => learnedSet.has(k)).length;
  const totalRequiredTechniques = Math.max(1, requiredTechniques.length);
  const scaleBonusPct = Math.min(
    15,
    (learner.scalesMasteredCount / Math.max(1, BASS_SCALES_CATALOG.length)) * 15
  );
  const techniquesScore =
    requiredTechniques.length === 0
      ? 100
      : Math.max(
          10,
          Math.min(100, Math.round((learnedTechniquesCount / totalRequiredTechniques) * 85 + scaleBonusPct))
        );

  const percentPlayable = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        difficultyScore * WEIGHT_DIFFICULTY +
          tempoScore * WEIGHT_TEMPO +
          techniquesScore * WEIGHT_TECHNIQUES
      )
    )
  );

  const blockers = [...blockerCounts.entries()]
    .map(([key, v]) => ({ key, label: v.label, barCount: v.count }))
    .sort((a, b) => b.barCount - a.barCount)
    .slice(0, 4);

  return {
    percentPlayable,
    playableBars,
    partialBars,
    hardBars,
    totalBars,
    isExactFromScore: true,
    basisLabel: `Analyse ${totalBars} m. — Difficulté ${difficultyScore}% · Tempo ${tempoScore}% · Techniques ${techniquesScore}%`,
    blockers,
    bestPlayableRange: computeBestPlayableRange(statuses, hasNotesArr),
    breakdown: {
      difficultyScore,
      tempoScore,
      techniquesScore,
      difficultyWeight: WEIGHT_DIFFICULTY,
      tempoWeight: WEIGHT_TEMPO,
      techniquesWeight: WEIGHT_TECHNIQUES,
      learnedTechniquesCount: requiredTechniques.length === 0 ? 0 : learnedTechniquesCount,
      totalRequiredTechniques: requiredTechniques.length,
      scalesMasteredCount: learner.scalesMasteredCount,
      effectiveSongBpm,
      comfortableBpm: learner.comfortableBpm,
    },
    rhythmProfile: {
      quarters: qBars,
      eighths: eBars,
      dottedOrSync: dBars,
      triplets: tBars,
      sixteenths: sBars,
      maxBpm,
      maxFret: maxFretSeen,
      oddMeter: sawOddMeter,
    },
  };
}

export function getPlayabilityTone(percent: number): {
  textCls: string;
  barCls: string;
  badgeCls: string;
} {
  if (percent >= 80) {
    return {
      textCls: 'text-emerald-300',
      barCls: 'bg-emerald-400',
      badgeCls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
    };
  }
  if (percent >= 50) {
    return {
      textCls: 'text-sky-300',
      barCls: 'bg-sky-400',
      badgeCls: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
    };
  }
  if (percent >= 25) {
    return {
      textCls: 'text-amber-300',
      barCls: 'bg-amber-400',
      badgeCls: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
    };
  }
  return {
    textCls: 'text-rose-300',
    barCls: 'bg-rose-400',
    badgeCls: 'border-rose-500/40 bg-rose-500/15 text-rose-200',
  };
}
