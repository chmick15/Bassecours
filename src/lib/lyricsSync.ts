import * as alphaTab from '@coderline/alphatab';
import { SongsterrExportFile, SongsterrTrack } from './songsterrJson';
import { restoreSyllableHyphens } from './syllableJoiner';

export interface TimedLyricCue {
  tick: number;
  endTick: number;
  barIndex: number;
  tickInBar: number;
  barDuration: number;
  text: string;
  altText?: string;
  joinPrev?: boolean;
  /** Première syllabe après une séparation dans le texte. */
  starts?: boolean;
}

interface LyricPhraseToken {
  tick: number;
  endTick: number;
  text: string;
  joinPrev?: boolean;
}

export interface LyricPhrase {
  startTick: number;
  endTick: number;
  barNumber: number;
  tokens: LyricPhraseToken[];
}

const nativeVocalLyricsCache = new WeakMap<alphaTab.model.Score, TimedLyricCue[]>();
/** La piste dont viennent les paroles, et si leur place est douteuse. */
const lyricTrackCache = new WeakMap<alphaTab.model.Score, { index: number; doubtful: boolean }>();
const hydratedSongJsonCache = new WeakMap<alphaTab.model.Score, SongsterrExportFile | null>();

interface NormalizedLyricBlock {
  startBar: number;
  text: string;
}

interface ParsedLyricUnit {
  text: string;
  altText?: string;
  starts?: boolean;
}

/**
 * Les auteurs n'écrivent pas tous les paroles de la même façon. Entre deux mots, un double espace peut vouloir dire :
 * - `usuel` : saute une note ; un retour à la ligne ne saute rien, « a + b » se chante sur une seule note ;
 * - `libre` : rien du tout, c'est une simple séparation (« Three Little Birds ») ;
 * - `strict` : chaque espace en trop saute une note, fin de ligne comprise, et un « + » isolé aussi (« Get Lucky »).
 */
type LyricReading = 'usuel' | 'libre' | 'strict';
/** Caractère invisible posé devant la première syllabe qui suit une séparation. */
const START = '\u2063';

function getTrackLyricBlocks(srcTrack: SongsterrTrack): NormalizedLyricBlock[] {
  const raw = srcTrack.newLyrics;
  if (!raw) return [];

  if (typeof raw === 'string') {
    const cleaned = raw.replace(/\u00a0/g, ' ').replace(/\s+$/, '');
    return cleaned.trim().length > 0 ? [{ startBar: 0, text: cleaned }] : [];
  }

  if (!Array.isArray(raw)) return [];

  return raw
    .map((entry) => {
      const text =
        typeof entry?.text === 'string'
          ? entry.text.replace(/\u00a0/g, ' ').replace(/\s+$/, '')
          : '';
      // Guitar Pro / Songsterr newLyrics offset is 1-based bar number (e.g. offset: 9 -> measure index 8);
      // treat 0 or missing as measure index 0.
      const offsetVal =
        typeof entry?.offset === 'number' && Number.isFinite(entry.offset) ? entry.offset : 1;
      const startBar = offsetVal >= 1 ? Math.floor(offsetVal - 1) : 0;
      return { startBar, text };
    })
    .filter((entry) => entry.text.trim().length > 0)
    .sort((a, b) => a.startBar - b.startBar);
}

/**
 * Parses a Songsterr / Guitar Pro lyric block using alphaTab's native Lyrics tokenizer
 * so hyphenated syllables (e.g. "Ca-li-for--ni-ca-ti-on"), double-space beat skips,
 * "+" word merges ("kind+of"), "___" extenders, and "[Verse 1]" comments match Guitar Pro
 * and Songsterr beat-for-beat.
 */
function parseSongsterrLyricChunks(raw: string, reading: LyricReading): string[] {
  const plain = raw
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, ' ')
    // Strip standalone [Verse 1] / [Pre-Verse 2] lines cleanly so alphaTab never emits a bogus empty skip
    .replace(/^[ \t]*\[[^\]]*\][ \t]*\n+/gm, '')
    // Strip inline [comment]: collapse single surrounding spaces to one, preserve 2+ space skips intact
    .replace(/( *)\[[^\]]*\]( *)/g, (_, before: string, after: string) =>
      before === ' ' && after === ' ' ? ' ' : `${before}${after}`
    )
    .replace(/^\n+/, '')
    .replace(/\s+$/, '');
  const spaced = reading === 'strict'
    ? plain
        .replace(/ \+(?= )/g, ' _')
        .replace(/(\S)(\s{2,}|\n)(?=\S)/g, (_, before: string, gap: string) => `${before} ${'_ '.repeat(gap.length - 1)}${START}`)
    : plain.replace(/(\S)( {2,}|[^\S\n]*\n\s*)(?=[^\s\-_])/g, (_, before: string, gap: string) => `${before}${reading === 'libre' ? ' ' : gap}${START}`);
  const normalized = spaced
    // Separate attached extender underscores (e.g. "on___" -> "on ___") so alphaTab counts every skip beat
    .replace(/([^\s\-_\u2063])(_+)/g, '$1 $2')
    // Some authors put the hyphen before the next syllable ("a -way"): move it where alphaTab expects it
    .replace(/([^\s\-_]) +-(?=[^\s\-_])/g, '$1- ')
    .replace(/ +\+ +/g, '+');

  if (!normalized.trim()) return [];
  // alphaTab's Lyrics._parse skips flushing state 4 (trailing '-') at EOF unless followed by whitespace
  const cleaned = normalized.endsWith('-') ? `${normalized}\n` : normalized;

  const gpLyrics = new alphaTab.model.Lyrics();
  gpLyrics.startBar = 0;
  gpLyrics.text = cleaned;
  gpLyrics.finish(false);

  return (gpLyrics.chunks ?? []).map((chunk) => {
    const trimmed = chunk.trim();
    // Empty chunk or standalone dash(es)/underscore(s) means "skip / sustain this beat"
    if (!trimmed || /^[-_]+$/.test(trimmed)) return '';
    // Collapse Guitar Pro multi-dash sustain tokens (e.g. "for--" -> "for-") for clean display
    return trimmed.replace(/-{2,}/g, '-');
  });
}

