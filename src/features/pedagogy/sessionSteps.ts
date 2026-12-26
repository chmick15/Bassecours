import {
  MONTH_CHECK,
  type ActiveCourseExerciseContext,
  type CourseDataset,
  type CourseExercise,
  type CourseSession,
  type CourseWeek,
} from './courseModel';
import { getDueReviewQueue, latestReviews, sourceKey, type CourseProgressState } from './courseProgressStore';

type StepKind = 'warmup' | 'learn' | 'quiz' | 'exercise' | 'memory' | 'ear' | 'song' | 'free' | 'review';

export interface SessionStep {
  id: string;
  kind: StepKind;
  title: string;
  minutes: number;
  /** Position dans `session.exercices`, pour les étapes jouables. */
  exerciseIndex?: number;
}

const DAY_TITLES: Record<string, string> = {
  J1: 'Découvrir', J2: 'Tenir le rythme', J3: 'Se déplacer', J4: 'Lire et écouter', J5: 'Jouer en musique', J6: 'Réussir le défi', F: 'Ce que tu veux',
};

const dayCode = (sessionId: string) => sessionId.split('-').pop() ?? '';
export const dayTitle = (sessionId: string) => DAY_TITLES[dayCode(sessionId)] ?? 'Séance';
export const dayLabel = (sessionId: string) => {
  const code = dayCode(sessionId);
  return code === 'F' ? 'Jour libre' : `Jour ${code.slice(1)}`;
};

const minutesOf = (text?: string | null) => Number.parseInt(text ?? '', 10) || 0;

const SHORT: Record<StepKind, string> = { warmup: 'Échauffement', learn: 'Leçon', quiz: 'Questions', exercise: 'Exercice', memory: 'De mémoire', ear: 'Oreille', song: 'Morceau', free: 'Jeu libre', review: 'Bilan' };
/** Nom court d'une étape, pour la barre du haut : « Exercice 2 ». */
export function shortTitle(steps: SessionStep[], index: number): string {
  const { kind } = steps[index];
  const same = steps.filter((s) => s.kind === kind);
  return same.length > 1 ? `${SHORT[kind]} ${same.indexOf(steps[index]) + 1}` : SHORT[kind];
}

/** Découpe une séance en étapes affichées une par une. Le total vaut toujours la durée de la séance. */
export function buildSessionSteps(week: CourseWeek, session: CourseSession): SessionStep[] {
  const plan = Object.fromEntries(Object.entries(session.repartition ?? {}).map(([k, v]) => [k, minutesOf(v)]));
  const code = dayCode(session.id);
  const hasQuiz = Boolean(week.lecon?.quiz.length);
  const steps: SessionStep[] = [];
  const add = (kind: StepKind, title: string, minutes: number, exerciseIndex?: number) => {
    if (minutes > 0) steps.push({ id: `${kind}-${exerciseIndex ?? steps.length}`, kind, title, minutes, exerciseIndex });
  };

  add('warmup', 'Échauffement', plan.echauffement ?? 0);

  if (plan.explication) {
    const quiz = hasQuiz && plan.explication > 4 ? 3 : 0;
    add('learn', 'Comprendre', plan.explication - quiz);
    add('quiz', 'As-tu compris ?', quiz);
  }
  add('quiz', 'Questions du bilan', plan.questions ?? 0);

  // Jour 3 : on se souvient de la semaine précédente avant de jouer.
  const recall = code === 'J3' && hasQuiz && week.semaine > 1 ? 2 : 0;
  add('quiz', 'Tu t’en souviens ?', recall);

  session.exercices.forEach((ex, index) => {
    const minutes = minutesOf(ex.repetitions);
    if (ex.alphaTex) add('exercise', ex.nom, minutes, index);
    else if (ex.id?.endsWith('-oreille')) add('ear', 'Oreille', minutes, index);
    else {
      // Jour 5 : on retrouve de mémoire ce qu'on a cherché au jour 3, avant de jouer la chanson.
      if (code === 'J5') add('memory', 'Sans tablature', plan.sans_tablature ?? 0);
      add('song', 'Morceau', minutes, index);
    }
  });

  if (code !== 'J5') add('memory', 'Sans tablature', (plan.sans_tablature ?? 0) - recall);
  if (!steps.some((s) => s.kind === 'song')) add('song', 'Morceau', plan.morceau ?? 0);
  add('free', 'Jeu libre', plan.jeu_libre ?? 0);
  add('review', code === 'F' ? 'Fin' : 'Bilan', plan.bilan ?? 0);
  return steps;
}

