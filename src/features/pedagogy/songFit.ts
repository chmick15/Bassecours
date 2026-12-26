/**
 * Où l'élève en est avec une chanson importée : la part de la basse dont il a vu les notions, les passages à sa portée,
 * et ce qui lui manque. La basse est seulement lue : aucune note n'est jamais changée.
 */
import type { LibrarySong } from '../../lib/libraryStore';
import { comfort } from '../../lib/songCoach';
import { pickBassTrack, type SongsterrExportFile } from '../../lib/songsterrJson';
import type { CourseDataset } from './courseModel';
import { getSessionProgress, latestReviews, sourceKey, type CourseProgressState } from './courseProgressStore';
import { FREE_SESSION } from './practicePaths';
import { bassOnly } from './rhythmSigns';

interface Notion {
  /** « Il te manque : … » */
  nom: string;
  /** Semaine et jour du programme ; 0 : hors programme. */
  semaine: number;
  jour: number;
  /** Exercice qui l'apprend : noté, même « trop dur », la notion est vue. */
  exercice?: string;
  /** Étapes des parcours libres qui l'apprennent aussi. */
  libres?: string[];
  /** Une petite chose, à la portée d'une seule fois. Les autres demandent plusieurs jours. */
  petite?: boolean;
}

/** Dans l'ordre du programme. */
export const NOTIONS = {
  temps: { nom: 'les noires, blanches et rondes', semaine: 1, jour: 1, exercice: 's01-j1-a', libres: ['r01'] },
  soupir: { nom: 'le silence d’un temps', semaine: 1, jour: 3, exercice: 's01-j3-b', petite: true },
  gauche: { nom: 'la main gauche', semaine: 2, jour: 1, exercice: 's02-j1-a' },
  croche: { nom: 'les croches', semaine: 3, jour: 1, exercice: 's03-j1-a' },
  trois: { nom: 'la note de 3 temps', semaine: 7, jour: 1, exercice: 's07-j1-a', libres: ['r31', 'r07'], petite: true },
  point: { nom: 'la noire pointée', semaine: 7, jour: 1, exercice: 's07-j1-a', libres: ['r07', 'r46'], petite: true },
  demi: { nom: 'le petit silence d’un demi-temps', semaine: 7, jour: 1, exercice: 's07-j1-b', petite: true },
  syncope: { nom: 'la note jouée entre deux temps', semaine: 7, jour: 4, libres: ['r45', 'r08'] },
  triolet: { nom: 'les triolets', semaine: 13, jour: 1, exercice: 's13-j1-b', libres: ['r18'] },
  double: { nom: 'les doubles croches', semaine: 14, jour: 1, exercice: 's14-j1-a', libres: ['r15', 'r16', 'r17'] },
  fantome: { nom: 'les notes fantômes', semaine: 14, jour: 2, exercice: 's14-j2-c', libres: ['t25'], petite: true },
  liee: { nom: 'les notes liées', semaine: 15, jour: 1, exercice: 's15-j1-a', libres: ['t21', 't22'], petite: true },
  glisse: { nom: 'le glissé', semaine: 15, jour: 1, exercice: 's15-j1-b', libres: ['t24'], petite: true },
  tenue: { nom: 'la note prolongée sans la rejouer', semaine: 18, jour: 3, exercice: 's18-j3-b', libres: ['r09'], petite: true },
  crochep: { nom: 'la croche pointée', semaine: 19, jour: 1, exercice: 's19-j1-b', libres: ['r23'] },
  sync16: { nom: 'les notes entre les croches', semaine: 19, jour: 2, exercice: 's19-j2-c', libres: ['r25', 'r34'] },
  six: { nom: 'la mesure à 6/8', semaine: 20, jour: 3, exercice: 's20-j3-c', libres: ['r21'] },
  slap: { nom: 'le slap', semaine: 0, jour: 0, libres: ['l05'] },
  ornement: { nom: 'la petite note d’ornement', semaine: 0, jour: 0 },
  accord: { nom: 'deux notes à la fois', semaine: 0, jour: 0 },
  harmonique: { nom: 'les harmoniques', semaine: 0, jour: 0 },
  cinquieme: { nom: 'une cinquième corde', semaine: 0, jour: 0 },
  autre: { nom: 'un rythme rare', semaine: 0, jour: 0 },
} satisfies Record<string, Notion>;
export type NotionKey = keyof typeof NOTIONS;
const notion = (k: NotionKey): Notion => NOTIONS[k];
const KEYS = Object.keys(NOTIONS) as NotionKey[];
const LAST_WEEK = 26;

