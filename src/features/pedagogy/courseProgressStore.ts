import { CourseDataset } from './courseModel';

export const COURSE_PROGRESS_STORAGE_KEY = 'basscours_pedagogy_progress_v1';

export type ExerciseLevel = 'facile' | 'normale' | 'difficile';
export type ExerciseOutcome = 'reussi' | 'a_retravailler' | 'difficile';

export interface ExerciseReviewMeta {
  outcome: ExerciseOutcome;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lastReviewedAt: string;
  nextReviewAt: string;
  exerciseName?: string;
}

export interface SessionDeclaredProgress {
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

export interface SessionMeasuredProgress {
  practiceSeconds: number;
  timerSessionsCount: number;
  lastPracticedAt: string | null;
}

export interface SessionProgressEntry {
  declared: SessionDeclaredProgress;
  measured: SessionMeasuredProgress;
}

export interface CourseProgressState {
  format: 'basscours.parcours-progress';
  version: 1 | 2;
  updatedAt: string;
  sessions: Record<string, SessionProgressEntry>;
}

export interface CourseEstimatedSummary {
  declaredCompletedObligatory: number;
  totalObligatory: number;
  declaredCompletedOptional: number;
  totalOptional: number;
  measuredTotalSeconds: number;
  measuredSessionsWithTime: number;
  estimatedPercent: number;
  averageConfidence: number | null;
}

export function createEmptySessionProgress(): SessionProgressEntry {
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

export function loadCourseProgress(): CourseProgressState {
  try {
    const raw = window.localStorage.getItem(COURSE_PROGRESS_STORAGE_KEY);
    if (!raw) return createEmptyCourseProgress();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return createEmptyCourseProgress();
    const sessionsRaw = (parsed.sessions ?? {}) as Record<string, unknown>;
    const sessions: Record<string, SessionProgressEntry> = {};
    for (const [id, entry] of Object.entries(sessionsRaw)) {
      if (typeof id === 'string' && id.trim().length > 0) {
        sessions[id] = normalizeEntry(entry);
      }
    }
    return {
      format: 'basscours.parcours-progress',
      version: 2,
      updatedAt:
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : new Date().toISOString(),
      sessions,
    };
  } catch {
    return createEmptyCourseProgress();
  }
}

export function saveCourseProgress(state: CourseProgressState): void {
  try {
    window.localStorage.setItem(
      COURSE_PROGRESS_STORAGE_KEY,
      JSON.stringify({
        ...state,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Storage quota full or unavailable; fail silently without crashing UI
  }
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

export function toggleExerciseCompleted(
  state: CourseProgressState,
  sessionId: string,
  exerciseName: string
): CourseProgressState {
  const prev = getSessionProgress(state, sessionId);
  const current = Boolean(prev.declared.exercisesCompleted[exerciseName]);
  const nextMap = { ...prev.declared.exercisesCompleted };
  if (current) {
    delete nextMap[exerciseName];
  } else {
    nextMap[exerciseName] = true;
  }
  return updateSessionDeclared(state, sessionId, {
    exercisesCompleted: nextMap,
  });
}

export function toggleExerciseSpeedDone(
  state: CourseProgressState,
  sessionId: string,
  exerciseName: string,
  bpm: number
): CourseProgressState {
  const prev = getSessionProgress(state, sessionId);
  const existing = prev.declared.exerciseSpeedsDone[exerciseName] ?? [];
  const nextArr = existing.includes(bpm)
    ? existing.filter((v) => v !== bpm)
    : [...existing, bpm].sort((a, b) => a - b);
  const nextMap = { ...prev.declared.exerciseSpeedsDone };
  if (nextArr.length === 0) {
    delete nextMap[exerciseName];
  } else {
    nextMap[exerciseName] = nextArr;
  }
  return updateSessionDeclared(state, sessionId, {
    exerciseSpeedsDone: nextMap,
  });
}

export function setExerciseLevel(
  state: CourseProgressState,
  sessionId: string,
  exerciseName: string,
  level: ExerciseLevel
): CourseProgressState {
  const prev = getSessionProgress(state, sessionId);
  return updateSessionDeclared(state, sessionId, {
    exerciseLevels: {
      ...prev.declared.exerciseLevels,
      [exerciseName]: level,
    },
  });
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
  return {
    ...state,
    updatedAt: new Date().toISOString(),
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

export function computeEstimatedSummary(
  dataset: CourseDataset,
  state: CourseProgressState
): CourseEstimatedSummary {
  let totalObligatory = 0;
  let declaredCompletedObligatory = 0;
  let totalOptional = 0;
  let declaredCompletedOptional = 0;
  let measuredTotalSeconds = 0;
  let measuredSessionsWithTime = 0;
  const confidenceValues: number[] = [];

  for (const week of dataset.weeks) {
    for (const s of week.seances) {
      totalObligatory++;
      const p = state.sessions[s.id];
      if (p?.declared.completed) declaredCompletedObligatory++;
      if (p?.declared.confidence) confidenceValues.push(p.declared.confidence);
      if (p && p.measured.practiceSeconds > 0) {
        measuredTotalSeconds += p.measured.practiceSeconds;
        measuredSessionsWithTime++;
      }
    }
    if (week.seanceFacultative) {
      totalOptional++;
      const p = state.sessions[week.seanceFacultative.id];
      if (p?.declared.completed) declaredCompletedOptional++;
      if (p?.declared.confidence) confidenceValues.push(p.declared.confidence);
      if (p && p.measured.practiceSeconds > 0) {
        measuredTotalSeconds += p.measured.practiceSeconds;
        measuredSessionsWithTime++;
      }
    }
  }

  const estimatedPercent =
    totalObligatory > 0
      ? Math.round((declaredCompletedObligatory / totalObligatory) * 100)
      : 0;

  const averageConfidence =
    confidenceValues.length > 0
      ? Math.round(
          (confidenceValues.reduce((acc, v) => acc + v, 0) / confidenceValues.length) * 10
        ) / 10
      : null;

  return {
    declaredCompletedObligatory,
    totalObligatory,
    declaredCompletedOptional,
    totalOptional,
    measuredTotalSeconds,
    measuredSessionsWithTime,
    estimatedPercent,
    averageConfidence,
  };
}

export function exportCourseProgressJson(state: CourseProgressState): string {
  return JSON.stringify(
    {
      ...state,
      format: 'basscours.parcours-progress',
      version: 1,
      updatedAt: new Date().toISOString(),
    },
    null,
    2
  );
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
      },
      error: null,
    };
  } catch {
    return { state: null, error: 'Impossible de lire ce fichier JSON.' };
  }
}

export function setExerciseOutcome(
  state: CourseProgressState,
  sessionId: string,
  exerciseKey: string,
  outcome: ExerciseOutcome,
  exerciseName?: string
): CourseProgressState {
  const prev = getSessionProgress(state, sessionId);
  const existing = prev.declared.exerciseReviews[exerciseKey];
  const now = new Date();
  const nowIso = now.toISOString();

  let repetitions = existing?.repetitions ?? 0;
  let easeFactor = existing?.easeFactor ?? 2.5;
  let intervalDays = 1;

  if (outcome === 'reussi') {
    repetitions += 1;
    easeFactor = Math.min(3.0, Number((easeFactor + 0.1).toFixed(2)));
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 3;
    else if (repetitions === 3) intervalDays = 7;
    else intervalDays = Math.min(45, Math.round((existing?.intervalDays || 7) * easeFactor));
  } else if (outcome === 'a_retravailler') {
    repetitions = 0;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.15).toFixed(2)));
    intervalDays = 1;
  } else {
    // difficile: due immediately
    repetitions = 0;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.25).toFixed(2)));
    intervalDays = 0;
  }

  const nextDate = new Date(now.getTime() + intervalDays * 86_400_000).toISOString();
  const nextCompleted = { ...prev.declared.exercisesCompleted };
  if (outcome === 'reussi') {
    nextCompleted[exerciseKey] = true;
  }

  return updateSessionDeclared(state, sessionId, {
    exercisesCompleted: nextCompleted,
    exerciseOutcomes: {
      ...prev.declared.exerciseOutcomes,
      [exerciseKey]: outcome,
    },
    exerciseReviews: {
      ...prev.declared.exerciseReviews,
      [exerciseKey]: {
        outcome,
        intervalDays,
        easeFactor,
        repetitions,
        lastReviewedAt: nowIso,
        nextReviewAt: nextDate,
        exerciseName: exerciseName ?? existing?.exerciseName,
      },
    },
  });
}

