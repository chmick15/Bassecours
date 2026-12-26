/**
 * L'oreille, de la semaine 1 à la semaine 26 : hauteur → intervalles → majeur ou mineur → rôle d'un accord → phrase → suite d'accords.
 * Chaque semaine change quelque chose. Ce que tu manques revient plus souvent.
 */
import type { TimedSound } from '../../lib/playSounds';

export type EarKind = 'hauteur' | 'intervalle' | 'couleur' | 'accord' | 'phrase' | 'suite' | 'rythme' | 'mesure';

export interface EarPlan {
  kind: EarKind;
  title: string;
  /** Réponses possibles, par identifiant ; vide pour les phrases, dont les réponses sont fabriquées. */
  pool: string[];
  /** Hauteur : plus petit et plus grand écart. Phrase : nombre de notes. */
  size?: [number, number];
  /** 'haut', 'bas', 'ensemble' : sens des intervalles, ou accords joués note à note ou d'un bloc. */
  mode?: 'haut' | 'bas' | 'ensemble' | 'deux';
  gamme?: 'mineure' | 'majeure';
}

export type EarSound = TimedSound;
export interface EarQuestion { id: string; choices: { id: string; label: string }[]; sounds: EarSound[]; tip: string; /** Ce qu'il faut faire revenir si la réponse est fausse, quand la question est inventée. */ cle?: string }

type Rnd = () => number;
const pick = <T,>(list: readonly T[], rnd: Rnd): T => list[Math.floor(rnd() * list.length)];
const between = (a: number, b: number, rnd: Rnd) => a + Math.floor(rnd() * (b - a + 1));

const INTERVALS: Record<string, { label: string; semis: number; tip: string; bas: string }> = {
  m2: { label: 'Seconde mineure (½ ton)', semis: 1, tip: 'Un demi-ton : la case d’à côté, comme une note d’approche.', bas: 'Un demi-ton plus bas : une case en arrière.' },
  M2: { label: 'Seconde majeure (1 ton)', semis: 2, tip: 'Un ton : 2 cases plus loin sur la même corde.', bas: 'Un ton plus bas : 2 cases en arrière sur la même corde.' },
  m3: { label: 'Tierce mineure (1 – ♭3)', semis: 3, tip: '3 cases plus loin : la couleur des accords mineurs.', bas: '3 cases en arrière sur la même corde.' },
  M3: { label: 'Tierce majeure (1 – 3)', semis: 4, tip: 'Corde suivante, 1 case en arrière : la couleur des accords majeurs.', bas: 'Corde plus grave, 1 case plus loin.' },
  P4: { label: 'Quarte (1 – 4)', semis: 5, tip: 'Corde suivante, même case.', bas: 'Corde plus grave, même case.' },
  P5: { label: 'Quinte (1 – 5)', semis: 7, tip: 'Corde suivante, 2 cases plus loin.', bas: 'Corde plus grave, 2 cases en arrière.' },
  M6: { label: 'Sixte majeure (1 – 6)', semis: 9, tip: '2 cordes plus loin, 1 case en arrière.', bas: '2 cordes plus graves, 1 case plus loin.' },
  m7: { label: 'Septième mineure (1 – ♭7)', semis: 10, tip: '2 cordes plus loin, même case : la couleur du blues.', bas: '2 cordes plus graves, même case.' },
  P8: { label: 'Octave (1 – 8)', semis: 12, tip: '2 cordes et 2 cases plus loin : la même note, plus aiguë.', bas: '2 cordes plus graves, 2 cases en arrière : la même note, plus grave.' },
};
const COULEURS: Record<string, { label: string; semis: number[]; tip: string }> = {
  maj: { label: 'Majeur', semis: [0, 4, 7], tip: 'Majeur : 1 – 3 – 5, la tierce est à 4 demi-tons.' },
  min: { label: 'Mineur', semis: [0, 3, 7], tip: 'Mineur : 1 – ♭3 – 5, la tierce est à 3 demi-tons.' },
  sept: { label: 'Septième (blues)', semis: [0, 4, 7, 10], tip: 'Septième : un accord majeur avec la ♭7, qui donne envie d’avancer.' },
};
const DEGRES: Record<string, { semis: number; minor?: boolean; role: string }> = {
  I: { semis: 0, role: 'la maison' }, IV: { semis: 5, role: 'le départ' }, V: { semis: 7, role: 'la tension' }, vi: { semis: 9, minor: true, role: 'le cousin mineur du I' },
};
const GAMMES = {
  mineure: { notes: ['1', '♭3', '4', '5', '♭7', '8'], semis: [0, 3, 5, 7, 10, 12] },
  majeure: { notes: ['1', '2', '3', '5', '6', '8'], semis: [0, 2, 4, 7, 9, 12] },
};
const HAUTEURS = ['grave', 'identique', 'aigue'];
const SUITES = ['I-IV-V-I', 'I-V-vi-IV', 'I-vi-IV-V', 'I-V-IV-I'];