// ───────────── Ce que l'élève a vu ─────────────

export interface Seen {
  notions: Set<NotionKey>;
  /** Numéros de case déjà joués au cours, sur n'importe quelle corde. */
  cases: Set<number>;
  /** Dernière semaine travaillée : elle dit quelle vitesse est confortable. */
  week: number;
  /** Places de la main apprises en express : la case de l'index. */
  hands: number[];
}
/** Clé de progression d'un express : la place de la main, puis la chanson. */
export const handKey = (low: number, songId: string): string => `x-main${low}-${songId}`;

const fretCache = new WeakMap<CourseDataset, Map<string, number[]>>();
/** Les cases jouées dans chaque séance du programme. */
function fretsBySession(dataset: CourseDataset): Map<string, number[]> {
  let map = fretCache.get(dataset);
  if (!map) {
    map = new Map();
    for (const week of dataset.weeks) for (const session of week.seances) {
      const frets = new Set<number>();
      for (const ex of session.exercices) {
        const body = bassOnly(ex.alphaTex ?? '').split('\n.\n').at(-1)!;
        for (const m of body.matchAll(/(?<![\w.])(\d+)\.[1-4](?:\{[^}]*\})?\.\d/g)) frets.add(Number(m[1]));
      }
      map.set(session.id, [...frets]);
    }
    fretCache.set(dataset, map);
  }
  return map;
}

/** Ce qui est vu ne se perd pas : reprendre un jour laisse ses exercices notés. */
export function seenIn(dataset: CourseDataset, progress: CourseProgressState): Seen {
  const reviews = latestReviews(progress);
  const free = Object.keys(getSessionProgress(progress, FREE_SESSION).declared.exerciseOutcomes);
  const touched = (id: string) => { const d = progress.sessions[id]?.declared; return Boolean(d && (d.completed || Object.keys(d.exerciseOutcomes).length)); };
  const notions = new Set<NotionKey>();
  for (const k of KEYS) {
    const n = notion(k);
    const week = dataset.weeks.find((w) => w.semaine === n.semaine);
    const done = week?.seances.some((s) => Number(/-J(\d)$/.exec(s.id)?.[1]) >= n.jour && progress.sessions[s.id]?.declared.completed);
    if (done || (n.exercice && reviews.has(sourceKey('', n.exercice))) || n.libres?.some((id) => free.some((x) => x.startsWith(`${id}-`)))) notions.add(k);
  }
  const frets = fretsBySession(dataset);
  // La semaine où l'on en est vraiment : sans trou depuis la première, ou déjà bien entamée. Un exercice essayé au loin ne compte pas.
  let week = 1;
  let follows = true;
  for (const w of dataset.weeks) {
    follows = follows && w.seances.some((s) => touched(s.id));
    if (follows || w.seances.filter((s) => progress.sessions[s.id]?.declared.completed).length >= 3) week = w.semaine;
  }
  const cases = new Set<number>();
  for (const w of dataset.weeks) for (const s of w.seances) if (progress.sessions[s.id]?.declared.completed || (w.semaine <= week && touched(s.id))) for (const f of frets.get(s.id) ?? []) cases.add(f);
  const hands = Object.keys(getSessionProgress(progress, FREE_SESSION).declared.exercisesCompleted).flatMap((k) => { const m = /^x-main(\d+)-/.exec(k); return m ? [Number(m[1])] : []; });
  return { notions, cases, week, hands: [...new Set(hands)] };
}

/** Ce qui sera vu à la fin d'une semaine, en suivant le programme. */
export function seenAfter(dataset: CourseDataset, week: number, base?: Seen): Seen {
  const frets = fretsBySession(dataset);
  return {
    notions: new Set([...(base?.notions ?? []), ...KEYS.filter((k) => notion(k).semaine > 0 && notion(k).semaine <= week)]),
    cases: new Set([...(base?.cases ?? []), ...dataset.weeks.filter((w) => w.semaine <= week).flatMap((w) => w.seances.flatMap((s) => frets.get(s.id) ?? []))]),
    week: Math.max(week, base?.week ?? 1),
    hands: base?.hands ?? [],
  };
}

