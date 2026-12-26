/** La recherche de toute l'application : un index construit une fois, puis un classement simple. Rien ne sort de l'appareil. */
import { sameSong } from '../../lib/songMatch';
import { advisedWeeks } from '../pedagogy/songPlaces';
import { SONG_IDEAS } from '../pedagogy/songIdeas';
import { REAL_SONG_ROADMAP, type CourseDataset, type PathStep, type PracticePath } from '../pedagogy/courseModel';
import { practicePaths } from '../pedagogy/practicePaths';
import { buildSessionSteps, dayLabel } from '../pedagogy/sessionSteps';
import { TOOLS, type ToolId } from '../pedagogy/tools';

export type SearchTarget =
  | { type: 'session'; id: string; /** Absent : la séance s'ouvre là où on l'avait laissée. */ step?: number }
  | { type: 'path'; id: PracticePath['id']; step: string }
  | { type: 'tool'; id: ToolId }
  | { type: 'song'; id: string }
  | { type: 'ideas'; month: number; week?: number }
  | { type: 'programme' };

/** L'ordre des groupes, à note égale. */
const GROUPS = ['Séances', 'Leçons', 'Rythmes', 'Gammes', 'Technique', 'Slap', 'Outils', 'Morceaux', 'Tes chansons', 'Vraies chansons', 'Exercices du programme'] as const;
type Group = (typeof GROUPS)[number];

interface SearchEntry {
  id: string;
  group: Group;
  title: string;
  /** Où on le trouve : « Semaine 5, jour 2 ». */
  place: string;
  target: SearchTarget;
  words: { title: string[]; /** D'autres noms de la même chose. */ alias: string[]; keys: string[]; body: string[] };
}

/** Ce que l'index doit savoir d'une chanson importée. */
export interface SearchSong { id: string; title: string; artist: string; deletedAt?: number }

const NOTES = 'do|re|mi|fa|sol|la|si';
/** Sans accents ni majuscules ; « fa dièse » devient « fa# », « si bémol » devient « sib ». */
export const fold = (text: string): string => text
  .replace(/♯/g, '#').replace(/♭/g, 'b')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').toLowerCase()
  .replace(new RegExp(`\\b(${NOTES}) dieses?\\b`, 'g'), '$1#').replace(new RegExp(`\\b(${NOTES}) bemols?\\b`, 'g'), '$1b');