/** Première semaine de chaque intervalle : jamais avant la leçon qui le présente. */
const FROM: Record<string, number> = { M2: 4, P5: 4, P8: 4, m3: 5, P4: 6, M3: 6, m7: 8, m2: 9, M6: 10 };
const known = (week: number) => Object.keys(INTERVALS).filter((id) => FROM[id] <= week);

export function earPlan(week: number): EarPlan {
  if (week <= 3) return { kind: 'hauteur', title: 'Plus grave ou plus aigu ?', pool: HAUTEURS, size: ([[5, 12], [3, 7], [1, 3]] as [number, number][])[week - 1] };
  if (week <= 10) return { kind: 'intervalle', title: week === 7 ? 'Quel écart, notes ensemble ?' : 'Quel écart entre ces deux notes ?', pool: known(week), mode: week === 7 ? 'ensemble' : 'haut' };
  if (week <= 13) return { kind: 'couleur', title: 'Quelle couleur a cet accord ?', pool: week === 13 ? ['maj', 'min', 'sept'] : ['maj', 'min'], mode: week === 11 ? 'haut' : 'ensemble' };
  if (week === 14) return { kind: 'intervalle', title: 'Quel écart, en descendant ?', pool: known(6), mode: 'bas' };
  if (week === 15) return { kind: 'intervalle', title: 'Quel écart, en montant ou en descendant ?', pool: known(26), mode: 'deux' };
  if (week === 16) return { kind: 'accord', title: 'Après le I : quel accord ?', pool: ['IV', 'V'] };
  if (week === 17) return { kind: 'accord', title: 'Après le I : quel accord ?', pool: ['I', 'IV', 'V'] };
  if (week === 18) return { kind: 'accord', title: 'Après le I : quels sont les deux accords ?', pool: ['IV-V', 'V-IV', 'IV-I', 'V-I'] };
  if (week <= 21) return { kind: 'phrase', title: 'Quelle phrase as-tu entendue ?', pool: [], size: [week - 16, week - 16], gamme: 'mineure' };
  if (week === 22) return { kind: 'accord', title: 'Après le I : quel accord ?', pool: ['I', 'IV', 'V', 'vi'] };
  if (week === 23) return { kind: 'suite', title: 'Quelle suite d’accords ?', pool: SUITES.slice(0, 3) };
  if (week === 24) return { kind: 'suite', title: 'Quelle suite d’accords ?', pool: SUITES };
  return { kind: 'phrase', title: 'Quelle phrase as-tu entendue ?', pool: [], size: week === 25 ? [4, 5] : [6, 6], gamme: 'majeure' };
}