// ───────────── La basse de la chanson ─────────────

interface Attack { on: number; string: number; fret: number; pitch: number; dead: boolean }
/** Une note ou un silence, dans l'ordre où on les lit. */
export interface FitEvent { dur: number; valeur: number; point: boolean; note: { string: number; fret: number; pitch: number; tied: boolean; dead: boolean } | null }
export interface FitBar {
  events: FitEvent[];
  needs: Set<NotionKey>;
  /** Chaque note tenue ou jouée : sa durée, et ce qu'il faut connaître pour elle. */
  parts: { dur: number; needs: Set<NotionKey> }[];
  attacks: Attack[];
  length: number;
  bpm: number;
  section: string;
  sectionStart: boolean;
  /** Nombre de fois où la mesure est jouée, reprises comprises. */
  times: number;
  /** Commence par une note, et non par un silence. */
  opens: boolean;
  shape: string;
}
export interface FitSong { bars: FitBar[]; tuning: number[] }

const near = (a: number, b: number) => Math.abs(a - b) < 0.02;
const later = (a: NotionKey, b: NotionKey) => KEYS.indexOf(a) > KEYS.indexOf(b);

function readSong(file: SongsterrExportFile): FitSong | null {
  const track = pickBassTrack(file.tracks ?? []);
  const measures = track?.measures ?? [];
  if (!track || measures.length === 0) return null;
  const tuning = track.tuning?.length ? track.tuning : [43, 38, 33, 28];
  const tempos = new Map<number, number>();
  for (const t of file.tracks) for (const c of t.automations?.tempo ?? []) if (typeof c.measure === 'number' && c.bpm && c.bpm > 15 && !tempos.has(c.measure)) tempos.set(c.measure, c.bpm);
  const times = measures.map(() => 1);
  let from = 0;
  measures.forEach((m, i) => {
    if (m.repeatStart) from = i;
    const count = m.repeat ?? 0;
    if (count > 1) { for (let j = from; j <= i; j++) times[j] = count; from = i + 1; }
  });
  let sig: [number, number] = file.song?.timeSignature ?? [4, 4];
  let bpm = file.song?.tempoBpm || 100;
  let section = '';
  let sounding = new Set<NotionKey>(['temps']);
  const bars = measures.map((m, index): FitBar => {
    if (m.signature?.[0] && m.signature[1]) sig = m.signature;
    bpm = tempos.get(index) ?? bpm;
    const marker = m.marker?.text?.trim();
    if (marker) section = marker;
    const compound = sig[1] === 8 && sig[0] % 3 === 0;
    const bar: FitBar = { events: [], needs: new Set(), parts: [], attacks: [], length: (sig[0] * 4) / sig[1], bpm, section, sectionStart: Boolean(marker), times: times[index], opens: false, shape: '' };
    const rests = new Set<NotionKey>();
    let on = 0;
    let rest: NotionKey | null = null;
    let grace = false;
    for (const b of m.voices?.[0]?.beats ?? []) {
      if (b.grace || b.graceNote) { grace = true; continue; }
      const dur = b.duration?.[1] ? (b.duration[0] / b.duration[1]) * 4 : 0;
      if (!dur) continue;
      const dots = b.dots ?? 0;
      const tuplet = Boolean(b.tuplet && b.tuplet > 1);
      const plain = (dur / (dots === 2 ? 1.75 : dots === 1 ? 1.5 : 1)) * (b.tuplet === 3 || b.tuplet === 6 ? 1.5 : 1);
      const figure: NotionKey = tuplet ? (b.tuplet === 3 ? 'triolet' : 'autre')
        : plain < 0.24 ? 'autre' : near(plain, 0.25) ? 'double' : near(plain, 0.5) ? (dots ? 'crochep' : 'croche')
        : plain >= 0.99 ? (dots ? (plain >= 1.99 ? 'trois' : 'point') : 'temps') : 'autre';
      const event = (note: FitEvent['note']) => bar.events.push({ dur, valeur: plain, point: dots > 0, note });
      const played = (b.notes ?? []).filter((n) => !n.rest && typeof n.fret === 'number' && typeof n.string === 'number');
      if (b.rest || played.length === 0) {
        const kind: NotionKey = figure === 'temps' || figure === 'point' || figure === 'trois' ? 'soupir' : figure === 'croche' ? 'demi' : figure;
        if (!rest || later(kind, rest)) rest = kind;
        rests.add(kind);
        event(null);
        on += dur;
        continue;
      }
      const needs = new Set<NotionKey>([figure]);
      if (compound) needs.add('six');
      const frac = ((on % 1) + 1) % 1;
      if (!compound && !tuplet) {
        if (near(frac, 0.5) && dur >= 0.74) needs.add('syncope');
        if ((near(frac, 0.25) || near(frac, 0.75)) && dur >= 0.49) needs.add('sync16');
      }
      if (grace) needs.add('ornement');
      grace = false;
      event({ string: played[0].string!, fret: played[0].fret!, pitch: (tuning[played[0].string!] ?? 0) + played[0].fret!, tied: Boolean(played[0].tie), dead: Boolean(played[0].dead) });
      if (played.every((n) => n.tie)) {
        for (const k of sounding) needs.add(k);
        needs.add('tenue');
      } else {
        if (rest) needs.add(rest);
        for (const n of played) {
          if (n.dead) needs.add('fantome');
          else if (n.fret! > 0) needs.add('gauche');
          if (n.hp) needs.add('liee');
          if (n.slide) needs.add('glisse');
          if ((n as { harmonic?: unknown }).harmonic) needs.add('harmonique');
          if (n.string! > 3) needs.add('cinquieme');
        }
        if (played.length > 1) needs.add('accord');
        const { slapping, popping } = b as { slapping?: boolean; popping?: boolean };
        if (slapping || popping) needs.add('slap');
        const [first] = played;
        if (near(on, 0)) bar.opens = true;
        bar.attacks.push({ on, string: first.string!, fret: first.fret!, pitch: (tuning[first.string!] ?? 0) + first.fret!, dead: Boolean(first.dead) });
        sounding = needs;
      }
      rest = null;
      bar.parts.push({ dur, needs });
      on += dur;
    }
    if (bar.parts.length > 0) for (const k of rests) bar.needs.add(k);
    for (const p of bar.parts) for (const k of p.needs) bar.needs.add(k);
    bar.shape = bar.attacks.map((a) => `${a.on.toFixed(2)}:${a.dead ? 'x' : a.pitch}`).join('|');
    return bar;
  });
  return bars.some((b) => b.attacks.length > 0) ? { bars, tuning } : null;
}