function normalizePairToken(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f'-]/gi, '');
}

/**
 * Some Songsterr / Guitar Pro exports flatten two stacked vocal lyric passes for a repeated
 * section (e.g. Chorus x2) beat-by-beat into a single string:
 *   "Good Good times, times, these these are are ... Leave Leave your Your cares cares ..."
 * We collapse ONLY genuine long alternating pair runs (>= 6 consecutive matching pairs with
 * >= 4 distinct words) while preserving any casing/word variation as `altText`.
 * Short intentional lyric repetitions ("yeah yeah", "oh oh", "la la") are never touched.
 */
function collapseRepeatInterleavedChunks(chunks: string[], starts: boolean[]): ParsedLyricUnit[] {
  const units: ParsedLyricUnit[] = [];
  let i = 0;

  while (i < chunks.length) {
    // Try starting a pair run at index i
    let pairCount = 0;
    const distinct = new Set<string>();
    let k = i;

    while (k + 1 < chunks.length) {
      const a = chunks[k];
      const b = chunks[k + 1];
      if (!a || !b) break;
      const na = normalizePairToken(a);
      const nb = normalizePairToken(b);
      if (!na || na !== nb) break;
      pairCount++;
      distinct.add(na);
      k += 2;
    }

    if (pairCount >= 6 && distinct.size >= 4) {
      for (let p = 0; p < pairCount; p++) {
        const first = chunks[i + p * 2];
        const second = chunks[i + p * 2 + 1];
        units.push(
          second && second !== first
            ? { text: first, altText: second, starts: starts[i + p * 2] }
            : { text: first, starts: starts[i + p * 2] }
        );
      }
      i += pairCount * 2;
      continue;
    }

    units.push({ text: chunks[i], starts: starts[i] });
    i++;
  }

  return units;
}

/**
 * In Guitar Pro / Songsterr notation, when walking Pass 1 lyrics linearly across a bar
 * with volta alternate endings, bars restricted to endings OTHER than #1 (e.g. 2nd ending)
 * are skipped until the repeat returns.
 * alphaTab encodes alternateEndings as a bitmask: bit 0 (value 1) = ending 1.
 */
function isSkippedOnFirstPass(bar: alphaTab.model.Bar | null | undefined): boolean {
  const alt = bar?.masterBar?.alternateEndings ?? 0;
  return alt !== 0 && (alt & 1) === 0;
}

/** True when every note of the beat is tied to the previous one: the voice just keeps singing. */
function isHeldNote(beat: alphaTab.model.Beat): boolean {
  return beat.notes.length > 0 && beat.notes.every((n) => n.isTieDestination);
}

function getBeatLocation(
  beat: alphaTab.model.Beat,
  score: alphaTab.model.Score
): {
  tick: number;
  endTick: number;
  barIndex: number;
  tickInBar: number;
  barDuration: number;
} {
  const masterBar = beat.voice?.bar?.masterBar;
  const barIndex = masterBar?.index ?? beat.voice?.bar?.index ?? 0;
  const barStart = masterBar?.start ?? 0;
  const tickInBar = beat.playbackStart || 0;
  const nextBar = score.masterBars[barIndex + 1];
  const barDuration =
    nextBar && nextBar.start > barStart
      ? nextBar.start - barStart
      : Math.max(960, masterBar?.calculateDuration?.() ?? 3840);
  const beatDur = Math.max(120, beat.playbackDuration || 480);
  return {
    tick: barStart + tickInBar,
    endTick: barStart + Math.min(barDuration, tickInBar + beatDur),
    barIndex,
    tickInBar,
    barDuration,
  };
}

interface PlacedUnit {
  beat: alphaTab.model.Beat;
  unit: ParsedLyricUnit;
}

interface Placement {
  placed: PlacedUnit[];
  /** Phrases du texte, et celles qui commencent bien après un silence. */
  phrases: number;
  onRest: number;
  /** Notes chantées et syllabes (sauts compris) : le même nombre, c'est la preuve que la lecture est la bonne. */
  notes: number;
  slots: number;
}

