import type { LibrarySong } from './libraryStore';
import type { SongsterrExportFile, SongsterrMeasure, SongsterrTrack } from './songsterrJson';

export type RhythmModuleKey =
  | 'pulse_quarters'
  | 'open_strings'
  | 'eighths'
  | 'dotted_quarter'
  | 'syncopation'
  | 'bass_clef'
  | 'triplets'
  | 'compound_meter'
  | 'two_sixteenths_eighth'
  | 'sixteenths'
  | 'odd_meter'
  | 'walking_bass'
  | 'impro_qr';

export interface ExtractedRhythmExcerpt {
  song: LibrarySong;
  startBar: number; // 1-indexed inclusive
  endBar: number; // 1-indexed inclusive
  barCount: number; // >= 4, typically 8 (always > 2 when song has enough bars)
  matchCount: number;
  activeBpm: number;
  timeSignatureLabel: string;
  score: number;
  reason: string;
  sectionLabel: string;
}

function getBeatRatio(duration?: [number, number]): number {
  if (!Array.isArray(duration) || !duration[1]) return 0.25;
  return duration[0] / duration[1];
}

function pickPrimaryBassTrack(parsed: SongsterrExportFile): SongsterrTrack | null {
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
      if (id === 1024 || /drum|batterie/i.test(text)) return { t, score: -1 };
      const isBass = (id >= 32 && id <= 39) || /bass|basse|stingray/i.test(text);
      const notes = noteCount(t);
      const fourStrBonus = t.tuning?.length === 4 ? 10000 : 0;
      const score = isBass ? 100000 + fourStrBonus + notes : notes * 0.1;
      return { t, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return ranked[0]?.t ?? null;
}

interface BarRhythmMetrics {
  activeNotes: number;
  restBeats: number;
  quarterCount: number;
  eighthCount: number;
  dottedCount: number;
  syncopationCount: number;
  tripletCount: number;
  sixteenthCount: number;
  twoSixteenthsEighthCount: number;
  gallopCount: number;
  openStringCount: number;
  uniquePitches: number;
  sig: [number, number];
  bpm: number;
}

function analyzeSingleMeasure(
  m: SongsterrMeasure,
  activeSig: [number, number],
  activeBpm: number
): BarRhythmMetrics {
  const sig: [number, number] =
    Array.isArray(m.signature) && m.signature.length === 2 && m.signature[0] > 0 && m.signature[1] > 0
      ? [m.signature[0], m.signature[1]]
      : activeSig;

  const beats = (m.voices?.[0]?.beats ?? []).filter((b) => !b.graceNote && !b.grace);

  let activeNotes = 0;
  let restBeats = 0;
  let quarterCount = 0;
  let eighthCount = 0;
  let dottedCount = 0;
  let syncopationCount = 0;
  let tripletCount = 0;
  let sixteenthCount = 0;
  let twoSixteenthsEighthCount = 0;
  let gallopCount = 0;
  let openStringCount = 0;
  const pitches = new Set<string>();

  type BeatTag = 'rest' | '16' | '8' | 'other';
  const tags: BeatTag[] = [];
  let prevWasRest = false;

  for (const beat of beats) {
    const notes = (beat.notes ?? []).filter((n) => n && !n.rest && typeof n.fret === 'number');
    const isRest = Boolean(beat.rest || notes.length === 0);
    if (isRest) {
      restBeats++;
      tags.push('rest');
      prevWasRest = true;
      continue;
    }

    activeNotes += notes.length;
    for (const n of notes) {
      const f = Math.round(n.fret ?? 0);
      const st = n.string ?? 0;
      pitches.add(`${st}:${f}`);
      if (f === 0) openStringCount++;
    }

    const ratio = getBeatRatio(beat.duration);
    const isTriplet = Boolean(beat.tuplet && beat.tuplet >= 3);
    const isDotted = Boolean(beat.dots && beat.dots > 0);

    if (isTriplet) {
      tripletCount++;
      tags.push('other');
    } else if (ratio <= 0.072) {
      sixteenthCount++;
      tags.push('16');
    } else if (ratio <= 0.14) {
      eighthCount++;
      tags.push('8');
      if (prevWasRest) syncopationCount++;
    } else if (isDotted && ratio >= 0.17) {
      dottedCount++;
      tags.push('other');
    } else {
      quarterCount++;
      tags.push('other');
      if (prevWasRest && ratio <= 0.26) syncopationCount++;
    }

    prevWasRest = false;
  }

  // Detect exact 3-beat patterns: "2 doubles + croche" (16-16-8) and "galop" (8-16-16)
  for (let i = 0; i <= tags.length - 3; i++) {
    if (tags[i] === '16' && tags[i + 1] === '16' && tags[i + 2] === '8') {
      twoSixteenthsEighthCount++;
    } else if (tags[i] === '8' && tags[i + 1] === '16' && tags[i + 2] === '16') {
      gallopCount++;
    }
  }

  return {
    activeNotes,
    restBeats,
    quarterCount,
    eighthCount,
    dottedCount,
    syncopationCount,
    tripletCount,
    sixteenthCount,
    twoSixteenthsEighthCount,
    gallopCount,
    openStringCount,
    uniquePitches: pitches.size,
    sig,
    bpm: activeBpm,
  };
}

function getModuleBarMetric(
  metric: BarRhythmMetrics,
  moduleKey: RhythmModuleKey
): number {
  const [num, den] = metric.sig;
  const isCompoundOrTriple = (num === 6 && den === 8) || (num === 12 && den === 8) || (num === 3 && den === 4) || (num === 9 && den === 8);
  const isOdd = ![4, 2, 3].includes(num) && !(num === 6 && den === 8) && !(num === 12 && den === 8);

  switch (moduleKey) {
    case 'pulse_quarters':
      return metric.activeNotes > 0 ? metric.quarterCount * 2 : 0;
    case 'open_strings':
      return metric.openStringCount * 2;
    case 'eighths':
      return metric.eighthCount;
    case 'dotted_quarter':
      return metric.dottedCount * 3;
    case 'syncopation':
      return metric.syncopationCount * 3 + (metric.restBeats > 0 && metric.activeNotes > 0 ? 1 : 0);
    case 'bass_clef':
      return metric.activeNotes > 0 ? Math.min(6, metric.uniquePitches) : 0;
    case 'triplets':
      return metric.tripletCount * 2;
    case 'compound_meter':
      return isCompoundOrTriple && metric.activeNotes > 0 ? 6 + Math.min(4, metric.activeNotes) : 0;
    case 'two_sixteenths_eighth':
      return metric.twoSixteenthsEighthCount * 6 + metric.sixteenthCount * 0.5;
    case 'sixteenths':
      return metric.gallopCount * 5 + metric.sixteenthCount * 1.5;
    case 'odd_meter':
      return isOdd && metric.activeNotes > 0 ? 8 + Math.min(4, metric.activeNotes) : 0;
    case 'walking_bass':
      return metric.quarterCount >= 3 && metric.uniquePitches >= 3
        ? metric.quarterCount * 2 + metric.uniquePitches
        : 0;
    case 'impro_qr':
      return metric.activeNotes > 0 && metric.restBeats > 0 && metric.uniquePitches >= 2
        ? metric.uniquePitches * 1.5 + Math.min(3, metric.restBeats) * 2
        : 0;
    default:
      return 0;
  }
}

function formatModuleMatchLabel(moduleKey: RhythmModuleKey, totalMatches: number, sig: string): string {
  const rounded = Math.max(1, Math.round(totalMatches));
  switch (moduleKey) {
    case 'pulse_quarters':
      return `${rounded} appuis en noires / blanches`;
    case 'open_strings':
      return `${rounded} notes sur cordes à vide`;
    case 'eighths':
      return `${rounded} croches régulières`;
    case 'dotted_quarter':
      return `${rounded} figures pointées`;
    case 'syncopation':
      return `${rounded} relances syncopées / silences`;
    case 'bass_clef':
      return `Mélodie lisible en clé de fa`;
    case 'triplets':
      return `${rounded} figures en triolets / ternaire`;
    case 'compound_meter':
      return `Passage en mesure ${sig}`;
    case 'two_sixteenths_eighth':
      return `${rounded} occurrences « 2 doubles + croche » / 16es`;
    case 'sixteenths':
      return `${rounded} attaques galop / doubles-croches`;
    case 'odd_meter':
      return `Mesure asymétrique (${sig})`;
    case 'walking_bass':
      return `${rounded} mesures de marche en noires (≥ 3 notes)`;
    case 'impro_qr':
      return `${rounded} mesures phrasées avec silences (question/réponse)`;
  }
}

const excerptCache = new Map<string, SongsterrExportFile | null>();

function parseSongJsonCached(song: LibrarySong): SongsterrExportFile | null {
  if (!song.songsterrJsonPayload) return null;
  const key = `${song.id}:${song.songsterrJsonPayload.length}`;
  if (excerptCache.has(key)) return excerptCache.get(key) ?? null;
  try {
    const parsed = JSON.parse(song.songsterrJsonPayload) as SongsterrExportFile;
    if (parsed?.format === 'local-music-player.songsterr-import' && Array.isArray(parsed.tracks)) {
      excerptCache.set(key, parsed);
      return parsed;
    }
  } catch {
    // Ignore malformed payload
  }
  excerptCache.set(key, null);
  return null;
}

/**
 * Scans EVERY user-imported song to extract the MOST MOTIVATING 6–8+ bar passage
 * (always > 2 bars whenever the song allows!) rich in the requested rhythm notion.
 */
export function findBestRhythmExcerptsInLibrary(
  songs: LibrarySong[],
  moduleKey: RhythmModuleKey,
  maxResults = 6
): ExtractedRhythmExcerpt[] {
  const results: ExtractedRhythmExcerpt[] = [];

  for (const song of songs) {
    if (song.deletedAt) continue;
    const parsed = parseSongJsonCached(song);
    if (!parsed) continue;
    const bassTrack = pickPrimaryBassTrack(parsed);
    const measures = bassTrack?.measures ?? [];
    if (measures.length < 3) continue;

    // Collect tempo automations across all tracks
    const tempoByBar = new Map<number, number>();
    for (const tr of parsed.tracks) {
      for (const tc of tr.automations?.tempo ?? []) {
        if (typeof tc.measure === 'number' && typeof tc.bpm === 'number' && tc.bpm > 15) {
          if (!tempoByBar.has(tc.measure)) tempoByBar.set(tc.measure, Math.round(tc.bpm));
        }
      }
    }

    let curBpm = tempoByBar.get(0) ?? parsed.song?.tempoBpm ?? song.tempoBpm ?? 110;
    let curSig: [number, number] = parsed.song?.timeSignature ?? [4, 4];
    const barMetrics: BarRhythmMetrics[] = [];

    for (let i = 0; i < measures.length; i++) {
      if (tempoByBar.has(i)) curBpm = tempoByBar.get(i)!;
      const metrics = analyzeSingleMeasure(measures[i], curSig, curBpm);
      curSig = metrics.sig;
      barMetrics.push(metrics);
    }

    // Prefer 8-bar motivating passages; fall back to 6 or 4 bars for shorter songs (always > 2!)
    const windowSize =
      measures.length >= 12 ? 8 : measures.length >= 8 ? 6 : Math.max(4, Math.min(measures.length, 6));

    let bestScore = 0;
    let bestStartIdx = -1;
    let bestRawMatches = 0;
    let bestPlayableBars = 0;

    for (let start = 0; start <= measures.length - windowSize; start++) {
      let featureSum = 0;
      let rawCount = 0;
      let playableBars = 0;
      let varietySum = 0;

      for (let j = start; j < start + windowSize; j++) {
        const bm = barMetrics[j];
        if (bm.activeNotes > 0) {
          playableBars++;
          varietySum += Math.min(4, bm.uniquePitches);
        }
        const fScore = getModuleBarMetric(bm, moduleKey);
        featureSum += fScore;

        // Count concrete user-facing occurrences
        if (moduleKey === 'two_sixteenths_eighth') {
          rawCount += bm.twoSixteenthsEighthCount > 0 ? bm.twoSixteenthsEighthCount : bm.sixteenthCount >= 2 ? 1 : 0;
        } else if (moduleKey === 'sixteenths') {
          rawCount += bm.gallopCount + bm.sixteenthCount;
        } else if (moduleKey === 'dotted_quarter') {
          rawCount += bm.dottedCount;
        } else if (moduleKey === 'syncopation') {
          rawCount += bm.syncopationCount;
        } else if (moduleKey === 'triplets') {
          rawCount += bm.tripletCount;
        } else if (moduleKey === 'eighths') {
          rawCount += bm.eighthCount;
        } else if (moduleKey === 'open_strings') {
          rawCount += bm.openStringCount;
        } else if (moduleKey === 'pulse_quarters') {
          rawCount += bm.quarterCount;
        } else if (moduleKey === 'compound_meter' || moduleKey === 'odd_meter') {
          rawCount += fScore > 0 ? 1 : 0;
        } else if (moduleKey === 'walking_bass' || moduleKey === 'impro_qr') {
          rawCount += fScore > 0 ? 1 : 0;
        } else {
          rawCount += bm.activeNotes > 0 ? 1 : 0;
        }
      }

      // Skip mostly empty intros — demand at least 65% of the window with active bass notes!
      if (playableBars < Math.ceil(windowSize * 0.65)) continue;
      if (featureSum <= 0 || rawCount <= 0) continue;

      // Require meaningful rhythmic presence (not just 1 accidental note in 8 bars)
      if (
        (moduleKey === 'two_sixteenths_eighth' ||
          moduleKey === 'sixteenths' ||
          moduleKey === 'dotted_quarter' ||
          moduleKey === 'triplets' ||
          moduleKey === 'syncopation') &&
        rawCount < 2
      ) {
        continue;
      }

      // Slight bonus for sections with harmonic variety & fuller phrases
      const totalScore = featureSum * 3 + playableBars * 2 + varietySum * 0.8;
      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestStartIdx = start;
        bestRawMatches = rawCount;
        bestPlayableBars = playableBars;
      }
    }

    if (bestStartIdx === -1) continue;

    // Try expanding a motivating 8-bar excerpt up to 12 bars if adjacent bars continue the groove
    let endIdx = bestStartIdx + windowSize - 1;
    while (endIdx + 1 < measures.length && endIdx - bestStartIdx + 1 < 12) {
      const nextBar = barMetrics[endIdx + 1];
      if (nextBar.activeNotes > 0 && getModuleBarMetric(nextBar, moduleKey) >= 2) {
        endIdx++;
      } else {
        break;
      }
    }

    const startBar = bestStartIdx + 1;
    const endBar = endIdx + 1;
    const barCount = endBar - startBar + 1;
    const refBar = barMetrics[bestStartIdx];
    const sigStr = `${refBar.sig[0]}/${refBar.sig[1]}`;
    const sectionLabel = `m.${startBar}–${endBar}`;
    const matchText = formatModuleMatchLabel(moduleKey, bestRawMatches, sigStr);

    results.push({
      song,
      startBar,
      endBar,
      barCount,
      matchCount: bestRawMatches,
      activeBpm: refBar.bpm,
      timeSignatureLabel: sigStr,
      score: bestScore + bestPlayableBars,
      sectionLabel,
      reason: `${barCount} mesures (${sectionLabel}) · ${matchText} · ${refBar.bpm} BPM`,
    });
  }

  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);
}