/**
 * Non-destructively migrates legacy exercise progress keyed by `ex.nom`
 * to deterministic stable `ex.id` keys whenever a dataset is loaded.
 */
export function migrateProgressKeysWithDataset(
  state: CourseProgressState,
  dataset: CourseDataset
): { state: CourseProgressState; migratedCount: number } {
  let migratedCount = 0;
  const nextSessions: Record<string, SessionProgressEntry> = { ...state.sessions };

  for (const week of dataset.weeks) {
    const allSessions = [
      ...week.seances,
      ...(week.seanceFacultative ? [week.seanceFacultative] : []),
    ];
    for (const session of allSessions) {
      const entry = nextSessions[session.id];
      if (!entry) continue;

      let changed = false;
      const dec = entry.declared;
      const nextDone = { ...dec.exercisesCompleted };
      const nextSpeeds = { ...dec.exerciseSpeedsDone };
      const nextLevels = { ...dec.exerciseLevels };
      const nextOutcomes = { ...dec.exerciseOutcomes };
      const nextReviews = { ...dec.exerciseReviews };

      session.exercices.forEach((ex, idx) => {
        const stableId = ex.id ?? `${session.id.toLowerCase()}-ex-${String(idx + 1).padStart(2, '0')}`;
        if (!stableId || stableId === ex.nom) return;

        if (nextDone[ex.nom] && !nextDone[stableId]) {
          nextDone[stableId] = true;
          delete nextDone[ex.nom];
          changed = true;
          migratedCount++;
        }
        if (nextSpeeds[ex.nom] && !nextSpeeds[stableId]) {
          nextSpeeds[stableId] = nextSpeeds[ex.nom];
          delete nextSpeeds[ex.nom];
          changed = true;
        }
        if (nextLevels[ex.nom] && !nextLevels[stableId]) {
          nextLevels[stableId] = nextLevels[ex.nom];
          delete nextLevels[ex.nom];
          changed = true;
        }
        if (nextOutcomes[ex.nom] && !nextOutcomes[stableId]) {
          nextOutcomes[stableId] = nextOutcomes[ex.nom];
          delete nextOutcomes[ex.nom];
          changed = true;
        }
        if (nextReviews[ex.nom] && !nextReviews[stableId]) {
          nextReviews[stableId] = { ...nextReviews[ex.nom], exerciseName: ex.nom };
          delete nextReviews[ex.nom];
          changed = true;
        }
      });

      if (changed) {
        nextSessions[session.id] = {
          ...entry,
          declared: {
            ...dec,
            exercisesCompleted: nextDone,
            exerciseSpeedsDone: nextSpeeds,
            exerciseLevels: nextLevels,
            exerciseOutcomes: nextOutcomes,
            exerciseReviews: nextReviews,
          },
        };
      }
    }
  }

  if (migratedCount === 0 && nextSessions === state.sessions) {
    return { state, migratedCount: 0 };
  }

  return {
    state: {
      ...state,
      version: 2,
      updatedAt: new Date().toISOString(),
      sessions: nextSessions,
    },
    migratedCount,
  };
}