/** Le pluriel ne compte pas : « croches » et « croche » sont le même mot. */
const stem = (w: string) => (w.length > 3 ? w.replace(/[sx]$/, '') : w);
const wordsOf = (text: string): string[] => (fold(text).match(/[a-z0-9]+#?/g) ?? []).map(stem);
const unique = (text: string) => [...new Set(wordsOf(text))];

/** D'autres façons de nommer la même chose, telles qu'on les tape. */
const ALIASES: Record<string, string> = {
  accordeur: 'accorder tuner désaccordée', metronome: 'tempo bpm vitesse clic', manche: 'cases notes frettes', gammes: 'gamme échelle', oreille: 'intervalle écouter reconnaître',
  clef: 'portée solfège partition clé de fa lecture', accompagnements: 'backing track improviser improvisation jam', ecrire: 'composer créer', depart: 'débuter commencer tablature tenir posture', methode: 'conseils progresser travailler',
  t11: 'raking', t12: 'raking', t21: 'hammer-on hammer lié liées', t22: 'pull-off lié liées', t24: 'slide glissé glissando glisser', t25: 'ghost note fantôme étouffée dead', t30: 'phrase',
  l01: 'slap frapper thumb', l02: 'slap thumb', l03: 'slap', l04: 'slap pop tirer claquer', l05: 'slap pop', l06: 'slap octave', l07: 'slap', l08: 'slap dead note ghost note fantôme', l09: 'slap', l10: 'slap hammer-on', l11: 'slap pull-off', l12: 'slap slide glissé', l13: 'slap doubles croches', l14: 'slap main gauche left hand', l15: 'slap', l16: 'slap triolet wooten', l17: 'slap double thumb double pouce', l18: 'slap men in black will smith forget me nots', l20: 'slap men in black will smith', l21: 'slap men in black syncope', l22: 'slap men in black anticipation', l23: 'slap men in black doubles croches',
  r02: 'pause silence', r08: 'contretemps et', r12: 'syncope', r26: 'trois notes par temps',
};

const entry = (id: string, group: Group, title: string, place: string, target: SearchTarget, keys: string, body: string, alias = ''): SearchEntry =>
  ({ id, group, title, place, target, words: { title: unique(title), alias: unique(alias), keys: unique(`${place} ${keys}`), body: unique(body) } });

/** Les gestes écrits dans une partition, sous les noms qu'on tape : on trouve tout ce qui les fait travailler. */
const techniquesOf = (tex: string): string => {
  const bass = tex.split('\\track "Accords"')[0].split('\\track "Batterie"')[0];
  return [/\{[^}]*\bsl\b/.test(bass) && 'slide glissé glisser glissando', /\{[^}]*\bh\b/.test(bass) && 'hammer-on pull-off liée liaison', /(^|\s)x\.\d/m.test(bass) && 'ghost note fantôme étouffée toc'].filter(Boolean).join(' ');
};

const pathBody = (s: PathStep) => [s.bref, s.explication, s.erreur, s.critere, ...s.infos.map((i) => i.texte), ...(s.gestes ?? []).map((g) => `${g.titre} ${g.texte}`)].join(' ');
const PATH_GROUP: Record<PracticePath['id'], Group> = { rythme: 'Rythmes', gammes: 'Gammes', technique: 'Technique', slap: 'Slap', morceaux: 'Morceaux' };

export function buildIndex(dataset: CourseDataset, songs: SearchSong[] = []): SearchEntry[] {
  const out: SearchEntry[] = [];

  for (const t of TOOLS.flatMap((g) => g.items)) {
    out.push(entry(`outil-${t.id}`, 'Outils', t.name, `Dans « S’entraîner », outils : ${t.text.charAt(0).toLowerCase()}${t.text.slice(1)}`, { type: 'tool', id: t.id }, '', '', ALIASES[t.id]));
  }
  out.push(entry('sauvegarde', 'Outils', 'Ta sauvegarde', 'Dans « Programme » : garder une copie, ou recommencer', { type: 'programme' }, '', '', 'sauvegarder restaurer exporter copie recommencer effacer progression réinitialiser'));

  for (const path of practicePaths(dataset)) path.niveaux.forEach((n, i) => n.etapes.forEach((s) => {
    const place = path.id === 'morceaux' ? `Dans « Morceaux », ${n.nom.toLowerCase()}` : `Dans « S’entraîner », ${path.nom}, niveau ${i + 1} : ${n.nom}`;
    const keys = [n.nom, path.id === 'morceaux' ? `${s.infos.map((x) => x.texte).join(' ')} ${techniquesOf(s.exercices.find((e) => e.id.endsWith('-entier'))?.alphaTex ?? '')}` : '', ...(s.rythme?.figures ?? []).map((f) => f.texte)].join(' ');
    out.push(entry(`${path.id}-${s.id}`, PATH_GROUP[path.id], s.nom, place, { type: 'path', id: path.id, step: s.id }, keys, pathBody(s), ALIASES[s.id]));
  }));

  const known = new Set<string>();
  for (const phase of REAL_SONG_ROADMAP) for (const s of phase.songs) {
    known.add(fold(s.title));
    // Déjà importée : elle est dans « Tes chansons ».
    if (songs.some((mine) => !mine.deletedAt && sameSong(mine, s))) continue;
    out.push(entry(`idee-${fold(s.title)}`, 'Vraies chansons', `${s.title}, ${s.artist}`, `Idée du mois ${phase.month}, à importer`, { type: 'ideas', month: phase.month, week: dataset.weeks.find((w) => w.mois === phase.month && advisedWeeks(dataset, s).includes(w.semaine))?.semaine }, 'chanson', s.focus));
  }
  for (const week of dataset.weeks) for (const s of SONG_IDEAS[week.semaine - 1] ?? []) {
    known.add(fold(s.title));
    if (songs.some((mine) => !mine.deletedAt && sameSong(mine, s))) continue;
    out.push(entry(`idee-${fold(s.title)}`, 'Vraies chansons', `${s.title}, ${s.artist}`, `Idée de la semaine ${week.semaine}, à importer`, { type: 'ideas', month: week.mois, week: week.semaine }, `chanson ${s.style}`, s.work));
  }
  for (const week of dataset.weeks) {
    const seen = new Set<string>();
    for (const session of [...week.seances, ...(week.seanceFacultative ? [week.seanceFacultative] : [])]) {
      const steps = buildSessionSteps(week, session);
      const place = `Semaine ${week.semaine}, ${dayLabel(session.id).toLowerCase()}`;
      out.push(entry(`seance-${session.id}`, 'Séances', place, session.objectif, { type: 'session', id: session.id }, '', ''));
      const learn = steps.findIndex((s) => s.kind === 'learn');
      if (learn >= 0) {
        const c = session.guidee?.comprendre;
        out.push(entry(`lecon-${session.id}`, 'Leçons', week.titre, place, { type: 'session', id: session.id, step: learn }, `${week.theme} ${c?.nom ?? week.theoryBridge?.conceptTitle ?? ''}`, [c?.texte, c?.retenir, ...(c?.gestes ?? []).map((g) => `${g.titre} ${g.texte}`), session.explication, week.theoryBridge?.formula, week.theoryBridge?.whyItMatters].join(' ')));
      }
      session.exercices.forEach((ex, i) => {
        const step = steps.findIndex((s) => s.kind === 'exercise' && s.exerciseIndex === i);
        // Un rappel rejoue un exercice déjà trouvé ; la première partie d'un défi mène au défi.
        if (step < 0 || /^Rappel|\(première partie\)$/.test(ex.nom)) return;
        const name = ex.nom.replace(/ \(variante\)$/, '');
        // Le même exercice revient plusieurs jours : on montre le premier.
        if (seen.has(fold(name))) return;
        seen.add(fold(name));
        out.push(entry(`exo-${ex.id}`, 'Exercices du programme', name, place, { type: 'session', id: session.id, step }, techniquesOf(ex.alphaTex ?? ''), [ex.description, ex.critereReussite, ex.noteTab, ...(ex.guide?.gestes ?? []).map((g) => `${g.titre} ${g.texte}`)].join(' ')));
      });
      const song = session.guidee?.chansonDuJour ? session.guidee.chanson : undefined;
      const at = steps.findIndex((s) => s.kind === 'song');
      if (song && at >= 0 && !known.has(fold(song.titre))) {
        known.add(fold(song.titre));
        out.push(entry(`chanson-${session.id}`, 'Vraies chansons', `${song.titre}, ${song.artiste}`, `${place} : à accompagner`, { type: 'session', id: session.id, step: at }, 'chanson', `${song.accroche} ${song.etapes.join(' ')}`));
      }
    }
  }
  for (const s of songs) if (!s.deletedAt) out.push(entry(`perso-${s.id}`, 'Tes chansons', s.title, s.artist, { type: 'song', id: s.id }, 'chanson importée', ''));
  return out;
}

/** Une faute de frappe : une lettre en trop, en moins, changée, ou deux lettres inversées. */
export function near(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let before: number[] = [];
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row; row = next;
  }
  return row[b.length] <= max;
}

/** Petits mots qui ne disent rien de ce qu'on cherche. « La » n'en est pas un : c'est aussi une note. */
const EMPTY = new Set(['de', 'du', 'des', 'le', 'les', 'un', 'une', 'et', 'a', 'au', 'aux', 'd', 'l', 'en', 'sur', 'pour', 'avec', 'dans', 'the', 'of', 'comment', 'jouer', 'faire']);
const WEIGHT = { title: [100, 65], alias: [70, 45], keys: [45, 28], body: [12, 6] } as const;

function scoreWord(e: SearchEntry, token: string, loose: boolean): number {
  let best = 0;
  const max = !loose || token.length < 5 ? 0 : token.length < 8 ? 1 : 2;
  for (const field of ['title', 'alias', 'keys', 'body'] as const) {
    const [exact, partial] = WEIGHT[field];
    for (const w of e.words[field]) {
      if (w === token) best = Math.max(best, exact);
      // Un chiffre ou une note se cherche en entier : « 5 » ne trouve pas « 50 ».
      else if (token.length > 1 && !/^\d+$/.test(token) && w.startsWith(token)) best = Math.max(best, partial);
      else if (max && field !== 'body' && near(token, w.slice(0, Math.max(token.length, w.length <= token.length + max ? w.length : token.length)), max)) best = Math.max(best, partial / 2);
    }
  }
  return best;
}

interface SearchGroup { group: Group; items: SearchEntry[] }

/** Résultats rangés par type ; le type du meilleur résultat vient en premier. */
export function search(index: SearchEntry[], query: string): SearchGroup[] {
  // « semaine 5 », « semaine 5 jour 2 » : les séances de cette semaine, dans l'ordre.
  const asked = /^(?:semaine|sem|s) ?0?(\d{1,2})(?:[ ,]*(?:jour|j) ?(\d))?$/.exec(fold(query).trim());
  if (asked) {
    const items = index.filter((e) => e.group === 'Séances' && e.title.startsWith(`Semaine ${asked[1]},`) && (!asked[2] || e.title.endsWith(` ${asked[2]}`)));
    return items.length ? [{ group: 'Séances', items }] : [];
  }
  const all = wordsOf(query);
  const useful = all.filter((w) => !EMPTY.has(w));
  const tokens = useful.length ? useful : all;
  if (fold(query).trim().length < 2 && !/^\d$/.test(query.trim())) return [];
  // « la croche » cherche surtout « croche » ; « la » seul cherche la note.
  const needed = tokens.length > 1 ? tokens.filter((w) => w !== 'la') : tokens;
  const phrase = wordsOf(query).join(' ');
  const run = (loose: boolean) => index.flatMap((e, order) => {
    // Les séances se cherchent par leur numéro : ailleurs, elles répéteraient leurs propres exercices.
    if (e.group === 'Séances') return [];
    let total = 0;
    for (const t of tokens) {
      const s = scoreWord(e, t, loose);
      if (!s && needed.includes(t)) return [];
      total += s;
    }
    if (!total) return [];
    // Un titre court qui ne parle que de cela passe devant : « Les croches » avant « Croche, noire, croche ».
    const title = e.words.title.filter((w) => !EMPTY.has(w) && w !== 'la');
    const share = title.filter((w) => tokens.some((t) => w.startsWith(t))).length / Math.max(1, title.length);
    return [{ e, order, score: total / tokens.length + share * 40 + (e.words.title.join(' ').startsWith(phrase) ? 20 : 0) }];
  });
  let found = run(false);
  if (!found.length) found = run(true);
  // Quand des titres ou des mots-clés répondent, on oublie les textes qui citent seulement le mot en passant.
  const top = Math.max(0, ...found.map((f) => f.score));
  if (top >= 65) { const strong = found.filter((f) => f.score > 12); if (strong.length >= 3) found = strong; }
  found.sort((a, b) => b.score - a.score || a.order - b.order);
  const groups = new Map<Group, SearchEntry[]>();
  const best = new Map<Group, number>();
  for (const { e, score } of found) {
    groups.set(e.group, [...(groups.get(e.group) ?? []), e]);
    if (!best.has(e.group)) best.set(e.group, score);
  }
  return [...groups].map(([group, items]) => ({ group, items })).sort((a, b) => best.get(b.group)! - best.get(a.group)! || GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group));
}