/** La prochaine note qui se chante, et s'il y a un silence avant elle. */
function nextSung(from: alphaTab.model.Beat | null): { beat: alphaTab.model.Beat | null; rest: boolean } {
  let beat = from;
  let rest = false;
  // Strict Guitar Pro / alphaTab beat walking on Pass 1:
  // skip empty/rest/grace beats, tied (held) notes that carry no new syllable, AND volta alternate endings that don't include ending #1.
  while (beat) {
    const silent = beat.isEmpty || beat.isRest || beat.notes.length === 0;
    if (!silent && beat.graceType === alphaTab.model.GraceType.None && !isHeldNote(beat) && !isSkippedOnFirstPass(beat.voice?.bar)) break;
    rest ||= silent;
    beat = beat.nextBeat;
  }
  return { beat, rest };
}

/** Pose chaque syllabe sur la note chantée suivante. */
function placeUnits(first: alphaTab.model.Beat | null, text: string, reading: LyricReading): Placement {
  const marked = parseSongsterrLyricChunks(text, reading);
  const starts = marked.map((c) => c.startsWith(START));
  const units = collapseRepeatInterleavedChunks(restoreSyllableHyphens(marked.map((c) => c.replaceAll(START, ''))), starts);
  const placed: PlacedUnit[] = [];
  let onRest = 0;
  let phrases = 0;
  let notes = 0;
  let { beat, rest } = nextSung(first);
  for (const unit of units) {
    if (!beat) break;
    notes++;
    if (unit.text) {
      placed.push({ beat, unit });
      if (unit.starts) {
        phrases++;
        if (rest) onRest++;
      }
    }
    ({ beat, rest } = nextSung(beat.nextBeat));
  }
  for (; beat; { beat } = nextSung(beat.nextBeat)) notes++;
  return { placed, phrases, onRest, notes, slots: units.length };
}

/**
 * Un chanteur respire entre deux phrases : la bonne lecture est celle où elles commencent après un silence de la mélodie.
 * On ne quitte la lecture usuelle que si une autre gagne nettement, sans perdre de syllabe, ou si elle seule tombe
 * exactement sur le nombre de notes chantées.
 */
function placeLyrics(first: alphaTab.model.Beat | null, text: string): Placement {
  const usual = placeUnits(first, text, 'usuel');
  if (usual.slots === usual.notes) return usual;
  let best = usual;
  for (const reading of ['libre', 'strict'] as const) {
    const other = placeUnits(first, text, reading);
    const gain = other.onRest - usual.onRest;
    if (other.slots === other.notes && gain >= 0) return other;
    if (gain >= 3 && gain >= usual.phrases * 0.15 && other.onRest > best.onRest && other.placed.length >= usual.placed.length) best = other;
  }
  return best;
}

/** Ni le compte des notes, ni les silences ne confirment la place des paroles : elles sont peut-être décalées. */
const isDoubtful = ({ phrases, onRest, notes, slots }: Placement) => Math.abs(slots - notes) > notes * 0.03 && phrases >= 4 && onRest < phrases * 0.5;

/** Ce qu'il faut savoir des paroles d'une chanson qu'on importe. Rien à dire si elles sont bien calées jusqu'au bout. */
export function lyricsWarnings(musicXml: string, songJson: SongsterrExportFile): string[] {
  const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(musicXml), new alphaTab.Settings());
  const cues = getLyricCues(score, songJson);
  const track = lyricTrackCache.get(score);
  if (!cues.length || !track) return [];
  if (track.doubtful) return ['certaines paroles sont peut-être en avance ou en retard : le fichier ne permet pas d’en être sûr.'];
  const sung = score.tracks[track.index].staves[0].bars.filter((bar) => bar.voices[0]?.beats.some((b) => !b.isEmpty && !b.isRest && !isHeldNote(b))).at(-1)?.index ?? 0;
  const last = cues[cues.length - 1].barIndex;
  return last < sung * 0.8 ? [`les paroles du fichier s’arrêtent à la mesure ${last + 1}, le chant continue jusqu’à la mesure ${sung + 1}.`] : [];
}

function barVocalSignature(bar: alphaTab.model.Bar | null | undefined): string {
  const beats = bar?.voices?.[0]?.beats ?? [];
  return beats
    .map((b) => {
      if (b.isEmpty || b.isRest) return `R${b.playbackDuration || 0}`;
      const pitchKey = (b.notes ?? [])
        .map((n) => `${n.string}:${n.fret}`)
        .sort()
        .join(',');
      return `${b.playbackDuration || 0}:${pitchKey}`;
    })
    .join('|');
}

/**
 * When a Songsterr tab author transcribes lyrics on the first Chorus only and leaves
 * later identically-scored Chorus blocks empty (very common in GP exports), mirror ONLY
 * the exact Chorus cues onto later bars whose marker is Chorus/Refrain (or whose entire
 * multi-bar vocal pitch+rhythm sequence is 100% note-for-note identical).
 * Never copies Verses, since Verse 2/3 have different words.
 */