export interface DueReviewItem {
  weekNum: number;
  sessionId: string;
  sessionTitle: string;
  exerciseKey: string;
  exerciseName: string;
  outcome: ExerciseOutcome;
  nextReviewAt: string;
  intervalDays: number;
  isOverdue: boolean;
  priority: number;
}

export function getDueReviewQueue(
  dataset: CourseDataset,
  state: CourseProgressState,
  nowMs: number = Date.now()
): DueReviewItem[] {
  const items: DueReviewItem[] = [];

  for (const week of dataset.weeks) {
    const allSessions = [
      ...week.seances,
      ...(week.seanceFacultative ? [week.seanceFacultative] : []),
    ];
    for (const session of allSessions) {
      const entry = state.sessions[session.id];
      if (!entry) continue;

      session.exercices.forEach((ex, idx) => {
        const key = ex.id ?? `${session.id.toLowerCase()}-ex-${String(idx + 1).padStart(2, '0')}`;
        const review = entry.declared.exerciseReviews[key] ?? entry.declared.exerciseReviews[ex.nom];
        const outcome =
          review?.outcome ??
          entry.declared.exerciseOutcomes[key] ??
          entry.declared.exerciseOutcomes[ex.nom];
        if (!outcome) return;

        const nextMs = review ? Date.parse(review.nextReviewAt) : nowMs;
        const isOverdue = !Number.isFinite(nextMs) || nextMs <= nowMs;
        if (outcome === 'reussi' && !isOverdue) return;

        const priority = outcome === 'difficile' ? 3 : outcome === 'a_retravailler' ? 2 : 1;
        items.push({
          weekNum: week.semaine,
          sessionId: session.id,
          sessionTitle: session.titre,
          exerciseKey: key,
          exerciseName: ex.nom,
          outcome,
          nextReviewAt: review?.nextReviewAt ?? new Date(nowMs).toISOString(),
          intervalDays: review?.intervalDays ?? 0,
          isOverdue,
          priority,
        });
      });
    }
  }

  return items.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return Date.parse(a.nextReviewAt) - Date.parse(b.nextReviewAt);
  });
}
