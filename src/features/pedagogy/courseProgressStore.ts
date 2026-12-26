import { CourseDataset } from './courseModel';

const COURSE_PROGRESS_STORAGE_KEY = 'basscours_pedagogy_progress_v1';

type ExerciseLevel = 'facile' | 'normale' | 'difficile';
export type ExerciseOutcome = 'reussi' | 'a_retravailler' | 'difficile';

interface ExerciseReviewMeta {
  outcome: ExerciseOutcome;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lastReviewedAt: string;
  nextReviewAt: string;
  exerciseName?: string;
  /** Vitesse jouée au moment de l'auto-évaluation. */
  bpm?: number;
}

interface SessionDeclaredProgress {
  completed: boolean;
  completedAt: string | null;
  confidence: 1 | 2 | 3 | 4 | 5 | null;
  cleanBpm: number | null;
  notes: string;
  exercisesCompleted: Record<string, boolean>;
  exerciseSpeedsDone: Record<string, number[]>;
  exerciseLevels: Record<string, ExerciseLevel>;
  exerciseOutcomes: Record<string, ExerciseOutcome>;
  exerciseReviews: Record<string, ExerciseReviewMeta>;
  criteriaChecked: Record<string, boolean>;
}

interface SessionMeasuredProgress {
  practiceSeconds: number;
  timerSessionsCount: number;
  lastPracticedAt: string | null;
}

interface SessionProgressEntry {
  declared: SessionDeclaredProgress;
  measured: SessionMeasuredProgress;
}

export interface CourseProgressState {
  format: 'basscours.parcours-progress';
  version: 1 | 2;
  updatedAt: string;
  sessions: Record<string, SessionProgressEntry>;
  /** Secondes de travail par jour, à la date locale (AAAA-MM-JJ). Séance ou entraînement libre, tout compte. */
  days?: Record<string, number>;
  /** Questions manquées : « 07-1 » = semaine 7, deuxième question. Elles sortent d'ici après deux bonnes réponses espacées. */
  quiz?: Record<string, MissedQuestion>;
  /** Oreille : dernier score par semaine, et réponses qui te résistent. */
  ear?: EarMemory;
}

interface MissedQuestion {
  /** Bonnes réponses depuis la dernière erreur. */
  right: number;
  dueAt: string;
}

export interface EarMemory {
  scores: Record<string, number>;
  misses: Record<string, number>;
}

function createEmptySessionProgress(): SessionProgressEntry {
  return {
    declared: {
      completed: false,
      completedAt: null,
      confidence: null,
      cleanBpm: null,
      notes: '',
      exercisesCompleted: {},
      exerciseSpeedsDone: {},
      exerciseLevels: {},
      exerciseOutcomes: {},
      exerciseReviews: {},
      criteriaChecked: {},
    },
    measured: {
      practiceSeconds: 0,
      timerSessionsCount: 0,
      lastPracticedAt: null,
    },
  };
}

export function createEmptyCourseProgress(): CourseProgressState {
  return {
    format: 'basscours.parcours-progress',
    version: 2,
    updatedAt: new Date().toISOString(),
    sessions: {},
  };
}

const dayKey = (ms: number = Date.now()): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function normalizeDays(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(Object.entries(raw as Record<string, unknown>)
    .filter((e): e is [string, number] => /^\d{4}-\d\d-\d\d$/.test(e[0]) && typeof e[1] === 'number' && e[1] > 0));
}

function normalizeQuiz(raw: unknown): Record<string, MissedQuestion> {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(Object.entries(raw as Record<string, Partial<MissedQuestion> | null>)
    .filter(([k, v]) => /^\d\d-\d$/.test(k) && v && Number.isFinite(Date.parse(String(v.dueAt))))
    .map(([k, v]) => [k, { right: v!.right === 1 ? 1 : 0, dueAt: String(v!.dueAt) }]));
}