/** Un temps de rythme : où tombent les notes, et comment on le dit. « n » est le numéro du temps. */
const TEMPS: Record<string, { dit: string; notes: number[]; nom: string; week: number }> = {
  noire: { dit: 'n', notes: [0], nom: 'une noire', week: 3 },
  croches: { dit: 'n et', notes: [0, 1 / 2], nom: 'deux croches', week: 3 },
  silence: { dit: '(n)', notes: [], nom: 'un temps sans attaque', week: 5 },
  contretemps: { dit: '(n) et', notes: [1 / 2], nom: 'un contretemps, seulement le « et »', week: 7 },
  triolet: { dit: 'n-o-let', notes: [0, 1 / 3, 2 / 3], nom: 'un triolet, trois notes égales', week: 13 },
  shuffle: { dit: 'n…let', notes: [0, 2 / 3], nom: 'un temps de shuffle, long – court', week: 13 },
  doubles: { dit: 'n e et a', notes: [0, 1 / 4, 1 / 2, 3 / 4], nom: 'quatre doubles croches', week: 14 },
  galop: { dit: 'n et a', notes: [0, 1 / 2, 3 / 4], nom: 'un galop, long – court – court', week: 16 },
  inverse: { dit: 'n e et', notes: [0, 1 / 4, 1 / 2], nom: 'un galop inversé, court – court – long', week: 16 },
  pointee: { dit: 'n a', notes: [0, 3 / 4], nom: 'croche pointée et double croche', week: 19 },
};
/** Ce qu'on compare chaque semaine : la nouveauté, et ce avec quoi on la confond. */
const RYTHMES: [week: number, pool: string[]][] = [
  [3, ['noire', 'croches']], [5, ['noire', 'croches', 'silence']], [7, ['noire', 'croches', 'silence', 'contretemps']], [13, ['noire', 'croches', 'triolet', 'shuffle']],
  [14, ['noire', 'croches', 'doubles']], [15, ['noire', 'doubles', 'contretemps', 'triolet']], [16, ['noire', 'doubles', 'galop', 'inverse']], [17, ['silence', 'croches', 'contretemps', 'noire']],
  [18, ['croches', 'galop', 'inverse', 'contretemps']], [19, ['noire', 'galop', 'pointee', 'shuffle']], [21, ['croches', 'triolet', 'galop', 'pointee']],
  [23, ['silence', 'contretemps', 'inverse', 'pointee']], [25, ['doubles', 'triolet', 'galop', 'inverse', 'pointee', 'contretemps']],
];
/** Semaines dont la leçon est un rythme : l'oreille commence par là, avec 6 questions sur 10. */
const SEMAINES_DE_RYTHME = [3, 7, 13, 14, 19];

/** Les questions de rythme de la semaine : combien, et si elles passent en premier. Aucune avant les croches. */
export function rhythmPlan(week: number): { plan: EarPlan; count: number; first: boolean } | null {
  if (week < 3) return null;
  const first = SEMAINES_DE_RYTHME.includes(week);
  if (week === 10) return { plan: { kind: 'mesure', title: 'Trois temps ou quatre temps par mesure ?', pool: ['3', '4'] }, count: 4, first: true };
  const pool = RYTHMES.filter(([w]) => w <= week).at(-1)![1];
  return { plan: { kind: 'rythme', title: 'Quel rythme as-tu entendu ?', pool }, count: first ? 6 : 3, first };
}

/** Dès la semaine 13, un ancien acquis revient : les intervalles ou la couleur des accords, selon ce qui a le plus résisté. */
export function oldPlan(week: number, misses: Record<string, number> = {}): EarPlan | null {
  if (week < 13) return null;
  const [ecarts, couleurs] = [earPlan(10), earPlan(12)];
  if (week === 13) return ecarts;
  if (week <= 15) return couleurs;
  const count = (plan: EarPlan) => plan.pool.reduce((t, id) => t + (misses[id] ?? 0), 0);
  const gap = count(ecarts) - count(couleurs);
  return gap > 0 || (gap === 0 && week % 2 === 0) ? ecarts : couleurs;
}

const ditTemps = (id: string, beat: number) => TEMPS[id].dit.replace('n', String(beat));
/** Une seconde moins un quart par temps : 80 à la minute, assez lent pour compter. */
const TEMPS_S = 0.75;
const clic = (beat: number): EarSound => ({ midis: [], at: beat * TEMPS_S, seconds: 0.05, clic: true });
/** Quatre clics pour prendre le tempo, puis la mesure, clic compris. */
const rythmeJoue = (cells: string[], midi: number): EarSound[] => [
  ...Array.from({ length: 4 + cells.length }, (_, i) => clic(i)),
  ...cells.flatMap((c, i) => TEMPS[c].notes.map((x, k, all) => ({ midis: [midi], at: (4 + i + x) * TEMPS_S, seconds: Math.max(0.16, ((all[k + 1] ?? 1) - x) * TEMPS_S * 0.9) }))),
];

