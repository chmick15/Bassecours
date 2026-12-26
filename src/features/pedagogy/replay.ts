/**
 * Ce qui mérite d'être rejoué : exercices qui résistent, anciens morceaux, et reprise en douceur après une absence.
 */
import type { CourseDataset, PracticePath } from './courseModel';
import { getDueReviewQueue, getSessionProgress, latestReviews, sourceKey, type CourseProgressState, type DueReviewItem, type ExerciseOutcome } from './courseProgressStore';
import { FREE_SESSION, practicePaths, stepsOf } from './practicePaths';

const DAY = 86_400_000;

export type ReplayItem = { key: string; title: string; detail: string; song?: boolean } & (
  | { kind: 'review'; review: DueReviewItem }
  | { kind: 'free'; path: PracticePath['id']; stepId: string; index: number }
);

const fromReview = (review: DueReviewItem): ReplayItem => ({
  key: `review|${review.sessionId}|${review.exerciseKey}`, kind: 'review', review, title: review.exerciseName,
  detail: review.outcome === 'reussi' ? 'à entretenir' : 'à revoir',
});

export function agoLabel(iso: string, nowMs: number): string {
  const days = Math.max(0, Math.round((nowMs - Date.parse(iso)) / DAY));
  if (days === 0) return 'aujourd’hui';
  if (days === 1) return 'hier';
  if (days < 14) return `il y a ${days} jours`;
  if (days < 60) return `il y a ${Math.round(days / 7)} semaines`;
  return `il y a ${Math.round(days / 30)} mois`;
}

/** Les exercices à revoir maintenant, puis tous ceux qui ne sont pas encore réussis, parcours libres compris. */
export function fragileItems(dataset: CourseDataset, progress: CourseProgressState, nowMs: number = Date.now()): { due: ReplayItem[]; all: ReplayItem[] } {
  const due = getDueReviewQueue(dataset, progress, nowMs).map(fromReview);
  const course = getDueReviewQueue(dataset, progress, Infinity).filter((r) => r.outcome !== 'reussi').map(fromReview);
  const reviews = getSessionProgress(progress, FREE_SESSION).declared.exerciseReviews;
  const free = practicePaths(dataset).flatMap((path) => stepsOf(path).flatMap((step) => step.exercices.flatMap((ex, index): ReplayItem[] => {
    const outcome: ExerciseOutcome | undefined = reviews[ex.id]?.outcome;
    if (!outcome || outcome === 'reussi') return [];
    return [{ key: `free|${path.id}|${step.id}|${index}`, kind: 'free', path: path.id, stepId: step.id, index, title: `${step.nom} : ${ex.nom.charAt(0).toLowerCase()}${ex.nom.slice(1)}`, detail: 'à revoir', song: path.id === 'morceaux' }];
  })));
  const seen = new Set<string>();
  const all = [...due, ...course, ...free].filter((x) => !seen.has(x.key) && seen.add(x.key));
  return { due, all };
}

const songItem = (dataset: CourseDataset, progress: CourseProgressState, stepId: string, nowMs: number): ReplayItem | null => {
  const step = stepsOf(practicePaths(dataset).find((p) => p.id === 'morceaux')!).find((s) => s.id === stepId);
  if (!step) return null;
  const { exerciseReviews: reviews, exercisesCompleted: done, exerciseSpeedsDone: speeds } = getSessionProgress(progress, FREE_SESSION).declared;
  // La version complète si elle a déjà été réussie ; sinon la simple.
  const index = Math.max(0, step.exercices.findIndex((e) => e.id === `${stepId}-entier` && done[e.id]));
  const ex = step.exercices[index];
  const review = reviews[ex.id];
  const best = speeds[ex.id]?.at(-1);
  const detail = !review ? 'version simple' : `${done[ex.id] ? `réussi${best ? ` à ${best}` : ''}` : 'pas encore réussi'}, ${agoLabel(review.lastReviewedAt, nowMs)}`;
  return { key: `free|morceaux|${stepId}|${index}`, kind: 'free', path: 'morceaux', stepId, index, title: step.nom, detail, song: true };
};