function getSectionLabel(mb: alphaTab.model.MasterBar | undefined): string {
  if (!mb?.section) return '';
  return `${mb.section.text ?? ''} ${mb.section.marker ?? ''}`.trim();
}

function propagateIdenticalChorusLyrics(
  cuesByTick: Map<number, TimedLyricCue>,
  staff: alphaTab.model.Staff,
  score: alphaTab.model.Score
): void {
  const bars = staff.bars;
  if (bars.length < 4 || cuesByTick.size === 0) return;

  const cuesByBar = new Map<number, TimedLyricCue[]>();
  for (const cue of cuesByTick.values()) {
    let list = cuesByBar.get(cue.barIndex);
    if (!list) {
      list = [];
      cuesByBar.set(cue.barIndex, list);
    }
    list.push(cue);
  }
  for (const list of cuesByBar.values()) {
    list.sort((a, b) => a.tickInBar - b.tickInBar);
  }

  // Find contiguous Chorus spans that already carry lyric cues
  interface ChorusTemplate {
    startBar: number;
    length: number;
    sigs: string[];
    relativeCues: Array<{ offset: number; tickInBar: number; text: string; altText?: string }>;
  }

  const templates: ChorusTemplate[] = [];
  for (let bi = 0; bi < bars.length; bi++) {
    const markerText = getSectionLabel(score.masterBars[bi]);
    if (!/\b(chorus|refrain)\b/i.test(markerText)) continue;

    // Gather contiguous bars belonging to this chorus section (up to next marker or repeat end, max 16 bars)
    let end = bi;
    let hasAnyCue = false;
    while (end < bars.length && end - bi < 16) {
      if (end > bi) {
        const nextMarker = getSectionLabel(score.masterBars[end]);
        if (nextMarker.length > 0) break;
      }
      if ((cuesByBar.get(end)?.length ?? 0) > 0) hasAnyCue = true;
      // Stop right after closing repeat bar of this chorus (do not swallow a 2nd ending vamp)
      const isRepEnd = (score.masterBars[end]?.repeatCount ?? 0) > 0;
      end++;
      if (isRepEnd) break;
    }

    const len = end - bi;
    if (!hasAnyCue || len < 2) continue;

    // Le refrain finit parfois sur les premiers mots du couplet : ils ne se recopient pas, leur suite manquerait.
    const inside = Array.from({ length: len }, (_, k) => cuesByBar.get(bi + k) ?? []).flat();
    const lastStart = inside.map((cue) => Boolean(cue.starts)).lastIndexOf(true);
    const cutShort = lastStart > 0 && cuesByBar.get(end)?.[0]?.starts === false;
    const kept = new Set(cutShort ? inside.slice(0, lastStart) : inside);

    const sigs: string[] = [];
    const relativeCues: Array<{ offset: number; tickInBar: number; text: string; altText?: string }> = [];
    for (let k = 0; k < len; k++) {
      sigs.push(barVocalSignature(bars[bi + k]));
      for (const cue of (cuesByBar.get(bi + k) ?? []).filter((c) => kept.has(c))) {
        relativeCues.push({
          offset: k,
          tickInBar: cue.tickInBar,
          text: cue.text,
          altText: cue.altText,
        });
      }
    }

    if (relativeCues.length >= 4 && sigs.some((s) => s.includes(':'))) {
      templates.push({ startBar: bi, length: len, sigs, relativeCues });
    }
    bi = end - 1;
  }

  if (templates.length === 0) return;

  for (const tpl of templates) {
    for (let bi = tpl.startBar + tpl.length; bi + tpl.length <= bars.length; bi++) {
      // Skip if any bar in this candidate window already has lyrics
      let occupied = false;
      for (let k = 0; k < tpl.length; k++) {
        if ((cuesByBar.get(bi + k)?.length ?? 0) > 0) {
          occupied = true;
          break;
        }
      }
      if (occupied) continue;

      // Require 100% note-for-note vocal pitch & rhythm identity across every single bar
      let identical = true;
      for (let k = 0; k < tpl.length; k++) {
        if (barVocalSignature(bars[bi + k]) !== tpl.sigs[k]) {
          identical = false;
          break;
        }
      }
      if (!identical) continue;

      // Mirror the exact verified Chorus cues onto the identical repeated Chorus block
      for (const rc of tpl.relativeCues) {
        const targetBarIdx = bi + rc.offset;
        const mb = score.masterBars[targetBarIdx];
        if (!mb) continue;
        const barStart = mb.start ?? 0;
        const nextMb = score.masterBars[targetBarIdx + 1];
        const barDuration =
          nextMb && nextMb.start > barStart
            ? nextMb.start - barStart
            : Math.max(960, mb.calculateDuration?.() ?? 3840);
        const tick = barStart + rc.tickInBar;
        if (cuesByTick.has(tick)) continue;

        // Try matching exact beat duration on the target bar
        const targetBeat = bars[targetBarIdx]?.voices?.[0]?.beats?.find(
          (b) => Math.abs((b.playbackStart || 0) - rc.tickInBar) <= 10
        );
        const dur = Math.max(120, targetBeat?.playbackDuration || 480);
        const newCue: TimedLyricCue = {
          tick,
          endTick: barStart + Math.min(barDuration, rc.tickInBar + dur),
          barIndex: targetBarIdx,
          tickInBar: rc.tickInBar,
          barDuration,
          text: rc.text,
          altText: rc.altText,
        };
        cuesByTick.set(tick, newCue);
        let list = cuesByBar.get(targetBarIdx);
        if (!list) {
          list = [];
          cuesByBar.set(targetBarIdx, list);
        }
        list.push(newCue);
      }

      bi += tpl.length - 1;
    }
  }
}

