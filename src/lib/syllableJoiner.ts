/**
 * Many tab authors write sung syllables separated by plain spaces ("Pic tures") instead of
 * hyphens ("Pic-tures"). This module finds which syllables belong together and puts the
 * hyphens back, so the rest of the app can treat every song the same way.
 */
interface WordLists {
  common: Set<string>;
  other: Set<string>;
}

let words: WordLists | null = null;
let loading: Promise<void> | null = null;

/** Real one- and two-letter words: anything else that short is a syllable. */
const SHORT_WORDS = new Set(
  'a i o am an as at be by do go ha he hi if in is it me my no of oh ok on or so to uh up us we ya ye yo ah ow'.split(' ')
);

/** Words whose syllables are all real words, yet practically never sung as separate words. */
const ALWAYS_ONE_WORD = new Set(
  (
    'about above across ago alone another anybody anyone anything because become before behind being believe ' +
    'between beyond cannot everybody everyone everything everywhere forever forget goodbye herself himself inside ' +
    'into itself myself nobody nothing outside person playback reason season somebody somehow someone something ' +
    'somewhere themselves today together tomorrow tonight wireless within without yourself'
  ).split(' ')
);

/** Loads the word lists once. Never throws: without them, syllables simply stay separate. */
export function loadSyllableDictionary(): Promise<void> {
  if (words) return Promise.resolve();
  loading ??= import('../data/englishWords')
    .then((m) => {
      words = { common: new Set(m.COMMON_WORDS.split(' ')), other: new Set(m.OTHER_WORDS.split(' ')) };
    })
    .catch(() => {
      loading = null;
    });
  return loading;
}

const bare = (text: string) =>
  text.toLowerCase().replace(/[’`]/g, "'").replace(/^[^a-z']+|[^a-z']+$/g, '');

const isCommon = (w: string, lists: WordLists) =>
  w.length <= 2 ? SHORT_WORDS.has(w) : lists.common.has(w);

/** Cost of reading `w` as one word, or null when it is not a known word. */
function wordCost(w: string, lists: WordLists): number | null {
  const forms = [w, w.replace(/^'+|'+$/g, '')];
  if (/in'$/.test(w)) forms.push(`${w.slice(0, -1)}g`); // comin' -> coming
  if (forms.some((f) => lists.common.has(f))) return 1;
  if (forms.some((f) => lists.other.has(f))) return 1.5;
  return null;
}

const MAX_SYLLABLES = 6;

/**
 * Returns the same syllables, with "-" added to those that continue into the next one.
 * The number and order of syllables never change, so neither does their timing.
 */
export function restoreSyllableHyphens(chunks: string[]): string[] {
  const lists = words;
  const sung = chunks.filter(Boolean);
  if (!lists || sung.length < 8) return chunks;
  // The author already marks syllables: trust them
  if (sung.filter((c) => c.endsWith('-')).length > sung.length * 0.02) return chunks;
  // Not English: leave untouched rather than guess
  if (sung.filter((c) => isCommon(bare(c), lists)).length < sung.length * 0.5) return chunks;

  const n = chunks.length;
  const best: number[] = new Array(n + 1).fill(Infinity);
  const from: number[] = new Array(n + 1).fill(0);
  best[0] = 0;

  for (let end = 1; end <= n; end++) {
    const single = bare(chunks[end - 1]);
    const singleCost = !chunks[end - 1]
      ? 0
      : isCommon(single, lists)
      ? 1
      : single.length > 2 && wordCost(single, lists) !== null
      ? 1.6
      : 4;
    best[end] = best[end - 1] + singleCost;
    from[end] = end - 1;

    for (let start = end - 2; start >= Math.max(0, end - MAX_SYLLABLES); start--) {
      // A word never spans a held note, a punctuation mark or a capital letter
      if (!/[a-z']$/i.test(chunks[start]) || !/^['’]?[a-z]/.test(chunks[start + 1])) break;
      const group = chunks.slice(start, end);
      const joined = group.map(bare).join('');
      const known = wordCost(joined, lists);
      if (known === null) continue;
      // On a tie, leave real words alone: "we re-mem-ber", not "we-re mem-ber"
      const cost = known + (isCommon(bare(group[0]), lists) ? 0.2 : 0);
      if (!ALWAYS_ONE_WORD.has(joined) && group.every((g) => isCommon(bare(g), lists))) continue;
      if (best[start] + cost < best[end]) {
        best[end] = best[start] + cost;
        from[end] = start;
      }
    }
  }

  const result = [...chunks];
  for (let end = n; end > 0; end = from[end]) {
    for (let i = from[end]; i < end - 1; i++) result[i] = `${result[i]}-`;
  }
  return result;
}