/** Tirage pondéré : une réponse souvent manquée a jusqu'à six fois plus de chances de sortir. */
export function weighted(pool: string[], misses: Record<string, number>, rnd: Rnd): string {
  const weights = pool.map((id) => 1 + (misses[id] ?? 0));
  let x = rnd() * weights.reduce((a, b) => a + b, 0);
  return pool[weights.findIndex((w) => (x -= w) < 0)] ?? pool[pool.length - 1];
}

const chord = (root: number, semis: number[], at: number, seconds = 0.9): EarSound => ({ midis: semis.map((s) => root + s), at, seconds });
const triad = (degree: string) => (DEGRES[degree].minor ? [0, 3, 7] : [0, 4, 7]);
/** L'accord dans le médium, et sa fondamentale une octave plus bas : c'est elle qu'un bassiste suit. */
const degreeChord = (key: number, degree: string, at: number, seconds: number): EarSound => {
  const root = key + DEGRES[degree].semis;
  return chord(root, [-12, ...triad(degree)], at, seconds);
};

export function earQuestion(plan: EarPlan, misses: Record<string, number> = {}, rnd: Rnd = Math.random): EarQuestion {
  const choices = (label: (id: string) => string) => plan.pool.map((id) => ({ id, label: label(id) }));
  if (plan.kind === 'hauteur') {
    const id = weighted(plan.pool, misses, rnd);
    const first = between(40, 46, rnd);
    const gap = between(plan.size![0], plan.size![1], rnd) * (HAUTEURS.indexOf(id) - 1);
    return {
      id, choices: choices((x) => ({ grave: 'Plus grave', identique: 'Identique', aigue: 'Plus aiguë' })[x]!),
      sounds: [chord(first, [0], 0, 0.85), chord(first + gap, [0], 0.95, 0.85)],
      tip: gap ? `Il y avait ${Math.abs(gap)} demi-ton${Math.abs(gap) > 1 ? 's' : ''} d’écart.` : 'C’était la même note.',
    };
  }
  if (plan.kind === 'intervalle') {
    const id = weighted(plan.pool, misses, rnd);
    const { semis, tip, bas } = INTERVALS[id];
    const down = plan.mode === 'bas' || (plan.mode === 'deux' && rnd() < 0.5);
    const low = between(40, 47, rnd);
    const [a, b] = down ? [low + semis, low] : [low, low + semis];
    return {
      id, choices: choices((x) => INTERVALS[x].label), tip: down ? bas : tip,
      sounds: plan.mode === 'ensemble' ? [chord(low, [0, semis], 0, 1.4)] : [chord(a, [0], 0, 0.85), chord(b, [0], 0.75, 1)],
    };
  }
  if (plan.kind === 'couleur') {
    const id = weighted(plan.pool, misses, rnd);
    const { semis, tip } = COULEURS[id];
    const root = between(48, 55, rnd);
    return {
      id, choices: choices((x) => COULEURS[x].label), tip,
      sounds: plan.mode === 'haut' ? semis.map((s, i) => chord(root, [s], i * 0.5, 0.9)) : [chord(root, semis, 0, 1.6)],
    };
  }
  if (plan.kind === 'accord' || plan.kind === 'suite') {
    const id = weighted(plan.pool, misses, rnd);
    const key = between(48, 53, rnd);
    const asked = id.split('-');
    const heard = plan.kind === 'suite' ? asked : ['I', ...asked];
    return {
      id, choices: choices((x) => x.split('-').join(' – ')),
      sounds: heard.map((d, i) => degreeChord(key, d, i * 1.05, 1)),
      tip: `Suis la note la plus grave. ${[...new Set(heard)].map((d) => `${d} : ${DEGRES[d].role}`).join(' · ')}.`,
    };
  }
  if (plan.kind === 'mesure') {
    const id = weighted(plan.pool, misses, rnd);
    const beats = Number(id);
    const low = between(40, 45, rnd);
    // La fondamentale tombe sur le temps 1 : c'est elle qu'on compte. Douze temps dans les deux cas, pour que la durée ne trahisse rien.
    return {
      id, choices: choices((x) => (x === '3' ? '3 temps' : '4 temps')),
      sounds: Array.from({ length: 12 }, (_, i) => chord(i % beats ? low + 7 : low, [0], i * 0.55, 0.5)),
      tip: `La note grave revient tous les ${beats} temps : compte à partir d’elle.`,
    };
  }
  if (plan.kind === 'rythme') {
    // Le temps qui fait la différence : ce que tu confonds revient plus souvent.
    const cle = weighted(plan.pool, Object.fromEntries(plan.pool.map((x) => [x, misses[`r-${x}`] ?? 0])), rnd);
    const at = between(0, 3, rnd);
    const cells = Array.from({ length: 4 }, (_, i) => (i === at ? cle : pick(plan.pool, rnd)));
    // Au moins une note sur le temps 1 ou 2 : sans elle, rien ne dit que la mesure a commencé.
    if (![cells[0], cells[1]].some((c) => TEMPS[c].notes.length)) cells[at === 0 ? 1 : 0] = 'noire';
    const all = new Set([cells.join()]);
    const wrong = (where: number) => { const copy = [...cells]; copy[where] = pick(plan.pool.filter((x) => x !== cells[where]), rnd); all.add(copy.join()); };
    wrong(at);
    while (all.size < 3) wrong(between(0, 3, rnd));
    const label = (v: string) => v.split(',').map((c, i) => ditTemps(c, i + 1)).join(' · ');
    return {
      id: cells.join(), cle: `r-${cle}`,
      choices: [...all].map((v) => ({ id: v, label: label(v), order: rnd() })).sort((a, b) => a.order - b.order).map(({ id, label: text }) => ({ id, label: text })),
      sounds: rythmeJoue(cells, between(40, 45, rnd)),
      tip: `Au temps ${at + 1} : ${TEMPS[cle].nom}. Rejoue ce rythme sur une corde à vide.`,
    };
  }
  const { notes, semis } = GAMMES[plan.gamme!];
  const length = between(plan.size![0], plan.size![1], rnd);
  const line = [0];
  while (line.length < length) {
    const step = pick([-2, -1, 1, 2], rnd);
    const next = line[line.length - 1] + step;
    if (next >= 0 && next < notes.length) line.push(next);
  }
  // Les fausses réponses ne diffèrent que d'une note : il faut vraiment écouter.
  const variants = new Set([line.join()]);
  while (variants.size < 3) {
    const copy = [...line];
    const at = between(1, length - 1, rnd);
    copy[at] = between(0, notes.length - 1, rnd);
    if (copy.every((n, i) => i === 0 || n !== copy[i - 1])) variants.add(copy.join());
  }
  const label = (v: string) => v.split(',').map((n) => notes[Number(n)]).join(' – ');
  const root = between(40, 45, rnd);
  return {
    id: line.join(),
    choices: [...variants].map((v) => ({ id: v, label: label(v), order: rnd() })).sort((a, b) => a.order - b.order).map(({ id, label: text }) => ({ id, label: text })),
    sounds: line.map((n, i) => chord(root, [semis[n]], i * 0.6, 0.75)),
    tip: 'Rejoue-la maintenant sur ta basse, en partant de n’importe quelle case.',
  };
}

/** Ce qu'on peut écouter avant de répondre : chaque réponse, ou chaque temps de rythme joué quatre fois. */
export const previews = (plan: EarPlan): { id: string; label: string }[] =>
  plan.kind === 'rythme' ? plan.pool.map((id) => ({ id, label: `${ditTemps(id, 1)} : ${TEMPS[id].nom.replace(/^une? /, '')}` })) : earQuestion(plan).choices;
/** Fait entendre une réponse précise, pour la découvrir avant les questions. */
export const earExample = (plan: EarPlan, id: string): EarSound[] => plan.kind === 'rythme' ? rythmeJoue(Array(4).fill(id), 40) : earQuestion({ ...plan, pool: [id], mode: plan.mode === 'deux' ? 'haut' : plan.mode }).sounds;
export const canPreview = (plan: EarPlan): boolean => plan.kind !== 'phrase' && plan.kind !== 'hauteur';