// ───────────── Passages ─────────────

export const SIZE = 4;
export interface FitWindow {
  start: number;
  needs: Set<NotionKey>;
  cases: Set<number>;
  /** Notes par seconde, sur les deux temps les plus chargés. */
  speed: number;
  /** Semaine où l'on sait faire ces déplacements et ces sauts de corde. */
  moves: number;
  /** Assez de musique pour en faire un passage. */
  rich: boolean;
}

/** Semaine du programme où un tel déplacement de la main, en moins de deux temps, a été travaillé. */
const shiftWeek = (frets: number) => (frets < 4 ? 0 : frets === 4 ? 4 : frets === 5 ? 6 : frets === 6 ? 10 : frets === 7 ? 14 : frets <= 11 ? 21 : 99);

export function windowsOf({ bars }: FitSong): FitWindow[] {
  return bars.slice(0, Math.max(0, bars.length - SIZE + 1)).map((_, start) => {
    const four = bars.slice(start, start + SIZE);
    let offset = 0;
    const notes = four.flatMap((b) => { const at = offset; offset += b.length; return b.attacks.map((a) => ({ ...a, at: at + a.on })); });
    let speed = 0;
    for (const b of four) for (const a of b.attacks) speed = Math.max(speed, ((b.attacks.filter((o) => o.on >= a.on - 0.01 && o.on < a.on + 1.99).length / 2) * b.bpm) / 60);
    let moves = 0;
    notes.forEach((a, i) => { const p = notes[i - 1]; if (p && Math.abs(a.string - p.string) >= 2 && a.at - p.at < 0.76) moves = Math.max(moves, 4); });
    const fretted = notes.filter((a) => a.fret > 0 && !a.dead);
    fretted.forEach((a, i) => { const p = fretted[i - 1]; if (p && a.at - p.at < 2) moves = Math.max(moves, shiftWeek(Math.abs(a.fret - p.fret))); });
    return {
      start, speed, moves,
      needs: new Set(four.flatMap((b) => [...b.needs])),
      cases: new Set(fretted.map((a) => a.fret)),
      rich: four.every((b) => b.attacks.length > 0) && new Set(notes.filter((a) => !a.dead).map((a) => a.pitch)).size >= 2,
    };
  });
}