function normalizeEar(raw: unknown): EarMemory {
  const numbers = (o: unknown, max: number) => Object.fromEntries(Object.entries((o && typeof o === 'object' ? o : {}) as Record<string, unknown>)
    .filter((e): e is [string, number] => typeof e[1] === 'number' && e[1] >= 0 && e[1] <= max));
  const ear = (raw && typeof raw === 'object' ? raw : {}) as Partial<EarMemory>;
  return { scores: numbers(ear.scores, 10), misses: numbers(ear.misses, 5) };
}

/** Une question ratée revient dès le lendemain, puis 5 jours après la première bonne réponse. À la deuxième, elle est sue. */
export function recordQuizAnswer(state: CourseProgressState, key: string, correct: boolean, nowMs: number = Date.now()): CourseProgressState {
  const quiz = { ...state.quiz };
  const known = quiz[key];
  const due = (days: number) => new Date(nowMs + days * 86_400_000).toISOString();
  if (!correct) quiz[key] = { right: 0, dueAt: due(0.5) };
  // Bien répondre juste après avoir lu la solution ne prouve rien : on attend l'échéance.
  else if (!known || Date.parse(known.dueAt) > nowMs) return state;
  else if (known.right === 0) quiz[key] = { right: 1, dueAt: due(5) };
  else delete quiz[key];
  return { ...state, updatedAt: new Date(nowMs).toISOString(), quiz };
}

export const dueQuizKeys = (state: CourseProgressState, nowMs: number = Date.now()): string[] =>
  Object.entries(state.quiz ?? {}).filter(([, q]) => Date.parse(q.dueAt) <= nowMs).sort((a, b) => Date.parse(a[1].dueAt) - Date.parse(b[1].dueAt)).map(([k]) => k);

/** Une réponse d'oreille : ce qui est manqué reviendra plus souvent. */
export function recordEarAnswer(state: CourseProgressState, id: string, correct: boolean): CourseProgressState {
  const ear = normalizeEar(state.ear);
  const misses = { ...ear.misses, [id]: Math.max(0, Math.min(5, (ear.misses[id] ?? 0) + (correct ? -1 : 2))) };
  if (!misses[id]) delete misses[id];
  return { ...state, ear: { ...ear, misses } };
}

export function recordEarScore(state: CourseProgressState, week: number, score: number): CourseProgressState {
  const ear = normalizeEar(state.ear);
  return { ...state, updatedAt: new Date().toISOString(), ear: { ...ear, scores: { ...ear.scores, [week]: score } } };
}

/** Jours joués (au moins 5 minutes) sur les 7 derniers jours. */
export function daysPlayedThisWeek(state: CourseProgressState, nowMs: number = Date.now()): number {
  return Array.from({ length: 7 }, (_, i) => dayKey(nowMs - i * 86_400_000)).filter((d) => (state.days?.[d] ?? 0) >= 300).length;
}