/**
 * Checks whether either the alphaTab score already has beat lyrics OR the Songsterr JSON carries non-empty newLyrics.
 */
export function hasAvailableLyrics(
  score: alphaTab.model.Score | null,
  songJson?: SongsterrExportFile | null
): boolean {
  if (songJson?.tracks?.length) {
    const jsonHas = songJson.tracks.some((t) => getTrackLyricBlocks(t).length > 0);
    if (jsonHas) return true;
  }
  if (!score) return false;
  if (nativeVocalLyricsCache.has(score) && (nativeVocalLyricsCache.get(score)?.length ?? 0) > 0) {
    return true;
  }
  for (const track of score.tracks) {
    for (const staff of track.staves) {
      for (const bar of staff.bars) {
        for (const voice of bar.voices) {
          for (const beat of voice.beats) {
            if (beat.lyrics && beat.lyrics.some((l) => l && l.trim().length > 0)) {
              return true;
            }
          }
        }
      }
    }
  }
  return false;
}

/**
 * Extracts exact tick- & bar-indexed lyric cues from Songsterr newLyrics (parsed via
 * alphaTab's native Guitar Pro Lyrics engine) or from native GP/MusicXML beat lyrics.
 * Handles:
 *  - Songsterr/GP hyphenated syllables, "+" merges, "___" extenders, double-space skips
 *  - Flattened multi-pass repeated Chorus pairs (e.g. "Good Good times, times, ...")
 *  - Skipping 2nd+ volta alternate endings during Pass 1 beat walk
 *  - Mirroring identical Chorus-only lyrics onto later note-for-note identical Chorus blocks
 *
 * We intentionally do NOT mutate solo instrument beat.lyrics so alphaTab never collides
 * above-staff EffectLyrics with section markers or squishes TAB beat widths; ScoreLyricsOverlay
 * renders these exact cues cleanly underneath every TAB system row.
 */