/** En dessous de 60 % de la vraie vitesse, un passage ne ressemble plus à la chanson. */
const MIN_SPEED = 0.6;
/** Quand la main reste sur quatre cases, on suit un peu plus vite. */
const STILL_SPEED = 0.55;
const isStill = (w: FitWindow): boolean => w.cases.size > 0 && Math.max(...w.cases) - Math.min(...w.cases) <= 3;
export const handOf = (w: FitWindow): number | null => { const low = Math.min(...w.cases); return w.cases.size > 1 && Math.max(...w.cases) - low <= 3 ? low : null; };
export const playable = (w: FitWindow, week: number, least = isStill(w) ? STILL_SPEED : MIN_SPEED) => w.rich && w.moves <= week && comfort(week) / Math.max(0.1, w.speed) >= least;
/** Ce qui manque pour ce passage. `express` : on compte aussi les places de main apprises en express. */
export const lacks = (w: FitWindow, seen: Seen, express = true) => {
  const hand = handOf(w);
  const placed = express && hand !== null && seen.hands.includes(hand);
  return { notions: KEYS.filter((k) => w.needs.has(k) && !seen.notions.has(k)), cases: placed ? [] : [...w.cases].filter((c) => !seen.cases.has(c)) };
};
const known = (w: FitWindow, seen: Seen) => { const l = lacks(w, seen); return l.notions.length === 0 && l.cases.length === 0; };

export interface FitPassage {
  startBar: number;
  endBar: number;
  section: string;
  /** Part de la vraie vitesse conseillée pour commencer. */
  percent: number;
  bpm: number;
}

/** Les mesures prêtes les plus longues à la suite. */
export function longestRun(ready: FitWindow[]): { startBar: number; endBar: number } | null {
  let best: [number, number] | null = null;
  let from = -1;
  ready.forEach((w, i) => {
    if (i === 0 || ready[i - 1].start !== w.start - 1) from = w.start;
    const end = w.start + SIZE;
    if (!best || end - from > best[1] - best[0]) best = [from, end];
  });
  return best && { startBar: best[0] + 1, endBar: best[1] };
}

/** Quelques passages différents : d'abord celui qui sert le plus dans la chanson et commence au début d'une phrase. */
function pickPassages(song: FitSong, ready: FitWindow[], week: number, max = 3): FitPassage[] {
  const total = song.bars.reduce((t, b) => t + (b.shape ? b.times : 0), 0);
  const heard = new Set<string>();
  const out: FitPassage[] = [];
  /** Une phrase dure presque toujours 4 mesures, comptées depuis le début de sa partie. */
  const phrase = (start: number) => { let from = start; while (from > 0 && !song.bars[from].sectionStart) from--; return (start - from) % SIZE === 0; };
  while (out.length < max) {
    let best: { w: FitWindow; score: number } | null = null;
    for (const w of ready) {
      if (out.some((p) => Math.abs(p.startBar - 1 - w.start) < SIZE)) continue;
      const four = song.bars.slice(w.start, w.start + SIZE);
      const fresh = new Set(four.map((b) => b.shape).filter((s) => !heard.has(s)));
      if (fresh.size === 0) continue;
      const share = song.bars.reduce((t, b) => t + (fresh.has(b.shape) ? b.times : 0), 0) / Math.max(1, total);
      const score = share * 10 + (phrase(w.start) ? 3 : 0) - (four.slice(1).some((b) => b.sectionStart) ? 4 : 0) + (four[0].opens ? 2 : 0) + Math.min(3, fresh.size) * 0.3;
      if (!best || score > best.score + 0.001) best = { w, score };
    }
    if (!best) break;
    const { w } = best;
    const first = song.bars[w.start];
    for (const b of song.bars.slice(w.start, w.start + SIZE)) heard.add(b.shape);
    const ratio = comfort(week) / Math.max(0.1, w.speed);
    out.push({ startBar: w.start + 1, endBar: w.start + SIZE, section: first.section, bpm: Math.round(first.bpm), percent: Math.round(Math.max(0.5, Math.min(0.75, ratio * 0.7)) * 20) / 20 });
  }
  return out;
}

