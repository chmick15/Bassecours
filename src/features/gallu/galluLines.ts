import type { CourseProgressState } from '../pedagogy/courseProgressStore';

const DAY_LINES: Record<string, string> = {
  J1: 'Nouvelle semaine, nouveau défi ! On commence doucement.',
  J2: 'Hier tu découvrais. Aujourd’hui, on tient le tempo ensemble !',
  J3: 'On se promène sur le manche. Dis le nom des notes en les jouant.',
  J4: 'Ouvre grand les oreilles : on chante avant de jouer.',
  J5: 'Mon jour préféré : le début du défi, puis un morceau en entier !',
  J6: 'C’est le jour du défi. Montre-moi tout ce que tu as appris !',
};

const TIPS = [
  'Lent et juste, c’est mieux que rapide et brouillon.',
  'Tape du pied. Moi aussi, je tape !',
  'Respire, et laisse tomber les épaules.',
  'Un silence, ça se joue aussi.',
  'Si ça fait mal, on s’arrête. La basse attendra.',
  'Dix minutes aujourd’hui valent mieux que rien.',
  'Une fausse note ? Continue jusqu’au prochain temps 1.',
  'Écoute la grosse caisse : c’est ta meilleure amie.',
];

interface LineContext {
  progress: CourseProgressState;
  day: string;
  step: number;
  beginner: boolean;
  daysThisWeek: number;
  nowMs?: number;
  /** La chanson de la semaine, quand l'élève l'a importée. */
  weekSong?: { title: string; createdAt: number };
}

/** Première phrase de Gallu à l'ouverture : elle dépend de ce que tu as réellement fait. */
export function galluGreeting({ progress, day, step, beginner, daysThisWeek, weekSong, nowMs = Date.now() }: LineContext): string {
  if (beginner) return 'Salut, moi c’est Gallu ! Je joue avec toi. On commence par tenir la basse ?';
  if (step > 0) return `On s’est arrêtés à l’étape ${step + 1}. On reprend ?`;
  const last = Object.keys(progress.days ?? {}).sort().at(-1);
  const away = last ? Math.floor((nowMs - new Date(`${last}T12:00:00`).getTime()) / 86_400_000) : 0;
  if (away >= 4) return 'Content de te revoir ! On repart en douceur.';
  // Le premier jour de la semaine, ou juste après l'import : pas tous les jours.
  if (weekSong && (day === 'J1' || nowMs - weekSong.createdAt < 86_400_000)) return `Tu as « ${weekSong.title} », la chanson de ta semaine. On la joue à l’étape « Morceau » ?`;
  if (daysThisWeek >= 4) return `${daysThisWeek} jours joués cette semaine. Quel groove !`;
  return DAY_LINES[day] ?? TIPS[0];
}

/** Les conseils suivants, un par clic. */
export const galluTip = (n: number): string => TIPS[(((n - 1) % TIPS.length) + TIPS.length) % TIPS.length];