/** Le morceau appris que tu n'as pas rejoué depuis le plus longtemps. */
export function songToReplay(dataset: CourseDataset, progress: CourseProgressState, minDays = 14, nowMs: number = Date.now()): ReplayItem | null {
  const last = new Map<string, number>();
  for (const [key, r] of Object.entries(getSessionProgress(progress, FREE_SESSION).declared.exerciseReviews)) {
    const m = /^(m\d\d)-/.exec(key);
    if (m) last.set(m[1], Math.max(last.get(m[1]) ?? 0, Date.parse(r.lastReviewedAt)));
  }
  const oldest = [...last].filter(([, at]) => nowMs - at >= minDays * DAY).sort((a, b) => a[1] - b[1])[0];
  return oldest ? songItem(dataset, progress, oldest[0], nowMs) : null;
}

// ───────────── Reprise après une absence ─────────────

const COMEBACK_KEY = 'basscours_reprise_v1';
const ABSENCE_DAYS = 7;

interface Saved { at: string; days: number; keys: string[]; closed?: boolean }
export interface Comeback { days: number; items: (ReplayItem & { done: boolean })[] }

function readSaved(): Saved | null {
  try {
    const s = JSON.parse(window.localStorage.getItem(COMEBACK_KEY) ?? 'null') as Saved | null;
    return s && Number.isFinite(Date.parse(s.at)) && Array.isArray(s.keys) ? s : null;
  } catch {
    return null;
  }
}

const write = (s: Saved) => {
  try {
    window.localStorage.setItem(COMEBACK_KEY, JSON.stringify(s));
  } catch {
    // Stockage bloqué : la reprise sera simplement recalculée.
  }
};

function resolve(dataset: CourseDataset, progress: CourseProgressState, key: string, nowMs: number): ReplayItem | null {
  const [kind, a, b] = key.split('|');
  if (kind === 'free') return songItem(dataset, progress, b, nowMs);
  const review = getDueReviewQueue(dataset, progress, Infinity).find((r) => sourceKey(r.sessionId, r.exerciseKey) === sourceKey(a, b));
  return review ? fromReview(review) : null;
}

/**
 * Après 7 jours sans jouer : deux exercices connus et un morceau, puis la séance normale.
 * La liste est retenue deux jours : elle ne change pas pendant qu'on la joue.
 */
export function comeback(dataset: CourseDataset, progress: CourseProgressState, nowMs: number = Date.now()): Comeback | null {
  let saved = readSaved();
  if (!saved || nowMs - Date.parse(saved.at) > 2 * DAY) {
    const lastDay = Object.keys(progress.days ?? {}).sort().at(-1);
    const days = lastDay ? Math.floor((nowMs - new Date(`${lastDay}T12:00:00`).getTime()) / DAY) : 0;
    if (days < ABSENCE_DAYS) return null;
    // D'abord ce qui est fragile, puis ce qui a été joué en dernier.
    const known = getDueReviewQueue(dataset, progress, Infinity);
    const latest = latestReviews(progress);
    const at = (r: DueReviewItem) => Date.parse(latest.get(sourceKey(r.sessionId, r.exerciseKey))?.lastReviewedAt ?? '') || 0;
    const exercises = [...known.filter((r) => r.outcome !== 'reussi'), ...known.filter((r) => r.outcome === 'reussi').sort((x, y) => at(y) - at(x))].slice(0, 2);
    const song = songToReplay(dataset, progress, 0, nowMs);
    const keys = [...exercises.map((r) => fromReview(r).key), ...(song ? [song.key] : [])];
    if (keys.length === 0) return null;
    saved = { at: new Date(nowMs).toISOString(), days, keys };
    write(saved);
  }
  if (saved.closed) return null;
  const since = Date.parse(saved.at);
  const songs = getSessionProgress(progress, FREE_SESSION).declared.exerciseReviews;
  const latest = latestReviews(progress);
  const items = saved.keys.flatMap((key) => {
    const item = resolve(dataset, progress, key, nowMs);
    if (!item) return [];
    const [, a, b] = key.split('|');
    const played = item.kind === 'free'
      ? Object.entries(songs).some(([k, r]) => k.startsWith(`${b}-`) && Date.parse(r.lastReviewedAt) >= since)
      : Date.parse(latest.get(sourceKey(a, b))?.lastReviewedAt ?? '') >= since;
    return [{ ...item, done: played }];
  });
  return items.length ? { days: saved.days, items } : null;
}

export function closeComeback(): void {
  const saved = readSaved();
  if (saved) write({ ...saved, closed: true });
}
