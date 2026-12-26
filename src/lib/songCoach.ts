import type { LibrarySong } from './libraryStore';
import { pickBassTrack, type SongsterrExportFile } from './songsterrJson';

/**
 * Relie le parcours aux chansons importées : lit la vraie ligne de basse, trouve les
 * 4 mesures qui illustrent la notion de la semaine et en tire des versions plus simples.
 * Rien n'est inventé : chaque note proposée vient du morceau.
 */
interface CoachNote {
  on: number; // position dans la mesure, en noires
  dur: number;
  midi: number;
  dead: boolean;
  tied: boolean;
}

interface CoachBar {
  sig: [number, number];
  length: number;
  bpm: number;
  section: string;
  sectionStart: boolean;
  valid: boolean;
  notes: CoachNote[];
  rests: number;
  tex: string[]; // version originale, un jeton par temps
  rhythmTex: string[]; // même rythme sur une corde à vide
}

interface CoachSong {
  tuning: number[];
  bars: CoachBar[];
}

export interface SongPassage {
  song: LibrarySong;
  startBar: number;
  endBar: number;
  section: string;
  bpm: number;
  /** Nombre de mesures du passage où la notion est présente. */
  matches: number;
  /** Faux si le morceau ne contient pas la notion : le passage sert alors de révision. */
  exact: boolean;
  /** Ce qui a été trouvé, en français. */
  found: string;
  /** Notes par seconde, au tempo réel. */
  speed: number;
  /** Part du tempo réel conseillée pour commencer. */
  startPercent: number;
  fit: 'accessible' | 'ralentir' | 'exigeant';
}

export interface PassageVersion {
  id: 'simple' | 'rythme' | 'complet';
  title: string;
  description: string;
  alphaTex: string;
  paliers: number[];
}