function normalizeEntry(raw: unknown): SessionProgressEntry {
  const base = createEmptySessionProgress();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  const dec = (obj.declared ?? {}) as Record<string, unknown>;
  const meas = (obj.measured ?? {}) as Record<string, unknown>;

  const confNum = typeof dec.confidence === 'number' ? Math.round(dec.confidence) : null;
  const validConf =
    confNum !== null && confNum >= 1 && confNum <= 5
      ? (confNum as 1 | 2 | 3 | 4 | 5)
      : null;

  const bpmNum = typeof dec.cleanBpm === 'number' && Number.isFinite(dec.cleanBpm)
    ? Math.max(30, Math.min(260, Math.round(dec.cleanBpm)))
    : null;

  const seconds =
    typeof meas.practiceSeconds === 'number' && Number.isFinite(meas.practiceSeconds)
      ? Math.max(0, Math.floor(meas.practiceSeconds))
      : 0;

  const timerCount =
    typeof meas.timerSessionsCount === 'number' && Number.isFinite(meas.timerSessionsCount)
      ? Math.max(0, Math.floor(meas.timerSessionsCount))
      : 0;

  const rawEx = dec.exercisesCompleted;
  const exercisesCompleted: Record<string, boolean> = {};
  if (rawEx && typeof rawEx === 'object') {
    for (const [k, v] of Object.entries(rawEx as Record<string, unknown>)) {
      if (typeof k === 'string' && v === true) {
        exercisesCompleted[k] = true;
      }
    }
  }

  const rawSpeeds = dec.exerciseSpeedsDone;
  const exerciseSpeedsDone: Record<string, number[]> = {};
  if (rawSpeeds && typeof rawSpeeds === 'object') {
    for (const [k, v] of Object.entries(rawSpeeds as Record<string, unknown>)) {
      if (typeof k === 'string' && Array.isArray(v)) {
        const clean = [...new Set(v.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)))].sort(
          (a, b) => a - b
        );
        if (clean.length > 0) exerciseSpeedsDone[k] = clean;
      }
    }
  }

  const rawLevels = dec.exerciseLevels;
  const exerciseLevels: Record<string, ExerciseLevel> = {};
  if (rawLevels && typeof rawLevels === 'object') {
    for (const [k, v] of Object.entries(rawLevels as Record<string, unknown>)) {
      if (typeof k === 'string' && (v === 'facile' || v === 'normale' || v === 'difficile')) {
        exerciseLevels[k] = v;
      }
    }
  }

  const rawCrit = dec.criteriaChecked;
  const criteriaChecked: Record<string, boolean> = {};
  if (rawCrit && typeof rawCrit === 'object') {
    for (const [k, v] of Object.entries(rawCrit as Record<string, unknown>)) {
      if (typeof k === 'string' && v === true) {
        criteriaChecked[k] = true;
      }
    }
  }

  const rawOutcomes = dec.exerciseOutcomes;
  const exerciseOutcomes: Record<string, ExerciseOutcome> = {};
  if (rawOutcomes && typeof rawOutcomes === 'object') {
    for (const [k, v] of Object.entries(rawOutcomes as Record<string, unknown>)) {
      if (
        typeof k === 'string' &&
        (v === 'reussi' || v === 'a_retravailler' || v === 'difficile')
      ) {
        exerciseOutcomes[k] = v;
      }
    }
  }

  const rawReviews = dec.exerciseReviews;
  const exerciseReviews: Record<string, ExerciseReviewMeta> = {};
  if (rawReviews && typeof rawReviews === 'object') {
    for (const [k, v] of Object.entries(rawReviews as Record<string, unknown>)) {
      if (typeof k === 'string' && v && typeof v === 'object') {
        const rv = v as Record<string, unknown>;
        const out = rv.outcome;
        if (
          (out === 'reussi' || out === 'a_retravailler' || out === 'difficile') &&
          typeof rv.lastReviewedAt === 'string' &&
          typeof rv.nextReviewAt === 'string'
        ) {
          exerciseReviews[k] = {
            outcome: out,
            intervalDays:
              typeof rv.intervalDays === 'number' && Number.isFinite(rv.intervalDays)
                ? Math.max(0, Math.round(rv.intervalDays))
                : 0,
            easeFactor:
              typeof rv.easeFactor === 'number' && Number.isFinite(rv.easeFactor)
                ? Math.max(1.3, Math.min(3.0, rv.easeFactor))
                : 2.5,
            repetitions:
              typeof rv.repetitions === 'number' && Number.isFinite(rv.repetitions)
                ? Math.max(0, Math.floor(rv.repetitions))
                : 0,
            lastReviewedAt: rv.lastReviewedAt,
            nextReviewAt: rv.nextReviewAt,
            exerciseName: typeof rv.exerciseName === 'string' ? rv.exerciseName : undefined,
            bpm: typeof rv.bpm === 'number' && Number.isFinite(rv.bpm) ? rv.bpm : undefined,
          };
        }
      }
    }
  }

  return {
    declared: {
      completed: Boolean(dec.completed),
      completedAt: typeof dec.completedAt === 'string' ? dec.completedAt : null,
      confidence: validConf,
      cleanBpm: bpmNum,
      notes: typeof dec.notes === 'string' ? dec.notes : '',
      exercisesCompleted,
      exerciseSpeedsDone,
      exerciseLevels,
      exerciseOutcomes,
      exerciseReviews,
      criteriaChecked,
    },
    measured: {
      practiceSeconds: seconds,
      timerSessionsCount: timerCount,
      lastPracticedAt:
        typeof meas.lastPracticedAt === 'string' ? meas.lastPracticedAt : null,
    },
  };
}