export function getLyricCues(
  score: alphaTab.model.Score | null,
  songJson?: SongsterrExportFile | null
): TimedLyricCue[] {
  if (!score) return [];

  const existingCached = nativeVocalLyricsCache.get(score);
  const alreadyHydratedSameJson =
    existingCached && (!songJson || hydratedSongJsonCache.get(score) === songJson);
  if (alreadyHydratedSameJson) {
    return existingCached;
  }

  let bestCues: TimedLyricCue[] = [];
  let bestScore = -1;

  // 1. Parse Songsterr JSON newLyrics directly with alphaTab's Guitar Pro Lyrics tokenizer
  if (songJson?.tracks?.length) {
    songJson.tracks.forEach((srcTrack, ti) => {
      const targetTrack = score.tracks[ti];
      const staff = targetTrack?.staves?.[0];
      if (!targetTrack || !staff) return;

      const blocks = getTrackLyricBlocks(srcTrack);
      if (blocks.length === 0) return;

      const cuesByTick = new Map<number, TimedLyricCue>();
      let doubtful = false;
      for (const block of blocks) {
        if (block.startBar >= staff.bars.length) continue;
        const placement = placeLyrics(staff.bars[block.startBar]?.voices[0]?.beats[0] ?? null, block.text);
        doubtful ||= isDoubtful(placement);
        for (const { beat, unit } of placement.placed) {
          const loc = getBeatLocation(beat, score);
          // A syllable lasts as long as its note is held, within the bar
          for (let held = beat.nextBeat; held && isHeldNote(held); held = held.nextBeat) {
            if (held.voice.bar.index !== loc.barIndex) break;
            loc.endTick = Math.max(loc.endTick, getBeatLocation(held, score).endTick);
          }
          const existing = cuesByTick.get(loc.tick);
          if (!existing) {
            cuesByTick.set(loc.tick, {
              tick: loc.tick,
              endTick: loc.endTick,
              barIndex: loc.barIndex,
              tickInBar: loc.tickInBar,
              barDuration: loc.barDuration,
              text: unit.text,
              altText: unit.altText,
              starts: unit.starts,
            });
          } else if (!existing.altText && unit.text !== existing.text) {
            // Stacked multi-line newLyrics sharing the same startBar (Pass 1 on line 1, Pass 2 on line 2)
            existing.altText = unit.text;
          }
        }
      }

      propagateIdenticalChorusLyrics(cuesByTick, staff, score);

      const cues = [...cuesByTick.values()].sort((a, b) => a.tick - b.tick);
      if (cues.length === 0) return;
      const explicitVocal = srcTrack.isVocalTrack === true;
      const namedVocal =
        /vocal|voice|chant|sing|telefunken|choir|ch[oœ]ur|vox|lyrics?|melody/i.test(
          `${srcTrack.instrument ?? ''} ${srcTrack.name ?? ''} ${targetTrack.name ?? ''}`
        );
      const rank = cues.length + (explicitVocal ? 100000 : namedVocal ? 10000 : 0);
      if (rank > bestScore) {
        bestScore = rank;
        bestCues = cues;
        lyricTrackCache.set(score, { index: ti, doubtful });
      }
    });
    hydratedSongJsonCache.set(score, songJson);
  }

  // 2. Fallback: collect native beat.lyrics embedded in GP/MusicXML/alphaTex files
  if (bestCues.length === 0) {
    for (const track of score.tracks) {
      const cuesByTick = new Map<number, TimedLyricCue>();
      for (const staff of track.staves) {
        for (const bar of staff.bars) {
          const voice = bar.voices[0];
          if (!voice) continue;
          for (const beat of voice.beats) {
            const line = beat.lyrics?.find(
              (l) => typeof l === 'string' && l.trim().length > 0
            );
            if (!line) continue;
            const clean = line.trim().replace(/-{2,}/g, '-');
            if (!clean || /^[-_]+$/.test(clean)) continue;
            const loc = getBeatLocation(beat, score);
            if (!cuesByTick.has(loc.tick)) {
              cuesByTick.set(loc.tick, {
                tick: loc.tick,
                endTick: loc.endTick,
                barIndex: loc.barIndex,
                tickInBar: loc.tickInBar,
                barDuration: loc.barDuration,
                text: clean,
              });
            }
          }
        }
      }
      const cues = [...cuesByTick.values()].sort((a, b) => a.tick - b.tick);
      if (cues.length === 0) continue;
      const isVocal = /vocal|voice|chant|sing|telefunken|choir|ch[oœ]ur|vox|lyrics?|melody/i.test(
        track.name || ''
      );
      const rank = cues.length + (isVocal ? 10000 : 0);
      if (rank > bestScore) {
        bestScore = rank;
        bestCues = cues;
      }
    }
  }

  // Refine endTick so consecutive syllables don't overlap, and tag hyphen continuation
  for (let i = 0; i < bestCues.length; i++) {
    bestCues[i].joinPrev = i > 0 && bestCues[i - 1].text.endsWith('-');
    if (i + 1 < bestCues.length && bestCues[i + 1].tick > bestCues[i].tick) {
      // Extend lightly to meet the next cue if within a reasonable legato gap, or cap to next tick
      const nextTick = bestCues[i + 1].tick;
      const gap = nextTick - bestCues[i].tick;
      if (bestCues[i].endTick > nextTick) {
        bestCues[i].endTick = nextTick;
      } else if (gap <= 1920) {
        bestCues[i].endTick = Math.max(bestCues[i].endTick, nextTick);
      }
    }
  }

  // Keep beat.lyrics cleared on the score so alphaTab never draws overlapping above-staff text
  for (const track of score.tracks) {
    for (const staff of track.staves) {
      for (const bar of staff.bars) {
        for (const voice of bar.voices) {
          for (const beat of voice.beats) {
            if (beat.lyrics) {
              beat.lyrics = null;
            }
          }
        }
      }
    }
  }

  nativeVocalLyricsCache.set(score, bestCues);
  return bestCues;
}

/**
 * Minimal structural subset of alphaTab.midi.MidiTickLookup (api.tickCache).
 */
interface MidiTickLookupLike {
  masterBars?: Array<{
    start: number;
    end: number;
    masterBar: alphaTab.model.MasterBar;
  }>;
  getMasterBarStart?: (bar: alphaTab.model.MasterBar) => number;
}

/**
 * Converts an unrolled MIDI playback tick (args.currentTick from alphaTab playerPositionChanged)
 * back to the corresponding written score tick (masterBar.start + offset), so written-score
 * overlays stay locked onto the exact syllable across every repeat and volta ending.
 */