// ───────────── Le bilan d'une chanson ─────────────

export interface SongFit {
  /** Part du temps joué par la basse dont toutes les notions sont vues, arrondie vers le bas. */
  percent: number;
  group: 'prete' | 'proche' | 'tard';
  /** Passages à jouer maintenant, le meilleur d'abord. */
  passages: FitPassage[];
  /** La plus longue suite de mesures prêtes. */
  run: { startBar: number; endBar: number } | null;
  /** Une seule petite chose ouvre un premier passage : laquelle, quand le programme l'apprend, et combien de mesures s'ouvrent. `main` : la case de l'index, à apprendre en express. */
  missing: { nom: string; semaine: number; mesures: number; main?: number } | null;
  /** Pas encore : semaine où un express pourra ouvrir la chanson, avant son premier passage. */
  expressAt: number | null;
  /** Semaine du premier passage, en suivant le programme ; null : au-delà. */
  opensAt: number | null;
  /** Prochaine notion qui fait monter le pourcentage. */
  next: { nom: string; semaine: number; percent: number } | null;
  /** Ce que la chanson utilise : vu, et pas encore. */
  knows: string[];
  lacks: { nom: string; semaine: number }[];
  /** « un demi-ton plus bas » : à dire avant de jouer avec la vidéo. */
  tuning: string | null;
}

function percentOf(song: FitSong, notions: Set<NotionKey>): number {
  let all = 0;
  let ok = 0;
  for (const b of song.bars) for (const p of b.parts) {
    all += p.dur * b.times;
    if ([...p.needs].every((k) => notions.has(k))) ok += p.dur * b.times;
  }
  return Math.floor((100 * ok) / Math.max(0.001, all) + 1e-6);
}

function tuningText(tuning: number[]): string | null {
  const four = tuning.slice(0, 4);
  const gaps = four.map((v, i) => [43, 38, 33, 28][i] - v);
  if (gaps.every((g) => g === 0)) return null;
  if (gaps[0] > 0 && gaps.every((g) => g === gaps[0])) return gaps[0] === 1 ? 'un demi-ton plus bas' : gaps[0] === 2 ? 'un ton plus bas' : `${gaps[0]} demi-tons plus bas`;
  return 'autrement que ta basse';
}

const songCache = new Map<string, FitSong | null>();
export function songOf(song: LibrarySong): FitSong | null {
  const raw = song.songsterrJsonPayload;
  if (!raw) return null;
  const key = `${song.id}:${raw.length}:${song.contentHash ?? ''}`;
  if (!songCache.has(key)) {
    let value: FitSong | null = null;
    try {
      value = readSong(JSON.parse(raw) as SongsterrExportFile);
    } catch {
      // Fichier illisible : la chanson reste jouable, sans bilan.
    }
    songCache.set(key, value);
  }
  return songCache.get(key) ?? null;
}