/** Dernière progression lisible, et original illisible mis de côté : on ne perd jamais ce qui a été enregistré. */
const RESCUE_KEY = 'basscours_progression_secours_v1';
const BROKEN_KEY = 'basscours_progression_illisible_v1';

/** Rend null si le texte n'est pas une progression : à ne jamais confondre avec « aucune progression ». */
function readProgress(raw: string): CourseProgressState | null {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const saved = parsed.sessions;
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
    return {
      format: 'basscours.parcours-progress',
      version: 2,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      sessions: Object.fromEntries(Object.entries(saved).filter(([id]) => id.trim()).map(([id, entry]) => [id, normalizeEntry(entry)])),
      days: normalizeDays(parsed.days),
      quiz: normalizeQuiz(parsed.quiz),
      ear: normalizeEar(parsed.ear),
    };
  } catch {
    return null;
  }
}

export type ProgressRescue = 'copie' | 'perdue' | null;

/** Lecture au démarrage. `rescue` dit si la progression était abîmée, et si la copie de secours a pu la remplacer. */
export function openCourseProgress(): { state: CourseProgressState; rescue: ProgressRescue } {
  try {
    const raw = window.localStorage.getItem(COURSE_PROGRESS_STORAGE_KEY);
    if (raw === null) return { state: createEmptyCourseProgress(), rescue: null };
    const state = readProgress(raw);
    if (state) {
      if (Object.keys(state.sessions).length > 0) {
        try {
          window.localStorage.setItem(RESCUE_KEY, raw);
        } catch {
          // Plus de place pour la copie : la progression elle-même reste intacte.
        }
      }
      return { state, rescue: null };
    }
    const backup = window.localStorage.getItem(RESCUE_KEY);
    const rescued = backup === null ? null : readProgress(backup);
    // L'original passe d'abord sous une autre clé ; sans cela, on ne touche à rien.
    window.localStorage.setItem(BROKEN_KEY, raw);
    if (rescued) window.localStorage.setItem(COURSE_PROGRESS_STORAGE_KEY, backup!);
    else window.localStorage.removeItem(COURSE_PROGRESS_STORAGE_KEY);
    return { state: rescued ?? createEmptyCourseProgress(), rescue: rescued ? 'copie' : 'perdue' };
  } catch {
    return { state: createEmptyCourseProgress(), rescue: null };
  }
}

export const loadCourseProgress = (): CourseProgressState => openCourseProgress().state;

const serialize = (state: CourseProgressState) => JSON.stringify({ ...state, updatedAt: new Date().toISOString() });

export function saveCourseProgress(state: CourseProgressState): void {
  try {
    window.localStorage.setItem(COURSE_PROGRESS_STORAGE_KEY, serialize(state));
  } catch {
    // Stockage plein ou bloqué : la progression reste en mémoire jusqu'à la fermeture.
  }
}

/**
 * Seule façon de changer la progression depuis un onglet : on relit, on modifie, on écrit d'un seul trait.
 * Si un autre onglet a écrit entre-temps, le changement s'ajoute au sien au lieu de l'effacer.
 */
export function createProgressWriter(initial: CourseProgressState) {
  const read = () => {
    try {
      return window.localStorage.getItem(COURSE_PROGRESS_STORAGE_KEY);
    } catch {
      return null;
    }
  };
  let current = initial;
  let seen = read();
  /** Adopte ce qu'un autre onglet a enregistré. Un texte illisible est ignoré : la mémoire de cet onglet fait foi. */
  const refresh = (): CourseProgressState => {
    const raw = read();
    if (raw !== seen) {
      const other = raw === null ? createEmptyCourseProgress() : readProgress(raw);
      if (other) current = other;
      seen = raw;
    }
    return current;
  };
  const update = (updater: (prev: CourseProgressState) => CourseProgressState): CourseProgressState => {
    const before = refresh();
    current = updater(before);
    if (current === before) return current;
    try {
      const raw = serialize(current);
      window.localStorage.setItem(COURSE_PROGRESS_STORAGE_KEY, raw);
      seen = raw;
    } catch {
      // Stockage plein : `current` garde le changement, la prochaine écriture le reprendra.
    }
    return current;
  };
  return { refresh, update };
}