/** Rappels « de mémoire » et travail à l'oreille : la tablature donnerait la réponse. */
export const playsFromMemory = (ex: CourseExercise): boolean =>
  // Une question écrite doit rester visible : sans elle, il n'y a rien à quoi répondre.
  (/Essaie d’abord de mémoire/.test(ex.description) && !/mesures? vides?/.test(ex.description)) || /^s(20-j\d-(a|b|c|defi)|\d\d-j\d-r20(a|b|c|defi))$/.test(ex.id);

/** Dès la semaine 5, on lit la portée seule. */
export const readsStaffOnly = (ex: CourseExercise): boolean => /^s\d\d-j\d-(r\d\d)?lecture$/.test(ex.id) && Number(/r(\d\d)/.exec(ex.id)?.[1] ?? ex.id.slice(1, 3)) >= 5;

/** Une lecture à vue ou un défi se joue une seule fois. */
export const playedOnce = (ex: CourseExercise): boolean => (ex.id.endsWith('defi') && !/-j5-defi$/.test(ex.id)) || /^Lecture à vue/.test(ex.description);

/**
 * Le rappel prévu cède sa place à l'exercice qui résiste le plus, s'il y en a un dont c'est le moment.
 * Il garde son identifiant et sa séance d'origine : sa note s'ajoute à son histoire.
 */
export function withFragileRecall(dataset: CourseDataset, progress: CourseProgressState, week: CourseWeek, session: CourseSession, nowMs: number = Date.now()): CourseSession {
  if (!/-J[35]$/.test(session.id)) return session;
  const slot = session.exercices.findIndex((e) => e.nom.startsWith('Rappel'));
  if (slot < 0) return session;
  const planned = new Set(session.exercices.map((e) => sourceKey(session.id, e.id)));
  const weak = getDueReviewQueue(dataset, progress, nowMs).find((item) => item.outcome !== 'reussi' && item.weekNum < week.semaine && !planned.has(sourceKey(item.sessionId, item.exerciseKey)));
  const from = weak && findSession(dataset, weak.sessionId);
  const ex = from && from.session.exercices.find((e) => e.id === weak!.exerciseKey);
  if (!weak || !from || !ex?.alphaTex) return session;
  const old = ex.aide ?? { erreurs: from.session.erreursFrequentes, mains: from.session.positionMains };
  const name = ex.nom.replace(/^Rappel, semaine \d+ · /, '');
  const recall: CourseExercise = { ...ex, nom: `Rappel à revoir · ${name}`, repetitions: session.exercices[slot].repetitions, origine: weak.sessionId, aide: old, description: `Cet exercice t’avait résisté. ${weak.outcome === 'difficile' || ex.id.endsWith('lecture') ? '' : 'Essaie d’abord de mémoire, puis vérifie. '}${ex.description.replace(/^Essaie d’abord de mémoire, puis vérifie\. /, '')}` };
  return { ...session, exercices: session.exercices.map((e, i) => (i === slot ? recall : e)) };
}

export function buildExerciseContext(
  week: CourseWeek,
  session: CourseSession,
  ex: CourseExercise,
  bpm?: number
): ActiveCourseExerciseContext {
  const start = bpm ?? ex.tempoDepart ?? ex.paliers[0] ?? 60;
  return {
    weekNum: week.semaine,
    sessionId: session.id,
    exerciseKey: ex.id,
    exerciseName: ex.nom,
    description: ex.description,
    // Une vitesse ralentie doit rester visible parmi les boutons.
    paliers: ex.paliers.includes(start) ? ex.paliers : [...ex.paliers, start].sort((a, b) => a - b),
    activeBpm: start,
    alphaTex: ex.alphaTex ?? '',
    hidden: playsFromMemory(ex),
    staffOnly: readsStaffOnly(ex),
  };
}

/** Palier du dessous ; sous le premier palier, on ralentit encore de 15 %, sans descendre sous 40. */
type Playable = Pick<CourseExercise, 'id' | 'paliers'>;
export function slowerBpm(ex: Playable, bpm: number): number {
  return ex.paliers.filter((p) => p < bpm).at(-1) ?? Math.max(40, Math.round(bpm * 0.85));
}

/**
 * Vitesse proposée, d'après la dernière auto-évaluation de cet exercice, quel que soit le jour :
 * réussi → palier suivant, presque → même vitesse, trop dur → palier du dessous.
 * Après 10 jours sans le jouer, on repart un palier plus bas.
 */
