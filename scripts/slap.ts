/** Le slap est une couleur de plus, pas une base : il reste hors programme, dans les outils. */
import type { CourseBonus } from '../src/features/pedagogy/courseModel.ts';
import { alphaTex, grid } from './bassNotation.ts';

const exo = (id: string, nom: string, description: string, noteTab: string, critereReussite: string, paliers: number[], tex: string): CourseBonus['exercices'][number] => ({
  id, nom, description, noteTab, critereReussite, paliers, tempoDepart: paliers[0], repetitions: '5 min', alphaTex: alphaTex(nom, paliers[0], tex),
});

export const SLAP: CourseBonus = {
  id: 'slap',
  titre: 'Slap',
  explication: 'Le pouce frappe la corde au niveau des dernières frettes et repart aussitôt : s’il reste posé, la corde ne sonne pas. Pour le pop, l’index passe sous la corde aiguë, la tire légèrement et la laisse claquer. Aucune semaine du programme n’en a besoin : essaie quand tu en as envie, à partir du mois 4.',
  mains: 'Poignet souple, pouce à peu près parallèle aux cordes ; le mouvement vient de la rotation de l’avant-bras. La main gauche étouffe toutes les cordes qui ne jouent pas.',
  etapes: ['Laisse tomber le pouce sur la corde et repartir aussitôt.', 'Cherche 8 sons identiques avant d’aller plus loin.', 'Passe l’index sous la corde de Ré ou de Sol et tire légèrement.', 'Alterne pouce et index, une note par temps.'],
  erreurs: [{ erreur: 'Frapper trop fort', solution: 'Baisse la force, monte le volume de l’ampli.' }, { erreur: 'D’autres cordes résonnent', solution: 'Pose les doigts libres de la main gauche à plat.' }],
  exercices: [
    exo('slap-a', 'Le pouce seul', 'Une frappe, un silence. Cherche 8 sons identiques.', 'Pouce · silence · pouce · silence', '8 frappes nettes de suite.', [44, 50, 56, 63], grid('E E A A E E A E', '1/4 r 1 r')),
    exo('slap-b', 'Pouce puis octave', 'Pouce sur la note grave, index sur l’octave. Coupe chaque note.', 'Pouce · index · pouce · index', 'Même volume pour le pouce et l’index.', [44, 50, 56, 63], grid('Em Em G G A5 A5 Em Em', '1/8 r 8 r 1 r 8 r')),
    exo('slap-c', 'Premier motif', 'Deux coups de pouce, un pop, un silence. Très lentement d’abord.', 'Pouce pouce index · silence', '4 boucles identiques, sans tension.', [44, 50, 56, 62], grid('Em Em G A5 Em Em G A5', '1/8 1 8 r 1 1 8 r')),
  ],
};