export function getSessionProgress(
  state: CourseProgressState,
  sessionId: string
): SessionProgressEntry {
  return state.sessions[sessionId] ?? createEmptySessionProgress();
}

export function updateSessionDeclared(
  state: CourseProgressState,
  sessionId: string,
  patch: Partial<SessionDeclaredProgress>
): CourseProgressState {
  const prev = getSessionProgress(state, sessionId);
  const nextCompleted =
    patch.completed !== undefined ? patch.completed : prev.declared.completed;
  const nextCompletedAt =
    patch.completed === true
      ? prev.declared.completedAt ?? new Date().toISOString()
      : patch.completed === false
      ? null
      : prev.declared.completedAt;

  return {
    ...state,
    updatedAt: new Date().toISOString(),
    sessions: {
      ...state.sessions,
      [sessionId]: {
        ...prev,
        declared: {
          ...prev.declared,
          ...patch,
          completed: nextCompleted,
          completedAt: nextCompletedAt,
        },
      },
    },
  };
}

export function toggleCriterionChecked(
  state: CourseProgressState,
  sessionId: string,
  criterionText: string
): CourseProgressState {
  const prev = getSessionProgress(state, sessionId);
  const nextMap = { ...prev.declared.criteriaChecked };
  if (nextMap[criterionText]) {
    delete nextMap[criterionText];
  } else {
    nextMap[criterionText] = true;
  }
  return updateSessionDeclared(state, sessionId, {
    criteriaChecked: nextMap,
  });
}

export function addMeasuredPracticeTime(
  state: CourseProgressState,
  sessionId: string,
  elapsedSeconds: number
): CourseProgressState {
  const added = Math.max(0, Math.floor(elapsedSeconds));
  if (added <= 0) return state;
  const prev = getSessionProgress(state, sessionId);
  const today = dayKey();
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    days: { ...state.days, [today]: (state.days?.[today] ?? 0) + added },
    sessions: {
      ...state.sessions,
      [sessionId]: {
        ...prev,
        measured: {
          practiceSeconds: prev.measured.practiceSeconds + added,
          timerSessionsCount: prev.measured.timerSessionsCount + 1,
          lastPracticedAt: new Date().toISOString(),
        },
      },
    },
  };
}

export function parseCourseProgressJson(
  rawText: string
): { state: CourseProgressState | null; error: string | null } {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { state: null, error: 'Fichier JSON invalide.' };
    }
    if (parsed.format !== 'basscours.parcours-progress') {
      return {
        state: null,
        error: 'Format non reconnu (attendu : sauvegarde Parcours Basse).',
      };
    }
    const sessionsRaw = parsed.sessions;
    if (!sessionsRaw || typeof sessionsRaw !== 'object') {
      return { state: null, error: 'Données de séances manquantes dans la sauvegarde.' };
    }
    const sessions: Record<string, SessionProgressEntry> = {};
    for (const [id, entry] of Object.entries(sessionsRaw as Record<string, unknown>)) {
      if (typeof id === 'string' && id.trim().length > 0) {
        sessions[id] = normalizeEntry(entry);
      }
    }
    return {
      state: {
        format: 'basscours.parcours-progress',
        version: 2,
        updatedAt:
          typeof parsed.updatedAt === 'string'
            ? parsed.updatedAt
            : new Date().toISOString(),
        sessions,
        days: normalizeDays(parsed.days),
        quiz: normalizeQuiz(parsed.quiz),
        ear: normalizeEar(parsed.ear),
      },
      error: null,
    };
  } catch {
    return { state: null, error: 'Impossible de lire ce fichier JSON.' };
  }
}