const STANDARD = [43, 38, 33, 28];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const MAJOR_FR = ['Do', 'Réb', 'Ré', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si'];
const MINOR_FR = ['Do', 'Do#', 'Ré', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'Sib', 'Si'];
const near = (a: number, b: number) => Math.abs(a - b) < 0.02;
const pitchName = (midi: number) => `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;

/** Case la plus proche de la tête du manche, sur une basse 4 cordes standard. */
function place(midi: number): [number, number] {
  let m = midi;
  while (m < 28) m += 12;
  while (m > 62) m -= 12;
  const s = STANDARD.findIndex((open) => m >= open);
  return [m - STANDARD[s], s + 1];
}

function readBass(file: SongsterrExportFile): CoachSong | null {
  const track = pickBassTrack(file.tracks ?? []);
  const measures = track?.measures ?? [];
  if (!track || measures.length < 4) return null;
  const source = track.tuning?.length ? track.tuning : STANDARD;
  const keepFrets = source.length <= 5;
  const tuning = keepFrets ? source : STANDARD;
  const lowString = tuning.length;

  const tempos = new Map<number, number>();
  for (const t of file.tracks) for (const c of t.automations?.tempo ?? []) {
    if (typeof c.measure === 'number' && c.bpm && c.bpm > 15 && !tempos.has(c.measure)) tempos.set(c.measure, c.bpm);
  }

  let sig: [number, number] = file.song?.timeSignature ?? [4, 4];
  let bpm = file.song?.tempoBpm || 100;
  let section = '';
  const bars = measures.map((m, index): CoachBar => {
    if (m.signature?.[0] && m.signature[1]) sig = m.signature;
    bpm = tempos.get(index) ?? bpm;
    const marker = m.marker?.text?.trim();
    if (marker) section = marker;
    const length = (sig[0] * 4) / sig[1];
    const notes: CoachNote[] = [];
    const tex: string[] = [];
    const rhythmTex: string[] = [];
    let on = 0;
    let rests = 0;
    let valid = true;
    for (const b of m.voices?.[0]?.beats ?? []) {
      if (b.grace || b.graceNote) continue;
      const dur = b.duration?.[1] ? (b.duration[0] / b.duration[1]) * 4 : 0;
      const dots = b.dots ?? 0;
      const tuplet = b.tuplet && b.tuplet > 1 ? b.tuplet : 0;
      // La durée du fichier inclut déjà points et n-olets : on retrouve la figure écrite.
      const plain = (dur / (dots === 2 ? 1.75 : dots === 1 ? 1.5 : 1)) * (tuplet === 3 || tuplet === 6 ? 1.5 : 1);
      const denom = Math.round(4 / plain);
      if (!dur || ![1, 2, 4, 8, 16, 32].includes(denom) || (tuplet && tuplet !== 3 && tuplet !== 6)) valid = false;
      const props = [dots === 2 ? 'dd' : dots === 1 ? 'd' : '', tuplet ? `tu ${tuplet}` : ''].filter(Boolean).join(' ');
      const suffix = `.${denom}${props ? ` {${props}}` : ''}`.replace(' {', '{');
      const played = (b.notes ?? []).filter((n) => !n.rest && typeof n.fret === 'number' && typeof n.string === 'number');
      if (b.rest || played.length === 0) {
        rests++;
        tex.push(`r${suffix}`);
        rhythmTex.push(`r${suffix}`);
      } else {
        const heads = played.map((n) => {
          const midi = (source[n.string!] ?? NaN) + n.fret!;
          if (!Number.isFinite(midi)) valid = false;
          notes.push({ on, dur, midi, dead: Boolean(n.dead), tied: Boolean(n.tie) });
          const [fret, string] = keepFrets ? [n.fret!, n.string! + 1] : place(midi);
          return `${n.tie ? '-' : n.dead ? 'x' : fret}.${string}`;
        });
        tex.push(`${heads.length > 1 ? `(${heads.join(' ')})` : heads[0]}${suffix}`);
        const first = played[0];
        rhythmTex.push(`${first.tie ? '-' : first.dead ? 'x' : '0'}.${lowString}${suffix}`);
      }
      on += dur;
    }
    if (!near(on, length)) valid = false;
    return { sig, length, bpm, section, sectionStart: Boolean(marker), valid, notes, rests, tex, rhythmTex };
  });
  return { tuning, bars };
}

const cache = new Map<string, CoachSong | null>();
function getCoachSong(song: LibrarySong): CoachSong | null {
  const raw = song.songsterrJsonPayload;
  if (!raw) return null;
  const key = `${song.id}:${raw.length}:${song.contentHash ?? ''}`;
  if (!cache.has(key)) {
    let value: CoachSong | null = null;
    try {
      value = readBass(JSON.parse(raw) as SongsterrExportFile);
    } catch {
      // Fichier illisible : le morceau reste jouable, il n'est simplement pas analysé.
    }
    cache.set(key, value);
  }
  return cache.get(key) ?? null;
}

// ───────────── Reconnaissance des notions ─────────────

const attacks = (b: CoachBar) => b.notes.filter((n) => !n.tied);
const pitched = (b: CoachBar) => attacks(b).filter((n) => !n.dead);
const frac = (n: number) => ((n % 1) + 1) % 1;
const onBeat = (n: CoachNote) => near(frac(n.on), 0) || near(frac(n.on), 1);
const isEighthOff = (n: CoachNote) => near(frac(n.on), 0.5);
const isSixteenthOff = (n: CoachNote) => near(frac(n.on), 0.25) || near(frac(n.on), 0.75);
const isTriplet = (n: CoachNote) => near(frac(n.on), 1 / 3) || near(frac(n.on), 2 / 3);
const pcs = (bars: CoachBar[]) => new Set(bars.flatMap((b) => b.notes.filter((n) => !n.dead).map((n) => n.midi % 12)));
const hasInterval = (b: CoachBar, semis: number) => {
  const p = pitched(b);
  return p.some((n) => p.some((o) => o.midi - n.midi === semis));
};
const triadOf = (b: CoachBar): 'majeur' | 'mineur' | null => {
  const first = pitched(b)[0];
  if (!first) return null;
  const set = pcs([b]);
  const has = (i: number) => set.has((first.midi + i) % 12);
  return !has(7) ? null : has(4) && !has(3) ? 'majeur' : has(3) && !has(4) ? 'mineur' : null;
};
/** Plusieurs gammes peuvent convenir à 4 mesures : on garde celle qui colle le mieux au morceau entier. */
const scaleRoot = (set: Set<number>, scale: number[], all: CoachBar[]) => {
  const weights = songWeights(all);
  let best = -1;
  let bestScore = -1;
  for (let r = 0; r < 12; r++) {
    if (![...set].every((p) => scale.includes((p - r + 12) % 12))) continue;
    const score = scale.reduce((t, i) => t + weights[(r + i) % 12], 0);
    if (score > bestScore) [best, bestScore] = [r, score];
  }
  return best;
};
const weightCache = new WeakMap<CoachBar[], number[]>();
const songWeights = (all: CoachBar[]) => {
  let w = weightCache.get(all);
  if (!w) {
    w = Array<number>(12).fill(0);
    for (const b of all) for (const n of b.notes) if (!n.dead) w[n.midi % 12] += n.dur;
    weightCache.set(all, w);
  }
  return w;
};
const shapeCache = new WeakMap<CoachBar[], Map<string, number>>();
const shapeCounts = (all: CoachBar[]) => {
  let m = shapeCache.get(all);
  if (!m) {
    m = new Map();
    for (const b of all) m.set(shape(b, true), (m.get(shape(b, true)) ?? 0) + 1);
    shapeCache.set(all, m);
  }
  return m;
};
const shape = (b: CoachBar, absolute: boolean) => {
  const p = attacks(b);
  if (p.length < 3) return '';
  const base = absolute ? 0 : p[0].midi;
  return p.map((n) => `${n.on.toFixed(2)}:${n.dead ? 'x' : n.midi - base}`).join('|');
};
const beatsWith = (b: CoachBar, offsets: number[]) => {
  let count = 0;
  for (let beat = 0; beat < Math.floor(b.length); beat++) {
    const ons = attacks(b).filter((n) => n.on >= beat - 0.01 && n.on < beat + 0.99).map((n) => n.on - beat);
    if (ons.length === offsets.length && ons.every((o, i) => near(o, offsets[i]))) count++;
  }
  return count;
};
const every = (window: CoachBar[], test: (b: CoachBar, i: number) => boolean) => window.filter(test).length;

type Finding = { matches: number; found: string };
interface Focus {
  /** Ce que la leçon demande de repérer dans une chanson. */
  look: string;
  find: (window: CoachBar[], all: CoachBar[], start: number) => Finding;
}
const count = (matches: number, what: string): Finding => ({ matches, found: `${matches} mesure${matches > 1 ? 's' : ''} sur 4 ${what}` });

const FOCUS: Record<string, Focus> = {
  temps: {
    look: 'des notes qui tombent toutes sur les temps',
    find: (w) => count(every(w, (b) => pitched(b).length > 0 && attacks(b).every(onBeat)), 'avec toutes les notes sur les temps'),
  },
  croches: {
    look: 'des croches régulières',
    find: (w) => count(every(w, (b) => { const a = attacks(b); return a.length >= b.length * 1.5 && a.every((n) => onBeat(n) || isEighthOff(n)); }), 'en croches régulières'),
  },
  quinteOctave: {
    look: 'une quinte ou une octave dans la même mesure',
    find: (w) => count(every(w, (b) => hasInterval(b, 7) || hasInterval(b, 12)), 'avec une quinte ou une octave'),
  },
  octave: {
    look: 'une fondamentale et son octave',
    find: (w) => count(every(w, (b) => hasInterval(b, 12)), 'avec une octave'),
  },
  pentatonique: {
    look: 'un passage qui tient dans une pentatonique',
    find: (w, all) => {
      const set = pcs(w);
      const r = set.size >= 4 ? scaleRoot(set, [0, 3, 5, 7, 10], all) : -1;
      return r < 0 ? count(0, '') : { matches: 4, found: `toutes les notes sont dans la pentatonique de ${MINOR_FR[r]} mineur (les mêmes notes que celle de ${MAJOR_FR[(r + 3) % 12]} majeur)` };
    },
  },
  majeure: {
    look: 'un passage qui tient dans une gamme majeure',
    find: (w, all) => {
      const set = pcs(w);
      const r = set.size >= 5 ? scaleRoot(set, [0, 2, 4, 5, 7, 9, 11], all) : -1;
      return r < 0 ? count(0, '') : { matches: 4, found: `toutes les notes sont dans la gamme de ${MAJOR_FR[r]} majeur (les mêmes notes que ${MINOR_FR[(r + 9) % 12]} mineur naturel)` };
    },
  },
  mineure: {
    look: 'un passage qui tient dans une gamme mineure naturelle',
    find: (w, all) => {
      const set = pcs(w);
      const r = set.size >= 5 ? scaleRoot(set, [0, 2, 3, 5, 7, 8, 10], all) : -1;
      return r < 0 ? count(0, '') : { matches: 4, found: `toutes les notes sont dans la gamme de ${MINOR_FR[r]} mineur naturel (les mêmes notes que ${MAJOR_FR[(r + 3) % 12]} majeur)` };
    },
  },
  silences: {
    look: 'des silences ou des notes sur les contretemps',
    find: (w) => count(every(w, (b) => pitched(b).length > 0 && (b.rests > 0 || attacks(b).some((n, _, a) => isEighthOff(n) && !a.some((o) => near(o.on, Math.floor(n.on) + 1))))), 'avec un silence ou une syncope'),
  },
  marche: {
    look: 'des noires qui changent de note',
    find: (w) => count(every(w, (b) => { const p = pitched(b); return p.length >= 3 && p.every(onBeat) && new Set(p.map((n) => n.midi)).size >= 3; }), 'en noires avec au moins 3 notes différentes'),
  },
  section: {
    look: 'un changement de section, pour travailler le contraste',
    find: (w) => {
      const i = w.findIndex((b, k) => k > 0 && b.sectionStart);
      return i < 0 || !pitched(w[i]).length || !pitched(w[i - 1]).length ? count(0, '') : { matches: i === 2 ? 4 : 3, found: `le passage vers « ${w[i].section} »` };
    },
  },
  triade: {
    look: 'une fondamentale, sa tierce et sa quinte',
    find: (w) => {
      const kinds = w.map(triadOf).filter(Boolean);
      const names = [...new Set(kinds)].join(' et ');
      return { matches: kinds.length, found: `${kinds.length} mesure${kinds.length > 1 ? 's' : ''} sur 4 avec une triade (${names})` };
    },
  },
  approche: {
    look: 'une note à un demi-ton juste avant un changement d’accord',
    find: (w, all, start) => count(every(w, (b, i) => {
      const last = pitched(b).at(-1);
      const next = all[start + i + 1] && pitched(all[start + i + 1])[0];
      const first = pitched(b)[0];
      return Boolean(last && next && first && last !== first && Math.abs(next.midi - last.midi) === 1 && next.midi !== first.midi);
    }), 'finissant à un demi-ton de la note suivante'),
  },
  ternaire: {
    look: 'des triolets ou un balancement ternaire',
    find: (w) => count(every(w, (b) => attacks(b).some(isTriplet)), 'avec un rythme ternaire'),
  },
  contretemps: {
    look: 'des notes sur les « et »',
    find: (w) => count(every(w, (b) => attacks(b).filter(isEighthOff).length >= 2 && attacks(b).filter(onBeat).length <= attacks(b).filter(isEighthOff).length), 'portées par les contretemps'),
  },
  doubles: {
    look: 'des doubles croches ou des notes fantômes',
    find: (w) => count(every(w, (b) => attacks(b).some(isSixteenthOff) || b.notes.some((n) => n.dead)), 'avec des doubles croches ou des notes fantômes'),
  },
  galop: {
    look: 'un galop (croche + 2 doubles) ou son inverse',
    find: (w) => count(every(w, (b) => beatsWith(b, [0, 0.5, 0.75]) + beatsWith(b, [0, 0.25, 0.5]) > 0), 'avec un galop ou un galop inversé'),
  },
  temps1vide: {
    look: 'un temps 1 vide ou des octaves régulières',
    find: (w) => count(every(w, (b) => pitched(b).length > 0 && (!b.notes.some((n) => near(n.on, 0)) || hasInterval(b, 12))), 'avec un temps 1 vide ou une octave'),
  },
  motif: {
    look: 'le motif qui revient le plus souvent',
    find: (w, all) => {
      const s = w.map((b) => shape(b, true));
      if (s.some((x) => !x)) return count(0, '');
      const times = s.map((x) => shapeCounts(all).get(x) ?? 0);
      const best = Math.max(...times);
      return { matches: best > 1 ? Math.min(4, 1 + times.filter((t) => t > 1).length) : 0, found: `une mesure de ce passage revient ${best} fois dans le morceau` };
    },
  },
  transpose: {
    look: 'le même motif joué à deux hauteurs',
    find: (w) => {
      const pairs = w.filter((b, i) => shape(b, false) && w.some((o, j) => j !== i && shape(o, false) === shape(b, false) && shape(o, true) !== shape(b, true))).length;
      return count(pairs, 'reprenant un même motif à une autre hauteur');
    },
  },
  syncope16: {
    look: 'des notes placées entre les croches',
    find: (w) => count(every(w, (b) => attacks(b).some((n) => isSixteenthOff(n) && !attacks(b).some((o) => near(o.on, n.on - 0.25)))), 'avec un placement en doubles croches'),
  },
  difficile: {
    look: 'le passage le plus chargé du morceau',
    find: (w) => ({ matches: w.every((b) => pitched(b).length > 0) ? 4 : 0, found: 'les 4 mesures les plus rapides du morceau' }),
  },
};

const WEEK_FOCUS: string[][] = [
  ['temps'], ['temps'], ['croches'], ['quinteOctave'],
  ['pentatonique'], ['majeure'], ['silences'], ['marche', 'approche'], ['mineure', 'motif'],
  ['section'], ['triade'], ['approche', 'triade'], ['ternaire', 'contretemps'],
  ['doubles'], ['pentatonique', 'motif'], ['galop', 'doubles'], ['temps1vide'], ['section', 'motif'],
  ['syncope16', 'doubles'], ['motif'], ['transpose'], ['approche', 'triade'],
  ['difficile'], ['section', 'motif'], ['motif'], ['difficile'],
];

/** Notes par seconde confortables, d'après les exercices de la même période du parcours. */
const comfort = (week: number) => (week <= 2 ? 1.4 : week <= 9 ? 2.6 : week <= 13 ? 3 : week <= 18 ? 4 : 4.6);

/** Débit sur les deux temps les plus chargés du passage. */
function peakSpeed(window: CoachBar[]): number {
  let peak = 0;
  for (const b of window) {
    const a = attacks(b);
    for (const n of a) {
      const inside = a.filter((o) => o.on >= n.on - 0.01 && o.on < n.on + 1.99).length;
      peak = Math.max(peak, (inside / 2) * (b.bpm / 60));
    }
  }
  return peak;
}

export const weekLook = (week: number) => FOCUS[WEEK_FOCUS[week - 1]?.[0] ?? 'motif'].look;

export function findPassage(song: LibrarySong, week: number): SongPassage | null {
  const data = getCoachSong(song);
  if (!data) return null;
  const wanted = WEEK_FOCUS[week - 1] ?? [];
  for (const key of [...wanted, 'motif', 'difficile']) {
    let best: { start: number; score: number; speed: number; f: Finding } | null = null;
    for (let start = 0; start + 4 <= data.bars.length; start++) {
      const window = data.bars.slice(start, start + 4);
      if (window.some((b) => !b.valid) || window.filter((b) => pitched(b).length > 0).length < 3) continue;
      const f = FOCUS[key].find(window, data.bars, start);
      if (f.matches < 2) continue;
      const speed = peakSpeed(window);
      // À notion égale, le passage le plus simple gagne — sauf quand on cherche le plus difficile.
      const score = key === 'difficile' ? speed : f.matches * 10 - speed * 2;
      if (!best || score > best.score + 0.001) best = { start, score, speed, f };
    }
    if (!best) continue;
    const first = data.bars[best.start];
    const ratio = comfort(week) / Math.max(0.1, best.speed);
    return {
      song, startBar: best.start + 1, endBar: best.start + 4, section: first.section, bpm: Math.round(first.bpm), exact: wanted.includes(key),
      matches: best.f.matches, found: best.f.found, speed: best.speed,
      startPercent: Math.round(Math.max(0.4, Math.min(0.75, ratio * 0.8)) * 20) * 5,
      fit: ratio >= 0.95 ? 'accessible' : ratio >= 0.6 ? 'ralentir' : 'exigeant',
    };
  }
  return null;
}

export function findPassagesForWeek(songs: LibrarySong[], week: number): SongPassage[] {
  const rank = { accessible: 0, ralentir: 1, exigeant: 2 };
  return songs
    .filter((s) => !s.deletedAt)
    .map((s) => findPassage(s, week))
    .filter((p): p is SongPassage => p !== null)
    .sort((a, b) => Number(b.exact) - Number(a.exact) || rank[a.fit] - rank[b.fit] || b.matches - a.matches || a.speed - b.speed);
}

interface SongPart {
  passage: SongPassage;
  /** Nombre de mesures du morceau identiques à l'une de celles du passage. */
  bars: number;
  /** Part du morceau connue une fois ce passage appris, avec les précédents. */
  percent: number;
}

function passageAt(song: LibrarySong, data: CoachSong, start: number, length: number, week: number): SongPassage {
  const window = data.bars.slice(start, start + length);
  const speed = peakSpeed(window);
  const ratio = comfort(week) / Math.max(0.1, speed);
  return {
    song, startBar: start + 1, endBar: start + window.length, section: window[0].section, bpm: Math.round(window[0].bpm), exact: true, matches: 0, found: '', speed,
    startPercent: Math.round(Math.max(0.4, Math.min(0.75, ratio * 0.8)) * 20) * 5,
    fit: ratio >= 0.95 ? 'accessible' : ratio >= 0.6 ? 'ralentir' : 'exigeant',
  };
}

/** Le morceau du début à la fin. */
export function wholeSong(song: LibrarySong, week: number): SongPassage | null {
  const data = getCoachSong(song);
  return data && data.bars.some((b) => pitched(b).length > 0) ? passageAt(song, data, 0, data.bars.length, week) : null;
}

/**
 * Apprendre un morceau entier en quelques passages de 4 mesures.
 * On commence par celui dont les mesures reviennent le plus, puis par ceux qui en apprennent le plus de nouvelles.
 */
export function songPlan(song: LibrarySong, parts: number, week: number): SongPart[] {
  const data = getCoachSong(song);
  if (!data) return [];
  const keys = data.bars.map((b) => (pitched(b).length > 0 ? b.tex.join(' ') : ''));
  const total = keys.filter(Boolean).length;
  const known = new Set<string>();
  const plan: SongPart[] = [];
  while (plan.length < parts) {
    let best = { start: -1, score: 0, bars: 0 };
    for (let start = 0; start + 4 <= data.bars.length; start++) {
      if (data.bars.slice(start, start + 4).some((b) => !b.valid)) continue;
      const fresh = new Set(keys.slice(start, start + 4).filter((k) => k && !known.has(k)));
      if (fresh.size === 0) continue;
      const bars = keys.filter((k) => fresh.has(k)).length;
      // À gain égal, on préfère un début de phrase.
      const score = bars + (data.bars[start].sectionStart ? 0.6 : start % 4 === 0 ? 0.4 : 0);
      if (score > best.score) best = { start, score, bars };
    }
    if (best.start < 0) break;
    keys.slice(best.start, best.start + 4).forEach((k) => k && known.add(k));
    plan.push({ passage: passageAt(song, data, best.start, 4, week), bars: best.bars, percent: Math.round((keys.filter((k) => known.has(k)).length / total) * 100) });
  }
  return plan;
}

/** Trois versions du même passage, de la plus simple à l'originale. */
export function buildVersions(p: SongPassage, week = 26): PassageVersion[] {
  const data = getCoachSong(p.song);
  if (!data) return [];
  const window = data.bars.slice(p.startBar - 1, p.endBar);
  const start = Math.max(40, Math.round((p.bpm * p.startPercent) / 100));
  const paliers = [0, 1, 2, 3].map((i) => Math.round(start + ((p.bpm - start) * i) / 3)).filter((v, i, a) => a.indexOf(v) === i);
  // Version simple : une noire par temps. Les premières semaines, on ne monte pas au-dessus du débit déjà travaillé.
  const top = Math.max(start, Math.min(p.bpm, Math.round(comfort(week) * 60)));
  const easy = [0, 1, 2, 3].map((i) => Math.round(start + ((top - start) * i) / 3)).filter((v, i, a) => a.indexOf(v) === i);
  const write = (title: string, tuning: number[], bars: string[]) => {
    let prev = '';
    const body = bars.map((b, i) => {
      const [n, d] = window[i].sig;
      const ts = `${n} ${d}` === prev ? '' : `\\ts (${n} ${d}) `;
      prev = `${n} ${d}`;
      return ts + b;
    }).join(' | ');
    const safe = `Mesures ${p.startBar}-${p.endBar} · ${title}`.replace(/["\\]/g, "'");
    return [`\\title "${safe}"`, `\\tempo ${start}`, '\\instrument 33', `\\tuning ${tuning.map(pitchName).join(' ')}`, '.', body].join('\n');
  };
  /** Note qui sonne à un instant donné de la mesure. */
  const soundingAt = (b: CoachBar, t: number) => b.notes.find((n) => !n.dead && n.on <= t + 0.01 && n.on + n.dur > t + 0.01);
  const low = data.tuning.length > 4 || !data.tuning.every((v, i) => v === STANDARD[i]);
  const simplePlace = (played: number): [number, number] => {
    // Version simple : au-dessus de la case 7 de la corde aiguë, on joue la même note une octave plus bas.
    let midi = played;
    while (midi > data.tuning[0] + 7 && midi - 12 >= data.tuning[data.tuning.length - 1]) midi -= 12;
    if (!low) return place(midi);
    const s = data.tuning.findIndex((open) => midi >= open);
    return s < 0 ? place(midi) : [midi - data.tuning[s], s + 1];
  };
  const simple = window.map((b) => {
    const half = b.sig[0] === 4 && b.sig[1] === 4;
    const token = (t: number, d: string) => {
      const n = soundingAt(b, t);
      if (!n || !Number.isFinite(n.midi)) return `r.${d}`;
      const [fret, string] = simplePlace(n.midi);
      return `${fret}.${string}.${d}`;
    };
    if (half) return [token(0, '4'), token(0, '4'), token(2, '4'), token(2, '4')].join(' ');
    return Array.from({ length: b.sig[0] }, () => token(0, String(b.sig[1]))).join(' ');
  });
  // Une liaison venue de la mesure précédente n'a rien à prolonger au début de l'extrait.
  const open = (tokens: string[]) => tokens.map((t, i) => (i === 0 ? t.replace(/^-\.(\d+)/, (_, s) => `${restoreFret(window[0], Number(s))}.${s}`) : t));
  const restoreFret = (b: CoachBar, string: number) => Math.max(0, (b.notes[0]?.midi ?? 0) - data.tuning[string - 1]);
  const join = (key: 'tex' | 'rhythmTex') =>
    window.map((b, i) => (i > 0 ? b[key] : key === 'tex' ? open(b.tex) : b.rhythmTex.map((t, k) => (k === 0 ? t.replace(/^-/, '0') : t))).join(' '));
  return [
    { id: 'simple', title: 'Version simple', description: 'Une noire par temps, avec les notes qui sonnent au début et au milieu de la mesure. Tu accompagnes déjà la chanson.', alphaTex: write('version simple', data.tuning, simple), paliers: easy },
    { id: 'rythme', title: 'Le vrai rythme, sur une corde', description: 'Le rythme exact du passage, sur la corde la plus grave à vide. Compte à voix haute.', alphaTex: write('rythme seul', data.tuning, join('rhythmTex')), paliers },
    { id: 'complet', title: 'Version complète, lentement', description: 'Les notes et le rythme de la chanson. Après 3 passages sans erreur, choisis la vitesse suivante.', alphaTex: write('ligne complète', data.tuning, join('tex')), paliers },
  ];
}

/** Rythme du morceau entier sur la corde la plus grave ; null si une mesure n'est pas lisible. */
export function wholeRhythmTex(song: LibrarySong): string | null {
  const data = getCoachSong(song);
  const passage = wholeSong(song, 26);
  return data && passage && data.bars.every((b) => b.valid) ? buildVersions(passage)[1].alphaTex : null;
}

/**
 * Le riff : les 4 mesures qui reviennent le plus souvent, à leur première apparition.
 * Deux passages se ressemblent si les trois quarts de leurs notes tombent au même endroit : une transcription note
 * à note change toujours un détail (une note tenue, une note fantôme) d'une fois à l'autre.
 */
export function mainRiff(song: LibrarySong): { startBar: number; endBar: number; times: number } | null {
  const data = getCoachSong(song);
  if (!data || data.bars.length < 4) return null;
  const bars = data.bars.map((b) => new Set(pitched(b).map((n) => `${Math.round(n.on * 4)}:${n.midi}`)));
  const alike = (i: number, j: number) => {
    let common = 0;
    let all = 0;
    for (let k = 0; k < 4; k++) {
      const [a, b] = [bars[i + k], bars[j + k]];
      const both = [...a].filter((x) => b.has(x)).length;
      common += both;
      all += a.size + b.size - both;
    }
    return all > 0 && common / all >= 0.75;
  };
  let best: { at: number; times: number; distinct: number } | null = null;
  for (let i = 0; i + 4 <= bars.length; i++) {
    const four = bars.slice(i, i + 4);
    if (four[0].size === 0 || four.filter((b) => b.size > 0).length < 3) continue;
    let times = 1;
    for (let j = i + 4; j + 4 <= bars.length; j++) if (alike(i, j)) { times++; j += 3; }
    const distinct = new Set(four.map((b) => [...b].join(' '))).size;
    if (!best || times > best.times || (times === best.times && distinct > best.distinct)) best = { at: i, times, distinct };
  }
  return best ? { startBar: best.at + 1, endBar: best.at + 4, times: best.times } : null;
}

/** 0 facile, 1 moyen, 2 rapide ; null si la ligne de basse n'est pas lisible. D'après le débit habituel du morceau. */
export function songLevel(song: LibrarySong): 0 | 1 | 2 | null {
  const data = getCoachSong(song);
  if (!data) return null;
  const speeds = data.bars.filter((b) => pitched(b).length > 0).map((b) => peakSpeed([b])).sort((a, b) => a - b);
  if (speeds.length === 0) return null;
  const usual = speeds[Math.floor(speeds.length * 0.8)];
  return usual <= 2.6 ? 0 : usual <= 4.2 ? 1 : 2;
}
