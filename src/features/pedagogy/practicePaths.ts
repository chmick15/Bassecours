import type { CourseDataset, PathStep, PracticePath } from './courseModel';
import { getSessionProgress, type CourseProgressState } from './courseProgressStore';

/** Séance fictive où se rangent les réussites des parcours libres : elles ne cochent jamais une séance du programme. */
export const FREE_SESSION = 'LIBRE';
const LAST_KEY = 'basscours_entrainement_v1';

/** Ce qu'on trouve dans chaque mois de morceaux. */
const MONTH_TEXTS = [
  'Des notes longues, puis les premières notes rapides',
  'Un riff, deux pops, un blues et une ballade',
  'Une valse, du folk, du country et un blues qui balance',
  'Funk, soul, rock au galop, reggae et disco',
  'Un R&B, une berceuse, un morceau qui monte et une soul',
  'Les morceaux de ton concert',
];

/** Les airs connus et les 26 morceaux fournis, à jouer quand on veut. */
function songsPath(dataset: CourseDataset): PracticePath {
  const months = [...new Set(dataset.weeks.map((w) => w.mois))];
  return {
    id: 'morceaux', nom: 'Morceaux', texte: 'Avec batterie et accords, du plus simple au plus difficile. Chacun a une version simple : tu peux ouvrir celui que tu veux.',
    niveaux: [...(dataset.airs?.length ? [{
      nom: 'Airs connus', texte: 'Des mélodies que tu reconnais, dès la première semaine',
      etapes: dataset.airs.map((a): PathStep => ({
        id: a.id, nom: a.nom, critere: 'Tu vas jusqu’au bout sans t’arrêter.', erreur: a.erreur, remede: a.remede,
        infos: [{ label: 'Style', texte: a.style }, { label: 'Origine', texte: a.origine }, { label: 'L’air', texte: a.bref }, { label: 'Ta basse', texte: a.basse }],
        exercices: a.versions.map((v) => ({ id: `${a.id}-${v.id}`, nom: v.title, description: v.description, alphaTex: v.alphaTex, paliers: v.paliers })),
        valide: [`${a.id}-simple`],
      })),
    }] : []), ...months.map((m) => ({
      nom: `Mois ${m}`, texte: MONTH_TEXTS[m - 1],
      etapes: dataset.weeks.filter((w) => w.mois === m && w.morceauIntegre).map((w): PathStep => {
        const song = w.morceauIntegre!;
        const page = song.page!;
        const id = `m${String(w.semaine).padStart(2, '0')}`;
        return {
          id, nom: song.titre, bref: page.bref, critere: 'Tu vas jusqu’au bout sans t’arrêter.', erreur: page.erreur, remede: page.remede, plan: page,
          infos: [{ label: 'Style', texte: song.style }],
          exercices: song.versions.map((v) => {
            const { nom, texte, critere } = page.versions[v.id];
            return { id: `${id}-${v.id}`, nom, description: texte, alphaTex: v.alphaTex, paliers: v.paliers, ...(critere ? { critere } : {}) };
          }),
          valide: [`${id}-simple`],
        };
      }),
    }))],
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