export function midiTickToScoreTick(
  tickCache: MidiTickLookupLike | null | undefined,
  midiTick: number
): number {
  const mbs = tickCache?.masterBars;
  if (!mbs || mbs.length === 0) return midiTick;

  let lo = 0;
  let hi = mbs.length - 1;
  let found = mbs[0];
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const entry = mbs[mid];
    if (entry.start <= midiTick) {
      found = entry;
      if (midiTick < entry.end) break;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  const barOffset = Math.max(0, midiTick - found.start);
  const barLen = Math.max(1, found.end - found.start);
  return found.masterBar.start + Math.min(barLen, barOffset);
}

/**
 * Converts a written score tick (e.g. from clicking a syllable in ScoreLyricsOverlay)
 * to its first unrolled MIDI playback tick for seeking via api.tickPosition.
 */
export function scoreTickToMidiTick(
  tickCache: MidiTickLookupLike | null | undefined,
  score: alphaTab.model.Score | null | undefined,
  scoreTick: number
): number {
  const mbs = tickCache?.masterBars;
  const masterBars = score?.masterBars;
  if (!mbs?.length || !masterBars?.length) return scoreTick;

  let targetMb = masterBars[0];
  for (let i = 0; i < masterBars.length; i++) {
    if (masterBars[i].start <= scoreTick) {
      targetMb = masterBars[i];
    } else {
      break;
    }
  }

  const offsetInBar = Math.max(0, scoreTick - targetMb.start);
  if (typeof tickCache?.getMasterBarStart === 'function') {
    const startMidi = tickCache.getMasterBarStart(targetMb);
    if (Number.isFinite(startMidi) && startMidi >= 0) {
      return startMidi + offsetInBar;
    }
  }
  const firstEntry = mbs.find((e) => e.masterBar.index === targetMb.index);
  return firstEntry ? firstEntry.start + offsetInBar : scoreTick;
}

/**
 * Expands written-score lyric cues onto alphaTab's exact unrolled MIDI playback timeline
 * (handling repeats, volta alternate endings, D.S./D.C., and Pass-2 altText variations).
 */
export function buildPlaybackLyricCues(
  scoreCues: TimedLyricCue[],
  score: alphaTab.model.Score | null,
  tickCache: MidiTickLookupLike | null | undefined
): TimedLyricCue[] {
  if (!scoreCues.length) return [];

  let lookup = tickCache;
  if ((!lookup?.masterBars || lookup.masterBars.length === 0) && score) {
    try {
      const settings = new alphaTab.Settings();
      const midi = new alphaTab.midi.MidiFile();
      const handler = new alphaTab.midi.AlphaSynthMidiFileHandler(midi);
      const gen = new alphaTab.midi.MidiFileGenerator(score, settings, handler);
      gen.generate();
      lookup = gen.tickLookup;
    } catch {
      return scoreCues;
    }
  }

  const mbs = lookup?.masterBars;
  if (!mbs || mbs.length === 0) return scoreCues;

  const cuesByBar = new Map<number, TimedLyricCue[]>();
  for (const cue of scoreCues) {
    let list = cuesByBar.get(cue.barIndex);
    if (!list) {
      list = [];
      cuesByBar.set(cue.barIndex, list);
    }
    list.push(cue);
  }
  for (const list of cuesByBar.values()) {
    list.sort((a, b) => a.tickInBar - b.tickInBar);
  }

  const seenCountByBar = new Map<number, number>();
  const playbackCues: TimedLyricCue[] = [];

  for (const entry of mbs) {
    const barIdx = entry.masterBar.index;
    const passCount = seenCountByBar.get(barIdx) ?? 0;
    seenCountByBar.set(barIdx, passCount + 1);

    const barCues = cuesByBar.get(barIdx);
    if (!barCues?.length) continue;

    const barSpan = Math.max(1, entry.end - entry.start);
    for (const cue of barCues) {
      const tick = entry.start + Math.min(barSpan - 1, Math.max(0, cue.tickInBar));
      const rawDur = Math.max(120, cue.endTick - cue.tick);
      const endTick = Math.min(entry.end, tick + rawDur);
      const text = passCount >= 1 && cue.altText ? cue.altText : cue.text;
      playbackCues.push({
        tick,
        endTick,
        barIndex: barIdx,
        tickInBar: cue.tickInBar,
        barDuration: cue.barDuration,
        text,
        joinPrev: cue.joinPrev,
      });
    }
  }

  // Refine endTick across repeat boundaries (e.g. m.17 -> Pass 2 m.10) so fills never overlap
  for (let i = 0; i < playbackCues.length; i++) {
    playbackCues[i].joinPrev = i > 0 && playbackCues[i - 1].text.endsWith('-');
    if (i + 1 < playbackCues.length && playbackCues[i + 1].tick > playbackCues[i].tick) {
      const nextTick = playbackCues[i + 1].tick;
      const gap = nextTick - playbackCues[i].tick;
      if (playbackCues[i].endTick > nextTick) {
        playbackCues[i].endTick = nextTick;
      } else if (gap <= 1920) {
        playbackCues[i].endTick = Math.max(playbackCues[i].endTick, nextTick);
      }
    }
  }

  return playbackCues.length > 0 ? playbackCues : scoreCues;
}

/**
 * Groups lyric cues (either written-score or unrolled MIDI playback cues) into natural
 * musical karaoke phrases while preserving exact ticks for drift-free highlighting.
 */
export function buildLyricPhrases(
  cues: TimedLyricCue[],
  score: alphaTab.model.Score | null
): LyricPhrase[] {
  if (!cues.length) return [];

  const sectionStarts = new Set<number>();
  if (score?.masterBars?.length) {
    for (const mb of score.masterBars) {
      if (getSectionLabel(mb).length > 0) {
        sectionStarts.add(mb.index);
      }
    }
  }

  const phrases: LyricPhrase[] = [];
  let current: LyricPhrase | null = null;
  let prevJoinNext = false;
  let prevCue: TimedLyricCue | null = null;

  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i];
    const clean = cue.text.replace(/\s+/g, ' ').trim();
    if (!clean || /^[-_]+$/.test(clean)) continue;

    const gap = prevCue ? cue.tick - prevCue.endTick : 0;
    const rawGap = prevCue ? cue.tick - prevCue.tick : 0;
    const tokenCount = current?.tokens.length ?? 0;
    const prevText = current?.tokens[current.tokens.length - 1]?.text ?? '';
    const endsSentence = Boolean(current) && !prevJoinNext && /[.!?]$/.test(prevText);
    const currEndsSentence = /[.!?]$/.test(clean);
    const enteredNewSection =
      Boolean(prevCue) &&
      cue.barIndex !== prevCue!.barIndex &&
      sectionStarts.has(cue.barIndex) &&
      !prevJoinNext &&
      tokenCount >= 2;
    // Detect genuine bar skips in timeline space (never split merely because a repeat looped back to a lower barIndex)
    const longTimelineGap = Boolean(prevCue) && rawGap >= 5760;
    // Don't strand a closing single word (e.g. "friends.") on the start of the next sentence
    const keepClosingWord =
      currEndsSentence &&
      !enteredNewSection &&
      !longTimelineGap &&
      rawGap <= 3840 &&
      tokenCount > 0 &&
      tokenCount <= 10;

    const shouldBreak =
      !current ||
      longTimelineGap ||
      enteredNewSection ||
      (endsSentence && tokenCount >= 3) ||
      (!keepClosingWord &&
        (rawGap >= 2880 || // 3+ quarter notes between attacks starts a new phrase
          (gap >= 960 && tokenCount >= 3) || // Full quarter-note rest after a phrase
          (!prevJoinNext && tokenCount >= 14)));

    if (shouldBreak) {
      if (current) phrases.push(current);
      current = {
        startTick: cue.tick,
        endTick: cue.endTick,
        barNumber: cue.barIndex + 1,
        tokens: [],
      };
      prevJoinNext = false;
    }

    current!.tokens.push({
      tick: cue.tick,
      endTick: cue.endTick,
      text: clean,
      joinPrev: prevJoinNext,
    });
    current!.endTick = Math.max(current!.endTick, cue.endTick);
    prevJoinNext = clean.endsWith('-');
    prevCue = cue;
  }

  if (current) phrases.push(current);
  return phrases;
}