/** Le même exercice revient plusieurs jours et en rappel : « s01-j2-a » et « s02-j2-r01a » désignent « 01-a ». */
export function sourceKey(sessionId: string, exerciseKey: string): string {
  const m = /^s(\d\d)-(?:j\d|f)-(?:r(\d\d))?(a|b|c|lecture|defi|vitesse)$/.exec(exerciseKey);
  return m ? `${m[2] ?? m[1]}-${m[3]}` : `${sessionId}/${exerciseKey}`;
}

/** Dernière auto-évaluation de chaque exercice, tous jours confondus. */
export function latestReviews(state: CourseProgressState): Map<string, ExerciseReviewMeta & { sessionId: string; exerciseKey: string }> {
  const latest = new Map<string, ExerciseReviewMeta & { sessionId: string; exerciseKey: string }>();
  for (const [sessionId, entry] of Object.entries(state.sessions)) {
    for (const [exerciseKey, review] of Object.entries(entry.declared.exerciseReviews)) {
      const key = sourceKey(sessionId, exerciseKey);
      const known = latest.get(key);
      if (!known || Date.parse(review.lastReviewedAt) >= Date.parse(known.lastReviewedAt)) latest.set(key, { ...review, sessionId, exerciseKey });
    }
  }
  return latest;
}

export function setExerciseOutcome(
  state: CourseProgressState,
  sessionId: string,
  exerciseKey: string,
  outcome: ExerciseOutcome,
  exerciseName?: string,
  bpm?: number,
  nowMs: number = Date.now()
): CourseProgressState {
  const prev = getSessionProgress(state, sessionId);
  const existing = latestReviews(state).get(sourceKey(sessionId, exerciseKey));
  const now = new Date(nowMs);
  const sameDay = existing ? new Date(existing.lastReviewedAt).toDateString() === now.toDateString() : false;

  let repetitions = existing?.repetitions ?? 0;
  let easeFactor = existing?.easeFactor ?? 2.5;
  let intervalDays = 1;

  if (outcome === 'reussi') {
    // Réussir deux fois le même jour ne prouve pas qu'on s'en souviendra plus longtemps.
    if (!sameDay || repetitions === 0) {
      repetitions += 1;
      easeFactor = Math.min(3.0, Number((easeFactor + 0.1).toFixed(2)));
    }
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 3;
    else if (repetitions === 3) intervalDays = 7;
    else intervalDays = sameDay ? existing!.intervalDays : Math.min(45, Math.round((existing?.intervalDays || 7) * easeFactor));
  } else {
    repetitions = 0;
    easeFactor = Math.max(1.3, Number((easeFactor - (outcome === 'difficile' ? 0.25 : 0.15)).toFixed(2)));
  }

  const nextCompleted = { ...prev.declared.exercisesCompleted };
  const speeds = prev.declared.exerciseSpeedsDone[exerciseKey] ?? [];
  if (outcome === 'reussi') nextCompleted[exerciseKey] = true;

  return updateSessionDeclared(state, sessionId, {
    exercisesCompleted: nextCompleted,
    exerciseSpeedsDone: outcome === 'reussi' && bpm && !speeds.includes(bpm)
      ? { ...prev.declared.exerciseSpeedsDone, [exerciseKey]: [...speeds, bpm].sort((a, b) => a - b) }
      : prev.declared.exerciseSpeedsDone,
    exerciseOutcomes: { ...prev.declared.exerciseOutcomes, [exerciseKey]: outcome },
    exerciseReviews: {
      ...prev.declared.exerciseReviews,
      [exerciseKey]: {
        outcome, intervalDays, easeFactor, repetitions, bpm,
        lastReviewedAt: now.toISOString(),
        // Une demi-journée de marge : joué à 19 h, l'exercice est bien là le lendemain à 18 h.
        nextReviewAt: new Date(nowMs + (intervalDays - 0.5) * 86_400_000).toISOString(),
        exerciseName: exerciseName ?? existing?.exerciseName,
      },
    },
  });
}