export function startingBpm(progress: CourseProgressState, sessionId: string, ex: Playable, nowMs: number = Date.now()): number {
  const first = ex.paliers[0] ?? 60;
  const review = latestReviews(progress).get(sourceKey(sessionId, ex.id ?? ''));
  if (!review) return first;
  const speeds = progress.sessions[review.sessionId]?.declared.exerciseSpeedsDone[review.exerciseKey] ?? [];
  const last = review.bpm ?? speeds.at(-1) ?? first;
  if (review.outcome === 'difficile') return slowerBpm(ex, last);
  if (nowMs - Date.parse(review.lastReviewedAt) > 10 * 86_400_000) return Math.max(first, slowerBpm(ex, last));
  if (review.outcome === 'a_retravailler') return last;
  return ex.paliers.find((p) => p > last) ?? Math.max(first, ex.paliers.at(-1) ?? last);
}

export interface WeekSpeed { name: string; from: number; to: number }

/** Le plus grand gain de vitesse de la semaine, entre la première et la dernière fois où l'exercice a été réussi. */
export function weekSpeed(progress: CourseProgressState, week: CourseWeek): WeekSpeed | null {
  const played = new Map<string, { name: string; at: number; bpm: number }[]>();
  for (const session of week.seances) {
    const reviews = progress.sessions[session.id]?.declared.exerciseReviews ?? {};
    for (const ex of session.exercices) {
      const review = reviews[ex.id];
      if (!ex.alphaTex || ex.nom.startsWith('Rappel') || review?.outcome !== 'reussi' || !review.bpm) continue;
      const key = sourceKey(session.id, ex.id);
      const name = ex.nom.replace(/ \((variante|première partie)\)$/, '');
      played.set(key, [...(played.get(key) ?? []), { name, at: Date.parse(review.lastReviewedAt), bpm: review.bpm }]);
    }
  }
  const gains = [...played.values()].map((list) => {
    const sorted = [...list].sort((a, b) => a.at - b.at);
    return { name: sorted[0].name, from: sorted[0].bpm, to: sorted.at(-1)!.bpm };
  }).filter((g) => g.to > g.from);
  return gains.sort((a, b) => b.to - b.from - (a.to - a.from))[0] ?? null;
}

/** Le défi de la semaine, tel qu'il se joue le jour 6. */
export const weekChallenge = (week: CourseWeek): CourseExercise | undefined => week.seances.at(-1)?.exercices.find((e) => /^s\d\d-j6-defi$/.test(e.id));

/** Bilan du mois : le même défi, la première fois et maintenant. `before` est null s'il n'était pas encore réussi. */
export interface MonthReport { month: number; name: string; before: number | null; now: number }

const speedsOf = (progress: CourseProgressState, sessionId: string, key: string) => progress.sessions[sessionId]?.declared.exerciseSpeedsDone[key] ?? [];
const s2 = (n: number) => String(n).padStart(2, '0');

/** Première vitesse réussie sur le défi que l'on rejoue en fin de mois. */
export function monthBefore(progress: CourseProgressState, week: CourseWeek): number | null {
  const old = MONTH_CHECK[week.semaine];
  return old ? speedsOf(progress, `S${s2(old)}-J6`, `s${s2(old)}-j6-defi`)[0] ?? null : null;
}

export function monthReport(progress: CourseProgressState, week: CourseWeek): MonthReport | null {
  const old = MONTH_CHECK[week.semaine];
  if (!old) return null;
  const session = week.seances.at(-1)!;
  const key = `s${s2(week.semaine)}-j6-r${s2(old)}defi`;
  const now = speedsOf(progress, session.id, key).at(-1);
  const name = session.exercices.find((e) => e.id === key)?.nom.split(' · ').at(-1) ?? '';
  return now ? { month: week.mois, name, before: monthBefore(progress, week), now } : null;
}

export const isMonthCheck = (week: CourseWeek, exerciseId: string): boolean =>
  exerciseId === `s${s2(week.semaine)}-j6-r${s2(MONTH_CHECK[week.semaine] ?? 0)}defi`;

/** Vitesse proposée au bilan du mois : un palier au-dessus de la meilleure vitesse déjà réussie sur ce défi. */
export function monthCheckBpm(progress: CourseProgressState, ex: CourseExercise): number {
  // Tous les passages de ce défi comptent, rappels et bilans compris.
  const target = sourceKey('', ex.id);
  const best = Math.max(0, ...Object.entries(progress.sessions).flatMap(([id, s]) =>
    Object.entries(s.declared.exerciseSpeedsDone).flatMap(([key, speeds]) => (sourceKey(id, key) === target ? speeds : []))));
  if (!best) return ex.paliers[0];
  return ex.paliers.find((p) => p > best) ?? ex.paliers.at(-1)!;
}

