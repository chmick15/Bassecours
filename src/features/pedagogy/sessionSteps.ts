import {
  type ActiveCourseExerciseContext,
  type CourseDataset,
  type CourseExercise,
  type CourseSession,
  type CourseWeek,
} from './courseModel';
import { latestReviews, sourceKey, type CourseProgressState } from './courseProgressStore';

type StepKind = 'warmup' | 'learn' | 'quiz' | 'exercise' | 'memory' | 'ear' | 'song' | 'free' | 'review';

interface SessionStep {
  id: string;
  kind: StepKind;
  title: string;
  minutes: number;
  /** Position dans `session.exercices`, pour les étapes jouables. */
  exerciseIndex?: number;
}

const DAY_TITLES: Record<string, string> = {
  J1: 'Découvrir', J2: 'Rythme', J3: 'Manche et notes', J4: 'Oreille et lecture', J5: 'Morceau', J6: 'Bilan de la semaine', F: 'Repos ou jeu libre',
};

const dayCode = (sessionId: string) => sessionId.split('-').pop() ?? '';
export const dayTitle = (sessionId: string) => DAY_TITLES[dayCode(sessionId)] ?? 'Séance';
export const dayLabel = (sessionId: string) => {
  const code = dayCode(sessionId);
  return code === 'F' ? 'Jour libre' : `Jour ${code.slice(1)}`;
};

const minutesOf = (text?: string | null) => Number.parseInt(text ?? '', 10) || 0;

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
    else add('song', 'Morceau', minutes, index);
  });

  add('memory', 'Sans tablature', (plan.sans_tablature ?? 0) - recall);
  if (!steps.some((s) => s.kind === 'song')) add('song', 'Morceau', plan.morceau ?? 0);
  add('free', 'Jeu libre', plan.jeu_libre ?? 0);
  add('review', code === 'F' ? 'Fin' : 'Bilan', plan.bilan ?? 0);
  return steps;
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