export interface DueReviewItem {
  weekNum: number;
  sessionId: string;
  exerciseKey: string;
  exerciseName: string;
  outcome: ExerciseOutcome;
  nextReviewAt: string;
}

/** Une seule fiche par exercice, même s'il a été joué dans six séances. Les plus fragiles d'abord. */
export function getDueReviewQueue(dataset: CourseDataset, state: CourseProgressState, nowMs: number = Date.now()): DueReviewItem[] {
  const latest = latestReviews(state);
  const items: DueReviewItem[] = [];
  for (const week of dataset.weeks) {
    for (const session of [...week.seances, ...(week.seanceFacultative ? [week.seanceFacultative] : [])]) {
      for (const ex of session.exercices) {
        const review = ex.id ? latest.get(sourceKey(session.id, ex.id)) : undefined;
        if (!review || review.sessionId !== session.id || review.exerciseKey !== ex.id) continue;
        // Une ligne rapide réussie n'est pas à réviser : celle de la semaine suivante la remplace, un peu plus vite.
        if (ex.id.endsWith('-vitesse') && review.outcome === 'reussi') continue;
        const due = Date.parse(review.nextReviewAt);
        if (Number.isFinite(due) && due > nowMs) continue;
        items.push({
          weekNum: week.semaine, sessionId: session.id, exerciseKey: review.exerciseKey,
          exerciseName: ex.nom.replace(/^Rappel, semaine \d+ · /, ''), outcome: review.outcome, nextReviewAt: review.nextReviewAt,
        });
      }
    }
  }
  const weight = { difficile: 2, a_retravailler: 1, reussi: 0 };
  return items.sort((a, b) => weight[b.outcome] - weight[a.outcome] || Date.parse(a.nextReviewAt) - Date.parse(b.nextReviewAt));
}

// ───────────── Recommencer ─────────────

const RESET_KEY = 'basscours_avant_remise_a_zero_v1';
/** Tout ce qui décrit la progression. Les chansons importées et les réglages du lecteur n'en font pas partie. */
const PROGRESS_KEYS = [
  COURSE_PROGRESS_STORAGE_KEY, RESCUE_KEY, 'basscours_reprise_v1', 'basscours_etape_seance_v1', 'basscours_entrainement_v1', 'basscours_premiers_pas_v1', 'basscours_premiers_pas_page_v1',
  'basscours_chanson_mois_v1', 'basscours_chanson_a_moi_v1', 'basscours_repertoire_v1', 'basscours_ma_ligne_v1', 'basscours_objectifs_v1', 'basscours_chanson_semaine_v1', 'basscours_mastered_scales_v1', 'basscours_ear_sight_stats_v1',
];

/** Repart de zéro. L'ancienne progression est mise de côté : on peut revenir en arrière. Rend false si rien n'a été changé. */
export function resetProgress(): boolean {
  try {
    const saved = Object.fromEntries(PROGRESS_KEYS.flatMap((k) => {
      const value = window.localStorage.getItem(k);
      return value === null ? [] : [[k, value]];
    }));
    // On met de côté d'abord : si le stockage refuse, rien n'est effacé.
    window.localStorage.setItem(RESET_KEY, JSON.stringify(saved));
    PROGRESS_KEYS.forEach((k) => window.localStorage.removeItem(k));
    return true;
  } catch {
    return false;
  }
}

export function canUndoReset(): boolean {
  try {
    return window.localStorage.getItem(RESET_KEY) !== null;
  } catch {
    return false;
  }
}

/** Remet la progression d'avant. Ce qui a été joué depuis est remplacé. */
export function undoReset(): boolean {
  try {
    const saved = JSON.parse(window.localStorage.getItem(RESET_KEY) ?? 'null') as Record<string, unknown> | null;
    if (!saved) return false;
    PROGRESS_KEYS.forEach((k) => window.localStorage.removeItem(k));
    for (const k of PROGRESS_KEYS) if (typeof saved[k] === 'string') window.localStorage.setItem(k, saved[k]);
    window.localStorage.removeItem(RESET_KEY);
    return true;
  } catch {
    return false;
  }
}