export interface DayToRedo { sessionId: string; reason: string }

/**
 * Le défi n'est pas passé : le jour où se travaille l'exercice le plus fragile de la semaine.
 * Si rien d'autre n'a accroché, on reprend le jour 5, où l'on prépare le début du défi.
 */
export function dayToRedo(progress: CourseProgressState, week: CourseWeek): DayToRedo | null {
  const last = week.seances.at(-1)!;
  const challenge = weekChallenge(week);
  const outcome = challenge && progress.sessions[last.id]?.declared.exerciseReviews[challenge.id]?.outcome;
  if (!outcome || outcome === 'reussi') return null;
  const latest = latestReviews(progress);
  const days: [key: string, day: string][] = [['a', 'J2'], ['b', 'J3'], ['c', 'J2'], ['lecture', 'J4']];
  const weak = (level: string) => days.find(([key]) => latest.get(`${s2(week.semaine)}-${key}`)?.outcome === level);
  const found = weak('difficile') ?? weak('a_retravailler');
  const id = (day: string) => last.id.replace('J6', day);
  if (!found) return { sessionId: id('J5'), reason: 'Tes exercices de la semaine sont bons : il reste à assembler. Reprends la première partie du défi.' };
  const name = week.seances.flatMap((s) => s.exercices).find((e) => sourceKey(last.id, e.id) === `${s2(week.semaine)}-${found[0]}`)!.nom.replace(/ \(variante\)$/, '');
  return { sessionId: id(found[1]), reason: `C’est surtout « ${name} » qui accroche.` };
}

interface SessionRef {
  week: CourseWeek;
  session: CourseSession;
}

export function findSession(dataset: CourseDataset, sessionId: string): SessionRef | null {
  for (const week of dataset.weeks) {
    const session = [...week.seances, week.seanceFacultative].find((s) => s?.id === sessionId);
    if (session) return { week, session };
  }
  return null;
}

/** Première séance non terminée, dans l'ordre du programme (les jours libres ne bloquent pas). */
export function nextSession(dataset: CourseDataset, progress: CourseProgressState): SessionRef | null {
  for (const week of dataset.weeks) {
    const session = week.seances.find((s) => !progress.sessions[s.id]?.declared.completed);
    if (session) return { week, session };
  }
  return null;
}

const STEP_KEY = 'basscours_etape_seance_v1';

/** Étape en cours de chaque séance commencée. L'ancien format ne gardait qu'une seule séance : { id, step }. */
function readSteps(): Record<string, number> {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STEP_KEY) ?? '{}') as Record<string, unknown> | null;
    if (!saved || typeof saved !== 'object') return {};
    if (typeof saved.id === 'string') return typeof saved.step === 'number' ? { [saved.id]: saved.step } : {};
    return Object.fromEntries(Object.entries(saved).filter((e): e is [string, number] => Number.isInteger(e[1]) && (e[1] as number) > 0));
  } catch {
    return {};
  }
}

export const loadStep = (sessionId: string): number => Math.max(0, readSteps()[sessionId] ?? 0);

/** Étape 0 : la séance est finie ou pas commencée, on l'oublie. Regarder un autre jour n'efface plus rien. */
export function saveStep(sessionId: string, step: number): void {
  try {
    const steps = readSteps();
    if (step > 0) steps[sessionId] = step;
    else delete steps[sessionId];
    window.localStorage.setItem(STEP_KEY, JSON.stringify(steps));
  } catch {
    // Stockage bloqué : la séance reprendra simplement au début.
  }
}

export const memoryKeyOf = (week: number): string => `s${String(week).padStart(2, '0')}-memoire`;

/** Le dernier travail sans tablature qui a résisté, à reprendre avant celui de la semaine. */
export function memoryToRedo(dataset: CourseDataset, progress: CourseProgressState, week: number): CourseWeek | null {
  for (let n = week - 1; n >= 1; n--) {
    const S = `S${String(n).padStart(2, '0')}`;
    const said = ['J5', 'J3'].map((j) => progress.sessions[`${S}-${j}`]?.declared.exerciseOutcomes[memoryKeyOf(n)]).find(Boolean);
    if (said && said !== 'reussi') return dataset.weeks[n - 1] ?? null;
  }
  return null;
}