/** null : pas de basse lisible dans ce fichier. */
export function songFit(dataset: CourseDataset, song: LibrarySong, seen: Seen): SongFit | null {
  const data = songOf(song);
  if (!data) return null;
  const windows = windowsOf(data);
  const ready = windows.filter((w) => playable(w, seen.week) && known(w, seen));

  let missing: SongFit['missing'] = null;
  let opensAt: number | null = ready.length ? seen.week : null;
  let expressAt: number | null = null;
  if (!ready.length) {
    const learned = (w: FitWindow) => (l: { notions: NotionKey[]; cases: number[] }) => {
      if (l.notions.length === 1 && l.cases.length === 0 && notion(l.notions[0]).petite) return { key: l.notions[0] as string, main: undefined as number | undefined, nom: notion(l.notions[0]).nom, semaine: notion(l.notions[0]).semaine };
      // Des cases nouvelles ne sont qu'une chose si la main n'a pas à bouger. Avant la main gauche elle-même, elles n'ont pas de sens.
      if (l.notions.length > 0 || l.cases.length === 0 || !seen.notions.has('gauche')) return null;
      const low = handOf(w);
      if (low === null) return null;
      let semaine = 0;
      for (let n = 1; n <= LAST_WEEK && !semaine; n++) { const s = seenAfter(dataset, n, seen); if (l.cases.every((c) => s.cases.has(c))) semaine = n; }
      return { key: `main ${low}`, main: low as number | undefined, nom: `placer ta main sur les cases ${low} à ${low + 3}`, semaine };
    };
    const byKey = new Map<string, { nom: string; semaine: number; main?: number; list: FitWindow[] }>();
    for (const w of windows) {
      const m = learned(w)(lacks(w, seen));
      // Un rythme nouveau et une vitesse limite feraient deux choses, pas une.
      if (m && playable(w, seen.week, m.main === undefined ? MIN_SPEED : undefined)) byKey.set(m.key, { nom: m.nom, semaine: m.semaine, main: m.main, list: [...(byKey.get(m.key)?.list ?? []), w] });
    }
    const options = [...byKey.values()].map((o) => { const r = longestRun(o.list)!; return { nom: o.nom, semaine: o.semaine, main: o.main, mesures: r.endBar - r.startBar + 1 }; });
    missing = options.sort((a, b) => b.mesures - a.mesures)[0] ?? null;
    for (let n = seen.week; n <= LAST_WEEK && opensAt === null; n++) {
      const then = seenAfter(dataset, n, seen);
      if (windows.some((w) => playable(w, n) && known(w, then))) opensAt = n;
      else if (expressAt === null && n > seen.week && windows.some((w) => handOf(w) !== null && playable(w, n) && lacks(w, then).notions.length === 0 && lacks(w, then).cases.length > 0)) expressAt = n;
    }
  }

  const used = KEYS.filter((k) => data.bars.some((b) => b.needs.has(k)));
  const todo = used.filter((k) => !seen.notions.has(k));
  const percent = percentOf(data, seen.notions);
  let next: SongFit['next'] = null;
  const learned = new Set(seen.notions);
  for (const k of todo) {
    if (notion(k).semaine === 0) break;
    learned.add(k);
    const then = percentOf(data, learned);
    if (then > percent) { next = { nom: notion(k).nom, semaine: notion(k).semaine, percent: then }; break; }
  }
  return {
    percent, missing, opensAt, expressAt: missing ? null : expressAt, next,
    group: ready.length ? 'prete' : missing ? 'proche' : 'tard',
    passages: pickPassages(data, ready, seen.week), run: longestRun(ready),
    knows: used.filter((k) => seen.notions.has(k)).map((k) => notion(k).nom),
    lacks: todo.map((k) => ({ nom: notion(k).nom, semaine: notion(k).semaine })),
    tuning: tuningText(data.tuning),
  };
}

const seenKey = (s: Seen) => `${s.week}/${s.hands.join(',')}/${[...s.notions].join(',')}/${[...s.cases].sort((a, b) => a - b).join(',')}`;
const fitCache = new Map<string, SongFit | null>();
const keyOf = (song: LibrarySong, seen: Seen) => `${song.id}:${song.songsterrJsonPayload?.length ?? 0}:${song.contentHash ?? ''}|${seenKey(seen)}`;
const breathe = () => new Promise<void>((done) => { setTimeout(done, 0); });

/** Bilan de plusieurs chansons, une à la fois : l'écran répond pendant le calcul. */
export async function songFits(dataset: CourseDataset, songs: LibrarySong[], seen: Seen, signal?: AbortSignal): Promise<Map<string, SongFit | null>> {
  const out = new Map<string, SongFit | null>();
  for (const song of songs) {
    const key = keyOf(song, seen);
    if (!fitCache.has(key)) {
      await breathe();
      if (signal?.aborted) return out;
      fitCache.set(key, songFit(dataset, song, seen));
    }
    out.set(song.id, fitCache.get(key)!);
  }
  return out;
}

const RANK = { prete: 0, proche: 1, tard: 2 };
/** Les chansons les plus à portée d'abord. */
export const byFit = (a: SongFit, b: SongFit): number =>
  RANK[a.group] - RANK[b.group]
  || (a.group === 'prete' ? (b.run!.endBar - b.run!.startBar) - (a.run!.endBar - a.run!.startBar) : (a.opensAt ?? 99) - (b.opensAt ?? 99))
  || b.percent - a.percent;
