import type { CourseDataset, PathStep, PracticePath } from './courseModel';
import { getSessionProgress, type CourseProgressState } from './courseProgressStore';

/** Séance fictive où se rangent les réussites des parcours libres : elles ne cochent jamais une séance du programme. */
export const FREE_SESSION = 'LIBRE';
const LAST_KEY = 'basscours_entrainement_v1';

/** Les 26 morceaux fournis, à jouer quand on veut. */
function songsPath(dataset: CourseDataset): PracticePath {
  const months = [...new Set(dataset.weeks.map((w) => w.mois))];
  return {
    id: 'morceaux', nom: 'Morceaux', texte: '26 morceaux entiers, avec batterie et accords. Chacun a une version simple.',
    niveaux: months.map((m) => ({
      nom: `Mois ${m}`,
      etapes: dataset.weeks.filter((w) => w.mois === m && w.morceauIntegre).map((w): PathStep => {
        const song = w.morceauIntegre!;
        const id = `m${String(w.semaine).padStart(2, '0')}`;
        return {
          id, nom: song.titre, critere: 'tu vas jusqu’au bout sans t’arrêter.', erreur: 'S’arrêter à la première faute : attends plutôt le prochain temps 1 et repars.',
          infos: [{ label: 'Style', texte: song.style }, { label: 'Conseil', texte: song.consigne }],
          exercices: song.versions.map((v) => ({ id: `${id}-${v.id}`, nom: v.title, description: v.description, alphaTex: v.alphaTex, paliers: v.paliers })),
          valide: [`${id}-simple`],
        };
      }),
    })),
  };
}

export const practicePaths = (dataset: CourseDataset): PracticePath[] => [...(dataset.parcoursLibres ?? []), songsPath(dataset)];

export const stepsOf = (path: PracticePath): PathStep[] => path.niveaux.flatMap((n) => n.etapes);

export function isStepDone(step: PathStep, progress: CourseProgressState): boolean {
  const done = getSessionProgress(progress, FREE_SESSION).declared.exercisesCompleted;
  return step.valide.every((id) => done[id]);
}

export function loadLastSteps(): Record<string, string> {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(LAST_KEY) ?? '{}');
    return value && typeof value === 'object' ? (value as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveLastStep(pathId: string, stepId: string): void {
  try {
    window.localStorage.setItem(LAST_KEY, JSON.stringify({ ...loadLastSteps(), [pathId]: stepId }));
  } catch {
    // Stockage bloqué : le parcours reprendra à la première étape non réussie.
  }
}

interface PathStatus {
  next: PathStep;
  /** Premier niveau pas encore réussi en entier, à partir de 1 : il monte avec les réussites, pas en ouvrant une étape. */
  level: number;
  levels: number;
  done: number;
  total: number;
}

/** Prochaine étape : la première non réussie à partir de la dernière ouverte. Qui saute des étapes n'est pas renvoyé en arrière. */
export function pathStatus(path: PracticePath, progress: CourseProgressState, lastStep?: string): PathStatus {
  const steps = stepsOf(path);
  const from = Math.max(0, steps.findIndex((s) => s.id === lastStep));
  const next = steps.slice(from).find((s) => !isStepDone(s, progress)) ?? steps.find((s) => !isStepDone(s, progress)) ?? steps[steps.length - 1];
  return {
    next, levels: path.niveaux.length, total: steps.length, done: steps.filter((s) => isStepDone(s, progress)).length,
    level: path.niveaux.findIndex((n) => n.etapes.some((s) => !isStepDone(s, progress))) + 1 || path.niveaux.length,
  };
}