/**
 * Applies a user-controlled per-song timing calibration (in written score ticks,
 * e.g. ±480 = half beat, ±960 = quarter beat, ±3840 = 4/4 measure) without mutating
 * the cached parsed cues. Useful for community tabs with imperfect lyric offsets.
 */
export function shiftLyricCuesByTicks(
  cues: TimedLyricCue[],
  score: alphaTab.model.Score | null,
  offsetTicks: number
): TimedLyricCue[] {
  if (!cues.length || !offsetTicks || !Number.isFinite(offsetTicks)) return cues;
  const masterBars = score?.masterBars;
  if (!masterBars?.length) {
    return cues
      .map((cue) => ({
        ...cue,
        tick: Math.max(0, cue.tick + offsetTicks),
        endTick: Math.max(120, cue.endTick + offsetTicks),
      }))
      .sort((a, b) => a.tick - b.tick);
  }

  const lastMb = masterBars[masterBars.length - 1];
  const lastEnd = (lastMb.start ?? 0) + Math.max(960, lastMb.calculateDuration?.() ?? 3840);
  const shifted: TimedLyricCue[] = [];

  for (const cue of cues) {
    const newTick = Math.round(cue.tick + offsetTicks);
    if (newTick < 0 || newTick >= lastEnd) continue;

    // Binary search owning masterBar for newTick
    let lo = 0;
    let hi = masterBars.length - 1;
    let barIdx = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if ((masterBars[mid].start ?? 0) <= newTick) {
        barIdx = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }

    const mb = masterBars[barIdx];
    const barStart = mb.start ?? 0;
    const nextMb = masterBars[barIdx + 1];
    const barDuration =
      nextMb && nextMb.start > barStart
        ? nextMb.start - barStart
        : Math.max(960, mb.calculateDuration?.() ?? 3840);
    const tickInBar = Math.max(0, newTick - barStart);
    const dur = Math.max(120, cue.endTick - cue.tick);

    shifted.push({
      ...cue,
      tick: newTick,
      endTick: Math.min(lastEnd, newTick + dur),
      barIndex: barIdx,
      tickInBar,
      barDuration,
    });
  }

  return shifted.sort((a, b) => a.tick - b.tick);
}

/** Syllable as sung text: the hyphen that links it to the next syllable is only a marker. */
export function displaySyllable(tokens: LyricPhraseToken[], index: number): string {
  const text = tokens[index].text;
  return tokens[index + 1]?.joinPrev ? text.replace(/-$/, '') : text;
}
