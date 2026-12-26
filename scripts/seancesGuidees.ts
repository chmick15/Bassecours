/**
 * Séances refaites « voir, puis jouer » : le geste dessiné avant chaque exercice, un groupe qui accompagne, un seul texte court.
 * Les 26 semaines sont refaites sur ce modèle.
 */
import type { CourseExercise, CourseSession, Drawing, PathStep } from '../src/features/pedagogy/courseModel.ts';
import { forme, grid, GRID_12_BARS_A, grilleDe, read, suite } from './bassNotation.ts';
import { avecGroupe } from './morceauIntegre.ts';
import { rythmeDe } from './rythmes.ts';
import { avecDoigts, parMesure } from './doigts.ts';
import { avecMainDroite, avecSon, D, GUIDES, M, lireSuite } from './techniqueGuidee.ts';

interface ExerciceGuide {
  nom?: string;
  description: string; critere: string;
  /** Un exercice de Technique dont on reprend les étapes, ou des étapes propres à ce jour-là. */
  gestes: string | [titre: string, texte: string, dessin: Drawing][];
  suite: string;
  /** Mesures montrées à la dernière étape ; les deux premières par défaut. */
  voir?: number[];
  /** Pourquoi ces mesures-là : obligatoire dès qu'on ne montre pas les deux premières. */
  pourquoi?: string;
  /** Main gauche : quel doigt pour quelle case ; « forme » : index sur la fondamentale, puis annulaire et auriculaire ; une liste : une position par mesure, quand la main se déplace. Absent : cordes à vide, on montre la main droite. */
  gauche?: Record<number, number> | 'forme' | Record<number, number>[];
  /** « avec » : le nom de la note à côté du doigt. « seuls » : une lecture, où le doigt donnerait la réponse. */
  noms?: 'avec' | 'seuls';
  /** Lecture sur la portée : le schéma n'écrit pas la tablature. */
  portee?: boolean;
  /** Nombre de temps, quand ce n'est pas quatre : « 3 4 ». */
  mesure?: string;
  /** Écrit le compte sous les notes, « 1 et 2 et… », avec en gras les mots où l'on joue. */
  compte?: boolean;
  /** Écrit sous chaque note son numéro dans l'accord : 1, ♭3, 4… */
  degres?: boolean;
  /** Avec `degres` : les notes de passage entre parenthèses, une flèche pour une approche. */
  roles?: boolean;
  /** Lecture en Sol majeur : le dièse est écrit au début de la portée. */
  armure?: boolean;
  /** On y cherche à l'oreille : le dernier geste est un essai (« oreille »), et rien ne montre la réponse. */
  oreille?: boolean;
  /** On y invente : les mesures vides sont marquées « À toi ». */
  libre?: boolean | 'fin'; // « fin » : seulement les deux derniers temps d'une mesure
  basse: string; accords: string; batterie: string;
}
interface SeanceGuidee {
  aujourdhui: string;
  comprendre?: { texte: string; /** Remplacent le titre et la règle de la semaine. */ nom?: string; retenir?: string; motif: string; titre: string; intro: string; remarque: string } | { texte: string; pas: NonNullable<NonNullable<CourseSession['guidee']>['comprendre']>['pas'] } | { texte: string; departs: { corde: number; case: number }[] } | { texte: string; nom: string; retenir: string; grille: string[]; remarque: string } | { texte: string; nom: string; retenir: string; /** Trois gestes à comparer, un dessin chacun. */ gestes: [titre: string, texte: string, dessin: Drawing][]; remarque: string } | { texte: string; nom: string; retenir: string; /** Les parties d'un morceau, dans l'ordre ; le texte seulement la première fois. */ plan: [nom: string, texte: string][]; remarque: string } | { texte: string; nom: string; retenir: string; /** L'atelier « Compose ta mesure ». */ compose: true; remarque: string } | { texte: string; nom: string; retenir: string; nuances: true; remarque: string } | { texte: string; nom: string; retenir: string; /** La forme et ses doigts ; la pentatonique mineure par défaut. */ degres?: string; doigts?: number[]; formes: { titre: string; racine: string; /** Quand chaque forme a ses propres notes. */ degres?: string; doigts?: number[] }[]; remarque?: string };
  exercices: Record<string, ExerciceGuide>;
  /** Rappels joués de mémoire : [séance, exercice] d'origine. Pas de geste montré avant, ce serait donner la réponse. */
  rappels?: Record<string, [seance: string, exercice: string]>;
  /** Absents le jour du concert : les quatre morceaux du mois prennent toute la place. */
  morceau?: string; versions?: string[];
  /** Semaine 24 : ce qu'on fait ce jour-là avec ses propres morceaux. */
  repertoire?: string;
  /** Semaine 25 : ce qu'on fait ce jour-là de sa propre ligne. */
  composer?: string;
  /** Une vraie chanson travaillée ce jour-là ; sinon celle du jour 1 de la semaine reste proposée, repliée. */
  chanson?: Chanson;
}
type Chanson = NonNullable<CourseSession['guidee']>['chanson'];

const BIRDS: Chanson = {
  titre: 'Three Little Birds', artiste: 'Bob Marley & The Wailers', vitesse: 'environ 74 BPM',
  accroche: 'Trois accords, et tes trois cordes à vide suffisent pour l’accompagner.',
  notes: [{ nom: 'La', midi: 33 }, { nom: 'Ré', midi: 38 }, { nom: 'Mi', midi: 28 }],
  etapes: ['Lance la chanson où tu l’écoutes d’habitude.', 'Joue La et laisse durer la note. Dès que ça sonne faux, essaie Ré, puis Mi.', 'Change de corde quand tu entends que la musique change.'],
  limite: 'C’est un accompagnement simple, pas la vraie ligne de basse : tu l’apprendras au mois 3.',
};

const WITH_OR_WITHOUT: Chanson = {
  titre: 'With or Without You', artiste: 'U2', vitesse: 'environ 110 BPM',
  accroche: 'Quatre notes qui reviennent en boucle, une par mesure. Tu les connais déjà.',
  notes: [{ nom: 'Ré', midi: 38 }, { nom: 'La', midi: 33 }, { nom: 'Si', midi: 35 }, { nom: 'Sol', midi: 31 }],
  etapes: ['Trouve les quatre notes : Ré et La à vide, Si case 2 sur la corde de La, Sol case 3 sur la corde de Mi.', 'Joue-les dans cet ordre, sans la chanson. Laisse sonner chaque note 4 temps.', 'Lance la chanson et entre quand tu entends la boucle recommencer.'],
  limite: 'C’est un accompagnement simple : une seule note par accord.',
};

/** « 5.3/4 6.3 | r/2 » : case.corde, puis la durée, qui reste la même jusqu'à la suivante. */
const cases = (t: string): string => t.split(' | ').map((m) => { let d = '4'; return m.split(' ').map((x) => { const [n, v] = x.split('/'); if (v) d = v; return `${n.endsWith('b') ? `${n.slice(0, -1)}{acc b}` : n}.${d.endsWith('.') ? `${d.slice(0, -1)}{d}` : d}`; }).join(' '); }).join(' | ');
const CASES_5_8 = { 5: 1, 6: 2, 7: 3, 8: 4 };
/** Semaine 3 : index case 2, majeur case 3 ; pour la case 5, toute la main se déplace et l'annulaire se pose. */
const CASES_2_5 = { 2: 1, 3: 2, 5: 3 };
/** Des notes sur la portée : numéros des sons, puis celles qu'on regarde. */
const P = (notes: number[], montre: number[]): Drawing => ({ type: 'portee', notes, montre });
/** Une mesure de rythme : la partition, puis les mots à compter. Mêmes signes que les motifs de Rythme. */
const R = (motif: string, mesure = ''): Drawing => { const r = rythmeDe(motif, mesure, 1); return { type: 'rythme', temps: r.mesures[0], notes: r.notes[0] }; };
/** Des forces à montrer : 0 doux, 1 assez doux, 2 assez fort, 3 fort. */
const N = (montre: number[]): Drawing => ({ type: 'nuance', montre });
const SIX_NOTES = [28, 29, 31, 33, 35, 36];
const QUATRE_CORDES = [28, 33, 38, 43];
/** Semaine 5 : La mineur pentatonique, case 5, puis les mêmes notes lues en bas du manche. */
const GAMME_LA = '5.4/1 8.4/4 5.3/1 7.3/3 5.2/1 7.2/3';
const GAMME_LUE = [33, 36, 38, 40, 43];
const SOLO = '5.4/8 8.4 5.3 7.3 5.2/4 r | 7.2/8 5.2 7.3 5.3 8.4/4 r | 5.4/4 5.4/8 8.4 5.3/4 7.3 | 5.2/8 7.3 5.3 8.4 5.4/2';
/** Semaine 6 : une seule forme de gamme majeure, un doigt par case, à trois endroits. */
const SOL_MAJEUR = '3.4/2 5.4/4 2.3/1 3.3/2 5.3/4 2.2/1 4.2/3 5.2/4';
const LA_MAJEUR = '5.4/2 7.4/4 4.3/1 5.3/2 7.3/4 4.2/1 6.2/3 7.2/4';
const DO_MAJEUR = '8.4/2 10.4/4 7.3/1 8.3/2 10.3/4 7.2/1 9.2/3 10.2/4';
/** Semaine 9 : la gamme mineure, case 5, puis la même forme une corde plus loin. */
const LA_MINEUR = '5.4/1 7.4/3 8.4/4 5.3/1 7.3/3 8.3/4 5.2/1 7.2/3';
const RE_MINEUR = '5.3/1 7.3/3 8.3/4 5.2/1 7.2/3 8.2/4 5.1/1 7.1/3';
const MELODIE = '5.4/8 7.4 8.4 5.3 7.3/4 r | 7.3/8 8.3 5.2 7.2 7.2/2 | 7.1/4 5.1 8.2b 7.2 | 5.2/8 8.3 7.3 5.3 5.3/4 r';
const EN_SOL = { 2: 1, 3: 2, 4: 3, 5: 4 };
const EN_LA = { 4: 1, 5: 2, 6: 3, 7: 4 };
const EN_DO = { 7: 1, 8: 2, 9: 3, 10: 4 };
const SOL_LUE = [31, 33, 35, 36, 38, 40, 42, 43];
const VOYAGE = '3.4/4 5.4 2.3 3.3 | 5.3/8 2.2 4.2 5.2 5.2/2 | 10.2/4 9.2 7.2 10.3 | 8.3/8 7.3 10.4 8.4 8.4/2';
/** Semaine 8 : la grille en Mi, un doigt par case à partir de la première. */
const BLUES = 'E E E E A A E E B A E B'.split(' ');
const BLUES_7 = BLUES.map((c) => `${c}7`).join(' ');
const B = (montre: number[]): Drawing => ({ type: 'grille', accords: BLUES, montre });
/** Semaine 13 : la même grille en La, trois notes par temps, puis longue et courte. */
const BLUES_LA = 'A A A A D D A A E D A E'.split(' ');
const BLUES_LA_7 = BLUES_LA.map((c) => `${c}7`).join(' ');
const BL = (montre: number[]): Drawing => ({ type: 'grille', accords: BLUES_LA, montre });
const TRIOLETS = '1/8t 1 1 1 1 1 1 1 1 1 1 1';
const SHUFFLE = '1/4t 1/8t 1/4t 1/8t 1/4t 1/8t 1/4t 1/8t';
const SHUFFLE_BLUES = '1/4t 1/8t 3/4t 3/8t 5/4t 5/8t 6/4t 5/8t';
const SHUFFLE_QUINTE = '1/4t 1/8t 1/4t 1/8t 5/4t 5/8t 5/4t 5/8t';
const BALANCE = [SHUFFLE_BLUES, '1/8t 1 1 1/4 1/8t 1 1 1/4', SHUFFLE_QUINTE, 'r/4t 1/8t r/4t 1/8t 5/4 r'];
/** Semaine 14 : quatre notes par temps, puis « rapide, rapide, longue », et les quatre mesures du défi. */
const DOUBLES = '1/16 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1';
const DEUX_ET_UNE = '1/16 1 1/8 1/16 1 1/8 1/16 1 1/8 1/16 1 1/8';
const FUNK_LENT = ['1/16 1 1/8 1 x 5/4 r', '1/4 1/8 x 5/4 r', '1/16 1 1/8 1 x 5/4 r', '1/16 1 1 1 1/4 5 8'];
/** Semaine 15 : tomber, décrocher, tomber, glisser. */
const LIEES = ['1/8 1 4h 5 b7h 8 5/4', '8h/8 b7 5h 4 1/2', '1/8 1 4h 5 b7h 8 5/4', '1/4 b7s 8 r'];
/** Semaine 16 : le galop. */
const GALOP4 = '1/8 1/16 1 1/8 1/16 1 1/8 1/16 1 1/8 1/16 1';
const TROIS_GALOPS = '1/8 1/16 1 1/8 1/16 1 1/8 1/16 1 5/8 8';
const CHEVAUCHEE = ['1/8 1/16 1 1/8 1/16 1 1/4 5', '1/8 1/16 1 1/8 1/16 1 1/4 5', '1/8 1/16 1 1/8 1/16 1 1/4 5', '1/16 1 1/8 1/16 1 1/8 5/4 8'];
/** Semaine 17 : quatre phrases de reggae, le « 1 » toujours vide. */
const REGGAE = ['r/4 1/8 3 5/4 r', 'r/4 1 3/8 4 5/4', 'r/4 5/8 3 1/4 r', 'r/4 1/8 1 5/4 r'];
/** Semaine 18 : une suite d'accords, une ligne par partie ; puis le couplet, le refrain, et le couplet du défi. */
const G4 = (accords: string, montre?: number[]): Drawing => { const a = accords.split(' '); return { type: 'grille', accords: a, montre: montre ?? a.map((_, i) => i) }; };
const COUPLET = '1/4. 1/8 1/4 5/8 1';
const REFRAIN = '1/8 1 1 1 5 5 8 5';
const PAR_COEUR = ['1/4. 1/8 5/4 1/8 1', '~/8 1 1/4 5 r', '1/4. 1/8 5/4 r', '1/4 5 1/8 1 5 5'];
/** Semaine 19 : « 1 … a », puis « 1 e … a », et les deux mesures du défi. */
const POINTEES = '1/8. 1/16 1/8. 1/16 1/8. 1/16 1/8. 1/16';
const SYNCOPES = '1/16 1/8 1/16 1/16 1/8 1/16 1/16 1/8 1/16 1/16 1/8 1/16';
const QUATRE_PLACES = ['1/8. 1/16 5/4 1/16 1/8 1/16 5/4', '1/16 1 1 1 5/4 1/8. 1/16 5/4'];
/** Semaine 20 : une phrase à trouver, parmi quelques notes possibles. Ce n'est jamais une phrase de l'exercice. */
const O = (notes: string, suite: number[]): Drawing => { const m = M(notes, []) as Extract<Drawing, { type: 'manche' }>; return { type: 'oreille', notes: m.notes, suite }; };
const GAMME_FA = '2.4/1 5.4/4 2.3/1 4.3/3 2.2/1 4.2/3';
const FONDAMENTALES = '1.4/1 3.4/1 5.4/1 3.3/1 5.3/1 7.3/1';
const PHRASES = ['1/4 b3 4 5', 'r/1', '8/8 b7 5/4 4/2', 'r/1', 'b3/8 4 5/4 1/2', 'r/1', 'b7/4 5 4/8 b3 1/4', 'r/1'];
/** Semaine 21 : un riff de deux mesures, puis le riff et la réponse du défi. */
const RIFF_MINEUR = ['1/8 1 b3 1 4 b3 1 r', '1/8 b3 4 b3 1/4 r'];
const RIFF_REPONSE = ['1/8 b3 4 5 4 b3 1/4', '5/8 4 b3 4 1/4 r', '1/8 b3 4 5 4 b3 1/4', '5/8 4 b3 4 1/4 r'];
/** Semaine 22 : un groove, un fill, et les quatre premières mesures du défi. */
const SUITE_1645: Drawing = { type: 'grille', accords: ['G', 'Em', 'C', 'D'], montre: [0, 1, 2, 3], numeros: ['1', '6', '4', '5'] };
const GROOVE_SOUL = '1/4. 1/8 1/4 5';
const FILL = '1/4 1 5/8 3 1 <';
const RACONTE = ['1/4 3 5 3', '1/8 2 b3 4 5/4 <', '1/4. 1/8 5/4 >', FILL];
/** Semaine 23 : les doigts du couplet, un accord par mesure, puis le début de la ligne inconnue. */
const COUPLET_TRAM: Record<number, number>[] = [{ 2: 1, 3: 2 }, { 2: 1, 3: 2, 5: 4 }, { 2: 1, 3: 2, 5: 4 }, { 4: 1, 5: 2, 7: 4 }];
const INCONNUE = ['1/4. 1/8 5/4 3', 'r/8 1 3 5 8/4 5', '1/4. 5/8 r/4 5', '1/8 3 5 3 1/4 r'];
/** Semaine 24 : rock, soul, disco, quatre mesures chacun. */
const STYLES = [grid('Em C G D', '1/4 1/8 1 1 5 8 5'), grid('G C D G', '1/4. 1/8 3/4 6/8 5'), grid('A5m Dm E7m A5m', ['1/8 8 1 8 5 8 1 8', '1/8 8 1 8 5 8 1 8', '1/8 8 1 8 5 8 1 8', '1/8 8 1 8 1/2'])];
/** Semaine 26 : seize mesures, une idée toutes les quatre. */
const GRAND_DEFI = ['1/4. 1/8 5/4 3', '1/4. 1/8 5/4 <', '1/4. 1/8 5/4 >', '1/4 r 5/8 3 1 <', '1/8 8 1 8 1 8 5 8', '1/8 8 1 8 1 8 5 8', '1/8 1/16 1 1/8 1/16 1 5/4 3', '1/8 1/16 1 1/8 1/16 1 5/4 <', '1/8 1 4h 5 b7h 8 5/4', 'r/8 1 r 1 5/4 3', 'r/8 1 r 1 5/4 3', '1/8 x 1 x 5/4 r', '1/8t 1 1 5/4 1/8t 1 1 5/4', '1/8t 1 1 5/4 1/8 3 1 <', '1/4 5 8 5', '1/1'];
const UN_PAR_CASE = { 1: 1, 2: 2, 3: 3, 4: 4 };
const MARCHE = [28, 30, 31, 33, 35, 36, 38, 40];
/** Le même début à chaque mesure ; la dernière note devient l'approche quand l'accord suivant est différent. */
const approches = (debut: string, sinon: string): string[] => BLUES.map((c, i) => {
  const suivant = BLUES[(i + 1) % BLUES.length];
  // On monte vers La et vers Si, on descend vers Mi et de Si vers La.
  return `${debut} ${suivant === c ? sinon : suivant === 'E' || c === 'B' ? '>' : '<'}`;
});
const DEBUT_BLUES = ['1/4 1 5 1', '1/4 3 5 6', '1/8 1 5 5 b7 b7 8 b7', '1/4 3 5 <', '1/4 1 5 1', '1/4 3 5 >'];
const deuxFois = (t: string) => `${t} | ${t}`;
/** Semaine 12 : la moitié en Sol, écrite avec le La qui la suit, pour que sa dernière note y conduise. */
const EN_SOL_145 = grid('G C D G A5', ['1/4 5 1 <', '1/8 1 5 5 1 1 1 <', '1/4 3 5 <', '1/8 5 8 5 1/4 <', '1/1']).split(' | ').slice(0, 4).join(' | ');
const HUIT = '1/8 1 1 1 1 1 1 1';
const HISTOIRE = ['1/4 r 5 r', '1/4 r 5 r', '1/4 1 5 5', '1/8 1 1 1 5 5 5 5'];
const TRIADES = ['1/4 3 5 3', '1/8 3 5 8 5/4 3', '1/4 3 5/2', '5/4 3 1/2'];
const CASES_1_3 = { 1: 1, 2: 2, 3: 3 };
const VIDE: Record<number, number> = { 4: 28, 3: 33, 2: 38, 1: 43 };
const DEGRES: Record<number, string> = { 0: '1', 2: '2', 3: '♭3', 4: '3', 5: '4', 6: '♯4', 7: '5', 9: '6', 10: '♭7', 11: '7' };
const NOMS = ['Do', 'Do#', 'Ré', 'Ré#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

const BEMOLS: Record<number, string> = { 1: 'Réb', 3: 'Mib', 6: 'Solb', 8: 'Lab', 10: 'Sib' };

const U2_CROCHES: Chanson = {
  ...WITH_OR_WITHOUT, accroche: 'La même chanson que la semaine dernière, mais avec une note sur chaque temps.',
  etapes: ['Rejoue la boucle : Ré case 5, La à vide, Si case 2, toutes sur la corde de La, puis Sol case 3 sur la corde de Mi.', 'Lance la chanson et joue quatre noires par mesure.', 'Garde les croches pour ton morceau : à cette vitesse, elles seraient trop rapides pour l’instant.'],
};

const STAND_BY_ME: Chanson = {
  titre: 'Stand by Me', artiste: 'Ben E. King', vitesse: 'environ 118 BPM',
  accroche: 'Quatre notes, et une seule case à appuyer. La même suite revient du début à la fin.',
  notes: [{ nom: 'La', midi: 33 }, { nom: 'Fa#', midi: 30 }, { nom: 'Ré', midi: 38 }, { nom: 'Mi', midi: 28 }],
  etapes: ['Trouve les notes : La, Ré et Mi à vide, Fa# (fa dièse) case 2 sur la corde de Mi.', 'Retiens la suite : 2 mesures de La, 2 de Fa#, 1 de Ré, 1 de Mi, puis 2 de La.', 'Lance la chanson et joue une note longue par mesure.'],
  limite: 'C’est un accompagnement simple, pas la vraie ligne de basse de la chanson.',
};

const SEVEN_NATION_ARMY: Chanson = {
  titre: 'Seven Nation Army', artiste: 'The White Stripes', vitesse: 'environ 124 BPM',
  accroche: 'Un riff de sept notes, connu dans le monde entier. Tu peux le retrouver à l’oreille.',
  notes: [{ nom: 'Mi', midi: 40 }, { nom: 'Sol', midi: 43 }, { nom: 'Ré', midi: 38 }, { nom: 'Do', midi: 36 }, { nom: 'Si', midi: 35 }],
  etapes: ['Trouve les notes, toutes sur la corde de La : Mi case 7, Sol case 10, Ré case 5, Do case 3, Si case 2.', 'Joue-les lentement dans l’ordre du riff : Mi, Mi, Sol, Mi, Ré, Do, Si.', 'Écoute la chanson, puis imite son rythme. Trop rapide ? Joue seulement le premier Mi de chaque tour.'],
  limite: 'Ici, la gamme part de Mi. Quatre de ces notes en font partie ; Do est une invitée. À l’origine, ce riff est joué à la guitare, avec un son très grave.',
};

const BROWN_EYED_GIRL: Chanson = {
  titre: 'Brown Eyed Girl', artiste: 'Van Morrison', vitesse: 'environ 150 BPM',
  accroche: 'Trois notes pour accompagner le couplet : la même suite que dans ton morceau.',
  notes: [{ nom: 'Sol', midi: 31 }, { nom: 'Do', midi: 36 }, { nom: 'Ré', midi: 38 }],
  etapes: ['Trouve les notes : Sol case 3 sur la corde de Mi, puis Do case 3 et Ré case 5 sur la corde de La.', 'Retiens la suite du couplet : Sol, Do, Sol, Ré, une mesure chacun.', 'Lance la chanson et joue une note longue par mesure. Quand la suite change, écoute, puis reprends au couplet suivant.'],
  limite: 'C’est un accompagnement simple, pas la vraie ligne de basse de la chanson.',
};

const DUST: Chanson = {
  titre: 'Another One Bites the Dust', artiste: 'Queen', vitesse: 'environ 110 BPM',
  accroche: 'Une ligne de basse célèbre, faite de trois notes et de beaucoup de silences.',
  notes: [{ nom: 'Mi', midi: 28 }, { nom: 'Sol', midi: 31 }, { nom: 'La', midi: 33 }],
  etapes: ['Trouve les notes, toutes sur la corde de Mi : Mi à vide, Sol case 3, La case 5.', 'Écoute le début : trois Mi bien séparés, puis un trou. Joue-les sur « 1, 2, 3 » et coupe chaque note.', 'La suite du riff ajoute Sol et La. Cherche-la à l’oreille, ou garde seulement les trois Mi.'],
  limite: 'C’est le début du riff, simplifié. Écoute comme le silence compte autant que les notes.',
};

const SWEET_HOME: Chanson = {
  titre: 'Sweet Home Chicago', artiste: 'The Blues Brothers', vitesse: 'environ 126 BPM',
  accroche: 'Un blues très joué, avec tes trois accords : Mi, La et Si.',
  notes: [{ nom: 'Mi', midi: 28 }, { nom: 'La', midi: 33 }, { nom: 'Si', midi: 35 }],
  etapes: ['Trouve les notes : Mi et La à vide, puis Si case 2 sur la corde de La.', 'Lance la chanson et joue une seule note par mesure. Compte jusqu’à 12, puis recommence.', 'Écoute bien : certains blues passent à La dès la mesure 2, avant de revenir à Mi. Suis ton oreille.'],
  limite: 'C’est un accompagnement simple, pas la vraie ligne de basse de la chanson.',
};

const SUNSHINE: Chanson = {
  titre: 'Ain’t No Sunshine', artiste: 'Bill Withers', vitesse: 'environ 76 BPM',
  accroche: 'Une chanson lente, en La mineur : la gamme de ta semaine.',
  notes: [{ nom: 'La', midi: 33 }, { nom: 'Mi', midi: 28 }, { nom: 'Sol', midi: 31 }],
  etapes: ['Trouve les notes : La et Mi à vide, Sol case 3 sur la corde de Mi.', 'Lance la chanson et joue un long La par mesure : il convient presque tout le temps.', 'Écoute la fin des phrases : quand La ne convient plus, essaie Mi, puis Sol.'],
  limite: 'C’est un accompagnement simple, pas la vraie ligne de basse de la chanson.',
};

const ZOMBIE: Chanson = {
  titre: 'Zombie', artiste: 'The Cranberries', vitesse: 'environ 84 BPM',
  accroche: 'Quatre notes en boucle, du début à la fin. Couplet doux, refrain très fort.',
  notes: [{ nom: 'Mi', midi: 28 }, { nom: 'Do', midi: 36 }, { nom: 'Sol', midi: 31 }, { nom: 'Ré', midi: 38 }],
  etapes: ['Trouve les notes : Mi à vide, Do case 3 sur la corde de La, Sol case 3 sur la corde de Mi, Ré à vide.', 'Retiens la boucle : Mi, Do, Sol, Ré, une mesure chacun.', 'Lance la chanson et joue une note longue par mesure. Quand elle devient forte, joue plus fort, sans accélérer.'],
  limite: 'C’est un accompagnement simple, pas la vraie ligne de basse de la chanson.',
};

const LET_IT_BE: Chanson = {
  titre: 'Let It Be', artiste: 'The Beatles', vitesse: 'environ 70 BPM',
  accroche: 'Le couplet commence avec tes quatre accords : Do, Sol, La mineur, Fa.',
  notes: [{ nom: 'Do', midi: 36 }, { nom: 'Sol', midi: 31 }, { nom: 'La', midi: 33 }, { nom: 'Fa', midi: 29 }],
  etapes: ['Trouve les notes : Do case 3 sur la corde de La, Sol case 3 et Fa case 1 sur la corde de Mi, La à vide.', 'Retiens le début : Do, Sol, La, Fa, deux temps chacun.', 'Lance la chanson. La fin de chaque phrase change un peu : écoute, puis reprends au prochain Do.'],
  limite: 'C’est un accompagnement simple, pas la vraie ligne de basse de la chanson.',
};

const PRIDE_AND_JOY: Chanson = {
  titre: 'Pride and Joy', artiste: 'Stevie Ray Vaughan', vitesse: 'environ 120 BPM',
  accroche: 'Un grand blues en shuffle. Attention : il sonne un demi-ton plus bas que le Mi habituel.',
  notes: [{ nom: 'Mib', midi: 39 }, { nom: 'Lab', midi: 32 }, { nom: 'Sib', midi: 34 }],
  etapes: ['Pour jouer avec la chanson sans te réaccorder : Mib case 6 sur la corde de La, Lab case 4 et Sib case 6 sur la corde de Mi.', 'Lance la chanson et joue seulement la première note de chaque mesure. Compte les douze mesures.', 'C’est rapide : laisse la batterie balancer, et garde ta note longue.'],
  limite: 'C’est un accompagnement simple, pas la vraie ligne de basse de la chanson.',
};

const GOOD_TIMES: Chanson = {
  titre: 'Good Times', artiste: 'Chic', vitesse: 'environ 110 à 116 BPM',
  accroche: 'Un grand classique du disco-funk. Deux accords seulement, et tes cordes à vide suffisent.',
  notes: [{ nom: 'Mi', midi: 28 }, { nom: 'La', midi: 33 }],
  etapes: ['Trouve les deux notes : Mi et La, toutes les deux à vide.', 'Lance la chanson et joue une note longue par mesure. Commence par Mi.', 'Dès que Mi ne convient plus, passe sur La. Écoute revenir la boucle.'],
  limite: 'C’est un accompagnement simple. La vraie ligne de Bernard Edwards est bien plus rapide : garde-la pour plus tard.',
};

const COME_TOGETHER: Chanson = {
  titre: 'Come Together', artiste: 'The Beatles', vitesse: 'environ 82 BPM',
  accroche: 'Une basse célèbre, qui glisse vers l’aigu. Tu l’accompagnes avec tes cordes à vide.',
  notes: [{ nom: 'Ré', midi: 38 }, { nom: 'La', midi: 33 }, { nom: 'Sol', midi: 31 }],
  etapes: ['Trouve les notes : Ré et La à vide, Sol case 3 sur la corde de Mi.', 'Lance la chanson et joue un long Ré par mesure : il convient pendant tout le début du couplet.', 'Écoute la fin du couplet : quand Ré ne convient plus, passe sur La, puis sur Sol.'],
  limite: 'C’est un accompagnement simple, pas la vraie ligne de Paul McCartney.',
};

const TROOPER: Chanson = {
  titre: 'The Trooper', artiste: 'Iron Maiden', vitesse: 'environ 160 BPM',
  accroche: 'Un galop célèbre, joué aux doigts par Steve Harris. C’est très rapide : tu l’accompagnes avec des notes longues.',
  notes: [{ nom: 'Mi', midi: 28 }, { nom: 'Ré', midi: 38 }, { nom: 'Do', midi: 36 }],
  etapes: ['Trouve les notes : Mi et Ré à vide, Do case 3 sur la corde de La.', 'Lance la chanson et joue un long Mi au début de chaque mesure. Compte vite : quatre temps passent en une seconde et demie.', 'Quand Mi ne convient plus, essaie Ré, puis Do. Tu te perds ? Reviens à Mi.'],
  limite: 'C’est un accompagnement simple. Le vrai galop va environ trois fois plus vite que le tien : c’est un but lointain, pas celui de la semaine.',
};

const IS_THIS_LOVE: Chanson = {
  titre: 'Is This Love', artiste: 'Bob Marley & The Wailers', vitesse: 'environ 120 BPM, ou 60 si tu comptes deux fois moins vite',
  accroche: 'Un reggae très célèbre. La vraie basse est difficile : tu l’accompagnes avec trois notes longues.',
  notes: [{ nom: 'Fa#', midi: 30 }, { nom: 'Ré', midi: 38 }, { nom: 'La', midi: 33 }],
  etapes: ['Trouve les notes : Fa# case 2 sur la corde de Mi, Ré et La à vide.', 'Lance la chanson et attends le chant. Au couplet, commence par Fa#.', 'Dès que Fa# ne convient plus, essaie Ré, puis La. Laisse durer chaque note.'],
  limite: 'C’est un accompagnement simple, pas la vraie ligne d’Aston Barrett. Le refrain a d’autres accords : pendant celui-ci, écoute.',
};

/** Semaine 18 : une chanson déjà connue revient, pour en chercher le plan. */
const ZOMBIE_PLAN: Chanson = {
  ...ZOMBIE, accroche: 'Tu la connais depuis la semaine 10. Cette fois, tu cherches son plan.',
  etapes: ['Écoute-la une fois sans jouer, avec une feuille et un crayon.', 'Écris C quand elle est douce, R quand elle devient forte. Note l’ordre.', 'Reprends la boucle : Mi, Do, Sol, Ré, une mesure chacun. Seule ta force change entre C et R.'],
};

const SUPERSTITION: Chanson = {
  titre: 'Superstition', artiste: 'Stevie Wonder', vitesse: 'environ 100 BPM',
  accroche: 'Un sommet du funk, joué entre les temps. Une seule note suffit pour accompagner le couplet.',
  notes: [{ nom: 'Mib', midi: 39 }],
  etapes: ['Trouve Mib : case 6 sur la corde de La.', 'Lance la chanson. Pendant le couplet, joue Mib sur chaque « 1 », et laisse durer.', 'Quand la musique quitte Mib, tais-toi et écoute. Reviens au couplet suivant.'],
  limite: 'C’est un accompagnement simple. Dans l’original, la basse est jouée au synthétiseur, et elle bouge beaucoup plus.',
};

const BILLIE_JEAN: Chanson = {
  titre: 'Billie Jean', artiste: 'Michael Jackson', vitesse: 'environ 117 BPM',
  accroche: 'Une des lignes de basse les plus connues au monde. Au couplet, deux notes longues suffisent pour l’accompagner.',
  notes: [{ nom: 'Fa#', midi: 30 }, { nom: 'Si', midi: 35 }],
  etapes: ['Trouve les notes : Fa# case 2 sur la corde de Mi, Si case 2 sur la corde de La.', 'Lance la chanson et joue un long Fa# par mesure : c’est sa note de repos.', 'Quand Fa# ne convient plus, essaie Si, puis reviens.'],
  limite: 'C’est un accompagnement simple du couplet. Le refrain a d’autres accords : pendant celui-ci, écoute.',
};

/** Semaine 21 : un riff déjà connu revient, joué à un autre endroit. */
const SNA_AILLEURS: Chanson = {
  ...SEVEN_NATION_ARMY, accroche: 'Tu connais ce riff depuis le mois 2. Cette fois, tu le déplaces de deux cases.',
  notes: [{ nom: 'Fa#', midi: 42 }, { nom: 'La', midi: 45 }, { nom: 'Mi', midi: 40 }, { nom: 'Ré', midi: 38 }, { nom: 'Do#', midi: 37 }],
  etapes: ['Rejoue le riff à sa place, sur la corde de La : cases 7, 7, 10, 7, 5, 3, 2.', 'Ajoute deux cases partout : 9, 9, 12, 9, 7, 5, 4.', 'Écoute : l’air est le même, un ton plus haut. Joue-le sans la chanson, qui reste en Mi.'],
  limite: 'À l’origine, ce riff est joué à la guitare, avec un son très grave.',
};

const EVERY_BREATH: Chanson = {
  titre: 'Every Breath You Take', artiste: 'The Police', vitesse: 'environ 117 BPM',
  accroche: 'Le couplet utilise les mêmes numéros que ta semaine : 1, 6, 4, 5.',
  notes: [{ nom: 'Lab', midi: 32 }, { nom: 'Fa', midi: 29 }, { nom: 'Réb', midi: 37 }, { nom: 'Mib', midi: 39 }],
  etapes: ['Trouve les notes : Lab case 4 et Fa case 1 sur la corde de Mi, Réb case 4 et Mib case 6 sur la corde de La.', 'Lance la chanson et commence par Lab. Change quand tu entends l’accord changer, dans l’ordre 1, 6, 4, 5.', 'Tout sonne un peu faux ? Monte d’une case partout : certaines versions sont en La.'],
  limite: 'C’est un accompagnement simple du couplet, pas la vraie ligne de Sting.',
};

const KNOCKIN: Chanson = {
  titre: 'Knockin’ on Heaven’s Door', artiste: 'Bob Dylan', vitesse: 'environ 70 BPM',
  accroche: 'Une idée si tu n’en as pas : lente, quatre notes, et la même suite du début à la fin.',
  notes: [{ nom: 'Sol', midi: 31 }, { nom: 'Ré', midi: 38 }, { nom: 'La', midi: 33 }, { nom: 'Do', midi: 36 }],
  etapes: ['Trouve les notes : Sol case 3 sur la corde de Mi, Ré et La à vide, Do case 3 sur la corde de La.', 'Retiens la suite : Sol, Ré, La. Puis Sol, Ré, Do. Et on recommence.', 'Chaque jour, fais l’étape du jour avec elle : le plan, les fondamentales, le rythme…'],
  limite: 'C’est un accompagnement simple, pas la vraie ligne de basse de la chanson.',
};

/** Semaine 24 : une vraie chanson déjà connue, à garder. */
const AU_REPERTOIRE: Chanson = {
  ...STAND_BY_ME, accroche: 'Une vraie chanson peut entrer dans ton répertoire. Celle-ci, tu l’accompagnes depuis le mois 2.',
  etapes: ['Rejoue la suite : 2 mesures de La, 2 de Fa#, 1 de Ré, 1 de Mi, puis 2 de La.', 'Lance la chanson et tiens jusqu’à la dernière note, sans regarder.', 'Tu as son fichier ? Importe-le : elle apparaîtra dans la liste de ton répertoire.'],
};

/** Semaine 25 : quatre accords en boucle, déjà connus, pour inventer dessus. */
const TERRAIN_DE_JEU: Chanson = {
  ...WITH_OR_WITHOUT, accroche: 'Quatre accords qui reviennent du début à la fin : le terrain parfait pour inventer.',
  etapes: ['Rejoue la boucle : Ré, La, Si, Sol, une mesure chacun.', 'Lance la chanson. Garde la première note de chaque mesure, et invente la fin.', 'Une idée te plaît ? Répète-la sur les quatre accords, comme dans « Ma ligne ».'],
};

/** Semaine 26 : la toute première chanson revient. */
const SIX_MOIS_APRES: Chanson = {
  ...BIRDS, accroche: 'Ta toute première chanson, il y a six mois : une note longue, au hasard de l’oreille. Rejoue-la aujourd’hui.',
  etapes: ['Lance la chanson et joue comme au jour 1 : La, Ré ou Mi, en notes longues.', 'Puis joue-la avec tout ce que tu sais : des silences, une quinte, une approche.', 'Écoute la différence. C’est toi qui as fait ce chemin.'],
  limite: 'C’est toujours un accompagnement, pas la vraie ligne de basse. Mais cette fois, c’est le tien.',
};

const SEANCES: Record<string, SeanceGuidee> = {
  'S01-J1': {
    aujourdhui: 'Tu apprends à jouer avec deux doigts, puis tu joues ton premier morceau en entier. Ta main gauche se repose.',
    comprendre: { texte: 'En musique, on compte jusqu’à 4, puis on recommence. Chaque tour s’appelle une mesure, et chaque nombre est un temps. Une note peut durer un, deux ou quatre temps.', motif: '1/4 1 1 1 | 1/2 1 | 1/1', titre: 'Trois durées de notes', intro: 'Touche une note : écoute combien de temps elle sonne.', remarque: 'Regarde surtout la forme des notes : pleine ou creuse, avec ou sans trait. Leur place sur les lignes dit quelle note jouer : tu l’apprendras en semaine 3.' },
    exercices: {
      's01-j1-a': {
        description: 'Appuie sur « Jouer » : écoute une fois, puis joue avec le groupe. La ligne du bas est la corde de Mi ; 0 veut dire « corde à vide », sans la main gauche.',
        critere: 'Tu vas jusqu’au bout sans t’arrêter, un doigt après l’autre.',
        gestes: 't01', suite: 'Quatre notes par mesure : index, majeur, index, majeur. Compte « 1, 2, 3, 4 » à voix haute. Tu restes deux mesures sur chaque corde.',
        basse: read('E1/4 E1 E1 E1 | E1 E1 E1 E1 | A1 A1 A1 A1 | A1 A1 A1 A1 | D2 D2 D2 D2 | D2 D2 D2 D2 | G2 G2 G2 G2 | G2 G2 G2 G2'),
        accords: 'Em Em A A D D G G', batterie: 'rock',
      },
      's01-j1-b': {
        description: 'Maintenant, la corde change au milieu de la mesure. Pendant la deuxième note, prépare déjà la corde suivante.',
        critere: 'Chaque nouvelle corde arrive à l’heure, sans trou.',
        gestes: 't02', suite: 'Deux notes sur Mi, deux sur La, deux sur Ré, deux sur Sol. Tes doigts continuent d’alterner : ils ne savent pas que la corde a changé.',
        basse: read('E1/4 E1 A1 A1 | D2 D2 G2 G2 | G2 G2 D2 D2 | A1 A1 E1 E1 | E1 A1 D2 G2 | G2 D2 A1 E1 | E1 E1 A1 A1 | E1/1'),
        accords: 'Am G G Am Em7 Em7 Am Em', batterie: 'calme',
      },
    },
    morceau: 'Tu peux déjà jouer ce morceau en entier. Au couplet, une seule note longue par mesure ; au refrain, deux. Écoute-le une fois, puis joue avec le groupe.',
    versions: ['simple'],
    chanson: BIRDS,
  },
  'S01-J2': {
    aujourdhui: 'Hier, tu as joué des noires. Aujourd’hui, tu les gardes régulières, puis tu apprends à laisser sonner les notes longues jusqu’au bout.',
    exercices: {
      's01-j2-a': {
        nom: 'Noires à vide, une mesure par corde',
        description: 'Quatre notes par corde, puis on change. Compte « 1, 2, 3, 4 » à voix haute : la nouvelle corde tombe toujours sur « 1 ».',
        critere: 'Tu joues les 8 mesures sans t’arrêter, et les deux doigts sonnent aussi fort.',
        gestes: [
          ['Un petit geste', 'Pose l’index sur la corde, puis pousse. Pas besoin d’élan : plus le geste est petit, plus il est régulier.', D(4, 'micro', 'index')],
          ['Le même son avec le majeur', 'Écoute bien : si un doigt sonne plus fort que l’autre, joue plus doucement avec celui-là.', D(4, 'micro', 'majeur')],
          ['Change de corde après « 4 »', 'Le pouce se pose sur la corde de Mi et tes doigts passent à la corde de La. Tu es prêt pour le « 1 ».', D(3, 4, 'pouce')],
        ],
        suite: 'Une mesure sur Mi, une mesure sur La. Puis viennent Ré et Sol, et tu reviens par le même chemin.',
        basse: read('E1/4 E1 E1 E1 | A1 A1 A1 A1 | D2 D2 D2 D2 | G2 G2 G2 G2 | G2 G2 G2 G2 | D2 D2 D2 D2 | A1 A1 A1 A1 | E1 E1 E1 E1'),
        accords: 'Em A D G G D A Em', batterie: 'rock',
      },
      's01-j2-c': {
        description: 'D’abord une note par mesure, puis deux, puis quatre. La vitesse ne change pas : continue à compter jusqu’à 4 pendant les notes longues.',
        critere: 'Aucune note longue coupée trop tôt.',
        gestes: [
          ['Joue, puis ne touche plus à rien', 'La corde continue toute seule. Compte « 1, 2, 3, 4 » pendant qu’elle sonne.', D(4, 'micro', 'index')],
          ['Prépare le doigt suivant', 'Le majeur attend au-dessus de la corde, sans la toucher : s’il se pose trop tôt, il coupe le son.', D(4, 'micro', 'majeur')],
        ],
        suite: 'Creuse et sans trait : la ronde, 4 temps. Creuse avec un trait : la blanche, 2 temps. Pleine : la noire, 1 temps.',
        voir: [1, 3, 5], pourquoi: 'Une mesure de chaque sorte : les autres reprennent ces rythmes, souvent sur une autre corde.',
        basse: read('E1/1 | A1/1 | E1/2 E1 | A1/2 A1 | E1/4 E1 E1 E1 | A1/4 A1 A1 A1 | E1/2 E1/4 E1 | A1/1'),
        accords: 'Em A Em A Em A Em A', batterie: 'calme',
      },
    },
    morceau: 'Hier, une seule note par mesure au couplet. Aujourd’hui, deux : ce sont les blanches que tu viens de jouer. Le couplet tourne en boucle.',
    versions: ['section-a'],
  },
  'S01-J3': {
    aujourdhui: 'Tu sais faire sonner une note. Aujourd’hui, tu apprends à l’arrêter : en musique, les silences se jouent aussi.',
    exercices: {
      's01-j3-b': {
        nom: 'Une note, un silence',
        description: 'Joue sur « 1 » et « 3 ». Sur « 2 » et « 4 », repose tes doigts sur la corde pour la faire taire.',
        critere: 'Pendant les silences, tu n’entends plus aucune corde.',
        gestes: [
          ['Joue la note', 'L’index joue Mi, comme d’habitude.', D(4, 'micro', 'index')],
          ['Fais taire la corde', 'Au temps suivant, repose les deux doigts sur la corde, sans jouer. Le son s’arrête net.', D(4, 'micro', 'silence')],
          ['Repars avec l’autre doigt', 'Le majeur est déjà posé sur la corde : il n’a plus qu’à pousser.', D(4, 'micro', 'majeur')],
        ],
        suite: 'Le signe en zigzag est un silence d’un temps : il s’appelle le soupir. Dis « joue, chut, joue, chut ».',
        basse: read('E1/4 r E1 r | A1 r A1 r | D2 r D2 r | G2 r G2 r | G2 r G2 r | D2 r D2 r | A1 r A1 r | E1 r E1 r'),
        accords: 'Em A D G G D A Em', batterie: 'calme',
      },
      's01-j3-c': {
        nom: 'Blanches et noires, sur les 4 cordes',
        description: 'Les durées d’hier se mélangent, et la corde change souvent. Compte toujours jusqu’à 4, sans accélérer sur les noires.',
        critere: 'Aucune note longue coupée trop tôt.',
        gestes: [
          ['Deux noires sur Mi', 'Index, puis majeur : un temps chacun.', D(4, 'micro', 'index')],
          ['Change de place', 'Le pouce se pose sur Mi : elle se tait, et tes doigts arrivent sur La.', D(3, 4, 'pouce')],
          ['Une blanche sur La', 'L’index joue, puis tu laisses sonner. Compte « 3, 4 » avant de repartir.', D(3, 4, 'index')],
        ],
        suite: 'À la mesure 2, deux notes longues. À la mesure 3, deux courtes puis une longue. Les deux mesures durent pareil : 4 temps.',
        voir: [2, 3], pourquoi: 'On regarde le moment où le rythme change. La mesure 1 se joue comme la 2, sur Mi et La.',
        basse: read('E1/2 A1 | D2/2 G2 | E1/4 E1 A1/2 | D2/4 D2 G2/2 | G2/1 | D2/2 A1 | E1/4 E1 E1 E1 | E1/1'),
        accords: 'Am G Am G G D Em Em', batterie: 'rock',
      },
    },
    morceau: 'Après le couplet, le refrain : quatre noires par mesure, et la corde change à chaque mesure. Il tourne en boucle.',
    versions: ['section-b'],
  },
  'S01-J4': {
    aujourdhui: 'Tu apprends à lire la tablature sans regarder tes mains, puis tu fais travailler ton oreille.',
    exercices: {
      's01-j4-lecture': {
        description: 'Garde les yeux sur la tablature. Si tu te trompes, ne reviens pas en arrière : attends la note suivante.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['La ligne du bas : Mi', 'Dans la tablature, chaque ligne est une corde. Celle du bas est la plus grosse.', D(4, 'micro', 'index')],
          ['La ligne du haut : Sol', 'Celle du haut est la plus fine. Entre les deux, de bas en haut : La, puis Ré.', D(1, 3, 'index')],
        ],
        suite: 'Le chiffre dit quelle case jouer ; 0 veut dire « corde à vide ». Sa ligne dit quelle corde. Pendant une note longue, lis déjà la suivante.',
        voir: [4, 5], pourquoi: 'On regarde le moment où ça change : une note par mesure, puis deux.',
        basse: read('E1/1 | A1/1 | D2/1 | G2/1 | E1/2 A1 | D2/2 G2 | G2/2 D2 | A1/2 E1'),
        accords: 'Em A D G Am G G Am', batterie: 'calme',
      },
      's01-j4-a': {
        nom: 'Changer de corde sur « 4 »',
        description: 'Trois notes sur une corde, et la suivante arrive déjà sur « 4 ». C’est plus dur que de changer sur « 1 » : va lentement.',
        critere: 'La nouvelle corde arrive pile sur « 4 », sans trou.',
        gestes: [
          ['Trois notes sur Mi', 'Index, majeur, index. Compte « 1, 2, 3 ».', D(4, 'micro', 'index')],
          ['Le pouce change de place', 'Juste avant « 4 », il quitte le micro et se pose sur la corde de Mi.', D(3, 4, 'pouce')],
          ['La quatrième, sur La', 'Le majeur la joue. Tu restes sur La pour la mesure suivante.', D(3, 4, 'majeur')],
        ],
        suite: 'La corde change sur « 4 ». Dis ce « 4 » plus fort que les autres, pour ne pas le rater.',
        basse: read('E1/4 E1 E1 A1 | A1 A1 A1 D2 | D2 D2 D2 G2 | G2 G2 G2 D2 | D2 D2 D2 A1 | A1 A1 A1 E1 | E1 A1 D2 G2 | E1/1'),
        accords: 'Am D G G D A Em7 Em', batterie: 'rock',
      },
      's01-j4-c': {
        nom: 'Rondes, blanches, noires, sur Ré et Sol',
        description: 'Les mêmes durées qu’au jour 2, sur les deux cordes les plus fines. Leur son est plus clair : écoute-le durer.',
        critere: 'Aucune note longue coupée trop tôt.',
        gestes: [
          ['Corde de Ré : pouce sur Mi', 'Le pouce se pose sur la corde de Mi, sans appuyer.', D(2, 4, 'pouce')],
          ['Laisse sonner Ré', 'L’index joue, puis plus rien ne touche la corde. Compte jusqu’à 4.', D(2, 4, 'index')],
          ['Corde de Sol : pouce sur La', 'Le pouce se pose sur La et touche aussi Mi : les deux grosses cordes se taisent.', D(1, 3, 'pouce')],
        ],
        suite: 'Une note, puis deux, puis quatre. Regarde la forme des notes : elle te dit combien de temps attendre.',
        voir: [1, 3, 5], pourquoi: 'Une mesure de chaque sorte : les autres reprennent ces rythmes, souvent sur une autre corde.',
        basse: read('D2/1 | G2/1 | D2/2 D2 | G2/2 G2 | D2/4 D2 D2 D2 | G2/4 G2 G2 G2 | D2/2 D2/4 D2 | G2/1'),
        accords: 'D G D G D G D G', batterie: 'calme',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S01-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « Le réveil du coq ».',
    exercices: {
      's01-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois. Demain, tu ajouteras la suite. Compte à voix haute.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Deux courtes, une longue', 'Deux noires sur Mi, puis une blanche sur La. Pendant la blanche, continue : « 3, 4 ».', D(4, 'micro', 'index')],
          ['Mesure 3 : pars de Sol', 'Le pouce est sur La. Une corde par temps, de la plus fine à la plus grosse : Sol, Ré, La, Mi.', D(1, 3, 'pouce')],
          ['Le pouce recule', 'Pour Ré et La, il se pose sur Mi. Pour Mi, il retourne sur le micro.', D(4, 'micro', 'pouce')],
        ],
        suite: 'Voici les deux mesures à préparer. Joue chacune trois fois, seule, avant de lancer le groupe.',
        voir: [2, 3], pourquoi: 'La mesure 1 se joue comme la 2, sur Mi et La. Les mesures 5 à 8 rejouent les quatre premières.',
        basse: read('E1/4 E1 A1/2 | D2/4 D2 G2/2 | G2/4 D2 A1 E1 | E1/2 A1/4 A1 | E1/4 E1 A1/2 | D2/4 D2 G2/2 | G2/4 D2 A1 E1 | E1/2 A1/4 A1'),
        accords: 'Am G Em7 Am Am G Em7 Am', batterie: 'rock',
      },
    },
    morceau: 'Joue ces quatre versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...BIRDS, accroche: 'S’il te reste 5 minutes : reprends-la, mais joue maintenant une note sur chaque temps.',
      etapes: ['Lance la chanson et tape du pied pendant quelques mesures.', 'Joue une noire à chaque coup de pied, sur La pour commencer.', 'Quand la musique change, cherche la bonne corde, puis reprends tes noires.'],
    },
  },
  'S01-J6': {
    aujourdhui: 'C’est le jour du défi : huit mesures sur les 4 cordes, sans t’arrêter. Tu connais déjà la première moitié.',
    exercices: {
      's01-j6-c': {
        nom: 'Rondes, blanches, noires, sur les 4 cordes',
        description: 'Une mise en route avant le défi. Les trois durées et les quatre cordes sont là : joue sans forcer.',
        critere: 'Aucune note longue coupée trop tôt.',
        gestes: [
          ['Relâche d’abord', 'Pouce sur le micro, sans appuyer. Baisse les épaules et souffle.', D(4, 'micro', 'pouce')],
          ['Écoute la fin de la note', 'Joue Mi et compte jusqu’à 4. La note doit encore sonner quand tu dis « 4 ».', D(4, 'micro', 'index')],
        ],
        suite: 'Ronde, blanches, noires : avant de jouer chaque mesure, dis combien de temps dure sa première note.',
        voir: [1, 3, 5], pourquoi: 'Une mesure de chaque sorte : les autres reprennent ces rythmes, souvent sur une autre corde.',
        basse: read('E1/1 | A1/1 | D2/2 D2 | G2/2 G2 | G2/4 G2 G2 G2 | D2/4 D2 D2 D2 | A1/2 A1/4 A1 | E1/1'),
        accords: 'Em A D G G D A Em', batterie: 'calme',
      },
      's01-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Tu joues les 8 mesures sans t’arrêter.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : deux courtes et une longue, puis la descente de Sol jusqu’à Mi. Rejoue-la une fois.', D(4, 'micro', 'index')],
          ['La suite commence sur Ré', 'Mesure 5 : pouce sur Mi, une blanche sur Ré, puis Sol et Ré.', D(2, 4, 'pouce')],
          ['En cas d’erreur, continue', 'Pose les doigts, compte, et repars au prochain « 1 ». Le groupe ne t’attend pas, et c’est normal.', D(4, 'micro', 'silence')],
        ],
        suite: 'Voici la fin. Sol, Ré, une blanche sur La, puis la dernière note : une ronde. Compte-la jusqu’à 4.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.',
        basse: read('E1/4 E1 A1/2 | D2/4 D2 G2/2 | G2/4 D2 A1 E1 | E1/2 A1/4 A1 | D2/2 G2/4 D2 | A1/4 A1 D2 D2 | G2/4 D2 A1/2 | E1/1'),
        accords: 'Am G Em7 Am G D Am7 Em', batterie: 'rock',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète, du début à la fin. Une erreur ? Continue jusqu’au prochain « 1 ».',
    versions: ['entier'],
    chanson: {
      ...BIRDS, accroche: 'Tu l’as cherchée au jour 1. Essaie maintenant de l’accompagner du début à la fin.',
      etapes: ['Lance la chanson et joue la note longue ou les noires : c’est toi qui choisis.', 'Une fausse note ? Fais taire la corde, puis essaie la suivante.', 'Va jusqu’à la dernière note, sans relancer la chanson.'],
    },
  },
  // ───────────── SEMAINE 2 : la main gauche ─────────────
  'S02-J1': {
    aujourdhui: 'Ta main gauche entre en jeu. Tu apprends à obtenir une note nette sans serrer, puis à trouver tes premières notes.',
    comprendre: {
      texte: 'Avance d’une case : le son monte d’un tout petit pas, le demi-ton. Deux cases font un ton. D’une note à la suivante, il y a presque toujours deux cases. Seules exceptions : Mi–Fa et Si–Do, une seule case.',
      pas: [{ corde: 4, cases: [0, 1, 3] }, { corde: 3, cases: [0, 2, 3] }, { corde: 2, cases: [0, 2, 3] }],
    },
    rappels: { 's02-j1-r01c': ['S01-J2', 's01-j2-c'] },
    exercices: {
      's02-j1-a': {
        description: 'Quatre cases, quatre doigts. Appuie juste assez pour que la note soit nette, et arrête-toi si ta main fatigue.',
        critere: 'Aucune note ne grésille, et ta main est détendue à la fin.',
        gestes: [
          ['Le pouce derrière le manche', 'Pose-le à peu près en face du majeur, sans serrer. Il soutient, il ne pince pas.', M('5.3/1 6.3/2 7.3/3 8.3/4', [1])],
          ['L’index, case 5', 'Pose-le tout près de la barre de métal, du côté du corps de la basse. C’est là qu’il faut le moins de force.', M('5.3/1 6.3/2 7.3/3 8.3/4', [0])],
          ['Un doigt pour chaque case', 'Majeur case 6, annulaire case 7, auriculaire case 8. En montant, laisse posés les doigts qui ont déjà joué.', M('5.3/1 6.3/2 7.3/3 8.3/4', [1, 2, 3])],
        ],
        suite: 'Monte : 1, 2, 3, 4. Puis redescends : 4, 3, 2, 1. La main ne bouge pas, seuls les doigts travaillent.',
        gauche: CASES_5_8,
        basse: cases('5.3 6.3 7.3 8.3 | 8.3 7.3 6.3 5.3 | 5.2 6.2 7.2 8.2 | 8.2 7.2 6.2 5.2 | 5.3 6.3 7.3 8.3 | 5.2 6.2 7.2 8.2 | 8.2 7.2 6.2 5.2 | 8.3 7.3 6.3 5.3'),
        accords: 'Dm Dm Gm Gm Dm Gm Gm Dm', batterie: 'calme',
      },
      's02-j1-b': {
        description: 'Dis le nom de chaque note en la jouant. Si l’annulaire tire à la case 3, prends l’auriculaire.',
        critere: 'Tu nommes chaque note avant de la jouer.',
        gestes: [
          ['Corde de Mi : Mi, Fa, Sol', 'Mi à vide, Fa avec l’index case 1, Sol avec l’annulaire case 3.', M('0.4/0 1.4/1 3.4/3', [0, 1, 2])],
          ['Corde de La : La, Si, Do', 'La à vide, Si avec le majeur case 2, Do avec l’annulaire case 3.', M('0.3/0 2.3/2 3.3/3', [0, 1, 2])],
          ['Corde de Ré : Ré, Mi, Fa', 'Les mêmes cases que sur la corde de La : 0, 2, 3.', M('0.2/0 2.2/2 3.2/3', [0, 1, 2])],
        ],
        suite: 'Tu montes de Mi jusqu’à Mi, une note après l’autre. La main reste en place : index case 1, majeur case 2, annulaire case 3.',
        gauche: CASES_1_3, noms: 'avec',
        basse: read('E1/4 F1 G1 A1 | B1 C2 D2 E2 | F2 G2 F2 E2 | D2 C2 B1 A1 | G1 F1 E1 F1 | G1 A1 B1 C2 | D2 C2 B1 A1 | G1/2 E1'),
        accords: 'C G F G C G G C', batterie: 'calme',
      },
    },
    morceau: 'Ton nouveau morceau. Le groupe joue 2 mesures sans toi, puis tu entres. Deux notes viennent de la main gauche : Sol et Do, toutes les deux case 3.',
    versions: ['simple'],
    chanson: WITH_OR_WITHOUT,
  },
  'S02-J2': {
    aujourdhui: 'Tu renforces le petit doigt, puis tu apprends à couper une note avec la main gauche : il suffit de relâcher.',
    rappels: { 's02-j2-r01a': ['S01-J1', 's01-j1-a'] },
    exercices: {
      's02-j2-a': {
        nom: 'Un doigt par case, avec une note tenue',
        description: 'Deux notes courtes, puis une longue. À la montée, c’est le petit doigt qui la tient : elle doit sonner jusqu’au bout.',
        critere: 'La note longue du petit doigt sonne deux temps, sans grésiller.',
        gestes: [
          ['Le petit doigt, arrondi', 'Pose-le sur le bout, case 8. À plat, il manque de force et touche la corde voisine.', M('5.3/1 6.3/2 7.3/3 8.3/4', [3])],
          ['L’annulaire l’aide', 'Pose aussi l’annulaire derrière lui, case 7. On entend la case 8, mais deux doigts appuient.', M('5.3/1 6.3/2 7.3/3 8.3/4', [2, 3])],
          ['La même chose sur Ré', 'Toute la main passe à la corde d’à côté, sans changer de case.', M('5.2/1 6.2/2 7.2/3 8.2/4', [0, 1, 3])],
        ],
        suite: 'Index, majeur, petit doigt. Puis le chemin inverse, et c’est l’index qui tient la note longue.',
        gauche: CASES_5_8,
        basse: cases('5.3 6.3 8.3/2 | 8.3 6.3 5.3/2 | 5.2 6.2 8.2/2 | 8.2 6.2 5.2/2 | 5.3 6.3 8.3/2 | 5.2 6.2 8.2/2 | 8.2 6.2 5.2/2 | 8.3 6.3 5.3/2'),
        accords: 'Dm Dm Gm Gm Dm Gm Gm Dm', batterie: 'calme',
      },
      's02-j2-c': {
        description: 'La note s’arrête pile sur le clic suivant. Sol et Do sont à la case 3, Ré à la case 5, toujours avec l’index.',
        critere: 'Le silence est vraiment muet.',
        gestes: [
          ['Joue Sol', 'Index case 3, corde de Mi.', M('3.4/1', [0])],
          ['Relâche, sans quitter la corde', 'Au temps suivant, desserre l’index. Il reste posé, tout léger, et la corde se tait.', M('3.4/1', [0])],
          ['Déplace la main pendant le silence', 'De Do, case 3, à Ré, case 5 : toute la main glisse, et le pouce suit derrière le manche.', M('3.3/1 5.3/1', [0, 1], 'deplace')],
        ],
        suite: 'Appuie, relâche, appuie, relâche. Le doigt ne s’envole jamais : il attend sur la corde.',
        gauche: { 3: 1, 5: 1 },
        basse: cases('3.4 r 3.4 r | 3.4 r 3.4 r | 3.3 r 3.3 r | 3.3 r 3.3 r | 5.3 r 5.3 r | 5.3 r 5.3 r | 3.4 r 3.4 r | 3.4 r 3.4 r'),
        accords: 'G G C C D D G G', batterie: 'pop',
      },
    },
    morceau: 'Le couplet : une note, un silence, comme tout à l’heure. Ici, Sol et Do se jouent avec l’annulaire : ta main reste près de la tête du manche, index case 1, et ne glisse plus.',
    versions: ['section-a'],
  },
  'S02-J3': {
    aujourdhui: 'Hier, tu coupais les notes. Aujourd’hui, tu sautes d’une note à l’autre au lieu de monter dans l’ordre.',
    exercices: {
      's02-j3-b': {
        nom: 'Les notes naturelles, en sautant',
        description: 'Les mêmes notes qu’au jour 1, mais plus dans l’ordre. Dis chaque nom avant de poser le doigt.',
        critere: 'Tu nommes chaque note avant de la jouer.',
        gestes: [
          ['De Mi à Sol', 'Mi à vide, puis l’annulaire case 3. L’index et le majeur restent près des cordes.', M('0.4/0 3.4/3', [0, 1])],
          ['De La à Do', 'Même geste sur la corde d’à côté. Même case, mais une autre note.', M('0.3/0 3.3/3', [0, 1])],
          ['De Ré à Fa', 'Encore le même geste, une corde plus loin.', M('0.2/0 3.2/3', [0, 1])],
        ],
        suite: 'Dis « Mi, Sol, Mi, Sol », puis « La, Do, La, Do ». Ta main fait la même chose, seule la corde change.',
        gauche: CASES_1_3, noms: 'avec',
        basse: read('E1/4 G1 E1 G1 | A1 C2 A1 C2 | D2 F2 D2 F2 | G2 E2 D2 C2 | F1 A1 F1 A1 | B1 D2 B1 D2 | C2 B1 A1 G1 | F1/2 E1'),
        accords: 'Em Am Dm C F G C Fmaj7', batterie: 'rock',
      },
      's02-j3-c': {
        nom: 'Une longue, une courte, un silence',
        description: 'La première note dure deux temps, la deuxième un seul. Relâche pile sur « 4 ».',
        critere: 'Le silence est vraiment muet.',
        gestes: [
          ['Tiens Do deux temps', 'Index case 3, corde de La. Garde la même force jusqu’au bout : « 1, 2 ».', M('3.3/1', [0])],
          ['Rejoue, puis relâche', 'Rejoue sur « 3 ». Sur « 4 », desserre le doigt sans quitter la corde.', M('3.3/1', [0])],
          ['Change de corde pendant le silence', 'De Do à Sol : la même case, sur la corde de Mi.', M('3.3/1 3.4/1', [0, 1])],
        ],
        suite: 'Compte « 1, 2, 3, chut ». C’est le rythme du refrain que tu joues juste après.',
        gauche: { 3: 1, 5: 1 },
        basse: cases('3.3/2 3.3/4 r | 3.3/2 3.3/4 r | 3.4/2 3.4/4 r | 3.4/2 3.4/4 r | 5.3/2 5.3/4 r | 5.3/2 5.3/4 r | 3.4/2 3.4/4 r | 3.4/2 3.4/4 r'),
        accords: 'C C G G D D G G', batterie: 'pop',
      },
    },
    morceau: 'Le refrain, version complète : une note longue, une courte, un silence. Le même rythme que tout à l’heure.',
    versions: ['section-b'],
  },
  'S02-J4': {
    aujourdhui: 'Tu lis les cases 0 à 3 sans regarder ta main, puis tu fais travailler tes doigts et ton oreille.',
    exercices: {
      's02-j4-lecture': {
        description: 'Garde les yeux sur la tablature, pas sur ta main. Si tu te trompes, continue : attends la note suivante.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Un 3 sur la ligne du bas', 'Case 3 de la corde de Mi : c’est Sol.', M('3.4/3', [0])],
          ['Le même 3, une ligne plus haut', 'Case 3 de la corde de La : c’est Do. Le chiffre ne suffit pas, regarde toujours sa ligne.', M('3.3/3', [0])],
        ],
        suite: 'Cache les noms avec ta main. Lis la tablature, dis le nom de la note, puis vérifie.',
        noms: 'seuls',
        basse: read('E1/2 F1 | G1/2 A1 | B1/2 C2 | B1/2 A1 | G1/4 A1 B1 C2 | C2 B1 A1 G1 | F1/2 G1 | E1/1'),
        accords: 'Fmaj7 Am7 Cmaj7 G C C G7 C', batterie: 'calme',
      },
      's02-j4-a': {
        nom: 'Un doigt par case, l’index revient',
        description: 'L’index joue une note sur deux. Les autres doigts passent chacun leur tour, en restant près de la corde.',
        critere: 'Aucune note ne grésille, et ta main est détendue à la fin.',
        gestes: [
          ['L’index reste posé', 'Garde-le case 5 pendant que les autres jouent. Quand ils se lèvent, sa note est déjà prête.', M('5.3/1 6.3/2 7.3/3 8.3/4', [0])],
          ['Index et majeur', 'Case 5, case 6, puis retour. Le majeur se lève à peine.', M('5.3/1 6.3/2 7.3/3 8.3/4', [0, 1])],
          ['Index et petit doigt', 'Case 5, case 8 : le plus grand écart. Si ça tire, fais une pause.', M('5.3/1 6.3/2 7.3/3 8.3/4', [0, 3])],
        ],
        suite: 'Doigts 1, 2, 1, 3, puis 1, 4, 1, 3. Dis les chiffres à voix haute, lentement.',
        gauche: CASES_5_8,
        basse: cases('5.3 6.3 5.3 7.3 | 5.3 8.3 5.3 7.3 | 5.2 6.2 5.2 7.2 | 5.2 8.2 5.2 7.2 | 5.3 6.3 5.3 7.3 | 5.3 8.3 5.3 7.3 | 5.2 6.2 5.2 7.2 | 5.2/2 5.3'),
        accords: 'Dm Dm Gm Gm Dm Dm Gm Gm', batterie: 'calme',
      },
      's02-j4-c': {
        nom: 'Un silence pour changer de note',
        description: 'Deux notes différentes dans la même mesure. Pendant le silence, ton doigt va déjà se placer sur la suivante.',
        critere: 'Le silence est vraiment muet, et la note suivante est à l’heure.',
        gestes: [
          ['Do : l’index case 3', 'Corde de La. Joue, puis relâche.', M('3.3/1 5.3/3', [0])],
          ['Ré : l’annulaire case 5', 'Cette fois, la main ne glisse plus : l’annulaire tombe tout seul sur la case 5.', M('3.3/1 5.3/3', [1])],
          ['Sol : l’index, corde de Mi', 'Même case que Do, une corde plus loin.', M('3.4/1 5.3/3', [0])],
        ],
        suite: 'Do, chut, Sol, chut. Puis Ré, chut, Do, chut. Prépare le doigt pendant le « chut ».',
        gauche: { 3: 1, 5: 3 },
        basse: cases('3.3 r 3.4 r | 5.3 r 3.3 r | 3.3 r 3.4 r | 5.3 r 3.4 r | 3.4 r 5.3 r | 3.3 r 3.4 r | 5.3 r 3.3 r | 3.4 r 3.4 r'),
        accords: 'C Dm7 C G G C Dm7 G', batterie: 'pop',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S02-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « La ronde des poules ».',
    exercices: {
      's02-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois. Demain, tu ajouteras la suite. Dis le nom des notes dans ta tête.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesure 1 : Mi, Fa, Sol', 'À vide, index, annulaire. Sur « 4 », relâche l’annulaire : silence.', M('0.4/0 1.4/1 3.4/3', [0, 1, 2])],
          ['Mesure 2 : La, Si, Do', 'À vide, majeur, annulaire. Même idée, sur la corde de La.', M('0.3/0 2.3/2 3.3/3', [0, 1, 2])],
          ['Faire taire une corde à vide', 'Mesure 4, La sonne à vide : aucun doigt à relâcher. Pose les doigts de la main droite sur la corde.', D(3, 4, 'silence')],
        ],
        suite: 'Le petit rectangle de la mesure 4 est un silence de deux temps : la demi-pause. Joue chaque mesure trois fois, seule.',
        voir: [3, 4], pourquoi: 'Les mesures 1 et 2, tu viens de les voir. Les mesures 5 à 8 rejouent les quatre premières.', gauche: CASES_1_3, noms: 'avec',
        basse: read('E1/4 F1 G1 r | A1 B1 C2 r | D2/2 C2/4 B1 | A1/2 r | E1/4 F1 G1 r | A1 B1 C2 r | D2/2 C2/4 B1 | A1/2 r'),
        accords: 'C Am G Am C Am G Am', batterie: 'rock',
      },
    },
    morceau: 'Joue ces quatre versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...WITH_OR_WITHOUT, accroche: 'S’il te reste 5 minutes : reprends la boucle, avec deux notes par mesure au lieu d’une.',
      etapes: ['Rejoue la boucle de mémoire : Ré, La, Si, Sol.', 'Joue chaque note deux fois, deux temps chacune : « 1, 2, 3, 4 ».', 'Lance la chanson et garde ce rythme le plus longtemps possible.'],
    },
  },
  'S02-J6': {
    aujourdhui: 'C’est le jour du défi : huit mesures avec tes nouvelles notes et des silences bien nets. Tu connais déjà la première moitié.',
    rappels: { 's02-j6-r01defi': ['S01-J6', 's01-j6-defi'] },
    exercices: {
      's02-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Les notes sont nettes et les silences vraiment muets.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : tu montes de Mi à Do, puis tu redescends jusqu’à La. Rejoue-la une fois.', M('0.4/0 1.4/1 3.4/3', [0, 1, 2])],
          ['Mesure 5 : Do, puis Sol', 'L’annulaire joue les deux, case 3. Il change de corde pendant le silence.', M('3.3/3 3.4/3', [0, 1])],
          ['Mesure 6 : tu redescends', 'Mi, Ré, Do, Si : majeur, corde à vide, annulaire, majeur.', M('2.2/2 0.2/0 3.3/3 2.3/2', [0, 1, 2, 3])],
        ],
        suite: 'Voici la fin : La, Sol, une blanche sur Fa, puis Mi que tu comptes jusqu’à 4.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: CASES_1_3, noms: 'avec',
        basse: read('E1/4 F1 G1 r | A1 B1 C2 r | D2/2 C2/4 B1 | A1/2 r | C2/4 r G1 r | E2 D2 C2 B1 | A1 G1 F1/2 | E1/1'),
        accords: 'C Am G Am C C F C', batterie: 'rock',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
    chanson: {
      ...WITH_OR_WITHOUT, accroche: 'Accompagne-la maintenant du début à la fin.',
      etapes: ['Lance la chanson et choisis : une note longue par mesure, ou deux.', 'Tu t’es perdu ? Tais-toi, écoute la boucle, et repars sur Ré.', 'Change de rythme une fois pendant la chanson, sans t’arrêter.'],
    },
  },
  // ───────────── SEMAINE 3 : les croches, puis la portée ─────────────
  'S03-J1': {
    aujourdhui: 'Jusqu’ici, tu jouais une note par temps. Aujourd’hui, tu en joues deux : ce sont les croches.',
    comprendre: {
      texte: 'Coupe un temps en deux : tu obtiens deux croches. La première tombe sur le clic, quand ton pied descend. La seconde tombe juste au milieu, quand il remonte : on la compte « et ».',
      motif: '1/4 1 1 1 | 1/8 1 1 1 1 1 1 1 | 1/4 1 1/8 1 1 1', titre: 'Une noire, ou deux croches', intro: 'Touche un dessin : les deux durent le même temps.',
      remarque: 'Deux croches voisines sont reliées par une barre. Toute seule, une croche porte un petit crochet.',
    },
    rappels: { 's03-j1-r02c': ['S02-J2', 's02-j2-c'] },
    exercices: {
      's03-j1-a': {
        description: 'Deux mesures par corde. Ton pied marque les temps, ta voix dit « 1 et 2 et 3 et 4 et ».',
        critere: 'Les « et » sonnent aussi fort que les temps.',
        gestes: [
          ['L’index, quand le pied descend', 'Dis « 1 » et joue avec l’index, en même temps que le clic.', D(4, 'micro', 'index')],
          ['Le majeur, quand le pied remonte', 'Dis « et » et joue avec le majeur, juste au milieu entre deux clics.', D(4, 'micro', 'majeur')],
        ],
        suite: 'Index sur les temps, majeur sur les « et ». Si les notes deviennent irrégulières, ralentis.',
        voir: [2, 3], pourquoi: 'Chaque corde dure deux mesures. On regarde le passage de Mi à La.',
        basse: read('E1/8 E1 E1 E1 E1 E1 E1 E1 | E1 E1 E1 E1 E1 E1 E1 E1 | A1 A1 A1 A1 A1 A1 A1 A1 | A1 A1 A1 A1 A1 A1 A1 A1 | D2 D2 D2 D2 D2 D2 D2 D2 | D2 D2 D2 D2 D2 D2 D2 D2 | G2 G2 G2 G2 G2 G2 G2 G2 | G2 G2 G2 G2 G2 G2 G2 G2'),
        accords: 'Em Em A A D D G G', batterie: 'rock',
      },
      's03-j1-b': {
        description: 'Deux noires, puis quatre croches. Tu passes d’une note à deux notes par temps, sans accélérer.',
        critere: 'La vitesse ne bouge pas quand les croches arrivent.',
        gestes: [
          ['Deux noires sur Sol', 'Majeur case 3, corde de Mi. Une note par temps : « 1, 2 ».', M('3.4/2', [0])],
          ['Puis quatre croches', 'La même note, deux fois plus serrée : « 3 et 4 et ». Ton pied ne change rien.', M('3.4/2', [0])],
          ['Pour Ré, déplace toute la main', 'De Do, case 3, à Ré, case 5 : la main avance et l’annulaire se pose. N’étire pas les doigts.', M('3.3/2 5.3/3', [0, 1])],
        ],
        suite: 'Dis « 1, 2, 3 et 4 et » à voix haute, d’abord seul, puis en jouant. Tes doigts suivent ta voix.',
        gauche: CASES_2_5,
        basse: grid('G C D G G C D G', '1/4 1 1/8 1 1 1'),
        accords: 'G C D G G C D G', batterie: 'rock',
      },
    },
    morceau: 'Ton nouveau morceau. Le groupe joue 2 mesures sans toi, puis tu entres : deux notes par mesure au couplet, quatre au refrain.',
    versions: ['simple'],
    chanson: U2_CROCHES,
  },
  'S03-J2': {
    aujourdhui: 'Tu gardes tes croches régulières, même quand la note change. C’est ainsi qu’on accompagne une chanson rock.',
    rappels: { 's03-j2-r02a': ['S02-J1', 's02-j1-a'] },
    exercices: {
      's03-j2-a': {
        nom: 'Croches à vide, une mesure par corde',
        description: 'La corde change maintenant à chaque mesure. Ne laisse pas de trou entre le dernier « et » et le « 1 » suivant.',
        critere: 'Les « et » sonnent aussi fort que les temps, même au changement de corde.',
        gestes: [
          ['Égalise tes deux doigts', 'Si les « et » sont plus faibles, joue un peu moins fort avec l’index.', D(4, 'micro', 'majeur')],
          ['Le pouce bouge vite', 'Juste après le dernier « et », il quitte le micro et se pose sur la corde de Mi.', D(3, 4, 'pouce')],
          ['Chaque « 1 » est pour l’index', 'Huit croches par mesure : le compte tombe juste. L’index ouvre toujours la nouvelle corde.', D(3, 4, 'index')],
        ],
        suite: 'Pense à la corde suivante dès « 4 ». Quand « 1 » arrive, tes doigts y sont déjà.',
        basse: read('E1/8 E1 E1 E1 E1 E1 E1 E1 | A1 A1 A1 A1 A1 A1 A1 A1 | D2 D2 D2 D2 D2 D2 D2 D2 | G2 G2 G2 G2 G2 G2 G2 G2 | G2 G2 G2 G2 G2 G2 G2 G2 | D2 D2 D2 D2 D2 D2 D2 D2 | A1 A1 A1 A1 A1 A1 A1 A1 | E1 E1 E1 E1 E1 E1 E1 E1'),
        accords: 'Em A D G G D A Em', batterie: 'rock',
      },
      's03-j2-c': {
        description: 'Quatre accords, une mesure chacun : Ré, La, Si mineur, Sol. Une suite d’accords comme celle-ci s’appelle une grille.',
        critere: 'Chaque accord arrive sur « 1 », du début à la fin.',
        gestes: [
          ['Ré, puis La', 'Annulaire case 5, corde de La. Puis lève le doigt : la même corde à vide donne La.', M('5.3/3 0.3/0', [0, 1])],
          ['Ramène la main pendant La', 'Ta main gauche est libre pendant toute la mesure. Approche l’index de la case 2, sans toucher la corde.', M('0.3/0 2.3/1', [0, 1])],
          ['Si, puis Sol', 'Index case 2 pour Si. Le majeur tombe tout seul sur Sol, case 3, corde de Mi.', M('2.3/1 3.4/2', [0, 1])],
        ],
        suite: 'Voici La, puis Si. Pendant La, ta main gauche est libre : elle va se placer pour Si.',
        voir: [2, 3], pourquoi: 'C’est là que ta main se déplace. Les mesures 5 à 8 rejouent les quatre premières.', gauche: CASES_2_5,
        basse: grid('D A Bm G D A Bm G', HUIT),
        accords: 'D A Bm G D A Bm G', batterie: 'rock',
      },
    },
    morceau: 'Le couplet, version complète : quatre noires par mesure, sur la grille que tu viens d’apprendre.',
    versions: ['section-a'],
  },
  'S03-J3': {
    aujourdhui: 'Tu passes des croches aux noires sans changer de vitesse. Le piège : ralentir quand les notes s’espacent.',
    rappels: { 's03-j3-r01b': ['S01-J1', 's01-j1-b'] },
    exercices: {
      's03-j3-b': {
        nom: 'Croches, puis noires',
        description: 'L’inverse du jour 1 : quatre croches d’abord, puis deux noires. Ne ralentis pas quand les noires arrivent.',
        critere: 'La vitesse ne bouge pas quand les noires arrivent.',
        gestes: [
          ['Quatre croches sur Sol', 'Majeur case 3, corde de Mi : « 1 et 2 et ».', M('3.4/2', [0])],
          ['Puis deux noires', '« 3, 4 ». Continue à penser les « et » dans ta tête : ils t’empêchent de ralentir.', M('3.4/2', [0])],
          ['De Sol à Do', 'Le majeur change de corde, mais pas de case.', M('3.4/2 3.3/2', [0, 1])],
        ],
        suite: 'Dis « 1 et 2 et 3, 4 ». Les deux moitiés de la mesure durent exactement pareil.',
        gauche: CASES_2_5,
        basse: grid('G C D G G C D G', '1/8 1 1 1 1/4 1'),
        accords: 'G C D G G C D G', batterie: 'rock',
      },
      's03-j3-c': {
        nom: 'La grille : un tour en noires, un tour en croches',
        description: 'Quatre mesures calmes, comme un couplet. Quatre mesures pleines, comme un refrain. La vitesse, elle, ne change pas.',
        critere: 'Le deuxième tour va à la même vitesse que le premier.',
        gestes: [
          ['Tour 1 : quatre noires', 'Ré, annulaire case 5. Une note par temps, avec le pied.', M('5.3/3', [0])],
          ['Prépare le deuxième tour', 'À la mesure 4, tu joues Sol. Pense déjà « 1 et 2 et » avant que le tour recommence.', M('3.4/2', [0])],
          ['Tour 2 : huit croches', 'De Sol à Ré, toute la main avance. Seul le nombre de notes double.', M('3.4/2 5.3/3', [0, 1])],
        ],
        suite: 'Voici le passage délicat : la fin du premier tour et le début du deuxième. Joue ces deux mesures en boucle.',
        voir: [4, 5], pourquoi: 'On regarde le moment où les noires deviennent des croches.', gauche: CASES_2_5,
        basse: grid('D A Bm G D A Bm G', ['1/4 1 1 1', '1/4 1 1 1', '1/4 1 1 1', '1/4 1 1 1', HUIT, HUIT, HUIT, HUIT]),
        accords: 'D A Bm G D A Bm G', batterie: 'rock',
      },
    },
    morceau: 'Le refrain, version complète : des croches, puis une noire pour finir chaque mesure. Il tourne en boucle.',
    versions: ['section-b'],
  },
  'S03-J4': {
    aujourdhui: 'Tu lis ta première portée, avec quatre notes seulement : tes cordes à vide. Puis tu fais travailler ton oreille.',
    exercices: {
      's03-j4-lecture': {
        description: 'Lis la portée du haut ; la tablature, dessous, sert à vérifier. Dis d’abord les notes à voix haute, sans jouer.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Cinq lignes et une clé', 'Le signe au début est la clé de fa : c’est elle qu’on utilise pour la basse. Voici tes quatre cordes à vide.', P(QUATRE_CORDES, [])],
          ['Mi, tout en bas', 'Mi est trop grave pour la portée. On lui ajoute une petite ligne, dessous.', P(QUATRE_CORDES, [0])],
          ['La, puis Ré', 'La est entre les lignes 1 et 2. Ré est sur la ligne du milieu, la troisième.', P(QUATRE_CORDES, [1, 2])],
          ['Sol, tout en haut', 'Sol est entre les lignes 4 et 5 : c’est ta corde la plus fine.', P(QUATRE_CORDES, [3])],
        ],
        suite: 'Cache les noms avec ta main. Regarde où est la note, dis son nom, puis vérifie.',
        voir: [7, 8], pourquoi: 'À elles deux, elles contiennent tes quatre cordes.', noms: 'seuls', portee: true,
        basse: read('E1/1 | E1/2 A1 | A1 E1 | D2/1 | D2/2 A1 | G2/1 | G2/2 D2 | A1/4 A1 E1/2'),
        accords: 'Em Am Am D D G G Am', batterie: 'calme',
      },
      's03-j4-a': {
        nom: 'Deux croches, une noire',
        description: 'Deux croches, une noire, et on recommence. La noire te laisse le temps d’écouter si tu es bien avec la batterie.',
        critere: 'Les noires tombent pile avec ton pied.',
        gestes: [
          ['« 1 et 2 » : index, majeur, index', 'Deux notes serrées, puis une qui respire.', D(4, 'micro', 'index')],
          ['« 3 et 4 » : le majeur commence', 'Tu as joué trois notes, donc c’est son tour. Continue à alterner, sans chercher à remettre l’index sur le temps.', D(4, 'micro', 'majeur')],
        ],
        suite: 'Dis « 1 et 2, 3 et 4 ». Les doigts s’inversent au milieu de la mesure, et c’est normal.',
        basse: read('E1/8 E1 E1/4 E1/8 E1 E1/4 | E1/8 E1 E1/4 E1/8 E1 E1/4 | A1/8 A1 A1/4 A1/8 A1 A1/4 | A1/8 A1 A1/4 A1/8 A1 A1/4 | D2/8 D2 D2/4 D2/8 D2 D2/4 | D2/8 D2 D2/4 D2/8 D2 D2/4 | G2/8 G2 G2/4 G2/8 G2 G2/4 | G2/8 G2 G2/4 G2/8 G2 G2/4'),
        accords: 'Em Em A A D D G G', batterie: 'rock',
      },
      's03-j4-c': {
        nom: 'Croches sur une autre grille',
        description: 'Les mêmes quatre notes qu’au jour 2, dans un autre ordre : Sol, Ré, La, Si mineur, puis Sol, Ré, La, Ré.',
        critere: 'Chaque accord arrive sur « 1 », du début à la fin.',
        gestes: [
          ['De Sol à Ré', 'Majeur case 3, corde de Mi. Puis toute la main avance : annulaire case 5, corde de La.', M('3.4/2 5.3/3', [0, 1])],
          ['De La à Si', 'La se joue à vide : profites-en pour ramener la main. L’index se pose case 2.', M('0.3/0 2.3/1', [0, 1])],
        ],
        suite: 'Voici Sol et Ré : c’est le plus grand déplacement. Pars dès le dernier « et ».',
        gauche: CASES_2_5,
        basse: grid('G D A Bm G D A D', HUIT),
        accords: 'G D A Bm G D A D', batterie: 'pop',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S03-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « La route du village ».',
    exercices: {
      's03-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois. Le rythme change à chaque mesure ; ton pied, lui, ne change rien.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesure 1 : noires, puis croches', 'Sur Ré, annulaire case 5 : « 1, 2, 3 et 4 et ».', M('5.3/3', [0])],
          ['Mesure 2 : l’inverse', 'Sur La à vide : « 1 et 2 et 3, 4 ». Pendant ce temps, ramène l’index près de la case 2.', M('0.3/0 2.3/1', [0])],
          ['Mesure 3 : un temps sur deux', 'Sur Si, index case 2 : « 1, 2 et 3, 4 et ».', M('2.3/1', [0])],
        ],
        suite: 'Dis chaque mesure à voix haute avant de la jouer. Si tu sais la dire, tes doigts suivront. La mesure 4 n’a que des croches.',
        voir: [2, 3], pourquoi: 'La mesure 1 est l’inverse de la 2. Les mesures 5 à 8 rejouent les quatre premières.', gauche: CASES_2_5,
        basse: grid('D A Bm G D A Bm G', ['1/4 1 1/8 1 1 1', '1/8 1 1 1 1/4 1', '1/4 1/8 1 1/4 1/8 1', HUIT]),
        accords: 'D A Bm G D A Bm G', batterie: 'rock',
      },
    },
    morceau: 'Joue ces quatre versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...U2_CROCHES, accroche: 'S’il te reste 5 minutes : reprends tes noires, et glisse deux croches de temps en temps.',
      etapes: ['Lance la chanson et joue quatre noires par mesure.', 'Quand c’est facile, joue deux croches sur « 4 et » : elles annoncent l’accord suivant.', 'Trop rapide ? Reviens aux noires. La régularité compte plus que le nombre de notes.'],
    },
  },
  'S03-J6': {
    aujourdhui: 'C’est le jour du défi : huit mesures où le rythme change sans arrêt. Tu connais déjà la première moitié.',
    rappels: { 's03-j6-r02defi': ['S02-J6', 's02-j6-defi'] },
    exercices: {
      's03-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Chaque accord arrive sur « 1 », quel que soit le rythme.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier. Rejoue-la une fois, en disant les temps à voix haute.', M('5.3/3', [0])],
          ['Mesure 5 : deux croches, une noire', 'Sur Ré : « 1 et 2, 3 et 4 ». Tu l’as travaillé au jour 4.', M('5.3/3', [0])],
          ['Mesure 6 : quatre noires', 'Sur La à vide. C’est la mesure la plus calme : ne ralentis pas.', M('0.3/0 2.3/1', [0])],
        ],
        suite: 'Voici la fin : huit croches sur Si, quatre sur Sol, puis une blanche. Compte-la jusqu’à « 4 ».',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: CASES_2_5,
        basse: grid('D A Bm G D A Bm G', ['1/4 1 1/8 1 1 1', '1/8 1 1 1 1/4 1', '1/4 1/8 1 1/4 1/8 1', HUIT, '1/8 1 1/4 1/8 1 1/4', '1/4 1 1 1', HUIT, '1/8 1 1 1 1/2']),
        accords: 'D A Bm G D A Bm G', batterie: 'rock',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
    chanson: {
      ...U2_CROCHES, accroche: 'Accompagne-la maintenant du début à la fin.',
      etapes: ['Lance la chanson et commence avec une seule note longue par mesure.', 'Quand la chanson monte, passe aux noires.', 'Reviens aux notes longues quand elle se calme : c’est toi qui fais le contraste.'],
    },
  },
  // ───────────── SEMAINE 4 : une forme de main, quatre accords ─────────────
  'S04-J1': {
    aujourdhui: 'Tu apprends une forme de main qui marche presque partout sur le manche. Avec elle, tu ne joues plus une seule note par accord, mais trois.',
    comprendre: {
      texte: 'Un accord a une note de départ : la fondamentale. Deux autres notes vont presque toujours avec elle : la quinte, qui la complète, et l’octave, la même note en plus aigu. Ta main garde la même forme partout.',
      departs: [{ corde: 3, case: 3 }, { corde: 4, case: 3 }, { corde: 3, case: 5 }],
    },
    rappels: { 's04-j1-r03c': ['S03-J2', 's03-j2-c'] },
    exercices: {
      's04-j1-a': {
        nom: 'Fondamentale, quinte, octave',
        description: 'Une mesure par accord : fondamentale, quinte, octave, quinte. Dis ces mots en jouant, lentement.',
        critere: 'Tu joues les 4 premiers accords sans regarder la tablature.',
        gestes: [
          ['L’index sur la fondamentale', 'Case 3, corde de Mi : c’est Sol. L’accord porte son nom.', M('3.4/1 5.3/3 5.2/4', [0])],
          ['L’annulaire sur la quinte', 'La corde suivante, deux cases plus loin : case 5.', M('3.4/1 5.3/3 5.2/4', [1])],
          ['Le petit doigt sur l’octave', 'Encore la corde suivante, même case 5. C’est de nouveau Sol, plus aigu.', M('3.4/1 5.3/3 5.2/4', [2])],
        ],
        suite: 'De Sol à Do, toute la forme passe sur la corde d’à côté. L’index reste case 3.',
        gauche: 'forme', noms: 'avec',
        basse: grid('G C D G G C D G', '1/4 5 8 5'),
        accords: 'G C D G G C D G', batterie: 'rock',
      },
      's04-j1-b': {
        nom: 'La même forme, en croches',
        description: 'Deux croches par note, sur quatre accords : La mineur, Ré mineur, Sol, Do. Seule la note de départ change.',
        critere: 'Aucun trou entre deux accords.',
        gestes: [
          ['Pars de La, case 5', 'Index case 5, corde de Mi. C’est la même note que ta corde de La à vide, à un autre endroit.', M('5.4/1 7.3/3 7.2/4', [0])],
          ['La forme n’a pas changé', 'Annulaire et petit doigt, case 7. Tes doigts gardent le même écart.', M('5.4/1 7.3/3 7.2/4', [1, 2])],
          ['De Ré à Sol, recule de deux cases', 'Toute la main se déplace d’un bloc, le pouce aussi. L’index arrive le premier.', M('5.3/1 3.4/1', [0, 1])],
        ],
        suite: 'Chaque note est jouée deux fois : fondamentale, quinte, octave, quinte. Compte « 1 et 2 et 3 et 4 et ».',
        gauche: 'forme',
        basse: grid('A5m D G C A5m D G C', '1/8 1 5 5 8 8 5 5'),
        accords: 'Am Dm G C Am Dm G C', batterie: 'rock',
      },
    },
    morceau: 'Ton nouveau morceau. Le groupe joue 2 mesures sans toi, puis tu entres. Aujourd’hui, joue seulement les fondamentales, avec l’index.',
    versions: ['simple'],
    chanson: STAND_BY_ME,
  },
  'S04-J2': {
    aujourdhui: 'Tu joues ta forme dans un autre ordre, puis tu accompagnes quatre accords qu’on entend dans beaucoup de chansons.',
    rappels: { 's04-j2-r03a': ['S03-J1', 's03-j1-a'] },
    exercices: {
      's04-j2-a': {
        nom: 'L’octave d’abord',
        description: 'Fondamentale, octave, quinte, octave. Le saut est plus grand, mais ta main garde la même forme.',
        critere: 'Pendant le saut, la corde du milieu reste muette.',
        gestes: [
          ['Saute jusqu’à l’octave', 'De l’index au petit doigt : deux cordes et deux cases plus loin.', M('3.3/1 5.2/3 5.1/4', [0, 2])],
          ['Fais taire la corde du milieu', 'Laisse l’index effleurer les cordes plus fines : elles ne sonnent pas toutes seules.', M('3.3/1 5.2/3 5.1/4', [0])],
          ['Reviens par la quinte', 'L’annulaire est déjà au-dessus de la case 5. Il n’a plus qu’à se poser.', M('3.3/1 5.2/3 5.1/4', [1])],
        ],
        suite: 'Va lentement et garde les doigts près des cordes. De Do à Sol, l’index ne change pas de case.',
        gauche: 'forme', noms: 'avec',
        basse: grid('C G A5m G C G D G', '1/4 8 5 8'),
        accords: 'C G Am G C G D G', batterie: 'rock',
      },
      's04-j2-c': {
        description: 'La mineur, Fa, Do, Sol : une note longue, puis deux courtes. Profite de la longue pour regarder où va ta main.',
        critere: 'La fondamentale tombe toujours sur « 1 ».',
        gestes: [
          ['La : la fondamentale à vide', 'Rien à appuyer. Pendant qu’elle sonne, place le majeur au-dessus de la case 2.', M('0.3/0 2.2/2 2.1/2', [0])],
          ['Le majeur joue les deux autres', 'Case 2 sur la corde de Ré, puis couche-le un peu pour toucher aussi celle de Sol. Un seul doigt suffit.', M('0.3/0 2.2/2 2.1/2', [1, 2])],
          ['Fa : la forme tout au bout du manche', 'Index case 1, annulaire et petit doigt case 3. Les cases sont larges ici : relâche si ça tire.', M('1.4/1 3.3/3 3.2/4', [0, 1, 2])],
        ],
        suite: 'Tiens la première note deux temps. Puis quinte sur « 3 », octave sur « 4 ».',
        gauche: 'forme', noms: 'avec',
        basse: grid('Am F C G Am F C G', '1/2 5/4 8'),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
    },
    morceau: 'Le couplet, version complète : une note longue, puis la quinte et l’octave. C’est le rythme que tu viens de travailler.',
    versions: ['section-a'],
  },
  'S04-J3': {
    aujourdhui: 'Tes croches de la semaine 3 rencontrent ta nouvelle forme. La main garde son écart et se déplace d’un bloc.',
    rappels: { 's04-j3-r02b': ['S02-J1', 's02-j1-b'] },
    exercices: {
      's04-j3-b': {
        nom: 'La forme en croches, départ appuyé',
        description: 'Quatre croches sur la fondamentale, deux sur la quinte, deux sur l’octave. On entend bien chaque accord arriver.',
        critere: 'Aucun trou entre deux accords.',
        gestes: [
          ['Quatre fois la fondamentale', '« 1 et 2 et » : pendant ce temps, l’annulaire et le petit doigt se placent.', M('5.4/1 7.3/3 7.2/4', [0])],
          ['Puis quinte et octave', '« 3 et » pour la quinte, « 4 et » pour l’octave.', M('5.4/1 7.3/3 7.2/4', [1, 2])],
          ['Enchaîne sur Ré', 'Du petit doigt case 7 à l’index case 5. La main reste en place : seule la corde change.', M('7.2/4 5.3/1', [0, 1])],
        ],
        suite: 'Pense à la fondamentale suivante dès « 4 ». Ta main part pendant le dernier « et ».',
        gauche: 'forme',
        basse: grid('A5m D G C A5m D G C', '1/8 1 1 1 5 5 8 8'),
        accords: 'Am Dm G C Am Dm G C', batterie: 'rock',
      },
      's04-j3-c': {
        nom: 'Lam – Fa – Do – Sol, avec une quinte tenue',
        description: 'Deux noires sur la fondamentale, puis la quinte pendant deux temps. La longue est maintenant à la fin.',
        critere: 'La fondamentale tombe toujours sur « 1 ».',
        gestes: [
          ['Deux noires sur La', 'Corde à vide : « 1, 2 ». Le majeur se prépare.', M('0.3/0 2.2/2', [0])],
          ['Tiens la quinte', 'Majeur case 2, corde de Ré : « 3, 4 ». C’est le moment de penser à Fa.', M('0.3/0 2.2/2', [1])],
          ['De La à Fa', 'Ta main reste au bout du manche. L’index tombe case 1, corde de Mi.', M('2.2/2 1.4/1', [0, 1])],
        ],
        suite: 'Le même accompagnement qu’hier, avec un autre rythme : c’est comme ça qu’on varie sans rien apprendre de nouveau.',
        gauche: 'forme', noms: 'avec',
        basse: grid('Am F C G Am F C G', '1/4 1 5/2'),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
    },
    morceau: 'Le refrain, version complète : fondamentale, quinte, octave, quinte, une note par temps. Il tourne en boucle.',
    versions: ['section-b'],
  },
  'S04-J4': {
    aujourdhui: 'Tu lis six notes sur la portée, puis tu fais travailler ta forme et ton oreille.',
    exercices: {
      's04-j4-lecture': {
        description: 'Lis la portée du haut ; la tablature, dessous, sert à vérifier. Dis d’abord les notes à voix haute, sans jouer.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Mi et Fa, sous la portée', 'Mi, sur sa petite ligne ajoutée, tu le connais. Fa est juste sous la ligne 1.', P(SIX_NOTES, [0, 1])],
          ['Sol et La', 'Sol est sur la ligne 1. La est juste au-dessus, entre les lignes 1 et 2.', P(SIX_NOTES, [2, 3])],
          ['Si et Do', 'Si est sur la ligne 2. Do est juste au-dessus, entre les lignes 2 et 3.', P(SIX_NOTES, [4, 5])],
        ],
        suite: 'Une ligne, un espace, une ligne, un espace : chaque note monte d’une marche. Cache les noms, lis, puis vérifie.',
        voir: [7, 8], pourquoi: 'Elles contiennent quatre des six notes : Si, Sol, Fa et Mi.', noms: 'seuls', portee: true,
        basse: read('G1/2 F1 | E1 G1 | A1 B1 | C2/1 | C2/4 B1 A1 G1 | A1/2 C2 | B1/4 G1 F1 G1 | E1/1'),
        accords: 'G7 C Am C C Am G7 C', batterie: 'calme',
      },
      's04-j4-a': {
        nom: 'Deux fondamentales, quinte, octave',
        description: 'La même forme, encore un autre ordre. Répéter la fondamentale te laisse un temps pour préparer la suite.',
        critere: 'Tu joues les 4 premiers accords sans regarder la tablature.',
        gestes: [
          ['Deux fois la fondamentale', 'Index case 3, corde de Mi : « 1, 2 ».', M('3.4/1 5.3/3 5.2/4', [0])],
          ['Quinte, puis octave', 'Annulaire sur « 3 », petit doigt sur « 4 ».', M('3.4/1 5.3/3 5.2/4', [1, 2])],
          ['De l’octave de Sol à Do', 'Du petit doigt case 5 à l’index case 3, corde de La. L’index est déjà tout près.', M('5.2/4 3.3/1', [0, 1])],
        ],
        suite: 'Regarde seulement où va l’index. Les deux autres doigts suivent tout seuls.',
        gauche: 'forme', noms: 'avec',
        basse: grid('G C D G G C D G', '1/4 1 5 8'),
        accords: 'G C D G G C D G', batterie: 'rock',
      },
      's04-j4-c': {
        nom: 'Accompagner Do – Sol – Lam – Fa',
        description: 'Les quatre accords du jour 2, dans un autre ordre. C’est l’une des suites les plus jouées en chanson.',
        critere: 'La fondamentale tombe toujours sur « 1 ».',
        gestes: [
          ['Do, puis Sol', 'L’index reste case 3 et change de corde : La, puis Mi.', M('3.3/1 3.4/1', [0, 1])],
          ['La : change de doigts', 'La fondamentale est à vide, et le majeur joue les deux autres notes, case 2.', M('0.3/0 2.2/2 2.1/2', [0, 1, 2])],
          ['Fa : reprends la forme', 'Index case 1, annulaire et petit doigt case 3.', M('1.4/1 3.3/3 3.2/4', [0, 1, 2])],
        ],
        suite: 'Voici La et Fa, le passage le plus délicat. Joue ces deux mesures en boucle avant de lancer le groupe.',
        voir: [3, 4], pourquoi: 'On regarde le passage le plus délicat. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme', noms: 'avec',
        basse: grid('C G Am F C G Am F', '1/2 5/4 8'),
        accords: 'C G Am F C G Am F', batterie: 'pop',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S04-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « Place du marché ».',
    exercices: {
      's04-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois. La forme ne change pas, mais chaque accord a son rythme.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesure 1 : quatre noires, sur La', 'À vide, puis le majeur case 2 : fondamentale, quinte, octave, quinte.', M('0.3/0 2.2/2 2.1/2', [0, 1, 2])],
          ['Mesure 2 : des croches, sur Fa', '« 1 et 2 et 3, 4 » : deux fondamentales, deux quintes, octave, quinte.', M('1.4/1 3.3/3 3.2/4', [0, 1, 2])],
          ['Mesures 3 et 4 : Do, puis Sol', 'Index case 3 pour les deux. Do commence par une note longue, Sol par quatre croches.', M('3.3/1 3.4/1', [0, 1])],
        ],
        suite: 'Dis chaque mesure à voix haute avant de la jouer. Une note longue se tient deux temps, les croches se comptent « 1 et 2 et ».',
        voir: [3, 4], pourquoi: 'Les mesures 1 et 2, tu viens de les voir. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme',
        basse: grid('Am F C G Am F C G', ['1/4 5 8 5', '1/8 1 5 5 8/4 5', '1/2 5/4 8', '1/8 1 1 1 5/4 8']),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
    },
    morceau: 'Joue ces quatre versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...STAND_BY_ME, accroche: 'S’il te reste 5 minutes : reprends-la, et ajoute la quinte.',
      etapes: ['Rejoue la suite avec une note longue par mesure : 2 La, 2 Fa#, 1 Ré, 1 Mi, 2 La.', 'Ajoute la quinte sur « 3 » : la corde suivante, deux cases plus loin.', 'Lance la chanson. Tu te perds ? Reviens à la fondamentale seule.'],
    },
  },
  'S04-J6': {
    aujourdhui: 'La fin du mois ! Tu mesures ton chemin depuis la semaine 1, tu joues ton défi, puis tu donnes ton premier concert.',
    rappels: { 's04-j6-r01defi': ['S01-J6', 's01-j6-defi'] },
    exercices: {
      's04-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Aucun trou entre deux accords, même quand le rythme change.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : La, Fa, Do, Sol. Rejoue-la une fois.', M('0.3/0 2.2/2 2.1/2', [0, 1, 2])],
          ['Mesure 5 : encore La', 'Deux fois la fondamentale à vide, puis quinte et octave avec le majeur.', M('0.3/0 2.2/2 2.1/2', [0, 1, 2])],
          ['Mesure 6 : huit croches sur Fa', 'Deux par note : fondamentale, quinte, octave, quinte. C’est la mesure la plus chargée.', M('1.4/1 3.3/3 3.2/4', [0, 1, 2])],
        ],
        suite: 'Voici la fin : Do, sa quinte, son octave pendant deux temps, puis un long Sol pour conclure.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: 'forme', noms: 'avec',
        basse: grid('Am F C G Am F C G', ['1/4 5 8 5', '1/8 1 5 5 8/4 5', '1/2 5/4 8', '1/8 1 1 1 5/4 8', '1/4 1 5 8', '1/8 1 5 5 8 8 5 5', '1/4 5 8/2', '1/1']),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
    },
  },
  // ───────────── SEMAINE 5 : cinq notes, puis tes premières phrases ─────────────
  'S05-J1': {
    aujourdhui: 'Tu apprends ta première gamme : cinq notes, sans déplacer la main. Demain, tu inventeras avec elles.',
    comprendre: {
      texte: 'Une gamme est une petite famille de notes qui vont bien ensemble. Celle-ci n’en a que cinq, et c’est la plus simple pour inventer.',
      nom: 'La pentatonique mineure', retenir: 'La, Do, Ré, Mi, Sol. Après Sol, on retrouve La, plus aigu.',
      formes: [{ titre: 'En La, case 5', racine: 'A5' }, { titre: 'En Si, deux cases plus loin', racine: 'B7' }],
    },
    rappels: { 's05-j1-r04c': ['S04-J2', 's04-j2-c'] },
    exercices: {
      's05-j1-a': {
        nom: 'La gamme en noires',
        description: 'Une note par temps. Monte jusqu’au La aigu, puis redescends, sans déplacer la main.',
        critere: 'Tu dis le nom de chaque note, sans hésiter en changeant de corde.',
        gestes: [
          ['Deux notes sur la corde de Mi', 'La, index case 5. Do, petit doigt case 8. Quatre cases, quatre doigts : la main ne bouge pas.', M(GAMME_LA, [0, 1])],
          ['Deux notes sur la corde de La', 'Ré, index case 5. Mi, annulaire case 7.', M(GAMME_LA, [2, 3])],
          ['Deux notes sur la corde de Ré', 'Sol, index case 5. Puis La, annulaire case 7 : ta note de départ, en plus aigu.', M(GAMME_LA, [4, 5])],
        ],
        suite: 'Tu montes jusqu’au La aigu, puis tu commences à redescendre. L’index est toujours case 5.',
        gauche: CASES_5_8, noms: 'avec',
        basse: cases(deuxFois('5.4/4 8.4 5.3 7.3 | 5.2 7.2 5.2 7.3 | 5.3 8.4 5.3 8.4 | 5.4/1')),
        accords: 'Am C Dm Am Am C Dm Am', batterie: 'rock',
      },
      's05-j1-b': {
        nom: 'La gamme en croches',
        description: 'Deux notes par temps, et deux notes de plus tout en haut, sur la corde de Sol. Lentement : la main droite alterne sans s’arrêter.',
        critere: 'Tu changes de corde sans trou et sans accélérer.',
        gestes: [
          ['Continue sur la corde de Sol', 'Do, index case 5. Ré, annulaire case 7. Tu les connais déjà : ce sont les mêmes notes, plus aiguës.', M('5.1/1 7.1/3', [0, 1])],
          ['Redescends par le même chemin', 'Ré, Do, puis La sur la corde d’à côté. L’annulaire passe d’une corde à l’autre, toujours case 7.', M('7.1/3 5.1/1 7.2/3', [0, 1, 2])],
          ['Mesure 5 : chaque note deux fois', 'La, La, Do, Do. La main gauche a deux fois plus de temps : profites-en pour te détendre.', M('5.4/1 8.4/4', [0, 1])],
        ],
        suite: 'La mesure 1 monte, la mesure 2 redescend. Compte « 1 et 2 et 3 et 4 et ».',
        gauche: CASES_5_8,
        basse: cases('5.4/8 8.4 5.3 7.3 5.2 7.2 5.1 7.1 | 7.1/8 5.1 7.2 5.2 7.3 5.3 8.4 5.4 | 5.4/8 8.4 5.3 7.3 5.2 7.2 5.1 7.1 | 7.1/8 5.1 7.2 5.2 7.3 5.3 8.4 5.4 | 5.4/8 5.4 8.4 8.4 5.3 5.3 7.3 7.3 | 5.2/8 5.2 7.2 7.2 5.2 5.2 7.3 7.3 | 5.3/8 5.3 8.4 8.4 5.4 5.4 8.4 8.4 | 5.4/1'),
        accords: 'Am Dm Am Dm Am C Dm Am', batterie: 'calme',
      },
    },
    morceau: 'Ton nouveau morceau. Le groupe joue 2 mesures sans toi, puis tu entres : deux notes longues par mesure au riff, quatre au refrain.',
    versions: ['simple'],
    chanson: SEVEN_NATION_ARMY,
  },
  'S05-J2': {
    aujourdhui: 'Tu inventes tes premières phrases. Trois notes et un silence suffisent, et il n’y a pas de mauvaise réponse.',
    rappels: { 's05-j2-r04a': ['S04-J1', 's04-j1-a'] },
    exercices: {
      's05-j2-a': {
        nom: 'Trois notes, puis un silence',
        description: 'Les notes d’hier, par petits groupes de trois. Le silence sur « 4 » fait respirer la phrase.',
        critere: 'Chaque groupe s’arrête net sur « 4 ».',
        gestes: [
          ['Trois notes qui montent', 'La, Do, Ré : index, petit doigt, index.', M(GAMME_LA, [0, 1, 2])],
          ['Relâche sur « 4 »', 'Desserre l’index sans quitter la corde : la note s’arrête net.', M(GAMME_LA, [2])],
          ['Trois notes qui redescendent', 'Ré, Do, La. Quand tu finis sur La, la phrase semble terminée.', M(GAMME_LA, [2, 1, 0])],
        ],
        suite: 'Deux petites phrases qui montent. Compte « 1, 2, 3, chut ».',
        gauche: CASES_5_8, noms: 'avec',
        basse: cases('5.4/4 8.4 5.3 r | 5.3 7.3 5.2 r | 7.2 5.2 7.3 r | 5.3 8.4 5.4 r | 7.3 5.2 7.2 r | 5.2 7.3 5.3 r | 8.4 5.3 8.4 r | 5.4/1'),
        accords: 'Am Dm Am Dm Am C Am Am', batterie: 'rock',
      },
      's05-j2-c': {
        nom: 'Question écrite, réponse libre', libre: true,
        description: 'Joue la question, puis invente ta réponse dans la mesure marquée « À toi ». Le groupe continue sans s’arrêter.',
        critere: 'Chaque réponse finit sur La et contient un silence.',
        gestes: [
          ['Ta réserve : trois notes', 'La, Do, Ré. Ces trois notes vont bien avec le groupe : choisis-les dans l’ordre que tu veux.', M('5.4/1 8.4/4 5.3/1', [0, 1, 2])],
          ['Un exemple de réponse', 'Ré, Do, La, puis plus rien. Écoute, imite, puis change une note.', M('5.4/1 8.4/4 5.3/1', [2, 1, 0])],
          ['Finis sur La', 'C’est la note de départ : quand tu y reviens, ta phrase semble finie. Tais-toi ensuite jusqu’au « 1 » suivant.', M('5.4/1 8.4/4 5.3/1', [0])],
        ],
        suite: 'La mesure 1 pose la question. La mesure 2 est vide : elle est à toi. Rien ne vient ? Rejoue la question.',
        gauche: CASES_5_8,
        basse: cases('5.4/8 8.4 5.3/4 r/2 | r/1 | 5.4/8 8.4 5.3/4 7.3 r | r/1 | 7.3/8 5.3 8.4/4 5.4 r | r/1 | 5.2/4 7.3/8 5.3 8.4/4 r | r/1'),
        accords: 'Am Am Am Am Am Am C Am', batterie: 'pop',
      },
    },
    morceau: 'Un riff est un petit motif qui se répète. Celui-ci prend trois notes de ta gamme, La, Do, Ré, puis un silence. En Ré, la même forme passe sur la corde d’à côté.',
    versions: ['section-a'],
  },
  'S05-J3': {
    aujourdhui: 'Tes doigts connaissent la gamme dans l’ordre. Aujourd’hui, tu la joues par petits groupes, puis tu réponds plus haut sur le manche.',
    rappels: { 's05-j3-r03b': ['S03-J1', 's03-j1-b'] },
    exercices: {
      's05-j3-b': {
        nom: 'Par groupes de trois notes',
        description: 'Trois notes qui montent, puis tu repars une note plus haut. Ton pied, lui, reste sur les temps.',
        critere: 'Ton pied reste régulier, même quand un groupe commence sur un « et ».',
        gestes: [
          ['Premier groupe : La, Do, Ré', 'Il commence sur « 1 » : index, petit doigt, index.', M(GAMME_LA, [0, 1, 2])],
          ['Deuxième groupe : Do, Ré, Mi', 'Tu repars une note plus haut. Ce groupe commence sur un « et » : c’est ce qui rend l’exercice difficile.', M(GAMME_LA, [1, 2, 3])],
          ['Troisième groupe : Ré, Mi, Sol', 'Encore une note plus haut. Il commence sur « 4 » et finit dans la mesure suivante.', M(GAMME_LA, [2, 3, 4])],
        ],
        suite: 'Ne compte pas les groupes : dis seulement « 1 et 2 et 3 et 4 et », lentement.',
        gauche: CASES_5_8,
        basse: cases(deuxFois('5.4/8 8.4 5.3 8.4 5.3 7.3 5.3 7.3 | 5.2/8 7.3 5.2 7.2 5.2 7.2 5.1 7.1 | 7.2/8 5.2 7.3 5.2 7.3 5.3 7.3 5.3 | 8.4/8 5.3 8.4 5.4 5.4/2')),
        accords: 'Am C Am Am Am C Am Am', batterie: 'calme',
      },
      's05-j3-c': {
        nom: 'Répondre plus haut', libre: true,
        description: 'D’autres questions. Cette fois, réponds avec trois notes plus aiguës : Mi, Sol et La.',
        critere: 'Chaque réponse finit sur La et contient un silence.',
        gestes: [
          ['Une autre réserve : Mi, Sol, La', 'Annulaire case 7, index case 5, annulaire case 7. La main n’a pas bougé.', M('7.3/3 5.2/1 7.2/3', [0, 1, 2])],
          ['Un exemple de réponse', 'Sol, Mi, La, puis silence. Écoute, imite, puis change l’ordre.', M('7.3/3 5.2/1 7.2/3', [1, 0, 2])],
          ['Laisse passer le « 1 »', 'Compte « 1 » dans ta tête et entre sur « 2 ». Une réponse n’est pas obligée de commencer tout de suite.', M('7.3/3 5.2/1 7.2/3', [1])],
        ],
        suite: 'La question reste en bas, sur la corde de Mi. Réponds plus haut : on entend deux voix qui se parlent.',
        gauche: CASES_5_8,
        basse: cases('5.4/4 5.4/8 8.4 5.4/4 r | r/1 | 7.3/4 7.3/8 5.3 8.4/4 r | r/1 | 7.2/8 5.2 7.3/4 5.3 r | r/1 | 8.4/8 5.3 8.4/4 5.4 r | r/1'),
        accords: 'Am Am Am Am Am Am Am Am', batterie: 'pop',
      },
    },
    morceau: 'Le refrain, version complète : la fondamentale, puis la quinte. C’est ta forme de la semaine 4, sans l’octave.',
    versions: ['section-b'],
  },
  'S05-J4': {
    aujourdhui: 'Tu lis les cinq notes de ta gamme sur la portée, puis tu la joues en partant du haut. Ensuite, ton oreille travaille.',
    exercices: {
      's05-j4-lecture': {
        description: 'Nouveau : la tablature est cachée. Lis la portée, joue, puis touche l’œil pour vérifier. Ici, tu joues près de la tête du manche, avec des cordes à vide.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['La et Do, tu les connais', 'La est entre les lignes 1 et 2 : corde à vide. Do est entre les lignes 2 et 3 : case 3, corde de La.', P(GAMME_LUE, [0, 1])],
          ['Ré et Sol, deux cordes à vide', 'Ré est sur la ligne du milieu. Sol est entre les lignes 4 et 5.', P(GAMME_LUE, [2, 4])],
          ['Mi, la nouvelle', 'Mi est entre les lignes 3 et 4, juste au-dessus de Ré. Joue-le case 2, corde de Ré.', P(GAMME_LUE, [3])],
        ],
        suite: 'Ces deux mesures contiennent tes cinq notes. Cache les noms avec ta main, lis, puis vérifie.',
        noms: 'seuls', portee: true,
        basse: read('A1/4 C2 D2 E2 | G2 E2 D2 C2 | A1/8 A1 C2 C2 D2/4 E2 | D2/8 D2 C2 C2 A1/2 | G2/4 E2 D2/2 | C2/8 C2 D2 D2 E2/4 C2 | D2 C2 A1 C2 | A1/1'),
        accords: 'Am C Am Dm C C Dm Am', batterie: 'calme',
      },
      's05-j4-a': {
        nom: 'La gamme en partant du haut',
        description: 'Commence par le La aigu : descends d’abord, puis remonte. L’ordre change, la main reste à la même place.',
        critere: 'Tu dis le nom de chaque note, sans hésiter en changeant de corde.',
        gestes: [
          ['Pars du La aigu', 'Annulaire case 7, corde de Ré. Puis Sol, index case 5.', M(GAMME_LA, [5, 4])],
          ['Descends d’une corde', 'Même geste sur la corde de La : annulaire case 7, index case 5.', M(GAMME_LA, [3, 2])],
          ['Attention au petit doigt', 'Sur la corde de Mi, Do est case 8 et non case 7. Prépare le petit doigt pendant que Ré sonne.', M(GAMME_LA, [1, 0])],
        ],
        suite: 'La, Sol, Mi, Ré, Do, La : toute la gamme à l’envers, puis tu commences à remonter.',
        gauche: CASES_5_8, noms: 'avec',
        basse: cases('7.2/4 5.2 7.3 5.3 | 8.4 5.4 8.4 5.3 | 7.3 5.2 7.2 5.2 | 7.3 5.3 8.4 5.4 | 5.4 8.4 5.3 7.3 | 5.2 7.2 5.2 7.3 | 5.3 8.4 5.4 8.4 | 5.4/1'),
        accords: 'Am C Am Am Am C Dm Am', batterie: 'rock',
      },
      's05-j4-c': {
        nom: 'Répondre en imitant', libre: true,
        description: 'Commence ta réponse comme la question, puis change la fin. On entend tout de suite que tu réponds.',
        critere: 'Tes réponses commencent comme la question et finissent autrement.',
        gestes: [
          ['Reprends le début', 'La question commence par Ré, Mi. Ta réponse aussi : index, puis annulaire.', M('5.4/1 5.3/1 7.3/3', [1, 2])],
          ['Change la fin', 'Au lieu de monter à Sol, redescends jusqu’à La. Écoute cet exemple : Ré, Mi, La.', M('5.4/1 5.3/1 7.3/3', [1, 2, 0])],
          ['Garde un silence', 'La question s’arrête avant la fin de la mesure. Ta réponse aussi : elle respire.', M('5.4/1 5.3/1 7.3/3', [0])],
        ],
        suite: 'Écoute bien la mesure 1 : c’est elle que tu imites dans la mesure 2.',
        gauche: CASES_5_8,
        basse: cases('5.3/8 7.3 5.2/4 r/2 | r/1 | 7.2/8 5.2 7.3/4 r/2 | r/1 | 8.4/4 5.3/8 8.4 5.4/4 r | r/1 | 5.4/8 5.4 8.4/4 5.3 r | r/1'),
        accords: 'Dm Am Am Am C Am Am Am', batterie: 'pop',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S05-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « Renard en vue ».',
    rappels: { 's05-j5-r01c': ['S01-J3', 's01-j3-c'] },
    exercices: {
      's05-j5-defi': {
        description: 'Les 4 premières mesures de ton solo, jouées deux fois. Ici, tout est écrit. Demain, une mesure vide t’attendra.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesure 1 : tu montes', 'La, Do, Ré, Mi en croches, puis Sol sur « 3 ». Silence sur « 4 ».', M(GAMME_LA, [0, 1, 2, 3, 4])],
          ['Mesure 2 : tu redescends', 'La aigu, Sol, Mi, Ré en croches, puis Do sur « 3 ». Silence sur « 4 ».', M(GAMME_LA, [5, 4, 3, 2, 1])],
          ['Mesures 3 et 4 : sans silence', 'Elles s’enchaînent. La phrase finit sur La, que tu tiens deux temps.', M(GAMME_LA, [0])],
        ],
        suite: 'Une phrase monte, l’autre redescend. Profite de chaque silence pour respirer.',
        gauche: CASES_5_8,
        basse: cases(deuxFois(SOLO)),
        accords: 'Am Am Am C Am Am Am C', batterie: 'pop',
      },
    },
    morceau: 'Joue ces quatre versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...SEVEN_NATION_ARMY, accroche: 'S’il te reste 5 minutes : reprends le riff, et invente quelque chose après.',
      etapes: ['Rejoue le riff lentement, sans la chanson : Mi, Mi, Sol, Mi, Ré, Do, Si.', 'Déplace ta gamme : pour partir de Mi, pose l’index case 7 sur la corde de La.', 'Joue le riff une fois, puis réponds avec deux ou trois notes de ta gamme.'],
    },
  },
  'S05-J6': {
    aujourdhui: 'C’est le jour du défi : ton premier solo. Sept mesures sont écrites, une seule est à toi.',
    rappels: { 's05-j6-r04defi': ['S04-J6', 's04-j6-defi'] },
    exercices: {
      's05-j6-defi': {
        libre: true,
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, et invente la mesure 6.',
        critere: 'Ta réponse contient un silence, et tu repars à l’heure sur la mesure 7.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : une phrase monte, l’autre redescend. Rejoue-la une fois.', M(GAMME_LA, [0, 1, 2, 3, 4])],
          ['Mesure 5 : huit croches', 'Tu montes jusqu’au La aigu, puis tu redescends sur Mi. C’est l’élan avant ta mesure.', M(GAMME_LA, [0, 1, 2, 3, 4, 5])],
          ['Mesure 6 : à toi', 'Choisis ta première note à l’avance. Trois notes et un silence suffisent, par exemple Ré, Do, La.', M('5.4/1 8.4/4 5.3/1', [2, 1, 0])],
        ],
        suite: 'Voici la fin : quatre noires, quatre croches, puis un La tenu deux temps.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: CASES_5_8,
        basse: cases(`${SOLO} | 5.4/8 8.4 5.3 7.3 5.2 7.2 5.2 7.3 | r/1 | 7.2/4 5.2 7.3 5.3 | 8.4/8 5.3 8.4 5.4 5.4/2`),
        accords: 'Am Am Am C Am Am Am Am', batterie: 'pop',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le riff revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 6 : la gamme majeure, une forme qui voyage ─────────────
  'S06-J1': {
    aujourdhui: 'Tu apprends la gamme la plus connue de toutes : « do, ré, mi, fa, sol… ». Ici, elle part de Sol, et ta main ne bouge pas.',
    comprendre: {
      texte: 'Tu connais déjà cette gamme à l’oreille : c’est « do, ré, mi, fa, sol, la, si, do ». On peut la commencer sur n’importe quelle note, si on garde les mêmes écarts. En partant de Sol, il faut Fa# et non Fa.',
      nom: 'La gamme majeure', retenir: 'Ton, ton, demi-ton, ton, ton, ton, demi-ton. Un ton : deux cases. Un demi-ton : une case.',
      degres: '1 2 3 4 5 6 7 8', doigts: [2, 4, 1, 2, 4, 1, 3, 4],
      formes: [{ titre: 'En Sol, case 3', racine: 'G' }, { titre: 'En La, case 5', racine: 'A5' }],
    },
    rappels: { 's06-j1-r05c': ['S05-J2', 's05-j2-c'] },
    exercices: {
      's06-j1-a': {
        nom: 'Sol majeur en noires',
        description: 'Une note par temps, de Sol à Sol, puis retour. Un doigt par case : la main ne bouge pas.',
        critere: 'Tu dis le nom de chaque note, et ta main reste en place.',
        gestes: [
          ['Commence avec le majeur', 'Sol, majeur case 3. Puis La, petit doigt case 5. L’index attend au-dessus de la case 2.', M(SOL_MAJEUR, [0, 1])],
          ['Trois notes sur la corde de La', 'Si case 2, Do case 3, Ré case 5 : index, majeur, petit doigt.', M(SOL_MAJEUR, [2, 3, 4])],
          ['Trois notes sur la corde de Ré', 'Mi case 2, Fa# case 4, Sol case 5 : index, annulaire, petit doigt.', M(SOL_MAJEUR, [5, 6, 7])],
        ],
        suite: 'Un doigt par case, de la 2 à la 5. Dis le nom des notes en montant.',
        gauche: EN_SOL, noms: 'avec',
        basse: cases(deuxFois('3.4/4 5.4 2.3 3.3 | 5.3 2.2 4.2 5.2 | 5.2 4.2 2.2 5.3 | 3.3 2.3 5.4 3.4')),
        accords: 'G D G C G D G C', batterie: 'rock',
      },
      's06-j1-b': {
        nom: 'Sol majeur en croches',
        description: 'La même gamme, deux notes par temps. Monte, redescends, puis avance à petits pas.',
        critere: 'Index et majeur alternent encore quand tu changes de corde.',
        gestes: [
          ['Une mesure pour monter', 'Huit croches, huit notes : de Sol à Sol aigu, sans t’arrêter.', M(SOL_MAJEUR, [0, 1, 2, 3, 4, 5, 6, 7])],
          ['Redescends par le même chemin', 'Sur la corde de Ré : petit doigt, annulaire, index. Puis tu passes à la corde de La.', M(SOL_MAJEUR, [7, 6, 5])],
          ['Mesure 3 : des petits pas', 'Sol, La, Si, puis retour à Sol. Ensuite La, Si, Do, puis retour à La.', M(SOL_MAJEUR, [0, 1, 2, 3])],
        ],
        suite: 'La mesure 1 monte, la mesure 2 redescend. Le petit doigt joue deux fois le Sol aigu : à la fin, puis au début.',
        gauche: EN_SOL,
        basse: cases(deuxFois('3.4/8 5.4 2.3 3.3 5.3 2.2 4.2 5.2 | 5.2/8 4.2 2.2 5.3 3.3 2.3 5.4 3.4 | 3.4/8 5.4 2.3 3.4 5.4 2.3 3.3 5.4 | 2.3/8 3.3 5.3 2.3 3.4/2')),
        accords: 'G Em C G G Em C G', batterie: 'calme',
      },
    },
    morceau: 'Ton nouveau morceau. Le groupe joue 2 mesures sans toi, puis tu entres : deux notes longues par mesure au couplet, quatre au pont.',
    versions: ['simple'],
    chanson: BROWN_EYED_GIRL,
  },
  'S06-J2': {
    aujourdhui: 'Tu sautes une note sur deux : la gamme se met à chanter. D’abord lentement, puis deux fois plus serré.',
    rappels: { 's06-j2-r05a': ['S05-J1', 's05-j1-a'] },
    exercices: {
      's06-j2-a': {
        nom: 'Sauter une note, en noires',
        description: 'Sol, Si, puis La, Do… Tu montes par paires, tu tiens le Sol aigu, puis tu redescends par paires.',
        critere: 'Ta main reste en place : seuls les doigts sautent.',
        gestes: [
          ['Saute une note', 'Sol, puis Si : tu passes par-dessus La. Cet écart s’appelle une tierce.', M(SOL_MAJEUR, [0, 2])],
          ['Recommence une note plus haut', 'La, petit doigt case 5. Puis Do, majeur case 3, sur la corde d’à côté.', M(SOL_MAJEUR, [1, 3])],
          ['Prépare le doigt suivant', 'Si, puis Ré : index, petit doigt. Pendant que Si sonne, le petit doigt attend déjà case 5.', M(SOL_MAJEUR, [2, 4])],
        ],
        suite: 'Sol–Si, La–Do, puis Si–Ré, Do–Mi. Chaque paire commence une note plus haut.',
        gauche: EN_SOL, noms: 'avec',
        basse: cases('3.4/4 2.3 5.4 3.3 | 2.3 5.3 3.3 2.2 | 5.3 4.2 2.2 5.2 | 5.2/1 | 5.2/4 2.2 4.2 5.3 | 2.2 3.3 5.3 2.3 | 3.3 5.4 2.3 3.4 | 3.4/1'),
        accords: 'G Em D G Em C Am G', batterie: 'rock',
      },
      's06-j2-c': {
        nom: 'La gamme en tierces',
        description: 'Les mêmes paires, en croches. Chante-les en jouant, même tout doucement : tes doigts suivront ta voix.',
        critere: 'Tu chantes les notes en même temps que tu les joues.',
        gestes: [
          ['Une paire par temps', 'Sol et Si tiennent maintenant dans un seul temps : « 1 et ».', M(SOL_MAJEUR, [0, 2])],
          ['Mesure 2 : pose-toi sur Sol', 'Ré, Fa#, Mi, Sol, puis encore Sol, que tu tiens deux temps.', M(SOL_MAJEUR, [4, 6, 5, 7])],
          ['Mesure 3 : redescends par paires', 'Sol, Mi, puis Fa#, Ré. Chante-les avant de les jouer.', M(SOL_MAJEUR, [7, 5, 6, 4])],
        ],
        suite: 'La mesure 1 monte par paires. La mesure 2 finit sur une note longue : profites-en pour respirer.',
        gauche: EN_SOL,
        basse: cases(deuxFois('3.4/8 2.3 5.4 3.3 2.3 5.3 3.3 2.2 | 5.3/8 4.2 2.2 5.2 5.2/2 | 5.2/8 2.2 4.2 5.3 2.2 3.3 5.3 2.3 | 3.3/8 5.4 2.3 3.4 3.4/2')),
        accords: 'G D Em C G D Em C', batterie: 'calme',
      },
    },
    morceau: 'Le couplet, version complète. La ligne marche dans ta gamme : Sol, Sol, La, Si, puis Do, Do, Ré, Mi. Mêmes doigts à chaque fois : majeur, petit doigt, index.',
    versions: ['section-a'],
  },
  'S06-J3': {
    aujourdhui: 'La forme ne change pas, seule la note de départ change : Sol, puis La, puis Do. Tu joues trois gammes en n’en connaissant qu’une.',
    rappels: { 's06-j3-r04b': ['S04-J1', 's04-j1-b'] },
    exercices: {
      's06-j3-b': {
        nom: 'La même forme en Sol, en La, en Do',
        description: 'Deux mesures par note de départ, puis retour en Sol. Tes doigts refont toujours la même chose.',
        critere: 'Les trois gammes se jouent avec les mêmes doigts, sans trou entre elles.',
        gestes: [
          ['Départ de Sol', 'Majeur case 3, index case 2. C’est la note du majeur qui donne son nom à la gamme.', M(SOL_MAJEUR, [0, 2])],
          ['Départ de La, deux cases plus loin', 'Toute la main glisse, le pouce aussi. Majeur case 5, index case 4.', M(LA_MAJEUR, [0, 2])],
          ['Départ de Do, encore trois cases', 'Majeur case 8, index case 7. Les cases sont plus étroites ici : la main se referme un peu.', M(DO_MAJEUR, [0, 2])],
        ],
        suite: 'La mesure 2 redescend en Sol. La mesure 3 repart de La : regarde la case 5 avant de bouger.',
        voir: [2, 3], pourquoi: 'C’est là que ta main se déplace, de la case 3 à la case 5.',
        gauche: [EN_SOL, EN_SOL, EN_LA, EN_LA, EN_DO, EN_DO, EN_SOL, EN_SOL],
        basse: cases('3.4/8 5.4 2.3 3.3 5.3 2.2 4.2 5.2 | 5.2/8 4.2 2.2 5.3 3.3 2.3 5.4 3.4 | 5.4/8 7.4 4.3 5.3 7.3 4.2 6.2 7.2 | 7.2/8 6.2 4.2 7.3 5.3 4.3 7.4 5.4 | 8.4/8 10.4 7.3 8.3 10.3 7.2 9.2 10.2 | 10.2/8 9.2 7.2 10.3 8.3 7.3 10.4 8.4 | 3.4/8 5.4 2.3 3.3 5.3 2.2 4.2 5.2 | 5.2/8 4.2 2.2 5.3 3.3 2.3 5.4 3.4'),
        accords: 'G G A A C C G G', batterie: 'calme',
      },
      's06-j3-c': {
        nom: 'Petite mélodie en Sol',
        description: 'Avec les notes de la gamme, on écrit des mélodies. En voici une : chante-la avant de la jouer.',
        critere: 'Tu chantes les notes en même temps que tu les joues.',
        gestes: [
          ['Trois notes qui descendent', 'Si, La, Sol. Écoute-les, chante-les, puis joue-les.', M(SOL_MAJEUR, [2, 1, 0])],
          ['Le même dessin, plus haut', 'Ré, Do, Si. Petit doigt, majeur, index : tout se passe sur la corde de La.', M(SOL_MAJEUR, [4, 3, 2])],
          ['La fin rentre à la maison', 'Sol aigu, Fa#, Mi, Ré, puis le Sol grave, que tu tiens deux temps.', M(SOL_MAJEUR, [7, 6, 5, 4, 0])],
        ],
        suite: 'Deux croches, une noire : « 1 et 2, 3 et 4 ». Pense à la mélodie plus qu’à tes doigts.',
        gauche: EN_SOL,
        basse: cases(deuxFois('2.3/8 5.4 3.4/4 5.3/8 3.3 2.3/4 | 2.2/8 5.3 3.3/4 5.3/8 3.3 2.3/4 | 3.3/8 2.3 5.4/4 4.2/8 2.2 5.3/4 | 5.2/8 4.2 2.2 5.3 3.4/2')),
        accords: 'G C D7 G G C D7 G', batterie: 'pop',
      },
    },
    morceau: 'Le pont, version complète. C’est l’idée du jour : le même début de gamme, en partant de Do, puis de Ré, puis de Sol.',
    versions: ['section-b'],
  },
  'S06-J4': {
    aujourdhui: 'Tu lis une nouvelle note, Fa#. Puis tu inventes avec ta gamme, et ton oreille apprend à reconnaître la fin d’une phrase.',
    exercices: {
      's06-j4-lecture': {
        description: 'La tablature est cachée. Lis la portée, joue, puis touche l’œil pour vérifier. Tu joues en bas du manche, avec des cordes à vide.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Sept notes que tu connais déjà', 'Sol, La, Si, Do, Ré, Mi, puis Sol aigu. Dis leur nom avant de regarder dessous.', P(SOL_LUE, [0, 1, 2, 3, 4, 5, 7])],
          ['Fa#, la nouvelle', 'Elle est sur la ligne 4, entre Mi et Sol. Joue-la case 4, corde de Ré.', P(SOL_LUE, [6])],
          ['Le signe devant : le dièse', 'Il veut dire « une case plus loin » : Fa est case 3, Fa# est case 4. Écoute Mi, Fa#, Sol.', P(SOL_LUE, [5, 6, 7])],
        ],
        suite: 'Cherche d’abord le dièse. Cache les noms avec ta main, lis, puis vérifie.',
        voir: [6, 7], pourquoi: 'Fa#, la nouvelle note, est dans la mesure 6.', noms: 'seuls', portee: true,
        basse: read('G1/4 B1 A1 C2 | B1 D2 C2/2 | E2/4 F#2 G2 D2 | C2 A1 G1/2 | B1/8 B1 C2 C2 D2/4 B1 | E2 G2 F#2 D2 | C2 B1 A1/2 | G1/1'),
        accords: 'G G Em Am G C D7 G', batterie: 'calme',
      },
      's06-j4-a': {
        nom: 'Par groupes de quatre notes',
        description: 'Quatre notes par mesure. Tu pars d’un peu plus haut à chaque fois, jusqu’au Sol aigu, puis tu redescends.',
        critere: 'Tu trouves la première note de chaque mesure sans hésiter.',
        gestes: [
          ['Quatre notes depuis Sol', 'Sol, La, Si, Do : majeur, petit doigt, index, majeur.', M(SOL_MAJEUR, [0, 1, 2, 3])],
          ['Quatre notes depuis La', 'La, Si, Do, Ré. Tu pars avec le petit doigt.', M(SOL_MAJEUR, [1, 2, 3, 4])],
          ['Mesure 4 : tu pars de Ré', 'Ré, Mi, Fa#, Sol. Tu arrives tout en haut.', M(SOL_MAJEUR, [4, 5, 6, 7])],
        ],
        suite: 'Pense seulement à la première note de chaque mesure : les trois suivantes viennent toutes seules.',
        gauche: EN_SOL, noms: 'avec',
        basse: cases('3.4/4 5.4 2.3 3.3 | 5.4 2.3 3.3 5.3 | 2.3 3.3 5.3 2.2 | 5.3 2.2 4.2 5.2 | 5.2 4.2 2.2 5.3 | 2.2 5.3 3.3 2.3 | 3.3 2.3 5.4 3.4 | 3.4/1'),
        accords: 'G Am Em D G C Am G', batterie: 'rock',
      },
      's06-j4-c': {
        nom: 'Inventer en Sol majeur', libre: true,
        description: 'Joue la question, puis invente ta réponse dans la mesure marquée « À toi ». Cette gamme sonne plus claire que celle de la semaine dernière.',
        critere: 'Chaque réponse finit sur Sol et contient un silence.',
        gestes: [
          ['Ta réserve : Sol, La, Si', 'Majeur, petit doigt, index. Trois notes suffisent pour commencer.', M('3.4/2 5.4/4 2.3/1', [0, 1, 2])],
          ['Un exemple de réponse', 'Si, La, Sol, puis silence. Écoute, imite, puis change une note.', M('3.4/2 5.4/4 2.3/1', [2, 1, 0])],
          ['Cette fois, finis sur Sol', 'Compare : si tu t’arrêtes sur La, on attend la suite. Si tu t’arrêtes sur Sol, la phrase est finie.', M('3.4/2 5.4/4 2.3/1', [1, 0])],
        ],
        suite: 'La question monte et reste en l’air. Ta réponse redescend et se pose sur Sol.',
        gauche: EN_SOL,
        basse: cases('3.4/8 5.4 2.3/4 r/2 | r/1 | 5.3/8 3.3 2.3/4 r/2 | r/1 | 2.2/4 5.3/8 3.3 2.3/4 r | r/1 | 2.3/8 3.3 5.3/4 5.4 r | r/1'),
        accords: 'G G G G C G Em G', batterie: 'pop',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S06-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « Soleil sur la mare ».',
    rappels: { 's06-j5-r02c': ['S02-J3', 's02-j3-c'] },
    exercices: {
      's06-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois. Tu montes en Sol, tu te déplaces, puis tu descends en Do.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesures 1 et 2 : monte en Sol', 'Quatre noires, puis quatre croches. Tu tiens le Sol aigu deux temps.', M(SOL_MAJEUR, [0, 1, 2, 3, 4, 5, 6, 7])],
          ['Le grand déplacement', 'Le petit doigt va de la case 5 à la case 10, sur la même corde. Toute la main le suit.', M(DO_MAJEUR, [7])],
          ['Mesures 3 et 4 : descends en Do', 'La même forme, à l’envers : Do, Si, La, Sol, puis Fa, Mi, Ré, Do.', M(DO_MAJEUR, [7, 6, 5, 4, 3, 2, 1, 0])],
        ],
        suite: 'Pendant que tu tiens Sol, regarde déjà la case 10. Déplace la main sur « 4 ».',
        voir: [2, 3], pourquoi: 'C’est là que ta main se déplace. Les mesures 5 à 8 rejouent les quatre premières.',
        gauche: [EN_SOL, EN_SOL, EN_DO, EN_DO],
        basse: cases(deuxFois(VOYAGE)),
        accords: 'G D C F G D C F', batterie: 'calme',
      },
    },
    morceau: 'Joue ces quatre versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...BROWN_EYED_GIRL, accroche: 'S’il te reste 5 minutes : reprends-la, et relie les accords avec ta gamme.',
      etapes: ['Rejoue la suite du couplet avec une note longue par mesure : Sol, Do, Sol, Ré.', 'Pour aller de Sol à Do, joue Sol pendant deux temps, puis La et Si. Tu arrives sur Do.', 'Essaie lentement sans la chanson, puis avec. Trop rapide ? Reviens à une note par mesure.'],
    },
  },
  'S06-J6': {
    aujourdhui: 'C’est le jour du défi : ta gamme voyage en Sol, en Do et en La. Tu connais déjà la première moitié.',
    rappels: { 's06-j6-r05defi': ['S05-J6', 's05-j6-defi'] },
    exercices: {
      's06-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Aucune hésitation quand la main change de case.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : tu montes en Sol, puis tu descends en Do. Rejoue-la une fois.', M(DO_MAJEUR, [7, 6, 5, 4])],
          ['Mesure 5 : reviens en Sol', 'De la case 8 à la case 3. Puis des paires : Sol, Si, La, Do.', M(SOL_MAJEUR, [0, 2, 1, 3])],
          ['Mesure 7 : pars de La', 'Majeur case 5. Huit croches montent jusqu’au La aigu.', M(LA_MAJEUR, [0, 1, 2, 3, 4, 5, 6, 7])],
        ],
        suite: 'Voici la fin : la gamme de La en montant, puis tu rentres sur Sol, tenu deux temps.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.',
        gauche: [EN_SOL, EN_SOL, EN_DO, EN_DO, EN_SOL, EN_SOL, EN_LA, EN_SOL],
        basse: cases(`${VOYAGE} | 3.4/8 2.3 5.4 3.3 2.3 5.3 3.3 2.2 | 5.3/8 4.2 2.2 5.2 5.2/2 | 5.4/8 7.4 4.3 5.3 7.3 4.2 6.2 7.2 | 5.2/8 5.3 2.3 5.4 3.4/2`),
        accords: 'G D C F G D A G', batterie: 'calme',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 7 : le point, le contretemps et les trous ─────────────
  'S07-J1': {
    aujourdhui: 'Cette semaine, tu travailles le rythme : des notes qui tombent à côté du clic, et des silences qui donnent envie de bouger.',
    comprendre: {
      texte: 'Un point après une note la rallonge de moitié. La noire pointée dure donc un temps et demi : « 1 et 2 ». La croche qui la suit tombe sur le « et », juste à côté du clic.',
      motif: '1/4 1 1 1 | 1/4. 1/8 1/4. 1/8', titre: 'Sans le point, puis avec', intro: 'Touche un dessin : écoute combien de temps dure chaque note.', remarque: 'Une note jouée sur un « et » s’appelle un contretemps. Ton pied, lui, reste toujours sur 1, 2, 3, 4.',
    },
    rappels: { 's07-j1-r06c': ['S06-J2', 's06-j2-c'] },
    exercices: {
      's07-j1-a': {
        nom: 'Noire pointée, puis croche',
        description: 'Une note longue, puis une courte à côté du clic. Compte à voix haute « 1 et 2 ET 3 et 4 ET », et joue sur 1, ET, 3, ET.',
        critere: 'Tu dis « et », et ta note tombe sur ce mot, quatre mesures de suite.',
        gestes: [
          ['Le point rallonge la note', 'La noire dure un temps. Avec un point, elle tient pendant « 1 et 2 ». Compte sans la rejouer.', R('1/4. r/8 r/2')],
          ['La croche tombe sur « et »', 'Ton pied descend sur « 2 » : tu ne joues pas. Il remonte sur « et » : tu joues.', R('1/4. 1/8 r/2')],
          ['Et on recommence', 'La même chose sur « 3 et 4 et ». Frappe ce rythme dans tes mains avant de prendre la basse.', R('1/4. 1/8 1/4. 1/8')],
        ],
        suite: 'La mineur, puis Fa. La dernière croche change de note : c’est la quinte. Les mots en gras sont ceux que tu joues.',
        gauche: 'forme', compte: true,
        basse: grid('Am F C G Am F C G', '1/4. 1/8 1/4. 5/8'),
        accords: 'Am F C G Am F C G', batterie: 'syncope',
      },
      's07-j1-b': {
        nom: 'Sur le temps, puis à côté',
        description: 'Une mesure sur les temps, une mesure sur les « et ». Une seule note à la fois : pense seulement au rythme.',
        critere: 'Ton pied reste régulier quand les notes passent sur les « et ».',
        gestes: [
          ['Sur le temps', 'Joue quand ton pied descend, puis coupe aussitôt.', R('1/8 r 1 r 1 r 1 r')],
          ['À côté du temps', 'Maintenant, tais-toi quand le pied descend et joue quand il remonte. Dis « et » en jouant.', R('r/8 1 r 1 r 1 r 1')],
          ['Coupe avec la main droite', 'La corde de Mi est à vide : repose tes doigts dessus pour la faire taire.', D(4, 'micro', 'silence')],
        ],
        suite: 'Tape du pied sur 1, 2, 3, 4 pendant les deux mesures. Il ne change jamais.',
        gauche: 'forme', compte: true,
        basse: grid('Em Em G G A5m A5m Em Em', ['1/8 r 1 r 1 r 1 r', 'r/8 1 r 1 r 1 r 1']),
        accords: 'Em Em G G Am Am Em Em', batterie: 'rock',
      },
    },
    morceau: 'Ton nouveau morceau. Le groupe joue 2 mesures sans toi, puis tu entres : deux notes longues par mesure au couplet, quatre au refrain.',
    versions: ['simple'],
    chanson: DUST,
  },
  'S07-J2': {
    aujourdhui: 'Tu ajoutes des trous dans ta ligne. Compte-les comme des notes : c’est là que naît le groove, ce qui donne envie de bouger.',
    rappels: { 's07-j2-r06a': ['S06-J1', 's06-j1-a'] },
    exercices: {
      's07-j2-a': {
        nom: 'Un trou sur « 3 »',
        description: 'Le rythme d’hier, avec un silence au milieu. Coupe net, attends, puis joue la quinte sur « 4 ».',
        critere: 'Le temps 3 est vraiment muet.',
        gestes: [
          ['Le début, tu le connais', '« 1 et 2 » tenu, puis une croche sur « et ». Comme hier.', R('1/4. 1/8 r/2')],
          ['Laisse « 3 » vide', 'Coupe la croche quand tu dis « 3 », et ne joue rien. Tu repars sur « 4 ».', R('1/4. 1/8 r/4 5')],
          ['Relâche pour couper', 'Desserre le doigt sans quitter la corde. Sur La à vide, pose plutôt les doigts de la main droite.', avecSon(M('1.4/1 3.3/3', [0]), 'court')],
        ],
        suite: 'Après le trou, ta note de « 4 » tombe avec la caisse claire, le tambour sec de la batterie.',
        gauche: 'forme', compte: true,
        basse: grid('Am F C G Am F C G', '1/4. 1/8 r/4 5'),
        accords: 'Am F C G Am F C G', batterie: 'syncope',
      },
      's07-j2-c': {
        nom: 'La ligne à trous',
        description: 'Un seul rythme, répété à chaque mesure. Joue-le jusqu’à ce qu’il te paraisse naturel.',
        critere: 'Toutes les mesures sont identiques, silences compris.',
        gestes: [
          ['Deux notes et un grand trou', 'Joue sur « 1 », puis sur le « et » de 2. Entre les deux, tais-toi.', R('1/8 r r 1 r/2')],
          ['La fin se resserre', '« 3 » est vide. Ensuite, trois croches de suite : « et 4 et ».', R('1/8 r r 1 r 1 5 8')],
          ['Trois notes, une seule forme', 'Sur Sol : index, annulaire, petit doigt. Sur Mi, la corde est à vide et le majeur joue les deux autres.', M('3.4/1 5.3/3 5.2/4', [0, 1, 2])],
        ],
        suite: 'Mi, puis Sol : les notes changent, le rythme reste le même.',
        voir: [2, 3], pourquoi: 'La mesure 1 est pareille à la 2. Les mesures 5 à 8 rejouent les quatre premières.',
        gauche: 'forme', compte: true,
        basse: grid('Em Em G A5m Em Em G A5m', '1/8 r r 1 r 1 5 8'),
        accords: 'Em Em G Am Em Em G Am', batterie: 'syncope',
      },
    },
    morceau: 'Le couplet, version complète : noire pointée, croche, un trou sur « 3 », puis une note sur « 4 ». C’est le rythme que tu viens de travailler.',
    versions: ['section-a'],
  },
  'S07-J3': {
    aujourdhui: 'Au milieu de la mesure, tu passes du clic au « et ». Ton pied, lui, ne change jamais de côté.',
    rappels: { 's07-j3-r05b': ['S05-J1', 's05-j1-b'] },
    exercices: {
      's07-j3-b': {
        nom: 'Changer de côté en route',
        description: 'Deux temps sur le clic, deux temps sur les « et ». À la mesure suivante, c’est l’inverse.',
        critere: 'Ton pied reste sur 1, 2, 3, 4, sans jamais passer sur les « et ».',
        gestes: [
          ['Deux temps sur le clic', '« 1 » et « 2 » : tu joues en même temps que ton pied.', R('1/8 r 1 r r/2')],
          ['Puis deux temps à côté', 'Le « 3 » reste vide : c’est là qu’on se trompe. Tu repars sur le « et ».', R('1/8 r 1 r r 1 r 1')],
          ['Mesure 2 : l’inverse', 'D’abord les « et », puis « 3 » et « 4 » avec le pied.', R('r/8 1 r 1 1 r 1 r')],
        ],
        suite: 'Dis tout le compte à voix haute, et joue seulement les mots en gras.',
        gauche: 'forme', compte: true,
        basse: grid('Em Em G G A5m A5m Em Em', ['1/8 r 1 r r 1 r 1', 'r/8 1 r 1 1 r 1 r']),
        accords: 'Em Em G G Am Am Em Em', batterie: 'rock',
      },
      's07-j3-c': {
        nom: 'Quatre croches, puis un trou',
        description: 'Une ligne plus remplie, avec un silence d’un temps entier. Tu te tais, puis tu repars sur « 4 ».',
        critere: 'Toutes les mesures sont identiques, silences compris.',
        gestes: [
          ['Quatre croches pour commencer', '« 1 et 2 et » : deux fois la fondamentale, puis quinte et octave.', M('3.4/1 5.3/3 5.2/4', [0, 1, 2])],
          ['Tout le temps 3 est vide', 'Coupe quand tu dis « 3 ». Ne te presse pas : attends « 4 » pour repartir.', R('1/8 1 5 8 r r 5 1')],
          ['Deux croches pour repartir', '« 4 et » : quinte, puis fondamentale. Elles te ramènent au « 1 ».', M('3.4/1 5.3/3 5.2/4', [1, 0])],
        ],
        suite: 'Mi, puis Sol : le trou est toujours au même endroit.',
        voir: [2, 3], pourquoi: 'La mesure 1 est pareille à la 2. Les mesures 5 à 8 rejouent les quatre premières.',
        gauche: 'forme', compte: true,
        basse: grid('Em Em G A5m Em Em G A5m', '1/8 1 5 8 r r 5 1'),
        accords: 'Em Em G Am Em Em G Am', batterie: 'syncope',
      },
    },
    morceau: 'Le refrain, version complète : noire pointée et croche, deux fois par mesure, comme au jour 1. Les mesures 4 et 8 finissent par un silence.',
    versions: ['section-b'],
  },
  'S07-J4': {
    aujourdhui: 'Tu lis des points et des silences, tu retournes ton rythme, puis tu en inventes un.',
    exercices: {
      's07-j4-lecture': {
        description: 'La tablature est cachée. Frappe d’abord le rythme dans tes mains, puis joue. Touche l’œil pour vérifier.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Le point, à droite de la note', 'La noire pointée dure un temps et demi. La croche qui la suit tombe sur « et ».', R('1/4. 1/8 1/2')],
          ['Le soupir', 'Ce signe en zigzag est un silence d’un temps. Compte-le comme une note.', R('1/4 r 1/2')],
          ['Le demi-soupir', 'Plus petit, il dure un demi-temps. Joue la croche, puis coupe aussitôt.', R('1/8 r 1 r 1/2')],
        ],
        suite: 'Deux lectures : d’abord le rythme seul, dans tes mains. Ensuite, le nom des notes.',
        voir: [2, 3], pourquoi: 'À elles deux, ces mesures contiennent les trois signes.', noms: 'seuls', portee: true, compte: true,
        basse: read('E1/4. E1/8 G1/4 r | A1/4. A1/8 C2/4 r | D2/8 r C2 r B1/4 A1 | G1/4. G1/8 E1/2 | C2/4. C2/8 B1/4 r | A1/8 r G1 r A1/2 | B1/4. A1/8 G1/4 A1 | E1/4 r E1/2'),
        accords: 'Em Am D G C Am Em Em', batterie: 'calme',
      },
      's07-j4-a': {
        nom: 'Croche, puis noire pointée',
        description: 'Le contraire du jour 1 : la courte d’abord, la longue ensuite. La longue part sur « et ».',
        critere: 'La note longue part exactement sur le « et ».',
        gestes: [
          ['La courte d’abord', 'Une croche sur « 1 », puis une note longue qui part sur « et ».', R('1/8 1/4. r/2')],
          ['Tiens par-dessus le « 2 »', 'Ton pied descend sur « 2 », mais ta note continue de sonner. On appelle cela une syncope.', R('1/8 1/4. r/2')],
          ['Deux fois par mesure', '« 1 ET », puis « 3 ET ». La deuxième note longue est la quinte.', R('1/8 1/4. 1/8 5/4.')],
        ],
        suite: 'Compare avec le jour 1 : les deux mêmes durées, dans l’autre sens.',
        gauche: 'forme', compte: true,
        basse: grid('Am F C G Am F C G', '1/8 1/4. 1/8 5/4.'),
        accords: 'Am F C G Am F C G', batterie: 'rock',
      },
      's07-j4-c': {
        nom: 'Inventer un rythme', libre: true,
        description: 'Joue la question, puis réponds dans la mesure marquée « À toi ». Garde la même note : c’est le rythme que tu inventes.',
        critere: 'Ta réponse contient au moins un silence, et tu retombes sur le « 1 » suivant.',
        gestes: [
          ['Une seule note', 'Mi à vide pour commencer. Tu ne penses qu’au rythme.', D(4, 'micro', 'index')],
          ['Un exemple de réponse', 'Deux croches, un long trou, puis « 4 ». Écoute, frappe dans tes mains, puis joue.', R('1/8 1 r/4 r 1')],
          ['Commence par le silence', 'Autre idée : laisse le « 1 » vide et entre sur le « et ». La surprise fait partie du jeu.', R('r/8 1 1/4 r 1')],
        ],
        suite: 'Deux ou trois notes suffisent si les silences sont nets. Rien ne vient ? Rejoue la question.',
        gauche: 'forme', compte: true,
        basse: grid('Em Em G G A5m A5m Em Em', ['1/4. 1/8 r/4 1', 'r/1', '1/8 r r 1 1/4 r', 'r/1', '1/8 1/4. 1/4 r', 'r/1', '1/4. 1/8 1/4 r', 'r/1']),
        accords: 'Em Em G G Am Am Em Em', batterie: 'syncope',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S07-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « Pas de velours ».',
    rappels: { 's07-j5-r03c': ['S03-J3', 's03-j3-c'] },
    exercices: {
      's07-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois. Ton pied marque tous les temps, même vides.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesure 1 : longue, courte, quinte', 'Noire pointée, croche, puis la quinte sur « 3 ». Le temps 4 est vide.', R('1/4. 1/8 5/4 r')],
          ['Mesure 2 : pars à côté', 'Le « 1 » est vide. Joue sur « et », deux fois, puis la quinte sur « 3 ».', R('r/8 1 r 1 5/4 r')],
          ['Mesures 3 et 4 : Sol, puis La', 'Les deux mêmes rythmes. Index case 3 et annulaire case 5, puis toute la main avance de deux cases.', M('3.4/1 5.3/3', [0, 1])],
        ],
        suite: 'Le piège, ce sont les trous : on accélère sans s’en rendre compte. Dis tout le compte à voix haute.',
        gauche: 'forme', compte: true,
        basse: grid('Em Em G A5m Em Em G A5m', ['1/4. 1/8 5/4 r', 'r/8 1 r 1 5/4 r']),
        accords: 'Em Em G Am Em Em G Am', batterie: 'syncope',
      },
    },
    morceau: 'Joue ces quatre versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...DUST, accroche: 'S’il te reste 5 minutes : reprends-la, et écoute surtout les silences.',
      etapes: ['Rejoue trois Mi sur « 1, 2, 3 ». Coupe chaque note avant la suivante.', 'Lance la chanson et joue ces trois notes chaque fois que tu les entends.', 'Écoute ce qui vient après le trou : Mi, Sol et La. Essaie de les retrouver.'],
    },
  },
  'S07-J6': {
    aujourdhui: 'C’est le jour du défi : une ligne pleine de trous, sans accélérer. Tu connais déjà la première moitié.',
    rappels: { 's07-j6-r06defi': ['S06-J6', 's06-j6-defi'] },
    exercices: {
      's07-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Les silences durent exactement ce qui est écrit.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier, sur Mi, Sol et La. Rejoue-la une fois. La mesure 5 est pareille à la 1.', R('1/4. 1/8 5/4 r')],
          ['Mesure 6 : plus de trou', 'Sur Sol : une longue, la quinte sur « et », puis octave et quinte. C’est la seule mesure sans silence.', R('1/4. 5/8 8/4 5')],
          ['Mesure 7 : repars à côté', 'Sur La, case 5. Le « 1 » est vide : joue sur « et », deux fois, puis la quinte.', R('r/8 1 r 1 5/4 r')],
        ],
        suite: 'Voici la fin : une mesure à côté, puis Mi, un silence, et un long Mi.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: 'forme', compte: true,
        basse: grid('Em Em G A5m Em G A5m Em', ['1/4. 1/8 5/4 r', 'r/8 1 r 1 5/4 r', '1/4. 1/8 5/4 r', 'r/8 1 r 1 5/4 r', '1/4. 1/8 5/4 r', '1/4. 5/8 8/4 5', 'r/8 1 r 1 5/4 r', '1/4 r 1/2']),
        accords: 'Em Em G Am Em G Am Em', batterie: 'syncope',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 8 : le blues en douze mesures ─────────────
  'S08-J1': {
    aujourdhui: 'Tu apprends le blues : douze mesures et trois accords. Beaucoup de musiciens connaissent cette suite, elle permet de jouer ensemble sans rien préparer.',
    comprendre: {
      texte: 'Un blues dure douze mesures, puis il recommence. Il tourne avec trois accords. Juste avant un changement, la basse joue souvent la note d’à côté, un demi-ton plus bas ou plus haut : c’est la note d’approche.',
      nom: 'Le blues en 12 mesures', retenir: 'Quatre Mi, deux La, deux Mi, puis Si, La, Mi, Si.',
      grille: BLUES, remarque: 'Mi est l’accord 1, La le 4 et Si le 5. On les écrit souvent en chiffres romains : I, IV et V.',
    },
    rappels: { 's08-j1-r07c': ['S07-J2', 's07-j2-c'] },
    exercices: {
      's08-j1-a': {
        nom: 'Fondamentale et quinte du blues',
        description: 'Quatre noires par mesure, avec la quinte sur « 3 ». Annonce chaque accord avant qu’il arrive.',
        critere: 'Tu sais toujours à quelle mesure tu en es.',
        gestes: [
          ['Quatre mesures de Mi', 'Mi à vide. Pour ne pas te perdre, remplace le « 1 » par le numéro de la mesure : « 1, 2, 3, 4 », « 2, 2, 3, 4 », « 3, 2, 3, 4 »…', B([0, 1, 2, 3])],
          ['Deux La, puis deux Mi', 'À la mesure 5, passe sur la corde de La à vide. Ce premier changement s’entend bien : c’est ton repère.', B([4, 5, 6, 7])],
          ['Les quatre dernières', 'Si, La, Mi, Si : un accord par mesure. Si se joue avec le majeur, case 2, corde de La.', B([8, 9, 10, 11])],
        ],
        suite: 'La mesure 4 est encore sur Mi. À la mesure 5, tout passe une corde plus haut : même geste.',
        voir: [4, 5], pourquoi: 'C’est le premier changement de la grille.', gauche: UN_PAR_CASE, noms: 'avec',
        basse: grid(BLUES.join(' '), '1/4 1 5 1'),
        accords: BLUES_7, batterie: 'rock',
      },
      's08-j1-b': {
        nom: 'Fondamentale, quinte, approche',
        description: 'Une note par temps. Quand l’accord va changer, la note de « 4 » est l’approche : on entend le changement arriver.',
        critere: 'Avant chaque changement, ta note de « 4 » est l’approche.',
        gestes: [
          ['De Mi vers La', 'Sol#, petit doigt case 4, puis La à vide. L’oreille attend ce La.', M('4.4/4 0.3/0', [0, 1])],
          ['De La vers Mi', 'Fa, index case 1, puis Mi à vide. Cette fois, on arrive par le dessus.', M('1.4/1 0.4/0', [0, 1])],
          ['De Mi vers Si', 'La#, index case 1, puis Si, majeur case 2 : la case juste à côté.', M('1.3/1 2.3/2', [0, 1])],
        ],
        suite: 'Regarde la dernière note de la mesure 4 : Sol# conduit à La.',
        voir: [4, 5], pourquoi: 'C’est là que se trouve la première approche.', gauche: UN_PAR_CASE, noms: 'avec',
        basse: grid(BLUES.join(' '), approches('1/4 5 1', '5')),
        accords: BLUES_7, batterie: 'rock',
      },
    },
    morceau: 'Ton nouveau morceau : trois grilles de blues à la suite. Aujourd’hui, joue seulement les fondamentales, quatre noires par mesure.',
    versions: ['simple'],
    chanson: SWEET_HOME,
  },
  'S08-J2': {
    aujourdhui: 'Tu apprends à penser à l’accord suivant pendant que tu joues, puis tu découvres un motif qui sonne tout de suite blues.',
    rappels: { 's08-j2-r07a': ['S07-J1', 's07-j1-a'] },
    exercices: {
      's08-j2-a': {
        nom: 'Une note longue, puis l’approche',
        description: 'La fondamentale dure deux temps : profite de ce calme pour dire tout haut l’accord qui arrive.',
        critere: 'Tu annonces chaque accord avant de le jouer.',
        gestes: [
          ['Où sont les changements ?', 'Ces mesures sont suivies d’un autre accord : c’est là que tu joues l’approche, sur « 4 ».', B([3, 5, 7, 8, 9, 10, 11])],
          ['Profite de la note longue', 'Mi pendant « 1, 2 », puis Si sur « 3 ». Pendant la longue, dis le nom du prochain accord.', M('0.4/0 2.3/2', [0, 1])],
          ['Mesure 9 : Si, vers La', 'Si, puis sa quinte, petit doigt case 4. Sur « 4 », index case 1 : La est juste à côté.', M('2.3/2 4.2/4 1.3/1', [0, 1, 2])],
        ],
        suite: 'La mesure 8 conduit à Si, la mesure 9 conduit à La.',
        voir: [8, 9], pourquoi: 'À partir d’ici, l’accord change à chaque mesure.', gauche: UN_PAR_CASE, noms: 'avec',
        basse: grid(BLUES.join(' '), approches('1/2 5/4', '5')),
        accords: BLUES_7, batterie: 'rock',
      },
      's08-j2-c': {
        nom: 'Le motif du blues',
        description: 'Quatre notes, deux croches chacune. Le même motif se déplace avec les accords, pendant toute la grille.',
        critere: 'Tu joues une grille entière sans t’arrêter.',
        gestes: [
          ['Fondamentale et quinte', 'Mi à vide, puis Si, majeur case 2.', M('0.4/0 2.3/2 0.2/0 2.2/2', [0, 1])],
          ['La note qui sonne blues', 'Ré à vide : c’est la septième. Puis Mi aigu, majeur case 2, et retour à Ré.', M('0.4/0 2.3/2 0.2/0 2.2/2', [2, 3])],
          ['Sur La, une corde plus loin', 'Les mêmes cases, une corde plus fine. Seul l’accord de Si demande en plus le petit doigt, case 4.', M('0.3/0 2.2/2 0.1/0 2.1/2', [0, 1, 2, 3])],
        ],
        suite: 'Compte « 1 et 2 et 3 et 4 et ». Sur Si, le majeur reste case 2 et le petit doigt case 4.',
        voir: [8, 9], pourquoi: 'Mi, puis Si, le seul accord qui change de doigts.', gauche: UN_PAR_CASE,
        basse: grid(BLUES.join(' '), '1/8 1 5 5 b7 b7 8 b7'),
        accords: BLUES_7, batterie: 'rock',
      },
    },
    morceau: 'La deuxième grille, version complète : c’est le motif que tu viens d’apprendre. Elle tourne en boucle.',
    versions: ['section-b'],
  },
  'S08-J3': {
    aujourdhui: 'Ta basse se met à marcher : une note différente par temps. Puis tu ajoutes un silence au motif d’hier.',
    rappels: { 's08-j3-r06b': ['S06-J1', 's06-j1-b'] },
    exercices: {
      's08-j3-b': {
        nom: 'La basse qui marche',
        description: 'Une note par temps, presque toujours nouvelle. On appelle cela un walking. Commence à la vitesse la plus lente.',
        critere: 'Ton pas reste régulier, et chaque accord arrive sur « 1 ».',
        gestes: [
          ['Quatre pas sur Mi', 'Mi, Sol#, Si, Do#. À vide, petit doigt, majeur, petit doigt.', M('0.4/0 4.4/4 2.3/2 4.3/4', [0, 1, 2, 3])],
          ['Les mêmes cases sur La', 'Une corde plus loin : à vide, case 4, case 2, case 4.', M('0.3/0 4.3/4 2.2/2 4.2/4', [0, 1, 2, 3])],
          ['Sur Si, pose toute la main', 'Majeur case 2, index case 1, petit doigt case 4. Puis l’approche : index case 1, corde de La.', M('2.3/2 1.2/1 4.2/4 1.3/1', [0, 1, 2, 3])],
        ],
        suite: 'Si, puis La. La dernière note de chaque mesure conduit à l’accord suivant.',
        voir: [9, 10], pourquoi: 'C’est le passage le plus chargé : deux accords en deux mesures.', gauche: UN_PAR_CASE, noms: 'avec',
        basse: grid(BLUES.join(' '), [...approches('1/4 3 5', '6').slice(0, 11), '1/4 -b7 -5 >']),
        accords: BLUES_7, batterie: 'rock',
      },
      's08-j3-c': {
        nom: 'Le motif qui respire',
        description: 'Le motif d’hier, avec un trou sur « 3 ». La batterie continue : laisse-la remplir le silence.',
        critere: 'Le temps 3 est vraiment muet, pendant toute la grille.',
        gestes: [
          ['Quatre croches, puis rien', 'Deux fois la fondamentale, deux fois la quinte. Ensuite, tais-toi pendant un temps entier.', R('1/8 1 5 5 r/4 r')],
          ['Relâche sur « 3 »', 'Desserre le majeur sans quitter la corde : la quinte s’arrête net.', M('2.3/2', [0])],
          ['Repars sur « 4 et »', 'Sur Mi : Mi aigu, majeur case 2, puis Ré à vide. Ces deux notes te ramènent au « 1 ».', M('2.2/2 0.2/0', [0, 1])],
        ],
        suite: 'Dis « chut » sur « 3 ». Les mots en gras sont ceux que tu joues.',
        voir: [8, 9], pourquoi: 'Mi, puis Si, le seul accord qui change de doigts.', gauche: UN_PAR_CASE, compte: true,
        basse: grid(BLUES.join(' '), '1/8 1 5 5 r/4 8/8 b7'),
        accords: BLUES_7, batterie: 'rock',
      },
    },
    morceau: 'La première grille, version complète : ta basse marche. Quand l’accord ne change pas, elle repasse par la deuxième note.',
    versions: ['section-a'],
  },
  'S08-J4': {
    aujourdhui: 'Tu lis une marche sur la portée, tu travailles la fin de la grille, puis tu inventes sur le blues.',
    exercices: {
      's08-j4-lecture': {
        description: 'La tablature est cachée. Les notes montent et descendent par petits pas : suis leur direction. Touche l’œil pour vérifier.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Fa# grave, la nouvelle', 'Juste sous la ligne 1, avec un dièse devant. Joue-la case 2, corde de Mi.', P(MARCHE, [1])],
          ['Monter par marches', 'Une ligne, un espace, une ligne : La, Si, Do, Ré, Mi. Regarde d’abord si ça monte ou si ça descend.', P(MARCHE, [3, 4, 5, 6, 7])],
          ['Repère les sauts', 'Quand deux notes sont plus éloignées, tu sautes. Ici : Mi, puis Sol.', P(MARCHE, [0, 2])],
        ],
        suite: 'Tout descend, une marche à la fois. Cache les noms avec ta main, lis, puis vérifie.',
        voir: [3, 4], pourquoi: 'Fa#, la nouvelle note, est à la fin de la mesure 4.', noms: 'seuls', portee: true,
        basse: read('E1/4 G1 A1 B1 | A1 C2 D2 E2 | D2 C2 B1 A1 | B1 A1 G1 F#1 | G1 A1 B1 D2 | E2 D2 B1 G1 | A1 G1 F#1 G1 | E1/1'),
        accords: 'Em Am D Em G C D7 Em', batterie: 'calme',
      },
      's08-j4-a': {
        nom: 'La fin de la grille, puis le retour',
        description: 'Huit mesures : les quatre dernières de la grille, puis les quatre premières. C’est là qu’on se perd le plus souvent.',
        critere: 'Tu retombes sur Mi au bon moment, sans hésiter.',
        gestes: [
          ['Commence par la mesure 9', 'Si, La, Mi, Si. On travaille ces quatre mesures à part, parce que l’accord change à chaque fois.', B([8, 9, 10, 11])],
          ['Quatre approches, un seul doigt', 'Elles se jouent toutes avec l’index case 1, sur la corde de La ou sur la corde de Mi.', M('1.3/1 1.4/1', [0, 1])],
          ['Le dernier Si ramène au début', 'Fa, puis Mi : la grille recommence. Recompte « 1 » à voix haute.', M('1.4/1 0.4/0', [0, 1])],
        ],
        suite: 'Attention : la mesure 1 de cet exercice est la mesure 9 du blues.',
        gauche: UN_PAR_CASE, noms: 'avec',
        basse: grid('B A E B E E E E', ['1/4 1 5 >', '1/4 1 5 >', '1/4 1 5 <', '1/4 1 5 >', '1/4 1 5 1', '1/4 1 5 1', '1/4 1 5 1', '1/4 1 5 <']),
        accords: 'B7 A7 E7 B7 E7 E7 E7 E7', batterie: 'rock',
      },
      's08-j4-c': {
        nom: 'Inventer sur le blues', libre: true,
        description: 'Une mesure écrite, une mesure à toi, pendant toute la grille. Les accords changent, ta réserve de notes reste la même.',
        critere: 'Tu réponds sans perdre la grille : la mesure 5 arrive toujours sur La.',
        gestes: [
          ['Ta réserve : Mi, Sol, La', 'Deux cordes à vide et une seule case. Ces trois notes passent bien sur toute la grille.', M('0.4/0 3.4/3 0.3/0', [0, 1, 2])],
          ['Un exemple de réponse', 'La, Sol, Mi, puis silence. Écoute, imite, puis change une note.', M('0.4/0 3.4/3 0.3/0', [2, 1, 0])],
          ['Une mesure sur deux est à toi', 'Continue à compter les mesures pendant que tu inventes. Le groupe, lui, ne s’arrête pas.', B([1, 3, 5, 7, 9, 11])],
        ],
        suite: 'La question monte, ta réponse peut redescendre. Rien ne vient ? Joue seulement Mi, avec un joli rythme.',
        gauche: UN_PAR_CASE,
        basse: cases('0.4/8 3.4 0.3/4 r/2 | r/1 | 0.4/8 3.4 0.3/4 3.4 r | r/1 | 0.3/8 3.3 2.2/4 r/2 | r/1 | 0.4/4 3.4/8 0.3 3.4/4 r | r/1 | 2.3/8 0.3 3.4/4 r/2 | r/1 | 0.4/4 0.4/8 3.4 0.4/4 r | r/1'),
        accords: BLUES_7, batterie: 'rock',
      },
    },
    morceau: 'Choisis la grille qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S08-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « Blues de la basse-cour ».',
    rappels: { 's08-j5-r04c': ['S04-J3', 's04-j3-c'] },
    exercices: {
      's08-j5-defi': {
        description: 'Les 6 premières mesures du défi, jouées deux fois. Tu y mélanges les trois façons de jouer de la semaine.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Six mesures, deux accords', 'Quatre mesures de Mi, puis deux de La. Annonce « La » à la fin de la mesure 4.', B([0, 1, 2, 3, 4, 5])],
          ['Mesure 2 : la basse marche', 'Mi, Sol#, Si, Do#. Une note par temps.', M('0.4/0 4.4/4 2.3/2 4.3/4', [0, 1, 2, 3])],
          ['Mesure 3 : le motif en croches', 'Mi, Si, Ré, Mi aigu, puis Ré. Deux fois plus de notes, mais ton pied ne change pas.', M('0.4/0 2.3/2 0.2/0 2.2/2', [0, 1, 2, 3])],
        ],
        suite: 'Huit croches, puis quatre noires qui conduisent à La.',
        voir: [3, 4], pourquoi: 'C’est là que ta façon de jouer change le plus.', gauche: UN_PAR_CASE,
        basse: grid('E E E E A A E E E E A A', DEBUT_BLUES),
        accords: 'E7 E7 E7 E7 A7 A7 E7 E7 E7 E7 A7 A7', batterie: 'rock',
      },
    },
    morceau: 'Joue ces quatre versions dans l’ordre. Commence par la plus simple, puis chaque grille en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...SWEET_HOME, accroche: 'S’il te reste 5 minutes : reprends-la, avec un peu plus de notes.',
      etapes: ['Lance la chanson et retrouve la grille avec les fondamentales, une note par temps.', 'Ajoute la quinte sur « 3 », comme au jour 1.', 'Tu te perds ? Reviens à une note par mesure, et attends le passage à La.'],
    },
  },
  'S08-J6': {
    aujourdhui: 'C’est le jour du défi : un blues complet, avec trois façons de jouer. Tu connais déjà la première moitié.',
    rappels: { 's08-j6-r07defi': ['S07-J6', 's07-j6-defi'] },
    exercices: {
      's08-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Tu sais où tu es, du début à la fin de la grille.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier, jusqu’aux deux mesures de La. Rejoue-la une fois.', B([0, 1, 2, 3, 4, 5])],
          ['Mesures 7 et 8 : retour sur Mi', 'Le motif en croches, puis la marche. À la fin, La# conduit à Si.', M('0.4/0 4.4/4 2.3/2 1.3/1', [0, 1, 2, 3])],
          ['Mesures 9 et 10 : Si, puis La', 'Comme au jour 3. Pose toute la main pour Si, puis redescends vers La et vers Mi.', M('2.3/2 1.2/1 4.2/4 1.3/1', [0, 1, 2, 3])],
        ],
        suite: 'Voici la fin : une dernière marche, puis Mi, Si et un long Mi.',
        voir: [11, 12], pourquoi: 'Pour conclure, la mesure 12 reste sur Mi.', gauche: UN_PAR_CASE,
        basse: grid('E E E E A A E E B A E E', [...DEBUT_BLUES, '1/8 1 5 5 b7 b7 8 b7', '1/4 3 5 <', '1/4 3 5 >', '1/4 3 5 >', '1/4 3 5 6', '1/4 5 1/2']),
        accords: 'E7 E7 E7 E7 A7 A7 E7 E7 B7 A7 E7 E7', batterie: 'rock',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Si tu te perds, attends le La de la mesure 5 : il s’entend bien.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 9 : la gamme mineure, puis le bilan du mois ─────────────
  'S09-J1': {
    aujourdhui: 'Tu complètes ta pentatonique avec deux notes, et tu obtiens la gamme mineure. Puis tu la compares à la gamme majeure.',
    comprendre: {
      texte: 'Tu connais la pentatonique mineure. Ajoute-lui Si et Fa : tu obtiens la gamme mineure complète. Elle sonne plus sombre que la gamme majeure, parce que trois notes sont un demi-ton plus bas.',
      nom: 'La gamme mineure naturelle', retenir: 'De majeur à mineur, trois notes baissent d’un demi-ton : la 3e, la 6e et la 7e.',
      degres: '1 2 b3 4 5 b6 b7 8', doigts: [1, 3, 4, 1, 3, 4, 1, 3],
      formes: [{ titre: 'En La, case 5', racine: 'A5' }, { titre: 'En Ré, une corde plus loin', racine: 'D' }],
    },
    rappels: { 's09-j1-r08a': ['S08-J1', 's08-j1-a'] },
    exercices: {
      's09-j1-a': {
        nom: 'La mineur en noires, puis Ré mineur',
        description: 'Quatre mesures en La, quatre en Ré. En Ré, tes doigts refont la même chose, une corde plus loin.',
        critere: 'Dans chaque gamme, ta main ne se déplace pas.',
        gestes: [
          ['Trois notes sur la corde de Mi', 'La, Si, Do : index, annulaire, petit doigt. Cases 5, 7 et 8.', M(LA_MINEUR, [0, 1, 2])],
          ['Les mêmes doigts sur la corde de La', 'Ré, Mi, Fa : encore les cases 5, 7 et 8. Puis Sol et La, sur la corde de Ré.', M(LA_MINEUR, [3, 4, 5, 6, 7])],
          ['Toute la forme en Ré', 'À la mesure 5, pars de Ré, case 5, corde de La. Rien d’autre ne change.', M(RE_MINEUR, [0, 1, 2, 3])],
        ],
        suite: 'Tu montes d’un La à l’autre. Dis le nom de chaque note.',
        gauche: CASES_5_8, noms: 'avec',
        basse: cases('5.4/4 7.4 8.4 5.3 | 7.3 8.3 5.2 7.2 | 7.2 5.2 8.3 7.3 | 5.3 8.4 7.4 5.4 | 5.3 7.3 8.3 5.2 | 7.2 8.2b 5.1 7.1 | 7.1 5.1 8.2b 7.2 | 5.2 8.3 7.3 5.3'),
        accords: 'Am C Am G Dm F Dm Gm', batterie: 'calme',
      },
      's09-j1-b': {
        nom: 'Majeur, puis mineur',
        description: 'Deux mesures claires, deux mesures sombres. La note de départ est la même : seules trois notes changent.',
        critere: 'Tu dis « majeur » ou « mineur » juste avant chaque changement.',
        gestes: [
          ['En majeur : Do#, Fa#, Sol#', 'Ce sont ces trois notes qui donnent la couleur claire.', M(LA_MAJEUR, [2, 5, 6])],
          ['En mineur : Do, Fa, Sol', 'Les trois mêmes, un demi-ton plus bas. La gamme devient plus sombre.', M(LA_MINEUR, [2, 5, 6])],
          ['Un seul La, deux doigts', 'Gamme majeure : doigt 2, case 5. Gamme mineure : doigt 1, même case. Ta main se décale donc d’une case.', M('5.4/1', [0])],
        ],
        suite: 'La majeure redescend, puis la mineure monte. Décale ta main entre les deux.',
        voir: [2, 3], pourquoi: 'C’est là que la couleur change.',
        gauche: [EN_LA, EN_LA, CASES_5_8, CASES_5_8],
        basse: cases(deuxFois('5.4/8 7.4 4.3 5.3 7.3 4.2 6.2 7.2 | 7.2/8 6.2 4.2 7.3 5.3 4.3 7.4 5.4 | 5.4/8 7.4 8.4 5.3 7.3 8.3 5.2 7.2 | 7.2/8 5.2 8.3 7.3 5.3 8.4 7.4 5.4')),
        accords: 'A A Am Am A A Am Am', batterie: 'calme',
      },
    },
    morceau: 'Ton nouveau morceau, une ballade. Le groupe joue 2 mesures sans toi, puis tu entres. Au pont, tout se calme : une seule note par mesure.',
    versions: ['simple'],
    chanson: SUNSHINE,
  },
  'S09-J2': {
    aujourdhui: 'Tu passes de cinq notes à sept, puis tu retrouves le blues de la semaine dernière, avec deux silences par mesure.',
    rappels: { 's09-j2-r03b': ['S03-J1', 's03-j1-b'] },
    exercices: {
      's09-j2-a': {
        nom: 'De la pentatonique à la gamme mineure',
        description: 'Une mesure avec les notes que tu connais, une mesure avec la nouvelle. Écoute ce que Si et Fa ajoutent.',
        critere: 'Tu entends les deux notes nouvelles, et ta main reste en place.',
        gestes: [
          ['Cinq notes que tu connais', 'La, Do, Ré, Mi, Sol : la pentatonique de la semaine 5.', M(LA_MINEUR, [0, 2, 3, 4, 6])],
          ['Ajoute Si', 'Annulaire case 7, entre La et Do.', M(LA_MINEUR, [0, 1, 2])],
          ['Ajoute Fa', 'Petit doigt case 8, entre Mi et Sol. C’est la note la plus sombre de la gamme.', M(LA_MINEUR, [4, 5, 6])],
        ],
        suite: 'La mesure 1 saute Si, la mesure 2 le joue. Entends-tu la différence ?',
        gauche: CASES_5_8, noms: 'avec',
        basse: cases('5.4/4 8.4 5.3 7.3 | 5.4 7.4 8.4 5.3 | 7.3 5.2 7.2 5.2 | 7.3 8.3 5.2 7.2 | 7.2 5.2 7.3 5.3 | 7.2 5.2 8.3 7.3 | 5.3 8.4 7.4 5.4 | 5.4/1'),
        accords: 'Am Am Em C Am F G Am', batterie: 'rock',
      },
      's09-j2-c': {
        nom: 'Blues avec silences',
        description: 'La grille en douze mesures, avec un trou sur « 2 » et un trou sur « 4 ». Compte toujours les mesures.',
        critere: 'Tu joues une grille complète, avec des silences nets.',
        gestes: [
          ['Deux trous par mesure', 'Joue « 1 », tais-toi, joue deux croches sur « 3 et », tais-toi.', R('1/4 r 1/8 5 r/4')],
          ['Trois notes sur Mi', 'Mi à vide, Si case 2, Ré à vide.', M('0.4/0 2.3/2 0.2/0', [0, 1, 2])],
          ['Coupe les cordes à vide', 'Mi et Ré n’ont aucun doigt à relâcher : repose la main droite sur les cordes pour les faire taire.', D(4, 'micro', 'silence')],
        ],
        suite: 'Dis « un, chut, trois et, chut ». Le silence a sa place, comme une note.',
        voir: [8, 9], pourquoi: 'Mi, puis Si, le seul accord qui change de doigts.', gauche: UN_PAR_CASE, compte: true,
        basse: grid(BLUES.join(' '), '1/4 r 5/8 b7 r/4'),
        accords: BLUES_7, batterie: 'rock',
      },
    },
    morceau: 'Le couplet, version complète : ta gamme mineure, une note par temps. Laisse bien sonner Fa, la note sombre.',
    versions: ['section-a'],
  },
  'S09-J3': {
    aujourdhui: 'Même point de départ, deux couleurs : tu entraînes tes doigts et ton oreille. Puis tu révises tous les rythmes du mois.',
    rappels: { 's09-j3-r07b': ['S07-J1', 's07-j1-b'] },
    exercices: {
      's09-j3-b': {
        nom: 'Quatre notes, deux couleurs',
        description: 'Une mesure en majeur, une mesure en mineur, avec seulement quatre notes. Une seule change entre les deux.',
        critere: 'Tu dis « majeur » ou « mineur » juste avant chaque changement.',
        gestes: [
          ['La majeur', 'La, Si, Do#, Mi. Doigts 2, 4, 1, 4.', M('5.4/2 7.4/4 4.3/1 7.3/4', [0, 1, 2, 3])],
          ['La mineur', 'La, Si, Do, Mi. Do# est devenu Do, les trois autres notes restent les mêmes.', M('5.4/1 7.4/3 8.4/4 7.3/3', [0, 1, 2, 3])],
          ['Puis la même chose en Ré', 'Une corde plus loin, avec les mêmes doigts. Cette fois, Fa# devient Fa.', M('5.3/1 7.3/3 8.3/4 7.2/3', [0, 1, 2, 3])],
        ],
        suite: 'Écoute surtout la troisième note : c’est elle qui donne la couleur.',
        gauche: [EN_LA, CASES_5_8],
        basse: cases(deuxFois('5.4/8 7.4 4.3 7.3 4.3 7.4 5.4/4 | 5.4/8 7.4 8.4 7.3 8.4 7.4 5.4/4 | 5.3/8 7.3 4.2 7.2 4.2 7.3 5.3/4 | 5.3/8 7.3 8.3 7.2 8.3 7.3 5.3/4')),
        accords: 'A Am D Dm A Am D Dm', batterie: 'calme',
      },
      's09-j3-c': {
        nom: 'Les rythmes du mois',
        description: 'Quatre rythmes, une mesure chacun, sur une seule note. D’abord sur Sol, puis sur Do.',
        critere: 'La vitesse ne bouge pas d’un rythme à l’autre.',
        gestes: [
          ['Noires, puis croches', 'Quatre notes, puis huit. Ton pied ne change rien.', R('1/8 1 1 1 1 1 1 1')],
          ['Noire pointée, puis croche', 'Tu l’as appris en semaine 7 : « 1 et 2 ET ».', R('1/4. 1/8 1/4. 1/8')],
          ['À côté du temps', 'Trois fois sur « et », puis une note sur « 4 », avec le pied.', R('r/8 1 r 1 r 1 1/4')],
        ],
        suite: 'Prépare le rythme suivant dans ta tête dès le temps 4.',
        voir: [3, 4], pourquoi: 'Les deux rythmes les plus difficiles, l’un après l’autre.', gauche: 'forme', compte: true,
        basse: grid('G G G G C C C C', ['1/4 1 1 1', '1/8 1 1 1 1 1 1 1', '1/4. 1/8 1/4. 1/8', 'r/8 1 r 1 r 1 1/4']),
        accords: 'G G G G C C C C', batterie: 'rock',
      },
    },
    morceau: 'Deux parties aujourd’hui. Le refrain, avec sa noire pointée. Puis le pont, très calme : joue doucement et laisse durer.',
    versions: ['section-b', 'section-c'],
  },
  'S09-J4': {
    aujourdhui: 'Tu lis tout ce que tu as appris ce mois-ci, tu relis une ancienne ligne, puis ton oreille compare majeur et mineur.',
    rappels: { 's09-j4-r05lecture': ['S05-J4', 's05-j4-lecture'] },
    exercices: {
      's09-j4-lecture': {
        description: 'Une révision : tu connais déjà toutes les notes et tous les signes. La tablature est cachée ; touche l’œil pour vérifier.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Une mesure qui saute', 'Sol, Si, Ré, Sol aigu : de ligne en ligne, puis dans le dernier espace.', P([31, 35, 38, 43], [0, 1, 2, 3])],
          ['Les deux Fa#', 'Le grave est juste sous la ligne 1, l’aigu est sur la ligne 4.', P([30, 31, 40, 42], [0, 3])],
          ['Le point et le soupir', 'Frappe ce rythme dans tes mains avant de lire les notes.', R('1/4. 1/8 1/4 r')],
        ],
        suite: 'Regarde toute la mesure avant de jouer : où sont le dièse, le point et le silence ?',
        voir: [2, 3], pourquoi: 'À elles deux, elles contiennent le dièse, le point et le silence.', noms: 'seuls', portee: true, compte: true,
        basse: read('G1/4 B1 D2 G2 | F#2/8 F#2 E2 E2 D2/4 r | C2/4. C2/8 A1/4 A1 | D2/4 F#1 G1/2 | G1/8 A1 B1/4 D2/8 C2 B1/4 | E2/4. D2/8 C2/4 r | A1/4 B1/8 C2 D2/4 F#1 | G1/1'),
        accords: 'G D C D G C D7 G', batterie: 'calme',
      },
      's09-j4-a': {
        nom: 'Par groupes de quatre, en La et en Ré',
        description: 'Quatre notes par mesure. Tu montes, tu redescends, puis tu recommences en Ré.',
        critere: 'Tu trouves la première note de chaque mesure sans hésiter.',
        gestes: [
          ['Quatre notes depuis La', 'La, Si, Do, Ré : index, annulaire, petit doigt, index.', M(LA_MINEUR, [0, 1, 2, 3])],
          ['Quatre notes depuis Si', 'Si, Do, Ré, Mi. Cette fois, tu pars avec l’annulaire.', M(LA_MINEUR, [1, 2, 3, 4])],
          ['La même chose en Ré', 'Mesure 5 : la forme passe sur la corde d’à côté. Ré, Mi, Fa, Sol.', M(RE_MINEUR, [0, 1, 2, 3])],
        ],
        suite: 'Pense à la première note de chaque mesure : les trois autres suivent.',
        gauche: CASES_5_8, noms: 'avec',
        basse: cases('5.4/4 7.4 8.4 5.3 | 7.4 8.4 5.3 7.3 | 7.2 5.2 8.3 7.3 | 5.3 8.4 7.4 5.4 | 5.3 7.3 8.3 5.2 | 7.3 8.3 5.2 7.2 | 7.1 5.1 8.2b 7.2 | 5.2 8.3 7.3 5.3'),
        accords: 'Am G F G Dm C Dm Gm', batterie: 'rock',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-c', 'entier'],
  },
  'S09-J5': {
    aujourdhui: 'Tu prépares le début du dernier défi du mois. Ensuite, tu passes presque toute la séance à jouer « Plumes au vent ».',
    rappels: { 's09-j5-r05c': ['S05-J3', 's05-j3-c'] },
    exercices: {
      's09-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois : une mélodie en La mineur, puis en Ré mineur.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesure 1 : tu montes', 'La, Si, Do, Ré en croches, puis Mi sur « 3 ». Silence sur « 4 ».', M(LA_MINEUR, [0, 1, 2, 3, 4])],
          ['Mesure 2 : jusqu’au La aigu', 'Mi, Fa, Sol, La en croches. Rejoue La sur « 3 » et tiens-le deux temps.', M(LA_MINEUR, [4, 5, 6, 7])],
          ['Mesure 3 : tu redescends en Ré', 'Ré aigu, Do, Sib, La : quatre noires. Sib se joue avec le petit doigt, case 8.', M(RE_MINEUR, [7, 6, 5, 4])],
        ],
        suite: 'Deux petites phrases qui montent. Chante-les avant de les jouer.',
        gauche: CASES_5_8,
        basse: cases(deuxFois(MELODIE)),
        accords: 'Am Am Dm Gm Am Am Dm Gm', batterie: 'calme',
      },
    },
    morceau: 'Joue ces cinq versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'section-c', 'entier'],
    chanson: {
      ...SUNSHINE, accroche: 'S’il te reste 5 minutes : reprends-la, et essaie ta gamme par-dessus.',
      etapes: ['Lance la chanson et joue un long La par mesure, comme au jour 1.', 'Entre deux phrases du chanteur, ajoute deux ou trois notes de ta gamme de La mineur.', 'Reviens toujours sur La : c’est là que la phrase se repose.'],
    },
  },
  'S09-J6': {
    aujourdhui: 'La fin du mois 2 ! Tu mesures ton chemin depuis la semaine 4, tu joues ton défi, puis tu donnes ton concert.',
    rappels: { 's09-j6-r04defi': ['S04-J6', 's04-j6-defi'] },
    exercices: {
      's09-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Tu dis « majeur » juste avant la mesure 5, sans t’arrêter.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : tu montes en La, puis tu redescends en Ré. Rejoue-la une fois.', M(LA_MINEUR, [0, 1, 2, 3, 4])],
          ['Mesure 5 : la couleur change', 'Une seule mesure en majeur : La, Si, Do#, Mi. Décale ta main : doigt 2 sur La.', M('5.4/2 7.4/4 4.3/1 7.3/4', [0, 1, 2, 3])],
          ['Mesure 6 : retour en mineur', 'La, Si, Do, Mi. Do# redevient Do, et l’index reprend sa place case 5.', M('5.4/1 7.4/3 8.4/4 7.3/3', [0, 1, 2, 3])],
        ],
        suite: 'Voici la fin : Ré, Fa, La, Sib, puis tu redescends jusqu’à La.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.',
        gauche: [CASES_5_8, CASES_5_8, CASES_5_8, CASES_5_8, EN_LA, CASES_5_8, CASES_5_8, CASES_5_8],
        basse: cases(`${MELODIE} | 5.4/8 7.4 4.3 7.3 4.3 7.4 5.4/4 | 5.4/8 7.4 8.4 7.3 8.4 7.4 5.4/4 | 5.3/4. 8.3/8 7.2/4 8.2b | 7.3/8 5.3 8.4 7.4 5.4/2`),
        accords: 'Am Am Dm Gm A Am Dm Am', batterie: 'calme',
      },
    },
  },
  // ───────────── SEMAINE 10 : jouer doux, jouer fort, et compter à trois ─────────────
  'S10-J1': {
    aujourdhui: 'Tu apprends à choisir ta force : doux, fort, et tout ce qu’il y a entre les deux. Puis tu comptes à trois temps, comme dans une valse.',
    comprendre: {
      texte: 'Jouer plus ou moins fort s’appelle faire des nuances. Elles s’écrivent sous la portée, avec les premières lettres de deux mots italiens : p pour « piano », doux, et f pour « forte », fort.',
      nom: 'Piano, forte, crescendo', retenir: 'p = doux, f = fort. Un crescendo, c’est jouer de plus en plus fort, sans accélérer.',
      nuances: true, remarque: 'Le « m » veut dire « assez » : mp, assez doux ; mf, assez fort. L’endroit compte aussi : près du chevalet, le son est plus clair et plus sec ; près du manche, plus rond.',
    },
    rappels: { 's10-j1-r09a': ['S09-J1', 's09-j1-a'] },
    exercices: {
      's10-j1-a': {
        nom: 'Deux mesures douces, deux mesures fortes',
        description: 'Une seule note, des croches régulières. La seule chose qui change, c’est ta force.',
        critere: 'On entend clairement les deux forces, et la vitesse ne bouge pas.',
        gestes: [
          ['Doux : presque rien', 'Effleure la corde du bout du doigt. Le mouvement est minuscule, mais chaque note reste nette.', N([0])],
          ['Fort : plus de poids', 'Pousse la corde plus franchement, sans la tirer vers le haut. Elle sonne fort sans claquer.', N([3])],
          ['Garde le même pied', 'Le piège : accélérer quand on joue fort. Ton pied ne sait pas que tu as changé de force.', D(4, 'micro', 'index')],
        ],
        suite: 'La mesure 2 est douce, la mesure 3 est forte. Change d’un coup, sur le « 1 ».',
        voir: [2, 3], pourquoi: 'C’est là que la force change.', gauche: 'forme',
        basse: grid('A5m A5m A5m A5m Em Em Em Em', '1/8 1 1 1 1 1 1 1', ['p', 'p', 'f', 'f']),
        accords: 'Am Am Am Am Em Em Em Em', batterie: 'calme',
      },
      's10-j1-b': {
        nom: 'Crescendo à trois temps',
        description: 'Trois noires par mesure au lieu de quatre. Joue un peu plus fort à chaque mesure, pendant quatre mesures, puis recommence doucement.',
        critere: 'Tu entends quatre forces différentes, et tu comptes toujours à trois.',
        gestes: [
          ['Trois temps, pas quatre', 'Compte « 1, 2, 3 », puis recommence. La fondamentale tombe toujours sur « 1 ».', R('1/4 8 5', '3 4')],
          ['Quatre marches', 'Doux, assez doux, assez fort, fort : une marche par mesure.', N([0, 1, 2, 3])],
          ['Commence vraiment doux', 'Si tu pars déjà fort, tu n’auras plus de place pour monter.', N([0])],
        ],
        suite: 'Fondamentale, octave, quinte. La mesure 2 est juste un peu plus forte que la mesure 1.',
        gauche: 'forme', noms: 'avec', mesure: '3 4',
        basse: grid('Em C G D Em C G D', '1/4 8 5', ['p', 'mp', 'mf', 'f']),
        accords: 'Em C G D Em C G D', batterie: 'valse',
      },
    },
    morceau: 'Ton nouveau morceau est une valse : trois temps par mesure. Aujourd’hui, joue une seule note par mesure. Compte « 1, 2, 3 » et laisse-la durer.',
    versions: ['simple'],
    chanson: ZOMBIE,
  },
  'S10-J2': {
    aujourdhui: 'Tu passes du doux au fort de plus en plus vite, puis tu joues un couplet qui murmure et un refrain qui s’ouvre.',
    rappels: { 's10-j2-r04a': ['S04-J1', 's04-j1-a'] },
    exercices: {
      's10-j2-a': {
        nom: 'Une mesure douce, une mesure forte',
        description: 'Hier, tu avais deux mesures pour t’installer. Aujourd’hui, tu changes de force à chaque mesure, et d’accord aussi.',
        critere: 'Chaque changement tombe sur « 1 », et la vitesse ne bouge pas.',
        gestes: [
          ['Doux sur La', 'La à vide, puis la quinte, majeur case 2. Effleure à peine les cordes.', avecSon(M('0.3/0 2.2/2', [0, 1]), 'doux')],
          ['Fort sur Fa', 'Index case 1, puis annulaire case 3. La main droite pousse plus, la main gauche ne serre pas plus.', avecSon(M('1.4/1 3.3/3', [0, 1]), 'fort')],
          ['Deux forces seulement', 'Pas d’entre-deux : p, puis f. Exagère la différence, on ne l’entend jamais autant qu’on croit.', N([0, 3])],
        ],
        suite: 'Pense « fort » dès « 4 », pour être prêt sur le « 1 » suivant.',
        gauche: 'forme', noms: 'avec',
        basse: grid('Am F C G Am F C G', '1/4 1 5 1', ['p', 'f']),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
      's10-j2-c': {
        nom: 'Couplet et refrain',
        description: 'Quatre mesures douces, avec des silences et un son étouffé. Puis quatre mesures fortes, en croches.',
        critere: 'La vitesse ne change pas quand tu passes du doux au fort.',
        gestes: [
          ['Étouffe avec la paume', 'Pose le bord de la main droite sur les cordes, tout près du chevalet. Joue avec le pouce : le son devient court et rond.', { type: 'zone', montre: 2, son: 'court' }],
          ['Le couplet murmure', 'Une note, un silence, une note, un silence. Laisse de la place au groupe.', R('1/4 r 1 r')],
          ['Le refrain s’ouvre', 'Enlève la paume, reviens à l’index et au majeur, et joue huit croches.', R('1/8 1 1 1 1 1 1 1')],
        ],
        suite: 'Pendant le dernier silence de la mesure 4, ta main droite quitte les cordes et se prépare.',
        voir: [4, 5], pourquoi: 'C’est là que le refrain commence.', gauche: 'forme',
        basse: grid('A5m F C G A5m F C G', ['1/4 r 1 r', '1/4 r 1 r', '1/4 r 1 r', '1/4 r 1 r', HUIT, HUIT, HUIT, HUIT], ['p', 'p', 'p', 'p', 'f', 'f', 'f', 'f']),
        accords: 'Am F C G Am F C G', batterie: 'calme',
      },
    },
    morceau: 'Le couplet, version complète : fondamentale, puis deux fois la quinte. Il est doux du début à la fin.',
    versions: ['section-a'],
  },
  'S10-J3': {
    aujourdhui: 'Tu fais le chemin inverse : partir fort et finir doux. C’est plus difficile que de monter, parce qu’on lâche souvent la vitesse en même temps.',
    rappels: { 's10-j3-r08b': ['S08-J1', 's08-j1-b'] },
    exercices: {
      's10-j3-b': {
        nom: 'Decrescendo à trois temps',
        description: 'Trois temps par mesure. Commence fort, puis descends d’une marche à chaque mesure.',
        critere: 'La mesure 4 est vraiment douce, mais chaque note reste nette.',
        gestes: [
          ['Descends l’escalier', 'Fort, assez fort, assez doux, doux. On appelle cela un decrescendo.', N([3, 2, 1, 0])],
          ['Deux fois la fondamentale, puis la quinte', '« 1, 2 », puis « 3 ». La main gauche reste calme : seule la main droite change.', M('3.4/1 5.3/3', [0, 1])],
          ['Doux ne veut pas dire lent', 'Moins de force, mais le même pas. Compte « 1, 2, 3 » à voix haute jusqu’au bout.', R('1/4 1 5', '3 4')],
        ],
        suite: 'Garde assez de force à la mesure 2 pour pouvoir encore descendre deux fois.',
        gauche: 'forme', noms: 'avec', mesure: '3 4',
        basse: grid('G C D G G C D G', '1/4 1 5', ['f', 'mf', 'mp', 'p']),
        accords: 'G C D G G C D G', batterie: 'valse',
      },
      's10-j3-c': {
        nom: 'Couplet plein, refrain troué',
        description: 'Le contraire d’hier : beaucoup de notes très douces, puis peu de notes, mais fortes.',
        critere: 'La vitesse ne change pas quand tu passes du doux au fort.',
        gestes: [
          ['Huit croches très douces', 'Le plus dur : jouer beaucoup de notes sans monter le son. Garde les doigts tout près de la corde.', N([0])],
          ['Puis deux notes fortes', 'Sur « 1 » et sur « 3 ». Coupe net sur « 2 » et sur « 4 ».', R('1/4 r 1 r')],
          ['Relâche pour couper', 'Desserre l’index sans quitter la corde. Plus la note est forte, plus le silence s’entend.', avecSon(M('5.4/1', [0]), 'court')],
        ],
        suite: 'Après la mesure 4, le refrain a moins de notes, et pourtant il sonne plus grand.',
        voir: [4, 5], pourquoi: 'C’est là que le refrain commence.', gauche: 'forme',
        basse: grid('A5m F C G A5m F C G', [HUIT, HUIT, HUIT, HUIT, '1/4 r 1 r', '1/4 r 1 r', '1/4 r 1 r', '1/4 r 1 r'], ['p', 'p', 'p', 'p', 'f', 'f', 'f', 'f']),
        accords: 'Am F C G Am F C G', batterie: 'rock',
      },
    },
    morceau: 'Le refrain, version complète : fondamentale, quinte, octave, une note par temps. Cette fois, joue fort.',
    versions: ['section-b'],
  },
  'S10-J4': {
    aujourdhui: 'Tu lis à trois temps, tu relis une ancienne ligne, puis tu places un accent toutes les quatre mesures.',
    rappels: { 's10-j4-r06lecture': ['S06-J4', 's06-j4-lecture'] },
    exercices: {
      's10-j4-lecture': {
        description: 'La tablature est cachée. Compte « 1, 2, 3 » avant de commencer. Joue la ligne une fois doucement, une fois fort.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Le 3/4 au début', 'Il annonce trois temps par mesure. Trois noires la remplissent.', R('1/4 1 1', '3 4')],
          ['Une blanche et une noire', 'Deux temps, puis un : « 1, 2 », puis « 3 ».', R('1/2 1/4', '3 4')],
          ['La blanche pointée', 'Le point ajoute un temps : elle en dure trois, donc toute la mesure.', R('1/2.', '3 4')],
        ],
        suite: 'Trois petites notes, puis une longue que tu tiens trois temps.',
        voir: [3, 4], pourquoi: 'La mesure 4 contient la blanche pointée.', noms: 'seuls', portee: true, mesure: '3 4',
        basse: read('A1/4 C2 E2 | D2/2 C2/4 | B1 C2 D2 | E2/2. | G2/4 E2 C2 | D2/2 B1/4 | C2 B1 G1 | A1/2.'),
        accords: 'Am Dm G Am C G Am Am', batterie: 'valse',
      },
      's10-j4-a': {
        nom: 'Une mesure forte, trois mesures douces',
        description: 'Des croches sur une seule note. Seule la première mesure est forte : les trois autres la laissent résonner dans la tête.',
        critere: 'Tu redeviens doux tout de suite, dès le « 1 » de la mesure 2.',
        gestes: [
          ['Fort, puis doux d’un coup', 'Tu sautes de la marche du haut à celle du bas, sans passer par le milieu.', N([3, 0])],
          ['Compte les mesures', 'Fort sur la première, doux sur les trois suivantes. Compte-les : « 1, 2, 3, 4 – 2, 2, 3, 4… »', M('5.4/1', [0])],
          ['Rapproche les doigts', 'Pour redevenir doux tout de suite, garde l’index et le majeur presque collés à la corde.', D(4, 'micro', 'majeur')],
        ],
        suite: 'La mesure 1 est forte, la mesure 2 est douce. Le changement se fait sans respirer entre les deux.',
        gauche: 'forme',
        basse: grid('A5m A5m A5m A5m Em Em Em Em', HUIT, ['f', 'p', 'p', 'p']),
        accords: 'Am Am Am Am Em Em Em Em', batterie: 'rock',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S10-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « La valse des canards ».',
    rappels: { 's10-j5-r06c': ['S06-J3', 's06-j3-c'] },
    exercices: {
      's10-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois. La ligne naît tout doucement, puis elle monte.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesures 1 et 2 : à peine un murmure', 'La, puis Mi, avec un silence après chaque note. Reste sur la marche du bas.', avecSon(M('5.4/1 7.3/3', [0, 1]), 'doux')],
          ['Mesure 3 : une marche de plus', 'Sol, Sol, Ré, Ré : les silences disparaissent, et tu joues un peu plus fort.', N([1])],
          ['Mesure 4 : tout se remplit', 'Huit croches, assez fort. Garde encore un peu de réserve : le refrain arrive demain.', N([2])],
        ],
        suite: 'Des noires assez douces, puis des croches assez fortes. Ton pied ne change rien.',
        voir: [3, 4], pourquoi: 'Les mesures 1 et 2, tu viens de les voir. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme',
        basse: grid('A5m C G A5m A5m C G A5m', HISTOIRE, ['p', 'p', 'mp', 'mf']),
        accords: 'Am C G Am Am C G Am', batterie: 'pop',
      },
    },
    morceau: 'Joue ces quatre versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...ZOMBIE, accroche: 'S’il te reste 5 minutes : reprends-la, et fais entendre la différence entre le couplet et le refrain.',
      etapes: ['Rejoue la boucle : Mi, Do, Sol, Ré, une note longue par mesure.', 'Au couplet, joue tout doucement. Au refrain, joue fort, quatre noires par mesure.', 'Écoute bien : la chanson ne va pas plus vite au refrain, elle est seulement plus forte.'],
    },
  },
  'S10-J6': {
    aujourdhui: 'C’est le jour du défi : une ligne qui raconte une histoire, seulement avec sa force. Tu connais déjà la première moitié.',
    rappels: { 's10-j6-r09defi': ['S09-J6', 's09-j6-defi'] },
    exercices: {
      's10-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Le volume monte puis redescend, et la vitesse ne bouge pas.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : du murmure jusqu’à assez fort. Rejoue-la une fois.', N([0, 1, 2])],
          ['Mesures 5 et 6 : le refrain', 'Fort, enfin ! Huit croches sur Fa, puis Do avec sa quinte et son octave.', avecSon(M('3.3/1 5.2/3 5.1/4', [0, 1, 2]), 'fort')],
          ['Garde de la réserve', 'Si tu commences déjà fort, le refrain n’aura plus de place pour monter.', N([0, 3])],
        ],
        suite: 'Voici la fin : assez doux sur Sol, puis un dernier La, tout doux, tenu quatre temps.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: 'forme',
        basse: grid('A5m C G A5m F C G A5m', [...HISTOIRE, HUIT, '1/8 1 5 5 8 8 5 5', '1/4. 1/8 5/4 5', '1/1'], ['p', 'p', 'mp', 'mf', 'f', 'f', 'mp', 'p']),
        accords: 'Am C G Am F C G Am', batterie: 'pop',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète : couplet doux, refrain fort. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 11 : les triades, trois notes pour dire un accord ─────────────
  'S11-J1': {
    aujourdhui: 'Tu ajoutes une note entre la fondamentale et la quinte : la tierce. C’est elle qui dit si un accord est majeur ou mineur.',
    comprendre: {
      texte: 'Un accord de trois notes s’appelle une triade : la fondamentale, la tierce et la quinte. Tu connais la première et la dernière. Celle du milieu change tout : l’accord devient majeur, plus clair, ou mineur, plus sombre.',
      nom: 'Fondamentale, tierce, quinte', retenir: 'La tierce majeure est à quatre demi-tons de la fondamentale, la tierce mineure à trois.',
      formes: [
        { titre: 'Do majeur', racine: 'C', degres: '1 3 5 8', doigts: [2, 1, 4, 4] },
        { titre: 'Do mineur', racine: 'C', degres: '1 b3 5 8', doigts: [1, 4, 3, 4] },
      ],
      remarque: 'Trois accords à connaître : Do majeur, c’est Do, Mi, Sol. Fa majeur, c’est Fa, La, Do. La mineur, c’est La, Do, Mi.',
    },
    rappels: { 's11-j1-r10a': ['S10-J1', 's10-j1-a'] },
    exercices: {
      's11-j1-a': {
        nom: 'Fondamentale, tierce, quinte',
        description: 'Une mesure par accord : tu montes jusqu’à la quinte et tu repasses par la tierce. Annonce « majeur » ou « mineur ».',
        critere: 'Aucune erreur de tierce, du début à la fin.',
        gestes: [
          ['Do majeur : Do, Mi, Sol', 'Doigt 2 case 3, doigt 1 case 2, doigt 4 case 5. La tierce est sur la corde d’à côté, une case en arrière.', M('3.3/2 2.2/1 5.2/4', [0, 1, 2])],
          ['La mineur : La, Do, Mi', 'La à vide, doigt 3 case 3, doigt 2 case 2.', M('0.3/0 3.3/3 2.2/2', [0, 1, 2])],
          ['Fa majeur : Fa, La, Do', 'Doigt 1 case 1, La à vide, doigt 3 case 3.', M('1.4/1 0.3/0 3.3/3', [0, 1, 2])],
        ],
        suite: 'Do est majeur, La est mineur. À la mesure 4, Sol se joue comme Do, une corde plus grave.',
        gauche: 'forme', noms: 'avec',
        basse: grid('C Am F G C Am F G', '1/4 3 5 3'),
        accords: 'C Am F G C Am F G', batterie: 'pop',
      },
      's11-j1-b': {
        nom: 'Même départ, deux couleurs',
        description: 'Un accord majeur, puis le même en mineur. Une seule note bouge : la tierce, d’un demi-ton.',
        critere: 'Tu chantes la tierce avant de la jouer.',
        gestes: [
          ['En majeur, la tierce est Mi', 'Do, Mi, Sol. Doigts 2, 1, 4.', M('3.3/2 2.2/1 5.2/4', [0, 1, 2])],
          ['En mineur, elle devient Mib', 'Do, Mib, Sol. Mib se joue sur la corde de La, case 6, avec le doigt 4.', M('3.3/1 6.3/4 5.2/3', [0, 1, 2])],
          ['Ta main se décale d’une case', 'Accord majeur : doigt 2 sur la fondamentale. Accord mineur : doigt 1, même case.', M('3.3/1', [0])],
        ],
        suite: 'Deux noires, puis une blanche sur la quinte : profite de la longue pour décaler ta main.',
        gauche: 'forme', noms: 'avec',
        basse: grid('C Cm G Gm C Cm G Gm', '1/4 3 5/2'),
        accords: 'C Cm G Gm C Cm G Gm', batterie: 'calme',
      },
    },
    morceau: 'Ton nouveau morceau. Le groupe joue 2 mesures sans toi, puis tu entres. Au milieu, tout se pose : une seule note par mesure.',
    versions: ['simple'],
    chanson: LET_IT_BE,
  },
  'S11-J2': {
    aujourdhui: 'Tu joues les mêmes accords dans un autre ordre, puis tu montes jusqu’à l’octave, en croches.',
    rappels: { 's11-j2-r05a': ['S05-J1', 's05-j1-a'] },
    exercices: {
      's11-j2-a': {
        nom: 'Garder la tierce pour « 3 »',
        description: 'Fondamentale, quinte, tierce, quinte, sur quatre accords très courants : Do, Sol, La mineur, Fa.',
        critere: 'La bonne tierce arrive sur « 3 », sans hésiter.',
        gestes: [
          ['D’abord ce que tu connais', 'Do, puis Sol : fondamentale et quinte. Rien ne dit encore si l’accord est majeur ou mineur.', M('3.3/2 2.2/1 5.2/4', [0, 2])],
          ['Puis la note qui décide', 'Mi, doigt 1 case 2. L’accord s’éclaire : il est majeur.', M('3.3/2 2.2/1 5.2/4', [1])],
          ['Sur La mineur', 'La à vide, Mi avec le doigt 2, puis Do avec le doigt 3. Cette fois, la couleur est plus sombre.', M('0.3/0 3.3/3 2.2/2', [0, 2, 1])],
        ],
        suite: 'Do, puis Sol : la même forme, d’une corde à l’autre. Écoute surtout « 3 ».',
        gauche: 'forme', noms: 'avec',
        basse: grid('C G Am F C G Am F', '1/4 5 3 5'),
        accords: 'C G Am F C G Am F', batterie: 'pop',
      },
      's11-j2-c': {
        nom: 'Monter jusqu’à l’octave',
        description: 'En croches : fondamentale, tierce, quinte, octave, puis tu redescends. Jouer un accord note par note s’appelle un arpège.',
        critere: 'Aucun arrêt quand l’accord change.',
        gestes: [
          ['Do : un seul doigt pour deux notes', 'Sol et Do aigu sont tous les deux case 5. Couche le doigt 4 sur les deux cordes au lieu de le soulever.', M('3.3/2 2.2/1 5.2/4 5.1/4', [2, 3])],
          ['La mineur : même idée, case 2', 'Mi et La aigu : le doigt 2 se couche sur les cordes de Ré et de Sol.', M('0.3/0 3.3/3 2.2/2 2.1/2', [2, 3])],
          ['Fa : la forme du bout du manche', 'Fa, La à vide, Do, puis Fa aigu case 3 avec le doigt 4.', M('1.4/1 0.3/0 3.3/3 3.2/4', [0, 1, 2, 3])],
        ],
        suite: 'Quatre notes pour monter, quatre pour revenir. Pense à l’accord suivant dès « 4 ».',
        gauche: 'forme',
        basse: grid('C Am F G C Am F G', '1/8 3 5 8 5 3 5 3'),
        accords: 'C Am F G C Am F G', batterie: 'calme',
      },
    },
    morceau: 'Le couplet, version complète : presque chaque mesure est une triade, comme hier. Joue-le doucement, et annonce la couleur de chaque accord.',
    versions: ['section-a'],
  },
  'S11-J3': {
    aujourdhui: 'Tu descends les accords au lieu de les monter, puis tu inventes, avec seulement leurs trois notes.',
    rappels: { 's11-j3-r09b': ['S09-J1', 's09-j1-b'] },
    exercices: {
      's11-j3-b': {
        nom: 'Descendre l’accord, deux couleurs',
        description: 'Quinte, tierce, fondamentale. Un accord majeur, puis le même en mineur, sur quatre notes de départ.',
        critere: 'Tu chantes la tierce avant de la jouer.',
        gestes: [
          ['Do majeur, en descendant', 'Sol, Mi, Do : doigt 4, doigt 1, doigt 2.', M('3.3/2 2.2/1 5.2/4', [2, 1, 0])],
          ['Do mineur, en descendant', 'Sol, Mib, Do : doigt 3, doigt 4, doigt 1. Seule la note du milieu a changé.', M('3.3/1 6.3/4 5.2/3', [2, 1, 0])],
          ['Deux formes, quatre endroits', 'Sur Ré majeur, case 5, les doigts sont ceux de Do. Tu déplaces la forme, tu n’apprends rien de nouveau.', M('5.3/2 4.2/1 7.2/4', [2, 1, 0])],
        ],
        suite: 'La première et la dernière note sont les mêmes. Écoute celle du milieu.',
        gauche: 'forme', noms: 'avec',
        basse: grid('C Cm G Gm D Dm A5 A5m', '5/4 3 1/2'),
        accords: 'C Cm G Gm D Dm A Am', batterie: 'calme',
      },
      's11-j3-c': {
        nom: 'Réponds avec l’accord', libre: true,
        description: 'Joue la question, puis réponds dans la mesure marquée « À toi », avec les trois notes du même accord.',
        critere: 'Ta réponse n’utilise que des notes de l’accord et contient un silence.',
        gestes: [
          ['Ta réserve sur Sol : Sol, Si, Ré', 'Ce sont les notes de l’accord : elles sonnent juste dans n’importe quel ordre.', M('3.4/2 2.3/1 5.3/4', [0, 1, 2])],
          ['Un exemple de réponse', 'Ré, Si, Sol, puis silence. Écoute, imite, puis change l’ordre.', M('3.4/2 2.3/1 5.3/4', [2, 1, 0])],
          ['L’accord change, ta réserve aussi', 'Sur La mineur : La, Do, Mi, à partir de la case 5. Garde la main là où la question s’est arrêtée.', M('5.4/1 8.4/4 7.3/3', [0, 1, 2])],
        ],
        suite: 'La question montre les trois notes. Ta réponse les reprend dans l’ordre que tu veux.',
        gauche: 'forme',
        basse: grid('G G A5m A5m C C D D', ['1/4. 1/8 3/4 5', 'r/1']),
        accords: 'G G Am Am C C D D', batterie: 'pop',
      },
    },
    morceau: 'Deux parties aujourd’hui. Le refrain : une note longue, puis la tierce et la quinte. Ensuite la pause : deux notes par mesure, tout doucement.',
    versions: ['section-b', 'section-c'],
  },
  'S11-J4': {
    aujourdhui: 'Tu apprends à reconnaître un accord sur la portée d’un seul coup d’œil, puis tu commences une ligne par la tierce.',
    rappels: { 's11-j4-r07lecture': ['S07-J4', 's07-j4-lecture'] },
    exercices: {
      's11-j4-lecture': {
        description: 'La tablature est cachée. Les notes sautent : ce sont des accords, une note à la fois. Touche l’œil pour vérifier.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Sol, Si, Ré : de ligne en ligne', 'Lignes 1, 2 et 3. Trois lignes de suite : c’est un accord.', P([31, 35, 38], [0, 1, 2])],
          ['Do, Mi, Sol : d’espace en espace', 'Trois espaces de suite : encore un accord, celui de Do.', P([36, 40, 43], [0, 1, 2])],
          ['Fa, La, Do', 'Fa est juste sous la ligne 1, puis viennent les deux premiers espaces.', P([29, 33, 36], [0, 1, 2])],
        ],
        suite: 'Ne lis pas note par note : cherche d’abord l’accord, puis l’ordre des notes.',
        voir: [2, 3], pourquoi: 'Un accord écrit dans les espaces, puis un accord écrit sur les lignes.', noms: 'seuls', portee: true,
        basse: read('F1/4 C2 A1 F1 | C2 G2 E2 C2 | G1 D2 B1 G1 | A1 C2 E2/2 | D2/4 A1 F1 A1 | C2 E2 G2/2 | G1/4 B1 D2/8 B1 G1/4 | C2/1'),
        accords: 'F C G Am Dm C G C', batterie: 'calme',
      },
      's11-j4-a': {
        nom: 'Commencer par la tierce',
        description: 'Tierce, quinte, puis deux fois la fondamentale. La ligne chante davantage, mais il faut penser à l’accord avant de jouer.',
        critere: 'La première note de chaque mesure est la bonne tierce.',
        gestes: [
          ['Sur Do : Mi, Sol, Do', 'Dis « Do » dans ta tête, et joue Mi, doigt 1 case 2.', M('3.3/2 2.2/1 5.2/4', [1, 2, 0])],
          ['Sur La mineur : Do, Mi, La', 'Doigt 3, doigt 2, puis La à vide.', M('0.3/0 3.3/3 2.2/2', [1, 2, 0])],
          ['Sur Fa : La, Do, Fa', 'La à vide, doigt 3, puis doigt 1 case 1.', M('1.4/1 0.3/0 3.3/3', [1, 2, 0])],
        ],
        suite: 'Tu arrives sur la fondamentale à « 3 » : c’est là que tu te reposes.',
        gauche: 'forme', noms: 'avec',
        basse: grid('C Am F G C Am F G', '3/4 5 1 1'),
        accords: 'C Am F G C Am F G', batterie: 'pop',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-c', 'entier'],
  },
  'S11-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « Trois grains de maïs ».',
    rappels: { 's11-j5-r07c': ['S07-J3', 's07-j3-c'] },
    exercices: {
      's11-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois. Quatre accords, et une façon différente de jouer chacun.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesure 1 : Do, en noires', 'Do, Mi, Sol, Mi. C’est la ligne du jour 1.', M('3.3/2 2.2/1 5.2/4', [0, 1, 2])],
          ['Mesure 2 : La mineur, en croches', 'La, Do, Mi, La aigu, puis Mi et Do en noires. Couche le doigt 2 pour les deux notes de la case 2.', M('0.3/0 3.3/3 2.2/2 2.1/2', [0, 1, 2, 3])],
          ['Mesures 3 et 4 : Fa monte, Sol descend', 'Fa, La, Do. Puis Ré, Si, Sol, en partant de la quinte.', M('3.4/2 2.3/1 5.3/4', [2, 1, 0])],
        ],
        suite: 'Pense « majeur » ou « mineur » juste avant chaque mesure.',
        gauche: 'forme',
        basse: grid('C Am F G C Am F G', TRIADES),
        accords: 'C Am F G C Am F G', batterie: 'calme',
      },
    },
    morceau: 'Joue ces cinq versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'section-c', 'entier'],
    chanson: {
      ...LET_IT_BE, accroche: 'S’il te reste 5 minutes : reprends-la, et ajoute la tierce ou la quinte.',
      etapes: ['Rejoue la suite avec les fondamentales : Do, Sol, La, Fa, deux temps chacune.', 'Sur le deuxième temps de chaque accord, joue sa quinte, ou sa tierce.', 'Lance la chanson. Tu te perds ? Reviens aux fondamentales et attends le prochain Do.'],
    },
  },
  'S11-J6': {
    aujourdhui: 'C’est le jour du défi : quatre accords, montés, descendus, en noires et en croches. Tu connais déjà la première moitié.',
    rappels: { 's11-j6-r10defi': ['S10-J6', 's10-j6-defi'] },
    exercices: {
      's11-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Toutes les tierces sont justes du premier coup.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : Do, La mineur, Fa, Sol. Rejoue-la une fois.', M('3.3/2 2.2/1 5.2/4', [0, 1, 2])],
          ['Mesure 5 : Do, en croches', 'Do, Mi, Sol, Mi, puis Do aigu et Sol en noires.', M('3.3/2 2.2/1 5.2/4 5.1/4', [0, 1, 2, 1, 3, 2])],
          ['Mesure 6 : La mineur, avec un point', 'La longue, puis Do sur « et ». Ensuite Mi et Do en noires.', R('1/4. 1/8 1/4 1')],
        ],
        suite: 'Voici la fin : Fa descend depuis l’octave, puis un long Do conclut.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: 'forme',
        basse: grid('C Am F G C Am F C', [...TRIADES, '1/8 3 5 3 8/4 5', '1/4. 3/8 5/4 3', '8/8 5 3 5 3/4 1', '1/2 r']),
        accords: 'C Am F G C Am F C', batterie: 'calme',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 12 : les accords 1, 4 et 5, puis la même chose ailleurs ─────────────
  'S12-J1': {
    aujourdhui: 'Tu apprends à compter les accords au lieu de retenir leurs noms. Trois numéros, 1, 4 et 5, suffisent pour accompagner beaucoup de chansons.',
    comprendre: {
      texte: 'Chaque gamme a ses accords, et on leur donne des numéros. Les plus utiles sont le 1, le 4 et le 5. En Sol, ce sont Sol, Do et Ré. Si tu déplaces ta main, les noms changent, mais les numéros et la forme restent les mêmes.',
      nom: 'Les accords 1, 4 et 5', retenir: 'Le 4 : même case, corde suivante. Le 5 : deux cases plus loin que le 4.',
      degres: '1 4 5', doigts: [1, 1, 3],
      formes: [{ titre: 'En Sol, case 3', racine: 'G' }, { titre: 'En La, case 5', racine: 'A5' }],
      remarque: 'On écrit souvent ces numéros en chiffres romains : I, IV et V. Le 5 donne envie de revenir au 1 : c’est là que l’oreille se repose.',
    },
    rappels: { 's12-j1-r11a': ['S11-J1', 's11-j1-a'] },
    exercices: {
      's12-j1-a': {
        nom: 'Les accords 1, 4 et 5 en Sol',
        description: 'Une mesure par accord : 1, 4, 5, puis retour à 1. Sur « 4 », la note d’approche prépare l’accord suivant.',
        critere: 'Sur « 4 », tu es toujours juste au-dessous de la fondamentale suivante.',
        gestes: [
          ['Trois fondamentales toutes proches', 'Sol, case 3. Do, même case, corde d’à côté. Ré, deux cases plus loin.', M('3.4/2 3.3/1 5.3/1', [0, 1, 2])],
          ['Si conduit à Do', 'Index case 2, puis case 3, sur la corde de La. Tu connais ce geste depuis le blues.', M('2.3/1 3.3/1', [0, 1])],
          ['Fa# ramène à Sol', 'Index case 2, puis majeur case 3, sur la corde de Mi. C’est le retour à la maison.', M('2.4/1 3.4/2', [0, 1])],
        ],
        suite: 'L’accord 1, puis le 4. Dis le numéro de chaque accord sur « 1 ».',
        gauche: 'forme', noms: 'avec',
        basse: grid('G C D G G C D G', '1/4 5 1 <'),
        accords: 'G C D G G C D G', batterie: 'country',
      },
      's12-j1-b': {
        nom: 'La même chose en La',
        description: 'Toute la ligne avance de deux cases. Les numéros ne changent pas : 1, 4, 5, puis 1.',
        critere: 'Tu joues chaque accord sans hésiter.',
        gestes: [
          ['Avance de deux cases', 'La, case 5. Ré, même case, corde d’à côté. Mi, deux cases plus loin.', M('5.4/2 5.3/1 7.3/1', [0, 1, 2])],
          ['Les noms changent, pas les numéros', 'En La : le 1 est La, le 4 est Ré, le 5 est Mi. Dis les numéros en jouant, pas les noms.', M('5.4/2 5.3/1 7.3/1', [1])],
          ['Sol# ramène à La', 'Index case 4, puis majeur case 5, sur la corde de Mi.', M('4.4/1 5.4/2', [0, 1])],
        ],
        suite: 'Compare avec l’exercice d’avant : tes doigts font exactement la même chose.',
        gauche: 'forme', noms: 'avec',
        basse: grid('A5 D E7 A5 A5 D E7 A5', '1/4 5 1 <'),
        accords: 'A D E A A D E A', batterie: 'country',
      },
    },
    morceau: 'Ton nouveau morceau, une marche country. Le groupe joue 2 mesures sans toi, puis tu entres : fondamentale, puis quinte, deux temps chacune.',
    versions: ['simple'],
    chanson: {
      ...BIRDS, accroche: 'Tu la connais depuis la semaine 1. Maintenant, tu sais pourquoi ces trois accords vont si bien ensemble.',
      etapes: ['En La, le 1 est La, le 4 est Ré, le 5 est Mi. Retrouve-les sur tes trois cordes à vide.', 'Lance la chanson et dis le numéro de chaque accord au moment où il change.', 'Joue la fondamentale sur « 1 », puis la quinte sur « 3 » quand tu te sens prêt.'],
      limite: 'C’est encore un accompagnement simple. Pour jouer la vraie ligne, importe la chanson.',
    },
  },
  'S12-J2': {
    aujourdhui: 'Tu changes l’ordre des accords, puis tu les joues en croches. Penser en numéros t’évite de tout réapprendre.',
    rappels: { 's12-j2-r06a': ['S06-J1', 's06-j1-a'] },
    exercices: {
      's12-j2-a': {
        nom: 'Un autre ordre : 1, 5, 4, 5',
        description: 'Les mêmes trois accords, mélangés autrement. Dis le numéro du prochain accord pendant que tu joues.',
        critere: 'Tu annonces chaque numéro avant de jouer l’accord.',
        gestes: [
          ['Du 1 au 5', 'Sol, puis Ré : corde d’à côté, deux cases plus loin.', M('3.4/1 3.3/1 5.3/1', [0, 2])],
          ['Du 5 au 4', 'Ré, puis Do : la main recule de deux cases, sur la même corde. Ici, pas d’approche : ta main a déjà un déplacement à faire.', M('3.4/1 3.3/1 5.3/1', [2, 1])],
          ['Le 5 ramène au 1', 'Ré, puis Fa#, puis Sol. Écoute : sur Sol, la phrase se repose.', M('5.3/1 2.4/1 3.4/1', [0, 1, 2])],
        ],
        suite: 'Du 1 au 5 : Do#, sur « 4 », conduit à Ré.',
        gauche: 'forme', noms: 'avec',
        basse: grid('G D C D G D C G', ['1/4 5 1 <', '1/4 5 1 5', '1/4 5 1 <', '1/4 5 1 <']),
        accords: 'G D C D G D C G', batterie: 'pop',
      },
      's12-j2-c': {
        nom: '1, 4 et 5 en croches',
        description: 'Fondamentale, quinte, fondamentale, et l’approche tout à la fin, sur « 4 et ». Aux mesures 4 et 8, la phrase se pose.',
        critere: 'La ligne avance sans accélérer.',
        gestes: [
          ['Deux croches par note', 'Deux fois Sol, deux fois Ré, puis Sol encore.', M('3.4/2 5.3/4', [0, 1, 0])],
          ['L’approche tient en une croche', 'Elle tombe sur « 4 et ». Tu as moins de temps qu’hier : prépare l’index dès « 4 ».', M('2.3/1 3.3/1', [0, 1])],
          ['La mesure 4 se pose', 'Quatre croches, puis deux noires. Tu respires avant de recommencer.', R('1/8 1 1 1 1/4 1')],
        ],
        suite: 'Ré avance en croches, puis Sol se pose.',
        voir: [3, 4], pourquoi: 'La mesure 4 a un rythme différent. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme',
        basse: grid('G C D G G C D G', ['1/8 1 5 5 1 1 1 <', '1/8 1 5 5 1 1 1 <', '1/8 1 5 5 1 1 1 <', '1/8 1 5 5 1/4 <']),
        accords: 'G C D G G C D G', batterie: 'pop',
      },
    },
    morceau: 'Le couplet, version complète : une mesure pour t’installer, une mesure pour préparer l’accord suivant.',
    versions: ['section-a'],
  },
  'S12-J3': {
    aujourdhui: 'Tu as maintenant deux mesures par accord : une pour t’installer, une pour préparer la suite. Puis tu ajoutes la tierce.',
    rappels: { 's12-j3-r10b': ['S10-J1', 's10-j1-b'] },
    exercices: {
      's12-j3-b': {
        nom: 'Deux mesures par accord, en La',
        description: 'La première mesure tourne tranquillement sur la quinte. La deuxième finit par l’approche.',
        critere: 'Tu sais toujours si tu es dans la première ou dans la deuxième mesure.',
        gestes: [
          ['Première mesure : installe-toi', 'La, Mi, La, Mi. Rien ne presse : l’accord ne change pas encore.', M('5.4/1 7.3/3', [0, 1])],
          ['Deuxième mesure : prépare', 'La, Mi, La, puis Do#, index case 4. Pour l’atteindre, ta main recule d’une case.', M('5.4/2 7.3/4 4.3/1', [0, 1, 0, 2])],
          ['Compte par deux', 'Remplace le « 1 » par le numéro de la mesure : « 1, 2, 3, 4 – 2, 2, 3, 4 ». Tu ne te perdras plus.', M('5.4/1 5.3/1 7.3/1', [0, 1, 2])],
        ],
        suite: 'Do# conduit à Ré, et tu t’installes de nouveau.',
        voir: [2, 3], pourquoi: 'C’est là que l’accord change pour la première fois.', gauche: 'forme', noms: 'avec',
        basse: grid('A5 A5 D D E7 E7 A5 A5', ['1/4 5 1 5', '1/4 5 1 <']),
        accords: 'A A D D E E A A', batterie: 'country',
      },
      's12-j3-c': {
        nom: 'Avec la tierce, en croches',
        description: 'Fondamentale, tierce, quinte, deux croches chacune. Puis la fondamentale et l’approche. La ligne se met à chanter.',
        critere: 'Les tierces sont justes, et la ligne avance sans accélérer.',
        gestes: [
          ['La forme de la semaine 11', 'Sol, Si, Ré : doigts 2, 1, 4. Deux croches par note.', M('3.4/2 2.3/1 5.3/4', [0, 1, 2])],
          ['Fondamentale, puis approche', 'Sur Do : Do avec le doigt 2, puis Do# avec le doigt 3. Ré est juste après.', M('3.3/2 4.3/3', [0, 1])],
          ['La même forme sur Ré', 'Ré, Fa#, La : doigts 2, 1, 4, à partir de la case 5.', M('5.3/2 4.2/1 7.2/4', [0, 1, 2])],
        ],
        suite: 'Une même forme pour les trois accords : elle passe d’une corde à l’autre.',
        gauche: 'forme',
        basse: grid('G C D G G C D G', '1/8 1 3 3 5 5 1 <'),
        accords: 'G C D G G C D G', batterie: 'pop',
      },
    },
    morceau: 'Le refrain, version complète : fondamentale, tierce, quinte, et souvent une approche sur « 4 ». Il tourne en boucle.',
    versions: ['section-b'],
  },
  'S12-J4': {
    aujourdhui: 'Tu lis une grille entière en Sol, tu relis une ancienne ligne, puis tu approches chaque accord par le dessus.',
    rappels: { 's12-j4-r08lecture': ['S08-J4', 's08-j4-lecture'] },
    exercices: {
      's12-j4-lecture': {
        description: 'La tablature est cachée. Cherche d’abord l’accord de chaque mesure, puis lis les notes. Touche l’œil pour vérifier.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['La aigu, la nouvelle', 'Elle est sur la ligne 5, tout en haut. Joue-la case 2, corde de Sol.', P([38, 42, 45], [2])],
          ['L’accord 1 : Sol, Si, Ré', 'Lignes 1, 2 et 3.', P([31, 35, 38, 42, 45], [0, 1, 2])],
          ['L’accord 5 : Ré, Fa#, La', 'Lignes 3, 4 et 5. La même forme, deux lignes plus haut.', P([31, 35, 38, 42, 45], [2, 3, 4])],
        ],
        suite: 'Un accord qui monte et redescend, puis une petite descente vers Sol.',
        voir: [3, 4], pourquoi: 'La aigu, la nouvelle note, est dans la mesure 3.', noms: 'seuls', portee: true,
        basse: read('G1/4 B1 D2 B1 | C2 E2 G2 E2 | D2 F#2 A2 F#2 | G2/8 F#2 E2 D2 G1/2 | C2/4 E2 D2 B1 | A1/8 B1 C2 A1 D2/4 F#2 | E2 D2 C2 A1 | G1/1'),
        accords: 'G C D G C D7 C G', batterie: 'calme',
      },
      's12-j4-a': {
        nom: 'L’approche par le dessus',
        description: 'La même grille en Sol. Cette fois, la note de « 4 » est une case au-dessus de la fondamentale suivante.',
        critere: 'Sur « 4 », tu es toujours juste au-dessus de la fondamentale suivante.',
        gestes: [
          ['Réb descend sur Do', 'Majeur case 4, puis index case 3, sur la corde de La.', M('4.3/2 3.3/1', [0, 1])],
          ['Mib descend sur Ré', 'Petit doigt case 6, puis majeur case 5, sur la corde de La.', M('6.3/4 5.3/2', [0, 1])],
          ['Lab descend sur Sol', 'Une case au-dessus de Sol, sur la corde de Mi. Compare avec Fa#, qui arrivait par le dessous.', M('4.4/2 3.4/1', [0, 1])],
        ],
        suite: 'Réb, à la fin de la mesure 1, glisse vers Do. Écoute comme la ligne semble tomber.',
        gauche: 'forme', noms: 'avec',
        basse: grid('G C D G G C D G', '1/4 5 1 >'),
        accords: 'G C D G G C D G', batterie: 'country',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S12-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « Le vieux tracteur ».',
    rappels: { 's12-j5-r08c': ['S08-J3', 's08-j3-c'] },
    exercices: {
      's12-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois : 1, 4, 5, 1 en Sol. Demain, tu enchaîneras la même chose en La.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesure 1 en noires, mesure 2 en croches', 'Sol, puis Do. Le rythme change, mais l’idée est la même : fondamentale, quinte, approche.', M('3.3/1 5.2/3 4.3/2', [0, 1, 0, 2])],
          ['Mesure 3 : Ré avec sa tierce', 'Ré, Fa#, La, puis l’approche Fa# grave, index case 2, corde de Mi.', M('5.3/2 4.2/1 7.2/4 2.4/1', [0, 1, 2, 3])],
          ['Mesure 4 : jusqu’à l’octave', 'Sol, Ré, Sol aigu, Ré en croches. Puis Sol et Sol#, en noires.', M('3.4/1 5.3/3 5.2/3 4.4/2', [0, 1, 2, 1, 0, 3])],
        ],
        suite: 'Le dernier Sol# prépare le La de demain. Aujourd’hui, il redescend simplement sur Sol.',
        voir: [3, 4], pourquoi: 'Ce sont les deux mesures les plus chargées. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme',
        basse: deuxFois(EN_SOL_145),
        accords: 'G C D G G C D G', batterie: 'country',
      },
    },
    morceau: 'Joue ces quatre versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...BIRDS, accroche: 'S’il te reste 5 minutes : reprends-la, et essaie-la dans une autre tonalité.',
      etapes: ['Joue la suite d’accords en La, avec la chanson, en disant les numéros.', 'Arrête la chanson. Rejoue les mêmes numéros en Sol : Sol, Do et Ré.', 'Tu viens de transposer : jouer la même chanson à partir d’une autre note.'],
      limite: 'C’est encore un accompagnement simple. Pour jouer la vraie ligne, importe la chanson.',
    },
  },
  'S12-J6': {
    aujourdhui: 'C’est le jour du défi : la même grille en Sol, puis en La, sans pause. Tu connais déjà la première moitié.',
    rappels: { 's12-j6-r11defi': ['S11-J6', 's11-j6-defi'] },
    exercices: {
      's12-j6-defi': {
        description: 'Travaille d’abord les mesures 4 à 6 : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'On n’entend aucune hésitation à la mesure 5.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : 1, 4, 5, 1 en Sol. Rejoue-la une fois.', M('3.4/2 3.3/1 5.3/2', [0, 1, 2, 0])],
          ['Mesures 5 à 7 : 1, 4, 5 en La', 'La case 5, Ré case 5, Mi case 7. La même forme, deux cases plus loin.', M('5.4/2 5.3/2 7.3/2', [0, 1, 2])],
          ['Mesure 8 : arrive et tais-toi', 'La, tenu deux temps, puis un silence. Coupe net : c’est la fin.', R('1/2 r')],
        ],
        suite: 'Sol#, case 4, conduit à La, case 5. Garde la main souple et regarde la case d’arrivée.',
        voir: [4, 5], pourquoi: 'C’est là que tout avance de deux cases.', gauche: 'forme',
        basse: `${EN_SOL_145} | ${grid('A5 D E7 A5', ['1/4 5 1 <', '1/8 1 3 3 5 5 1 <', '1/4 5 3 <', '1/2 r'])}`,
        accords: 'G C D G A D E A', batterie: 'country',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 13 : trois notes par temps, le shuffle, puis le bilan du mois ─────────────
  'S13-J1': {
    aujourdhui: 'Jusqu’ici, tu coupais chaque temps en deux. Aujourd’hui, tu apprends à le couper en trois : c’est ce qui fait balancer le blues.',
    comprendre: {
      texte: 'Trois notes égales dans un temps forment un triolet : dis « 1-o-let ». Si tu joues seulement la première et la troisième, tu obtiens une longue et une courte. C’est le shuffle, le balancement du blues.',
      motif: `${TRIOLETS} | ${SHUFFLE}`, titre: 'Trois notes, puis deux', intro: 'Touche un dessin : les deux durent un temps.', remarque: 'Le petit 3 au-dessus des notes annonce le triolet. Ton pied, lui, reste sur 1, 2, 3, 4.',
    },
    rappels: { 's13-j1-r12a': ['S12-J1', 's12-j1-a'] },
    exercices: {
      's13-j1-a': {
        nom: 'Seulement les « et »',
        description: 'Trois mesures à côté du clic, puis une seule note sur « 1 » pour vérifier que tu es toujours en place.',
        critere: 'La note de la mesure 4 tombe exactement sur « 1 ».',
        gestes: [
          ['Seulement les « et »', 'Tu connais ce rythme depuis la semaine 7. Cette fois, tu le tiens pendant trois mesures.', R('r/8 1 r 1 r 1 r 1')],
          ['Puis une note sur « 1 »', 'Elle te dit la vérité : si elle tombe avec ton pied, tu n’as pas bougé.', R('1/4 r/2.')],
          ['Coupe avec la main gauche', 'La, index case 5. Relâche la pression à chaque silence, sans quitter la corde.', avecSon(M('5.4/1', [0]), 'court')],
        ],
        suite: 'La dernière mesure à côté du clic, puis le retour. Compte tout à voix haute.',
        voir: [3, 4], pourquoi: 'C’est là que tu reviens sur le temps.', gauche: 'forme', compte: true,
        basse: grid('A5m A5m A5m A5m Dm Dm A5m A5m', ['r/8 1 r 1 r 1 r 1', 'r/8 1 r 1 r 1 r 1', 'r/8 1 r 1 r 1 r 1', '1/4 r/2.']),
        accords: 'Am Am Am Am Dm Dm Am Am', batterie: 'rock',
      },
      's13-j1-b': {
        nom: 'Triolets réguliers',
        description: 'Une mesure de triolets, une mesure de noires. Les noires vérifient que la vitesse n’a pas bougé.',
        critere: 'Les trois notes ont la même durée et la même force.',
        gestes: [
          ['Coupe le temps en trois', 'Dis « 1-o-let, 2-o-let, 3-o-let, 4-o-let » en tapant du pied sur les chiffres. Ensuite seulement, joue.', R(TRIOLETS)],
          ['Tes doigts changent de départ', 'Index, majeur, index, puis majeur, index, majeur. Un temps sur deux commence avec le majeur : c’est normal.', D(4, 'micro', 'majeur')],
          ['Reviens aux noires', 'Une seule note par temps. Garde « 1-o-let » dans ta tête, même quand tu ne joues que le chiffre.', R('1/4 1 1 1')],
        ],
        suite: 'Douze notes, puis quatre. Ton pied fait exactement la même chose dans les deux mesures.',
        gauche: 'forme', compte: true,
        basse: grid('A5 A5 D D E7 E7 A5 A5', [TRIOLETS, '1/4 1 1 1']),
        accords: 'A A D D E E A A', batterie: 'shuffle',
      },
    },
    morceau: 'Ton nouveau morceau : un blues qui balance, en trois grilles. Aujourd’hui, joue seulement les fondamentales, et laisse la batterie faire « long, court ».',
    versions: ['simple'],
    chanson: PRIDE_AND_JOY,
  },
  'S13-J2': {
    aujourdhui: 'Tu passes des croches droites au shuffle sans changer de vitesse, puis tu joues un blues entier qui balance.',
    rappels: { 's13-j2-r07b': ['S07-J1', 's07-j1-b'] },
    exercices: {
      's13-j2-a': {
        nom: 'Droit, puis balancé',
        description: 'Deux mesures de croches droites, deux mesures de shuffle, sur la même note. Seule la deuxième note de chaque temps se déplace.',
        critere: 'On entend clairement la différence, et ton pied ne change rien.',
        gestes: [
          ['Droit : deux notes égales', '« 1 et 2 et » : la deuxième note tombe juste au milieu du temps.', R(HUIT)],
          ['Balancé : longue, courte', '« 1-o-let » : joue sur « 1 » et sur « let ». La deuxième note arrive plus tard.', R(SHUFFLE)],
          ['Le clic ne bouge pas', 'La première note de chaque temps tombe au même endroit dans les deux versions. Accroche-toi à elle.', M('5.4/1', [0])],
        ],
        suite: 'Change de balancement d’un coup, sur le « 1 » de la mesure 3. La batterie change avec toi.',
        voir: [2, 3], pourquoi: 'C’est là que tu passes du droit au balancé.', gauche: 'forme', compte: true,
        basse: grid('A5 A5 A5 A5 D D D D', [HUIT, HUIT, SHUFFLE, SHUFFLE]),
        accords: 'A A A A D D D D', batterie: 'rock shuffle rock shuffle',
      },
      's13-j2-c': {
        nom: 'Blues shuffle en La',
        description: 'La grille de la semaine 8, en La, et tout balance : long, court, sur chaque temps.',
        critere: 'Le balancement tient toute la grille.',
        gestes: [
          ['La même grille, en La', 'Quatre La, deux Ré, deux La, puis Mi, Ré, La, Mi. Les numéros n’ont pas changé : 1, 4 et 5.', BL([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])],
          ['Quatre notes par accord', 'La, Do#, Mi, puis Fa#, juste au-dessus. Doigts 2, 1, 4, puis 1.', M('5.4/2 4.3/1 7.3/4 4.2/1', [0, 1, 2, 3])],
          ['Chaque note est jouée deux fois', 'Une longue, une courte. Au quatrième temps, Fa#, puis retour à Mi.', R(SHUFFLE)],
        ],
        suite: 'De La à Ré, toute la forme passe une corde plus loin. Les doigts ne changent pas.',
        voir: [4, 5], pourquoi: 'C’est le premier changement de la grille.', gauche: 'forme', compte: true,
        basse: grid(GRID_12_BARS_A, SHUFFLE_BLUES),
        accords: BLUES_LA_7, batterie: 'shuffle',
      },
    },
    morceau: 'La première grille, version complète : le shuffle que tu viens d’apprendre, avec une petite variation une mesure sur deux.',
    versions: ['section-a'],
  },
  'S13-J3': {
    aujourdhui: 'Tu places un triolet au bon endroit, puis tu gardes ton balancement avec deux notes seulement.',
    rappels: { 's13-j3-r11b': ['S11-J1', 's11-j1-b'] },
    exercices: {
      's13-j3-b': {
        nom: 'Triolet, noire',
        description: 'Trois notes serrées, puis une qui respire. À la mesure suivante, deux triolets de suite, puis une note tenue.',
        critere: 'La note qui suit chaque triolet tombe exactement avec ton pied.',
        gestes: [
          ['Un triolet, puis une noire', '« 1-o-let, 2 ». Les trois notes te mènent à la suivante, comme trois petites marches.', R('1/8t 1 1 1/4 1/8t 1 1 1/4')],
          ['Deux triolets de suite', '« 1-o-let, 2-o-let, 3 ». Tiens la dernière pendant deux temps.', R('1/8t 1 1 1 1 1 1/2')],
          ['Reste léger', 'Des petits mouvements, le pouce posé. Si l’avant-bras durcit, ralentis tout de suite.', D(4, 'micro', 'index')],
        ],
        suite: 'Ne te précipite pas sur les triolets : trois notes égales, pas deux courtes et une longue.',
        gauche: 'forme', compte: true,
        basse: grid('A5 A5 D D E7 E7 A5 A5', ['1/8t 1 1 1/4 1/8t 1 1 1/4', '1/8t 1 1 1 1 1 1/2']),
        accords: 'A A D D E E A A', batterie: 'shuffle',
      },
      's13-j3-c': {
        nom: 'Le shuffle à deux notes',
        description: 'Moins de notes qu’hier : fondamentale, puis quinte. Profites-en pour lever les yeux de la partition et écouter la batterie.',
        critere: 'Le balancement tient toute la grille.',
        gestes: [
          ['Fondamentale, puis quinte', 'La, index case 5. Mi, annulaire case 7. Deux temps chacune.', M('5.4/1 7.3/3', [0, 1])],
          ['Garde la courte légère', 'La longue porte la ligne, la courte rebondit vers la suivante. Joue-la un peu moins fort.', R(SHUFFLE)],
          ['Les quatre dernières mesures', 'Mi, Ré, La, Mi : un accord par mesure. Annonce le suivant dès « 4 ».', BL([8, 9, 10, 11])],
        ],
        suite: 'Mi, case 7, puis Ré, case 5 : la main recule de deux cases sur la même corde.',
        voir: [9, 10], pourquoi: 'À partir d’ici, l’accord change à chaque mesure.', gauche: 'forme', compte: true,
        basse: grid(GRID_12_BARS_A, SHUFFLE_QUINTE),
        accords: BLUES_LA_7, batterie: 'shuffle',
      },
    },
    morceau: 'La deuxième grille, version complète : ta basse marche, une noire par temps. C’est la batterie qui garde le balancement.',
    versions: ['section-b'],
  },
  'S13-J4': {
    aujourdhui: 'Tu lis des triolets, tu relis une ancienne ligne, puis tu retrouves les « et » de la semaine 7, un peu plus difficiles.',
    rappels: { 's13-j4-r09lecture': ['S09-J4', 's09-j4-lecture'] },
    exercices: {
      's13-j4-lecture': {
        description: 'La tablature est cachée. Frappe d’abord le rythme en disant « 1-o-let », puis joue. Touche l’œil pour vérifier.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Le petit 3', 'Il réunit trois croches qui tiennent dans un seul temps.', R('1/8t 1 1 1/4 1/2')],
          ['Le rythme de la mesure 1', 'Deux noires, un triolet, une noire. Frappe-le deux fois dans tes mains.', R('1/4 1 1/8t 1 1 1/4')],
          ['Trois notes qui se suivent', 'Do, Ré, Mi : le triolet monte par petits pas. À la mesure 2, il redescend.', P([33, 36, 38, 40], [1, 2, 3])],
        ],
        suite: 'Le triolet monte, puis redescend. Les noires autour restent bien régulières.',
        noms: 'seuls', portee: true, compte: true,
        basse: read('A1/4 A1 C2/8t D2 E2 A1/4 | D2/4 D2 E2/8t D2 C2 A1/4 | E2/8t D2 C2 D2 C2 B1 A1/2 | G1/4 G1 B1/8t C2 D2 G1/4 | C2/8t D2 E2 C2/4 A1/8t B1 C2 A1/4 | D2/4 r D2/8t C2 A1 C2/4 | E2/8t D2 B1 G1/4 E1/2 | A1/1'),
        accords: 'Am Dm Am G C Dm Em Am', batterie: 'calme',
      },
      's13-j4-a': {
        nom: 'Partir sur « 1 », rester à côté',
        description: 'Deux croches pour lancer la mesure, puis seulement des « et ». Une mesure sur deux, tu reviens sur « 4 ».',
        critere: 'La vitesse ne bouge pas, et tu retombes juste sur chaque « 1 ».',
        gestes: [
          ['Le départ', '« 1 et » : deux croches, bien ensemble avec la batterie.', R('1/8 1 r/4 r/2')],
          ['Puis seulement les « et »', 'Le pied marque 2, 3 et 4, mais tu ne joues qu’entre eux.', R('1/8 1 r 1 r 1 r 1')],
          ['La mesure 2 se referme', 'La dernière note tombe sur « 4 », avec ton pied. Tu souffles, et tu repars.', R('1/8 1 r 1 r 1 1/4')],
        ],
        suite: 'Le début est pareil. Seul le temps 4 change : à côté, puis dessus.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm A5m A5m E7m A5m', ['1/8 1 r 1 r 1 r 1', '1/8 1 r 1 r 1 1/4']),
        accords: 'Am Am Dm Dm Am Am Em Am', batterie: 'rock',
      },
    },
    morceau: 'Choisis la grille qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S13-J5': {
    aujourdhui: 'Tu prépares le début du dernier défi du mois. Ensuite, tu passes presque toute la séance à jouer « Minuit à la ferme ».',
    rappels: { 's13-j5-r09c': ['S09-J3', 's09-j3-c'] },
    exercices: {
      's13-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois : le balancement, coupé par des triolets et par des silences.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesures 1 et 2 : balance, puis triolets', 'Le shuffle à quatre notes. Puis « 1-o-let, 2 », deux fois, sur La.', R('1/8t 1 1 1/4 1/8t 1 1 1/4')],
          ['Mesure 3 : le shuffle à deux notes', 'Sur Ré : Ré, index case 5, puis La, annulaire case 7.', M('5.3/1 7.2/3', [0, 1])],
          ['Mesure 4 : deux notes qui surprennent', 'Tais-toi sur « 1 », joue sur « let ». La même chose sur le temps suivant, puis une noire sur « 3 ».', R('r/4t 1/8t r/4t 1/8t 5/4 r')],
        ],
        suite: 'Garde « 1-o-let » dans ta tête : à la mesure 4, tu ne joues que les « let ».',
        voir: [3, 4], pourquoi: 'La mesure 4 est la plus surprenante. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme', compte: true,
        basse: grid('A5 A5 D D A5 A5 D D', BALANCE),
        accords: 'A7 A7 D7 D7 A7 A7 D7 D7', batterie: 'shuffle',
      },
    },
    morceau: 'Joue ces quatre versions dans l’ordre. Commence par la plus simple, puis chaque grille en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...PRIDE_AND_JOY, accroche: 'S’il te reste 5 minutes : joue la même grille, plus lentement et sans la chanson.',
      etapes: ['Arrête la chanson. Joue le blues en Mi : Mi et La à vide, Si case 2 sur la corde de La.', 'Une fondamentale par mesure d’abord, puis « longue, courte » sur chaque temps.', 'Relance la chanson et écoute seulement la basse : entends-tu le même balancement ?'],
    },
  },
  'S13-J6': {
    aujourdhui: 'La fin du mois 3 ! Tu mesures ton chemin depuis la semaine 8, tu joues ton défi, puis tu donnes ton concert.',
    rappels: { 's13-j6-r08defi': ['S08-J6', 's08-j6-defi'] },
    exercices: {
      's13-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Le balancement revient tout seul après chaque triolet.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier, avec les deux notes sur « let » à la mesure 4. Rejoue-la une fois.', R('r/4t 1/8t r/4t 1/8t 5/4 r')],
          ['Mesure 5 : deux triolets sur Mi', 'Six fois Mi, index case 7, puis Si, annulaire case 9, tenu deux temps.', M('7.3/1 9.2/3', [0, 1])],
          ['Mesure 7 : l’accord en triolet', 'La, Do#, Mi dans un seul temps, puis La aigu en noire. Et on recommence.', M('5.4/2 4.3/1 7.3/4 7.2/4', [0, 1, 2, 3])],
        ],
        suite: 'Voici la fin : l’accord de La en triolets, puis La, Mi et un long La.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: 'forme', compte: true,
        basse: grid('A5 A5 D D E7 D A5 A5', [...BALANCE, '1/8t 1 1 1 1 1 5/2', '1/4t 1/8t 3/4t 3/8t 5/4 3', '1/8t 3 5 8/4 1/8t 3 5 8/4', '1/4 5 1/2']),
        accords: 'A7 A7 D7 D7 E7 D7 A7 A7', batterie: 'shuffle',
      },
    },
  },
  // ───────────── SEMAINE 14 : quatre notes par temps, puis la note étouffée ─────────────
  'S14-J1': {
    aujourdhui: 'Le mois 4 commence. Tu apprends à couper un temps en quatre, très lentement : c’est le rythme du funk.',
    comprendre: {
      texte: 'Quatre notes égales dans un temps sont des doubles croches. Dis « 1 e et a » : quatre mots, quatre notes. Tu peux aussi n’en jouer que trois : deux rapides, puis une plus longue sur « et ».',
      motif: `${DOUBLES} | ${DEUX_ET_UNE}`, titre: 'Quatre notes, puis trois', intro: 'Touche un dessin : les deux durent un temps.', remarque: 'Deux barres relient les doubles croches. C’est rapide même à petite vitesse : commence vraiment lentement.',
    },
    rappels: { 's14-j1-r13a': ['S13-J1', 's13-j1-a'] },
    exercices: {
      's14-j1-a': {
        nom: 'Un temps rapide, un temps calme',
        description: 'Sur les cordes à vide : la main gauche se repose, tu ne penses qu’à la main droite. Quatre notes, puis une seule.',
        critere: 'Les quatre notes sont égales, et ton avant-bras reste souple jusqu’au bout.',
        gestes: [
          ['Dis-le avant de le jouer', '« 1 e et a, 2 ». Ton pied tape seulement sur les chiffres.', R('1/16 1 1 1 1/4 1/16 1 1 1 1/4')],
          ['Index, majeur, index, majeur', 'Des mouvements minuscules : le doigt quitte à peine la corde.', D(4, 'micro', 'index')],
          ['Souffle sur la noire', 'Relâche toute la main pendant la note longue. Le groupe suivant commence avec le majeur : c’est normal.', D(4, 'micro', 'majeur')],
        ],
        suite: 'La même mesure, deux fois. Vérifie que tes doigts alternent sans jamais se répéter.',
        compte: true,
        basse: grid('E E A A D0 D0 E E', '1/16 1 1 1 1/4 1/16 1 1 1 1/4'),
        accords: 'E E A A D D E E', batterie: 'rock',
      },
      's14-j1-b': {
        nom: 'Deux rapides, une longue',
        description: 'Trois notes par temps, mais pas égales : deux rapides, puis une qui dure deux fois plus. Le temps 4 te laisse souffler.',
        critere: 'La note longue tombe toujours sur « et », au milieu du temps.',
        gestes: [
          ['« 1 e ET »', 'Joue sur « 1 », sur « e », puis sur « et ». Rien sur « a » : la note continue.', R(DEUX_ET_UNE)],
          ['Appuie-toi sur le « et »', 'Tu le connais depuis les croches. Les deux rapides viennent seulement remplir le début du temps.', R(HUIT)],
          ['Une seule case par mesure', 'Mi à vide, puis Sol case 3 et La case 5 avec l’index. La main gauche ne fait presque rien.', M('0.4/0 3.4/1 5.4/1', [0, 1, 2])],
        ],
        suite: 'Trois fois « rapide, rapide, longue », puis une noire. Ne raccourcis pas la longue.',
        gauche: 'forme', compte: true,
        basse: grid('Em Em G A5 Em Em G A5', '1/16 1 1/8 1/16 1 1/8 1/16 1 1/8 1/4'),
        accords: 'Em Em G A Em Em G A', batterie: 'funk',
      },
    },
    morceau: 'Ton nouveau morceau : un funk lent. Aujourd’hui, peu de notes et beaucoup de silences. Au milieu, il ne reste que toi et la batterie.',
    versions: ['simple'],
    chanson: GOOD_TIMES,
  },
  'S14-J2': {
    aujourdhui: 'Tu ajoutes une deuxième note à tes doubles croches, puis tu découvres la note étouffée : un petit « toc », sans vraie note.',
    rappels: { 's14-j2-r08b': ['S08-J3', 's08-j3-b'] },
    exercices: {
      's14-j2-a': {
        nom: 'Quatre rapides, puis on saute',
        description: 'Quatre fois la même note, puis la quinte. Quatre fois encore, puis l’octave. La main gauche prépare le saut pendant les rapides.',
        critere: 'La note du saut arrive juste sur le temps, sans retard.',
        gestes: [
          ['Trois doigts déjà en place', 'La, index case 5. Mi, annulaire case 7. La aigu, auriculaire case 7.', M('5.4/1 7.3/3 7.2/4', [0, 1, 2])],
          ['Le saut tombe sur 2 et sur 4', '« 1 e et a, 2 » : la noire arrive avec ton pied.', R('1/16 1 1 1 1/4 1/16 1 1 1 1/4')],
          ['Quand ça durcit, arrête-toi', 'Secoue la main, attends quelques secondes, puis repars plus lentement. C’est comme ça que l’endurance vient.', D(4, 'micro', 'index')],
        ],
        suite: 'La, quinte, La, octave. Pose l’annulaire et l’auriculaire avant d’en avoir besoin.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m G G C C A5m A5m', '1/16 1 1 1 5/4 1/16 1 1 1 8/4'),
        accords: 'Am Am G G C C Am Am', batterie: 'funk',
      },
      's14-j2-c': {
        nom: 'Un « toc » avant l’octave',
        description: 'Une seule note étouffée par mesure, juste avant le temps 3. On l’appelle une note fantôme : on la sent plus qu’on ne l’entend.',
        critere: 'Le « toc » est plus doux que les autres, et on n’y entend aucune note.',
        gestes: [
          ['Étouffe la corde', 'Relâche la pression, et laisse au moins deux doigts posés sur la corde, sans appuyer.', avecSon(M('5.4/1 6.4/2 7.4/3', [0, 1, 2]), 'toc')],
          ['Joue-la quand même', 'La main droite joue comme d’habitude, mais plus doucement. Tu entends « toc ».', avecSon(D(4, 'micro', 'majeur'), 'toc')],
          ['Sa place : le « et » de 2', 'Sur la partition, elle a une croix à la place de la tête. Joue d’abord la ligne sans elle.', R('1/4 1/8 x 1/4 r')],
        ],
        suite: 'Note, note, « toc », octave, silence. Le « toc » te pousse vers l’octave.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m G G A5m A5m G G', '1/4 1/8 x 8/4 r'),
        accords: 'Am Am G G Am Am G G', batterie: 'funk',
      },
    },
    morceau: 'Le couplet, version complète : « rapide, rapide, longue », puis un silence, puis deux notes. Ne remplis surtout pas le silence.',
    versions: ['section-a'],
  },
  'S14-J3': {
    aujourdhui: 'Tu fais respirer le motif « rapide, rapide, longue », puis tu places un « toc » sur deux « et » de suite.',
    rappels: { 's14-j3-r12b': ['S12-J3', 's12-j3-b'] },
    exercices: {
      's14-j3-b': {
        nom: 'Un motif, une réponse',
        description: 'Deux temps qui posent la question, deux temps qui répondent plus haut, avec la quinte et l’octave.',
        critere: 'Les deux notes rapides restent nettes, même quand la main gauche bouge.',
        gestes: [
          ['Un temps rapide, un temps calme', '« 1 e ET, 2 ». La noire te laisse préparer la suite.', R('1/16 1 1/8 1/4 1/16 1 1/8 1/4')],
          ['La réponse monte', 'Sur Sol : Sol, index case 3. Ré, annulaire case 5. Sol aigu, auriculaire case 5.', M('3.4/1 5.3/3 5.2/4', [0, 1, 2])],
          ['Sur Mi, la case 2', 'Mi à vide, puis Si et Mi aigu, tous les deux case 2. Couche le majeur pour attraper les deux cordes.', M('0.4/0 2.3/2 2.2/2', [0, 1, 2])],
        ],
        suite: 'De Mi à Sol, la main avance de deux cases environ. Pars pendant la dernière noire de Mi.',
        voir: [2, 3], pourquoi: 'C’est là que tu passes de la corde à vide aux cases.', gauche: 'forme', compte: true,
        basse: grid('Em Em G A5 Em Em G A5', '1/16 1 1/8 1/4 1/16 1 5/8 8/4'),
        accords: 'Em Em G A Em Em G A', batterie: 'funk',
      },
      's14-j3-c': {
        nom: 'Note, toc, note, toc',
        description: 'Deux « tocs » par mesure, sur les « et ». La main droite joue des croches régulières : c’est la main gauche qui décide de ce qu’on entend.',
        critere: 'Les vraies notes ressortent, les « tocs » restent derrière.',
        gestes: [
          ['Appuie, relâche, appuie, relâche', 'Vraie note sur « 1 », « toc » sur « et ». Les doigts restent toujours en contact avec la corde.', R('1/8 x 1 x 1/4 r')],
          ['La main droite ne change rien', 'Index sur les vraies notes, majeur sur les « tocs », deux fois plus doucement.', avecSon(D(4, 'micro', 'majeur'), 'toc')],
          ['L’octave conclut', 'Sol, index case 3, puis Sol aigu, auriculaire case 5. Ensuite, silence.', M('3.4/1 5.2/4', [0, 1])],
        ],
        suite: 'Si tu entends un petit son aigu à la place du « toc », pose un doigt de plus sur la corde.',
        gauche: 'forme', compte: true,
        basse: grid('G G A5m A5m C C D D', '1/8 x 1 x 8/4 r'),
        accords: 'G G Am Am C C D D', batterie: 'funk',
      },
    },
    morceau: 'Deux parties aujourd’hui. Le refrain, avec un « toc » avant le temps 3. Ensuite « Basse et batterie » : le piano se tait, tout repose sur toi.',
    versions: ['section-b', 'section-c'],
  },
  'S14-J4': {
    aujourdhui: 'Tu lis des doubles croches, tu relis une ancienne ligne, puis tu apprends à prendre de l’élan vers le « 1 ».',
    rappels: { 's14-j4-r10lecture': ['S10-J4', 's10-j4-lecture'] },
    exercices: {
      's14-j4-lecture': {
        description: 'La tablature est cachée. Repère d’abord où tombent les temps et frappe le rythme, puis joue. Touche l’œil pour vérifier.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Une barre ou deux barres', 'Une barre : des croches, deux par temps. Deux barres : des doubles croches, quatre par temps.', R('1/8 1 1/16 1 1 1 1/2')],
          ['Le rythme de la mesure 1', 'Quatre rapides, une noire, deux fois. Frappe-le dans tes mains en disant « 1 e et a ».', R('1/16 1 1 1 1/4 1/16 1 1 1 1/4')],
          ['Les notes ne bougent pas', 'Dans un groupe rapide, c’est presque toujours la même note. Ici : Mi, Sol, La, Si.', P([28, 31, 33, 35], [0, 1, 2, 3])],
        ],
        suite: 'Lis le premier son de chaque groupe, puis laisse la main droite faire le reste.',
        noms: 'seuls', portee: true, compte: true,
        basse: read('E1/16 E1 E1 E1 G1/4 A1/16 A1 A1 A1 B1/4 | D2/16 D2 D2/8 C2/16 C2 C2/8 B1/4 A1 | G1/4 G1/16 G1 G1 G1 A1/4 B1 | E1/2 r | G1/16 G1 A1 A1 B1/4 D2/16 D2 B1/8 A1/4 | C2/16 C2 C2/8 B1/4 A1/16 A1 A1/8 G1/4 | E1/16 E1 G1/8 A1/4 B1/8 A1 G1/4 | E1/1'),
        accords: 'Em D G Em G C Em Em', batterie: 'calme',
      },
      's14-j4-a': {
        nom: 'De l’élan vers le « 1 »',
        description: 'Trois noires calmes, puis quatre notes rapides sur le temps 4 : elles te poussent vers la mesure suivante.',
        critere: 'Le « 1 » qui suit les notes rapides tombe exactement avec la batterie.',
        gestes: [
          ['Le rapide passe à la fin', '« 1, 2, 3, 4 e et a ». Jusqu’ici, les notes rapides ouvraient la mesure. Cette fois, elles la ferment.', R('1/4 1 1 1/16 1 1 1')],
          ['Pense aux quatre dès le début', 'Dis « e et a » dans ta tête sur les noires aussi. Le temps 4 ne te surprendra plus.', R('1/4 1 1 1')],
          ['Atterris, puis respire', 'La mesure suivante : La, La, Mi, silence. Relâche la main pendant ce silence.', M('5.4/1 7.3/3', [0, 1])],
        ],
        suite: 'Vise le « 1 » de la mesure 2. Les notes rapides y conduisent, elles ne doivent pas l’avancer.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m C C G G A5m A5m', ['1/4 1 1 1/16 1 1 1', '1/4 1 5 r']),
        accords: 'Am Am C C G G Am Am', batterie: 'rock',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-c', 'entier'],
  },
  'S14-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « Funk à plumes ».',
    rappels: { 's14-j5-r10c': ['S10-J3', 's10-j3-c'] },
    exercices: {
      's14-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois. Un motif court, sur trois accords, avec des « tocs » et des silences.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesure 1 : le motif', '« 1 e ET », une vraie note sur « 2 », un « toc » sur « et », la quinte, puis silence.', R(FUNK_LENT[0].replace('5/4', '1/4'))],
          ['Mesure 3 : le même, sur La', 'La, index case 5, et Mi, annulaire case 7. Le rythme est exactement celui de la mesure 1.', M('5.4/1 7.3/3', [0, 1])],
          ['Mesure 4 : quatre notes, puis on monte', 'Si, index case 7. Fa#, annulaire case 9. Si aigu, auriculaire case 9.', M('7.4/1 9.3/3 9.2/4', [0, 1, 2])],
        ],
        suite: 'La main avance de deux cases pendant le silence de la mesure 3. Profites-en.',
        voir: [3, 4], pourquoi: 'C’est là que la main se déplace. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme', compte: true,
        basse: grid('Em Em A5m B7m Em Em A5m B7m', FUNK_LENT),
        accords: 'Em Em Am Bm Em Em Am Bm', batterie: 'funk',
      },
    },
    morceau: 'Joue ces cinq versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'section-c', 'entier'],
    chanson: {
      ...GOOD_TIMES, accroche: 'S’il te reste 5 minutes : reprends-la, et mets un peu de rythme sur tes deux notes.',
      etapes: ['Arrête la chanson. Joue Mi, puis La, à vide, en noires, avec un silence sur « 4 ».', 'Relance-la et joue la même chose : trois noires, un silence.', 'Écoute ensuite la vraie basse, sans jouer : où laisse-t-elle des trous ?'],
    },
  },
  'S14-J6': {
    aujourdhui: 'C’est le jour du défi : un funk au ralenti. Bien placé et lent, il sonne mieux que rapide et flou.',
    rappels: { 's14-j6-r13defi': ['S13-J6', 's13-j6-defi'] },
    exercices: {
      's14-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Les notes rapides restent égales et la main reste souple.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : Mi, Mi, La, puis Si. Rejoue-la une fois.', M('7.4/1 9.3/3 9.2/4', [0, 1, 2])],
          ['Mesure 6 : sans les rapides', 'Une noire sur La, une croche, un « toc », la quinte. C’est le rythme de la mesure 2, sur un autre accord.', R('1/4 1/8 x 1/4 r')],
          ['Compte jusqu’au bout', 'Garde « 1 e et a » dans ta tête, même pendant les silences et sur la dernière note.', R(DOUBLES)],
        ],
        suite: 'Voici la fin : Si monte à l’octave, puis un long Mi à vide.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: 'forme', compte: true,
        basse: grid('Em Em A5m B7m Em A5m B7m Em', [...FUNK_LENT, FUNK_LENT[0], FUNK_LENT[1], FUNK_LENT[3], '1/1']),
        accords: 'Em Em Am Bm Em Am Bm Em', batterie: 'funk',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 15 : une seule attaque, deux notes ─────────────
  'S15-J1': {
    aujourdhui: 'Jusqu’ici, ta main droite jouait chaque note. Aujourd’hui, ta main gauche en fait sonner toute seule : la ligne se met à couler.',
    comprendre: {
      texte: 'Tu attaques une note, et la suivante sonne sans la main droite. Il y a trois façons de le faire : un doigt tombe sur la corde, un doigt s’en décroche, ou un doigt glisse.',
      nom: 'Une attaque, deux notes', retenir: 'Un arc ou un trait entre deux notes : la main droite ne joue que la première.',
      gestes: [
        ['Un doigt tombe : hammer-on', 'Joue Ré, index case 5. Puis laisse tomber l’annulaire case 7, vite, tout près de la barre : la note monte toute seule.', M('5.3/1 7.3/3', [0, 1], 'arc')],
        ['Un doigt se décroche : pull-off', 'Pose les deux doigts et joue la case 7. Retire l’annulaire en tirant un peu la corde vers le sol : la case 5 sonne.', M('5.3/1 7.3/3', [1, 0], 'arc')],
        ['Un doigt glisse : slide', 'Joue la case 5 avec l’index, puis avance jusqu’à la case 7 sans relâcher. Le doigt emmène toute la main.', M('5.3/1 7.3/1', [0, 1], 'glisse')],
      ],
      remarque: 'Sur la partition, un arc relie les deux notes quand un doigt tombe ou se décroche. Un trait penché veut dire : glisse.',
    },
    rappels: { 's15-j1-r14a': ['S14-J1', 's14-j1-a'] },
    exercices: {
      's15-j1-a': {
        nom: 'Une mesure monte, une mesure descend',
        description: 'Mesure 1 : l’annulaire tombe. Mesure 2 : il se décroche. Entre deux, une note normale te laisse préparer les doigts.',
        critere: 'La deuxième note est aussi forte que la première.',
        gestes: [
          ['La note de départ', 'La, index case 5, corde de Mi. L’index sert ensuite une corde plus loin, à la même case.', M('5.4/1 5.3/1', [0, 1])],
          ['L’annulaire tombe', 'Vise juste derrière la barre. C’est la vitesse qui fait le son, pas la force.', M('5.3/1 7.3/3', [0, 1], 'arc')],
          ['L’annulaire se décroche', 'L’index est déjà posé case 5 avant de commencer. S’il bouge, la deuxième note s’éteint.', M('5.3/1 7.3/3', [1, 0], 'arc')],
        ],
        suite: 'Sous chaque arc, la main droite joue une seule fois. La deuxième note vient de ta main gauche.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm E7m E7m A5m A5m', ['1/4 4h/8 5 1/4 4h/8 5', '1/4 5h/8 4 1/4 5h/8 4']),
        accords: 'Am Am Dm Dm Em Em Am Am', batterie: 'calme',
      },
      's15-j1-b': {
        nom: 'Glisser de deux cases',
        description: 'Une note de départ, puis un glissé vers l’aigu, puis un silence pour ramener la main. Tout se joue avec l’index.',
        critere: 'Tu arrives pile sur la case 7, et le son ne s’arrête pas en route.',
        gestes: [
          ['Garde la pression', 'Si le doigt se relâche pendant le trajet, la note s’éteint. Appuie juste assez pour que le son continue.', M('5.3/1 7.3/1', [0, 1], 'glisse')],
          ['Regarde la case d’arrivée', 'Pas ton doigt : la case 7. Le pouce suit derrière le manche, sans rester accroché.', M('5.2/1 7.2/1', [0, 1], 'glisse')],
          ['Le glissé dure un temps', 'Attaque sur « 2 », arrive sur « 3 ». Le silence du temps 4 te ramène case 5.', R('1/4 1 1 r')],
        ],
        suite: 'Le trait penché relie le départ et l’arrivée. Attaque seulement le départ.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm A5m A5m Dm Dm', ['1/4 4s 5 r', '1/4 b7s 8 r']),
        accords: 'Am Am Dm Dm Am Am Dm Dm', batterie: 'pop',
      },
    },
    morceau: 'Ton nouveau morceau : un riff sombre et souple, en La mineur. Aujourd’hui, joue la version simple, sans aucune note liée.',
    versions: ['simple'],
    chanson: COME_TOGETHER,
  },
  'S15-J2': {
    aujourdhui: 'Tu montes et tu descends dans la même mesure, puis tu joues un vrai riff : d’abord sans les arcs, ensuite avec.',
    rappels: { 's15-j2-r09a': ['S09-J2', 's09-j2-a'] },
    exercices: {
      's15-j2-a': {
        nom: 'Tombe, puis décroche',
        description: 'Hier, une mesure pour chaque geste. Aujourd’hui, les deux dans la même mesure, sur deux cordes différentes.',
        critere: 'On n’entend pas quelle note vient de la main droite et laquelle vient de la main gauche.',
        gestes: [
          ['D’abord, l’annulaire tombe', 'Corde de La : index case 5, puis annulaire case 7.', M('5.3/1 7.3/3', [0, 1], 'arc')],
          ['Ensuite, il se décroche', 'Corde de Ré : les deux doigts sont posés, l’annulaire s’en va, l’index reste.', M('5.2/1 7.2/3', [1, 0], 'arc')],
          ['Deux attaques seulement', 'Pour ces quatre notes, la main droite ne joue que deux fois : sur « 2 » et sur « 3 ».', R('1/4 1/8 1 1 1 1/4')],
        ],
        suite: 'Les croches restent égales. Le piège : lâcher la deuxième note trop tôt.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm E7m E7m A5m A5m', '1/4 4h/8 5 8h b7 5/4'),
        accords: 'Am Am Dm Dm Em Em Am Am', batterie: 'pop',
      },
      's15-j2-c': {
        nom: 'Le riff, d’abord sans les arcs',
        description: 'Joue une fois toutes les notes avec la main droite. Quand le rythme est sûr, ajoute les arcs, sans rien changer d’autre.',
        critere: 'Avec ou sans les arcs, le rythme est exactement le même.',
        gestes: [
          ['Le rythme avant tout', 'Des croches partout, avec un trou sur « 3 ». Frappe-le, puis joue-le sur une seule note.', R('1/8 1 1 1 r 1 1 1')],
          ['Premier arc : corde de La', 'Il commence sur « 2 ». L’annulaire tombe sur le « et ».', M('5.3/1 7.3/3', [0, 1], 'arc')],
          ['Deuxième arc : corde de Ré', 'Il commence juste après le silence, sur « et ». L’annulaire tombe pile sur « 4 ».', M('5.2/1 7.2/3', [0, 1], 'arc')],
        ],
        suite: 'Le deuxième arc arrive sur « 4 » : ton doigt tombe exactement quand ton pied tape.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm A5m E7m Dm A5m', '1/8 1 4h 5 r b7h 8 5'),
        accords: 'Am Am Dm Dm Am Em Dm Am', batterie: 'syncope',
      },
    },
    morceau: 'Le riff, version complète : tu viens de l’apprendre. Ici, il se termine par une note et un silence toutes les quatre mesures.',
    versions: ['section-a'],
  },
  'S15-J3': {
    aujourdhui: 'Tu glisses maintenant vers le grave, puis tu inventes des réponses avec une seule note liée.',
    rappels: { 's15-j3-r13b': ['S13-J1', 's13-j1-b'] },
    exercices: {
      's15-j3-b': {
        nom: 'Glisser vers le grave',
        description: 'Le doigt part de la case 7 et recule jusqu’à la case 5. En arrivant, ta main est déjà en place pour la suite.',
        critere: 'La note d’arrivée est juste, et on l’entend encore clairement.',
        gestes: [
          ['Pars de la case 7', 'Avec l’index, cette fois : toute la main est deux cases plus loin.', M('5.3/1 7.3/1', [1, 0], 'glisse')],
          ['Descendre éteint plus vite', 'Le son faiblit en reculant. Attaque la première note un peu plus franchement.', D(3, 4, 'index')],
          ['Tu arrives chez toi', 'Index case 5 : la note suivante est juste à côté, sur la corde de Mi, à la même case.', M('5.3/1 5.4/1', [0, 1])],
        ],
        suite: 'Entre deux glissés, ta main remonte de deux cases. Fais-le pendant le silence ou la note longue.',
        gauche: { 5: 1, 7: 1, 9: 1 }, compte: true,
        basse: grid('A5m A5m Dm Dm A5m A5m Dm Dm', ['5s/4 4 1 r', '8s/4 b7 1/2']),
        accords: 'Am Am Dm Dm Am Am Dm Dm', batterie: 'pop',
      },
      's15-j3-c': {
        nom: 'Question liée, réponse libre', libre: true,
        description: 'Joue la question, puis réponds dans la mesure marquée « À toi ». Une seule note liée suffit, et laisse un silence.',
        critere: 'Ta réponse contient une seule liaison et un vrai silence.',
        gestes: [
          ['Ta réserve : cinq notes', 'La pentatonique de la semaine 5. Sur les cordes de La et de Ré, les cases 5 et 7 sont parfaites pour les arcs.', M('5.4/1 8.4/4 5.3/1 7.3/3 5.2/1 7.2/3', [0, 1, 2, 3, 4, 5])],
          ['Un exemple de réponse', 'Corde de Ré : joue la case 7, décroche vers la case 5, puis silence. Écoute, imite, puis change.', M('5.2/1 7.2/3', [1, 0], 'arc')],
          ['Quand l’accord passe à Ré', 'La même forme, une corde plus loin. Tes doigts ne changent pas.', M('5.3/1 5.2/1 7.2/3', [0, 1, 2])],
        ],
        suite: 'La question s’arrête sur « 3 ». Le silence de « 4 » te laisse penser à ta réponse.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm A5m A5m Dm Dm', ['1/8 1 4h 5 1/4 r', 'r/1']),
        accords: 'Am Am Dm Dm Am Am Dm Dm', batterie: 'pop',
      },
    },
    morceau: 'Deux parties aujourd’hui. Le refrain : un arc sur le dernier temps, puis un glissé à la mesure suivante. Ensuite le pont, tout doucement.',
    versions: ['section-b', 'section-c'],
  },
  'S15-J4': {
    aujourdhui: 'Tu lis des octaves, tu relis une ancienne ligne, puis tu fais sonner trois notes avec une seule attaque.',
    rappels: { 's15-j4-r11lecture': ['S11-J4', 's11-j4-lecture'] },
    exercices: {
      's15-j4-lecture': {
        description: 'La tablature est cachée. Tu lis la même note en bas, puis en haut de la portée. Touche l’œil pour vérifier.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Le même nom, deux places', 'Mi grave et Mi aigu, Sol grave et Sol aigu : une octave les sépare.', P([28, 40, 31, 43], [0, 1, 2, 3])],
          ['Une note nouvelle : Fa aigu', 'Sur la ligne 4, entre les deux points de la clé. Sur le manche : corde de Ré, case 3.', P([40, 41, 43], [1])],
          ['La et son octave', 'La à vide, puis La aigu, tout en haut : corde de Sol, case 2.', P([33, 45], [0, 1])],
        ],
        suite: 'Grave, aigu, grave, aigu. Repère le grand saut, puis dis seulement un nom : c’est le même.',
        noms: 'seuls', portee: true, compte: true,
        basse: read('E1/4 E2 E1 E2 | G1 G2 G1 G2 | A1/8 A1 A2/4 A1/8 A1 A2/4 | G1/8 G2 G1 G2 E1/2 | F1/4 F2 G1 G2 | A1/8 A2 A1 A2 E2/4 E1 | B1/4. B1/8 A1/4 G1 | E1/4 E2 E1/2'),
        accords: 'Em G Am G F Am Em Em', batterie: 'calme',
      },
      's15-j4-a': {
        nom: 'Une attaque, trois notes',
        description: 'L’annulaire tombe, puis se décroche aussitôt. La main droite n’a joué qu’une seule fois.',
        critere: 'Tu entends bien trois notes, et la troisième ne disparaît pas.',
        gestes: [
          ['Tombe et repars', 'Case 5, case 7, case 5. L’index reste appuyé du début à la fin.', M('5.3/1 7.3/3', [0, 1], 'arc')],
          ['Tire un peu en repartant', 'L’annulaire ne se lève pas tout droit : il accroche la corde vers le sol, sinon la troisième note est muette.', M('5.3/1 7.3/3', [1, 0], 'arc')],
          ['Court, court, long', 'Les trois notes : « 2 », « et », puis « 3 », que tu tiens un temps entier.', R('1/4 1/8 1 1/4 1')],
        ],
        suite: 'Deux arcs qui se suivent : une attaque sur « 2 », et plus rien avant « 4 ».',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm E7m E7m A5m A5m', ['1/4 4h/8 5h 4/4 1', '1/4 b7h/8 8h b7/4 5']),
        accords: 'Am Am Dm Dm Em Em Am Am', batterie: 'pop',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-c', 'entier'],
  },
  'S15-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « Le chat du toit ».',
    rappels: { 's15-j5-r11c': ['S11-J3', 's11-j3-c'] },
    exercices: {
      's15-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois. Les trois gestes de la semaine, dans une seule phrase.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesures 1 et 3 : l’annulaire tombe', 'Deux arcs de suite, sur deux cordes. Puis la quinte, une vraie note, sur « 4 ».', M('5.3/1 7.3/3', [0, 1], 'arc')],
          ['Mesure 2 : il se décroche', 'Corde de Ré, puis corde de La. Ensuite La, tenu deux temps.', M('5.2/1 7.2/3', [1, 0], 'arc')],
          ['Mesure 4 : l’index glisse', 'Corde de Sol, de la case 5 à la case 7. Un seul doigt, une seule attaque.', M('5.1/1 7.1/1', [0, 1], 'glisse')],
        ],
        suite: 'À la mesure 4, tout se fait avec l’index. Le silence te ramène au début.',
        voir: [3, 4], pourquoi: 'On y voit les arcs, puis le glissé. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm A5m A5m Dm Dm', LIEES),
        accords: 'Am Am Dm Dm Am Am Dm Dm', batterie: 'pop',
      },
    },
    morceau: 'Joue ces cinq versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'section-c', 'entier'],
    chanson: {
      ...COME_TOGETHER, accroche: 'S’il te reste 5 minutes : reprends-la, et cherche à l’oreille où la basse glisse.',
      etapes: ['Écoute seulement le début, sans jouer. Entends-tu la basse monter en glissant ?', 'Chante cette montée, puis cherche-la sur la corde de Ré, avec un seul doigt.', 'Relance la chanson et reprends ton Ré long pendant le couplet.'],
    },
  },
  'S15-J6': {
    aujourdhui: 'C’est le jour du défi : une ligne qui coule du début à la fin. Joue-la d’abord sans aucun arc, puis ajoute-les.',
    rappels: { 's15-j6-r14defi': ['S14-J6', 's14-j6-defi'] },
    exercices: {
      's15-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Les notes liées sonnent aussi fort que les autres.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : tomber, décrocher, tomber, glisser. Rejoue-la une fois.', M('5.3/1 7.3/3', [0, 1], 'arc')],
          ['Mesure 6 : décroche, puis glisse', 'L’annulaire se décroche sur la corde de La. Une note grave, puis l’index glisse sur la corde de Ré.', M('5.2/1 7.2/1', [0, 1], 'glisse')],
          ['Retrouve la case 5', 'Le glissé t’a emmené case 7. La mesure suivante commence case 5 : recule toute la main d’un coup.', M('7.2/1 5.3/1', [0, 1])],
        ],
        suite: 'Voici la fin : deux arcs sur Ré, puis un long La.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm A5m A5m Dm A5m', [...LIEES, LIEES[0], '5h/8 4 1/4 b7s 8', LIEES[0], '1/1']),
        accords: 'Am Am Dm Dm Am Am Dm Am', batterie: 'pop',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le riff revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 16 : le galop, longue, courte, courte ─────────────
  'S16-J1': {
    aujourdhui: 'Tu apprends le rythme le plus célèbre du heavy metal : le galop. Une longue, deux courtes, comme les sabots d’un cheval.',
    comprendre: {
      texte: 'En semaine 14, tu jouais « rapide, rapide, longue ». Le galop fait le contraire : une longue sur le chiffre, puis deux rapides sur « et » et sur « a ». Dis « 1… et a, 2… et a ».',
      nom: 'Le galop', retenir: 'Galop : longue, courte, courte. À l’envers : courte, courte, longue.',
      motif: `${GALOP4} | ${DEUX_ET_UNE}`, titre: 'Le galop, puis son contraire', intro: 'Touche un dessin : les deux durent un temps.', remarque: 'Ce ne sont pas trois notes égales, comme dans un triolet : la première dure autant que les deux autres réunies.',
    },
    rappels: { 's16-j1-r15a': ['S15-J1', 's15-j1-a'] },
    exercices: {
      's16-j1-a': {
        nom: 'Un galop, un repos',
        description: 'Sur les cordes à vide, pour ne penser qu’à la main droite. Un temps de galop, puis une noire où tu relâches tout.',
        critere: 'Les deux courtes sont aussi nettes que la longue.',
        gestes: [
          ['Dis-le avant de le jouer', '« 1… et a, 2 ». Laisse un petit vide après le chiffre : c’est la longue qui dure.', R('1/8 1/16 1 1/4 1/8 1/16 1 1/4')],
          ['Près du chevalet', 'Là, la corde est plus ferme : ton doigt rebondit et repart plus vite. Garde l’épaule basse.', { type: 'zone', montre: 2 }],
          ['Index, majeur, index', 'Puis le majeur joue la noire, et le galop suivant repart avec l’index. Ne répète jamais le même doigt.', D(4, 'micro', 'index')],
        ],
        suite: 'Deux galops par mesure, tous les deux lancés par l’index. Souffle sur chaque noire.',
        compte: true,
        basse: grid('E E A A D0 D0 E E', '1/8 1/16 1 1/4 1/8 1/16 1 1/4'),
        accords: 'E E A A D D E E', batterie: 'rock',
      },
      's16-j1-b': {
        nom: 'Le galop, puis son contraire',
        description: 'Un galop, une noire. Un galop à l’envers, une noire. La noire te laisse le temps de changer d’idée.',
        critere: 'On entend clairement deux rythmes différents.',
        gestes: [
          ['Longue, courte, courte', 'Le galop. La longue tombe avec ton pied.', R(GALOP4)],
          ['Courte, courte, longue', 'À l’envers : c’est « rapide, rapide, longue », que tu connais depuis la semaine 14.', R(DEUX_ET_UNE)],
          ['Prépare-toi sur « 2 »', 'Pendant la noire, dis déjà le rythme suivant dans ta tête.', R('1/8 1/16 1 1/4 1/16 1 1/8 1/4')],
        ],
        suite: 'Seule la place de la longue change : au début du temps 1, à la fin du temps 3.',
        gauche: 'forme', compte: true,
        basse: grid('Em Em G A5 Em Em G A5', '1/8 1/16 1 1/4 1/16 1 1/8 1/4'),
        accords: 'Em Em G A Em Em G A', batterie: 'rock',
      },
    },
    morceau: 'Ton nouveau morceau : un rock qui charge. Aujourd’hui, seulement des noires. Avant la fin, la musique se calme, mais la vitesse ne change pas.',
    versions: ['simple'],
    chanson: TROOPER,
  },
  'S16-J2': {
    aujourdhui: 'Tu tiens le galop pendant une mesure entière, puis tu l’utilises dans un riff, avec deux notes pour respirer.',
    rappels: { 's16-j2-r10b': ['S10-J3', 's10-j3-b'] },
    exercices: {
      's16-j2-a': {
        nom: 'Une mesure entière de galop',
        description: 'Quatre galops de suite, puis une mesure presque vide pour récupérer. C’est comme ça que l’endurance se construit.',
        critere: 'Ton avant-bras reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['Quatre galops sans pause', 'Chaque longue tombe avec ton pied. Accroche-toi à elle, les courtes suivent.', R(GALOP4)],
          ['Tes doigts changent de départ', 'Trois notes par temps : le premier galop part avec l’index, le suivant avec le majeur. Laisse faire.', D(4, 'micro', 'majeur')],
          ['Récupère vraiment', 'La mesure suivante : deux noires, la quinte, puis silence. Secoue la main pendant ce silence.', M('5.4/1 7.3/3', [0, 1])],
        ],
        suite: 'Douze notes, puis trois. Si ça durcit pendant la mesure 1, ralentis tout de suite.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m C C G G A5m A5m', [GALOP4, '1/4 1 5 r']),
        accords: 'Am Am C C G G Am Am', batterie: 'galop',
      },
      's16-j2-c': {
        nom: 'Deux galops, puis on respire',
        description: 'Un vrai début de riff : deux temps de galop, puis la quinte et l’octave en noires.',
        critere: 'Les deux noires ne se précipitent pas après le galop.',
        gestes: [
          ['Le rythme de la mesure', '« 1… et a, 2… et a, 3, 4 ». La main droite travaille deux temps, puis se repose deux temps.', R('1/8 1/16 1 1/8 1/16 1 1/4 1')],
          ['La main gauche ne bouge qu’à « 3 »', 'Sur Sol : index case 3, puis annulaire et auriculaire case 5.', M('3.4/1 5.3/3 5.2/4', [0, 1, 2])],
          ['Sur Mi, la case 2', 'Mi à vide, puis Si et Mi aigu. Couche le majeur sur les deux cordes.', M('0.4/0 2.3/2 2.2/2', [0, 1, 2])],
        ],
        suite: 'Le galop reste sur une seule note. Les deux noires montent : quinte, puis octave.',
        gauche: 'forme', compte: true,
        basse: grid('Em G A5 Em Em G A5 Em', '1/8 1/16 1 1/8 1/16 1 5/4 8'),
        accords: 'Em G A Em Em G A Em', batterie: 'galop',
      },
    },
    morceau: 'Le riff, version complète : deux galops, deux noires. Toutes les quatre mesures, le galop s’arrête et tu souffles.',
    versions: ['section-a'],
  },
  'S16-J3': {
    aujourdhui: 'Tu passes du galop à son contraire sans aucune pause, puis tu tiens un riff plus long, sans te crisper.',
    rappels: { 's16-j3-r14b': ['S14-J1', 's14-j1-b'] },
    exercices: {
      's16-j3-b': {
        nom: 'Changer de galop sans pause',
        description: 'Deux temps de galop, deux temps à l’envers. Au jour 1, une noire t’aidait à changer. Aujourd’hui, elle a disparu.',
        critere: 'Le changement est net, exactement sur « 3 ».',
        gestes: [
          ['Le point de bascule', 'Le temps 2 finit par deux courtes, le temps 3 commence par deux courtes : quatre rapides de suite.', R('1/8 1/16 1 1/8 1/16 1 1/16 1 1/8 1/16 1 1/8')],
          ['Pense à « 3 »', 'Appuie un tout petit peu plus la première note du temps 3. Elle t’aide à retomber au bon endroit.', D(4, 'micro', 'index')],
          ['Une seule case par mesure', 'Mi à vide, puis Sol case 3 et La case 5 avec l’index. Toute ton attention va à la main droite.', M('0.4/0 3.4/1 5.4/1', [0, 1, 2])],
        ],
        suite: 'Regarde les barres au-dessus des notes : au milieu de la mesure, le dessin se retourne.',
        gauche: 'forme', compte: true,
        basse: grid('Em Em G A5 Em Em G A5', '1/8 1/16 1 1/8 1/16 1 1/16 1 1/8 1/16 1 1/8'),
        accords: 'Em Em G A Em Em G A', batterie: 'rock',
      },
      's16-j3-c': {
        nom: 'Trois galops, puis on monte',
        description: 'Le riff d’hier, avec un galop de plus et des croches à la place des noires. Aux mesures 4 et 8, tu retrouves la version d’hier.',
        critere: 'Tu tiens les huit mesures sans serrer la main.',
        gestes: [
          ['Trois temps, puis deux croches', '« 1… et a, 2… et a, 3… et a, 4 et ». La quinte sur « 4 », l’octave sur « et ».', R('1/8 1/16 1 1/8 1/16 1 1/8 1/16 1 1/8 1')],
          ['Prépare les doigts en avance', 'Sur La : pose l’annulaire et l’auriculaire case 7 pendant le troisième galop.', M('5.4/1 7.3/3 7.2/4', [0, 1, 2])],
          ['La mesure qui repose', 'Mesure 4 : deux galops seulement, puis deux noires. Relâche tout sur « 3 ».', R('1/8 1/16 1 1/8 1/16 1 1/4 1')],
        ],
        suite: 'La mesure 4 a un galop de moins : c’est ta respiration, ne la remplis pas.',
        voir: [3, 4], pourquoi: 'On y voit la mesure longue, puis celle qui te laisse respirer.', gauche: 'forme', compte: true,
        basse: grid('Em G A5 Em Em G A5 Em', [TROIS_GALOPS, TROIS_GALOPS, TROIS_GALOPS, '1/8 1/16 1 1/8 1/16 1 5/4 8']),
        accords: 'Em G A Em Em G A Em', batterie: 'galop',
      },
    },
    morceau: 'Deux parties aujourd’hui. Le refrain, tout en croches. Ensuite « Demi-tempo » : peu de notes, tout doucement. Compte toujours à la même vitesse.',
    versions: ['section-b', 'section-c'],
  },
  'S16-J4': {
    aujourdhui: 'Tu lis le galop, tu relis une ancienne ligne, puis tu te sers du galop comme d’un élan.',
    rappels: { 's16-j4-r12lecture': ['S12-J4', 's12-j4-lecture'] },
    exercices: {
      's16-j4-lecture': {
        description: 'La tablature est cachée. Regarde où sont les deux barres : au bout du groupe, c’est un galop. Touche l’œil pour vérifier.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Reconnaître le galop', 'La première note n’a qu’une barre : c’est la longue. Les deux autres en ont deux : ce sont les courtes.', R('1/8 1/16 1 1/4 1/2')],
          ['Et son contraire', 'Les deux barres sont au début du groupe : courte, courte, longue. Tu le liras à la mesure 3.', R('1/16 1 1/8 1/4 1/2')],
          ['Les notes de la ligne', 'Mi, Sol, La, Si, Do. Dans chaque galop, la note ne change pas.', P([28, 31, 33, 35, 36], [0, 1, 2, 3, 4])],
        ],
        suite: 'Lis une seule note par groupe : les deux autres sont les mêmes.',
        noms: 'seuls', portee: true, compte: true,
        basse: read('E1/8 E1/16 E1 E1/8 E1/16 E1 G1/4 A1 | A1/8 A1/16 A1 A1/8 A1/16 A1 C2/4 B1 | G1/16 G1 G1/8 A1/16 A1 A1/8 B1/4 D2 | E1/2 r | C2/8 C2/16 C2 B1/4 A1/8 A1/16 A1 G1/4 | D2/16 D2 D2/8 C2/4 B1/8 B1/16 B1 A1/4 | G1/8 G1/16 G1 A1/8 A1/16 A1 B1/4 G1 | E1/1'),
        accords: 'Em Am G Em C D G Em', batterie: 'calme',
      },
      's16-j4-a': {
        nom: 'Le galop te lance',
        description: 'La noire est maintenant sur « 1 », le galop sur « 2 ». Les deux courtes te poussent vers le temps suivant.',
        critere: 'Les notes sur « 1 » et sur « 3 » tombent exactement avec la batterie.',
        gestes: [
          ['Tout est décalé d’un temps', '« 1, 2… et a, 3, 4… et a ». Jusqu’ici, le galop ouvrait la mesure.', R('1/4 1/8 1/16 1 1/4 1/8 1/16 1')],
          ['Pousse vers la noire', 'Les deux courtes ne s’arrêtent pas : elles tombent dans la note suivante, comme un pas d’élan.', D(4, 'micro', 'majeur')],
          ['La quinte à l’arrivée', 'Le premier galop te mène à la quinte : La, index case 5, puis Mi, annulaire case 7.', M('5.4/1 7.3/3', [0, 1])],
        ],
        suite: 'Écoute « 3 » et le « 1 » suivant : ce sont eux que le galop prépare.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm E7m E7m A5m A5m', '1/4 1/8 1/16 1 5/4 5/8 5/16 5'),
        accords: 'Am Am Dm Dm Em Em Am Am', batterie: 'rock',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-c', 'entier'],
  },
  'S16-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « La charge du bélier ».',
    rappels: { 's16-j5-r12c': ['S12-J3', 's12-j3-c'] },
    exercices: {
      's16-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois : trois mesures de galop, puis une mesure à l’envers.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesures 1 à 3 : deux galops', 'Puis deux noires : la même note, et sa quinte.', R('1/8 1/16 1 1/8 1/16 1 1/4 1')],
          ['La main se déplace deux fois', 'De La, case 5, à Do, case 3 sur la corde de La. Puis Ré, deux cases plus loin. Toujours l’index.', M('5.4/1 3.3/1 5.3/1', [0, 1, 2])],
          ['Mesure 4 : le galop se retourne', 'Courte, courte, longue, deux fois. Puis la quinte et l’octave en noires.', R('1/16 1 1/8 1/16 1 1/8 1/4 1')],
        ],
        suite: 'Pendant les deux noires de la mesure 3, dis déjà « courte, courte, longue ».',
        voir: [3, 4], pourquoi: 'C’est là que le galop se retourne. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme', compte: true,
        basse: grid('A5m A5m C D A5m A5m C D', CHEVAUCHEE),
        accords: 'Am Am C D Am Am C D', batterie: 'galop',
      },
    },
    morceau: 'Joue ces cinq versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'section-c', 'entier'],
    chanson: {
      ...TROOPER, accroche: 'S’il te reste 5 minutes : reprends-la, et cherche le galop à l’oreille.',
      etapes: ['Écoute le début sans jouer. Entends-tu « longue, courte, courte » ?', 'Tape-le sur ta cuisse avec la chanson, quelques secondes. C’est très rapide : c’est normal de décrocher.', 'Arrête la chanson, et joue ce galop sur Mi à vide, à ta vitesse à toi.'],
    },
  },
  'S16-J6': {
    aujourdhui: 'C’est le jour du défi : une chevauchée de huit mesures. Le but n’est pas la vitesse, c’est de garder la main souple jusqu’au bout.',
    rappels: { 's16-j6-r15defi': ['S15-J6', 's15-j6-defi'] },
    exercices: {
      's16-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'La main reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : La deux fois, Do, puis Ré à l’envers. Rejoue-la une fois.', M('5.4/1 3.3/1 5.3/1', [0, 1, 2])],
          ['Mesure 6 : trois galops', 'Sur Do, un galop de plus que d’habitude, puis la quinte sur « 4 ».', R('1/8 1/16 1 1/8 1/16 1 1/8 1/16 1 1/4')],
          ['Si l’avant-bras durcit', 'Arrête-toi, secoue la main, attends trente secondes, puis reprends plus lentement. Forcer ne fait pas progresser.', D(4, 'micro', 'index')],
        ],
        suite: 'Voici la fin : le galop à l’envers sur Ré, puis La, un silence, et un long La.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: 'forme', compte: true,
        basse: grid('A5m A5m C D A5m C D A5m', [...CHEVAUCHEE, CHEVAUCHEE[0], '1/8 1/16 1 1/8 1/16 1 1/8 1/16 1 5/4', CHEVAUCHEE[3], '1/4 r 1/2']),
        accords: 'Am Am C D Am C D Am', batterie: 'galop',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le riff revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 17 : le reggae laisse un vide, le disco remplit tout ─────────────
  'S17-J1': {
    aujourdhui: 'Deux danses opposées cette semaine. Le reggae te fait taire sur « 1 ». Le disco te fait jouer partout, comme un moteur.',
    comprendre: {
      texte: 'En reggae, la basse laisse souvent le « 1 » vide : elle entre juste après, et tout le monde se balance. En disco, elle ne s’arrête jamais : une note grave sur le chiffre, la même en aigu sur « et ».',
      nom: 'Reggae et disco', retenir: 'Reggae : le « 1 » reste souvent vide. Disco : grave sur le chiffre, aigu sur « et ».',
      motif: 'r/4 1/8 1 5/4 r | 1/8 8 1 8 1 8 1 8', titre: 'Ce que tu vas compter', intro: 'Touche un dessin pour l’entendre.', remarque: 'La mesure 1 est un reggae, la mesure 2 un disco. Ton pied tape les quatre temps dans les deux, même sur le « 1 » vide.',
    },
    rappels: { 's17-j1-r16a': ['S16-J1', 's16-j1-a'] },
    exercices: {
      's17-j1-a': {
        nom: 'Le « 1 » reste vide',
        description: 'Deux notes seulement, au milieu de la mesure. Le plus difficile n’est pas de jouer : c’est d’attendre.',
        critere: 'Tu entres sur « 2 » sans hésiter, à chaque mesure.',
        gestes: [
          ['Dis « 1 », ne le joue pas', 'Compte-le à voix haute et tape du pied. La grosse caisse se tait aussi : c’est toi qui sais où il est.', R('r/4 1 5 r')],
          ['Un son rond', 'Joue près du manche, avec la pulpe du doigt. Le reggae aime les notes graves et douces.', { type: 'zone', montre: 0 }],
          ['Coupe la dernière note', 'Mi, annulaire case 7. Relâche la pression sur « 4 » : le silence fait partie de la phrase.', M('5.4/1 7.3/3', [0, 1])],
        ],
        suite: 'Silence, note, note, silence. Garde la même longueur pour les deux silences.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm A5m A5m A5m E7m A5m', 'r/4 1 5 r'),
        accords: 'Am Am Dm Am Am Am Em Am', batterie: 'reggae',
      },
      's17-j1-b': {
        nom: 'Deux temps d’octaves',
        description: 'Grave, aigu, grave, aigu, puis deux noires pour souffler. C’est le pas du disco.',
        critere: 'Les quatre croches ont la même longueur.',
        gestes: [
          ['Grave sur le chiffre, aigu sur « et »', '« 1 et 2 et, 3, 4 ». Les deux noires durent un temps entier.', R('1/8 8 1 8 1/4 5')],
          ['La même note, deux cordes plus loin', 'La, index case 5. La aigu, auriculaire case 7, sur la corde de Ré. L’écart ne change jamais.', M('5.4/1 7.2/4', [0, 1])],
          ['Fais taire la corde du milieu', 'Pose l’index un peu à plat : il touche la corde de La sans appuyer, et elle ne sonne pas.', M('5.4/1 7.2/4', [0])],
        ],
        suite: 'Deux allers-retours, puis la fondamentale et sa quinte.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm E7m E7m A5m A5m', '1/8 8 1 8 1/4 5'),
        accords: 'Am Am Dm Dm Em Em Am Am', batterie: 'disco',
      },
    },
    morceau: 'Ton nouveau morceau : un reggae. Aujourd’hui, une ou deux notes par mesure, jamais sur « 1 ». Écoute l’orgue remplir les trous.',
    versions: ['simple'],
    chanson: IS_THIS_LOVE,
  },
  'S17-J2': {
    aujourdhui: 'Tu ajoutes des croches à ta phrase de reggae, puis tu joues une question et sa réponse. À la fin, un peu de vitesse.',
    rappels: { 's17-j2-r11b': ['S11-J3', 's11-j3-b'] },
    exercices: {
      's17-j2-a': {
        nom: 'Entrer avec deux croches',
        description: 'Toujours rien sur « 1 ». Tu entres avec deux croches qui montent, et tu te poses sur « 3 ».',
        critere: 'La première croche tombe exactement sur « 2 ».',
        gestes: [
          ['« (1), 2 et, 3 »', 'Les deux croches te portent vers la noire. Puis tout s’arrête.', R('r/4 1/8 1 1/4 r')],
          ['Trois notes, trois doigts', 'La, index case 5. Do, auriculaire case 8. Mi, annulaire case 7, une corde plus loin.', M('5.4/1 8.4/4 7.3/3', [0, 1, 2])],
          ['Sur Ré, la même forme', 'Tout passe une corde plus loin : Ré, Fa, La.', M('5.3/1 8.3/4 7.2/3', [0, 1, 2])],
        ],
        suite: 'La même mesure deux fois. C’est elle que tu joueras dans le couplet tout à l’heure.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm A5m A5m A5m Dm A5m', 'r/4 1/8 3 5/4 r'),
        accords: 'Am Am Dm Am Am Am Dm Am', batterie: 'reggae',
      },
      's17-j2-c': {
        nom: 'Une question, une réponse',
        description: 'La première mesure monte et reste en l’air. La deuxième redescend et se pose. Entre elles, deux temps de silence.',
        critere: 'Aucune corde ne sonne sur « 4 » ni sur « 1 ».',
        gestes: [
          ['La question monte', 'La, La, puis Do, que tu tiens un temps.', M('5.4/1 8.4/4', [0, 1])],
          ['La réponse redescend', 'Mi, Do, puis La. Elle finit sur la fondamentale : on se sent arrivé.', M('5.4/1 8.4/4 7.3/3', [2, 1, 0])],
          ['Deux temps de vide', '« 4 » et le « 1 » suivant. Compte-les, sans raccourcir.', R('r/4 1/8 1 1/4 r')],
        ],
        suite: 'Le rythme est le même dans les deux mesures. Seules les notes changent.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm A5m A5m Dm A5m', ['r/4 1/8 1 3/4 r', 'r/4 5/8 3 1/4 r']),
        accords: 'Am Am Dm Dm Am Am Dm Am', batterie: 'reggae',
      },
      's17-j2-vitesse': {
        description: 'Deux croches, une noire : la main se repose un temps sur deux. Si l’avant-bras durcit, arrête-toi et reprends une vitesse plus lente.',
        critere: 'Les notes restent égales et la main reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['Petit mouvement, petit son', 'Plus tu vas vite, plus le geste doit être petit. Joue doucement.', D(4, 'micro', 'index')],
          ['Souffle sur la noire', '« 1 et, 2, 3 et, 4 ». Relâche la main sur « 2 » et sur « 4 ».', R('1/8 1 1/4 1/8 1 1/4')],
          ['Une case par mesure', 'Tout avec l’index : La case 5, puis Ré, case 5 sur la corde de La.', M('5.4/1 5.3/1', [0, 1])],
        ],
        suite: 'Deux croches, une noire, deux fois par mesure. Monte la vitesse seulement si tout reste souple.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm E7m E7m A5m A5m', '1/8 1 1/4 1/8 1 1/4'),
        accords: 'Am Am Dm Dm Em Em Am Am', batterie: 'rock',
      },
    },
    morceau: 'Le couplet, version complète : la phrase que tu viens d’apprendre. Toutes les quatre mesures, il ne reste que deux notes.',
    versions: ['section-a'],
  },
  'S17-J3': {
    aujourdhui: 'Le disco sans aucune pause, puis une phrase de reggae plus longue, qui monte et qui redescend.',
    rappels: { 's17-j3-r15b': ['S15-J1', 's15-j1-b'] },
    exercices: {
      's17-j3-b': {
        nom: 'Le moteur du disco',
        description: 'Huit croches par mesure : grave, aigu, grave, aigu, sans s’arrêter. Au jour 1, deux noires te reposaient. Elles ont disparu.',
        critere: 'On dirait une machine : aucune croche ne dépasse des autres.',
        gestes: [
          ['Quatre allers-retours', 'Grave sur chaque chiffre, avec la grosse caisse. Aigu sur chaque « et », avec la cymbale.', R('1/8 8 1 8 1 8 1 8')],
          ['L’index joue le grave, le majeur l’aigu', 'À la main droite, chaque doigt garde sa corde. Le pouce reste posé sur le micro.', D(4, 'micro', 'index')],
          ['Déplace toute la forme', 'De La à Ré, la main passe une corde plus loin, sans changer de case ni d’écart.', M('5.3/1 7.1/4', [0, 1])],
        ],
        suite: 'Relâche un peu chaque note avant la suivante : courtes, elles dansent mieux.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm E7m E7m A5m A5m', '1/8 8 1 8 1 8 1 8'),
        accords: 'Am Am Dm Dm Em Em Am Am', batterie: 'disco',
      },
      's17-j3-c': {
        nom: 'La phrase longue',
        description: 'Une seule respiration, sur « 1 ». La phrase monte pendant une mesure, puis redescend par le même chemin.',
        critere: 'Tu ne remplis jamais le « 1 », même quand la phrase est longue.',
        gestes: [
          ['Elle monte', 'La, Do, Ré, Mi. Une noire, deux croches, une noire.', M('5.4/1 8.4/4 5.3/1 7.3/3', [0, 1, 2, 3])],
          ['Elle redescend', 'Mi, Ré, Do, La : les mêmes notes, à l’envers.', M('5.4/1 8.4/4 5.3/1 7.3/3', [3, 2, 1, 0])],
          ['Le même rythme aller et retour', '« (1), 2, 3 et, 4 ». Seul le « 1 » est vide.', R('r/4 1 1/8 1 1/4')],
        ],
        suite: 'Coupe bien la note du temps 4 : elle ne doit pas déborder sur le « 1 ».',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm Dm A5m A5m Dm A5m', ['r/4 1 3/8 4 5/4', 'r/4 5 4/8 3 1/4']),
        accords: 'Am Am Dm Dm Am Am Dm Am', batterie: 'reggae',
      },
    },
    morceau: 'Deux parties aujourd’hui. Le refrain : la phrase longue. Ensuite « Basse et batterie » : l’orgue se tait, et c’est toi qui mènes.',
    versions: ['section-b', 'section-c'],
  },
  'S17-J4': {
    aujourdhui: 'Tu lis des mesures qui commencent par un silence, tu relis des triolets, puis tu joues une phrase qui finit sur « 4 ».',
    rappels: { 's17-j4-r13lecture': ['S13-J4', 's13-j4-lecture'] },
    exercices: {
      's17-j4-lecture': {
        description: 'La tablature est cachée. Chaque mesure commence par un silence : compte-le à voix haute. Touche l’œil pour vérifier.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Le signe du silence', 'Un silence d’un temps s’appelle un soupir. Il se compte exactement comme une noire.', R('r/4 1 1/8 1 1/4')],
          ['Un silence plus court', 'À la mesure 7 : silence sur « 1 », note sur « et », deux fois. Puis deux noires.', R('r/8 1 r 1 1/4 1')],
          ['Les notes de la phrase', 'La, Do, Ré, Mi : elles montent, puis redescendent à la mesure 2.', P([33, 36, 38, 40], [0, 1, 2, 3])],
        ],
        suite: 'Dis « 1 » dans le vide, puis lis. La mesure 2 redescend par le même chemin.',
        noms: 'seuls', portee: true, compte: true,
        basse: read('r/4 A1 C2/8 D2 E2/4 | r/4 E2 D2/8 C2 A1/4 | r/4 D2/8 E2 F2/4 r | r/4 E2/8 D2 A1/2 | r/4 G1/8 A1 B1/4 D2 | r/4 C2 B1/8 A1 G1/4 | r/8 A1 r C2 D2/4 E2 | r/4 E1/8 G1 A1/2'),
        accords: 'Am Am Dm Am G C Am Am', batterie: 'calme',
      },
      's17-j4-a': {
        nom: 'Finir sur « 4 »',
        description: 'La phrase commence sur « 2 » et revient à la fondamentale sur « 4 ». Il ne reste qu’un seul temps pour respirer.',
        critere: 'La dernière note s’arrête avant le « 1 ».',
        gestes: [
          ['Un départ calme', 'La fondamentale toute seule sur « 2 ». Pas de précipitation.', R('r/4 1 1/8 1 1/4')],
          ['Puis la phrase descend', 'Mi, Do, La : annulaire, auriculaire, index.', M('5.4/1 8.4/4 7.3/3', [2, 1, 0])],
          ['Étouffe avec la main gauche', 'Dès la fin du temps 4, relâche l’index sans quitter la corde. Le « 1 » doit être vraiment vide.', M('5.4/1', [0])],
        ],
        suite: 'La phrase part de La et y revient. Écoute le trou juste après.',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm A5m E7m E7m Dm A5m', 'r/4 1 5/8 3 1/4'),
        accords: 'Am Am Dm Am Em Em Dm Am', batterie: 'reggae',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-c', 'entier'],
  },
  'S17-J5': {
    aujourdhui: 'Tu prépares la moitié reggae du défi. Ensuite, tu passes presque toute la séance à jouer « Sieste au poulailler ».',
    rappels: { 's17-j5-r13c': ['S13-J3', 's13-j3-c'] },
    exercices: {
      's17-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois : quatre phrases de reggae, toutes différentes. Demain, le disco s’y ajoute.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesures 1 et 2 : courte, puis longue', 'La phrase du jour 2, puis celle du jour 3. Le « 1 » reste vide partout.', M('5.4/1 8.4/4 5.3/1 7.3/3', [0, 1, 2, 3])],
          ['Mesure 3 : la réponse, sur Ré', 'La, Fa, Ré : annulaire, auriculaire, index.', M('5.3/1 8.3/4 7.2/3', [2, 1, 0])],
          ['Mesure 4 : presque rien', 'La deux fois, puis Mi. Et tu te tais.', R('r/4 1/8 1 1/4 r')],
        ],
        suite: 'Deux phrases courtes. Compte le vide entre les deux : « 4 », puis « 1 ».',
        voir: [3, 4], pourquoi: 'Les mesures 1 et 2, tu les connais. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm A5m A5m A5m Dm A5m', REGGAE),
        accords: 'Am Am Dm Am Am Am Dm Am', batterie: 'reggae',
      },
    },
    morceau: 'Joue ces cinq versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'section-c', 'entier'],
    chanson: {
      ...IS_THIS_LOVE, accroche: 'S’il te reste 5 minutes : reprends-la, et écoute les trous de la basse.',
      etapes: ['Écoute seulement la basse, sans jouer. Où se tait-elle ?', 'Rejoue tes notes longues, mais entre un temps plus tard : laisse le « 1 » vide.', 'Compare les deux : laquelle te donne envie de bouger ?'],
    },
  },
  'S17-J6': {
    aujourdhui: 'C’est le jour du défi : quatre mesures de reggae, puis quatre mesures de disco, sans aucune pause entre les deux.',
    rappels: { 's17-j6-r16defi': ['S16-J6', 's16-j6-defi'] },
    exercices: {
      's17-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'La danse change d’un coup, la vitesse ne bouge pas.',
        gestes: [
          ['La première moitié', 'C’est le reggae d’hier, avec le « 1 » vide. Rejoue-la une fois.', R('r/4 1/8 1 1/4 r')],
          ['Mesure 5 : le moteur démarre', 'Dès « 1 », grave, aigu, grave, aigu. Prépare l’auriculaire pendant le silence de la mesure 4.', M('5.4/1 7.2/4', [0, 1])],
          ['Mesure 7 : un petit détour', 'Trois allers-retours sur Mi, puis Si et Mi aigu : annulaire et auriculaire, case 9.', M('7.3/1 9.2/3 9.1/4', [0, 1, 2])],
        ],
        suite: 'Le silence de la mesure 4 est ton élan. Au « 1 » suivant, tu joues, enfin.',
        voir: [4, 5], pourquoi: 'C’est là que le reggae devient un disco. Le début, tu l’as préparé au jour 5.', gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm A5m A5m Dm E7m A5m', [...REGGAE, '1/8 8 1 8 1 8 1 8', '1/8 8 1 8 1/4 5', '1/8 8 1 8 1 8 5 8', '1/4 8 1/2']),
        accords: 'Am Am Dm Am Am Dm Em Am', batterie: 'reggae reggae disco disco',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 18 : le plan d'un morceau, jouer par cœur, puis le bilan du mois ─────────────
  'S18-J1': {
    aujourdhui: 'Presque rien de nouveau cette semaine. Tu apprends à voir le plan d’un morceau, pour le jouer en entier et par cœur.',
    comprendre: {
      texte: 'Un morceau n’est pas une longue suite de mesures. C’est un petit nombre de parties qui reviennent : un couplet, un refrain, parfois un pont. Apprends chaque partie une fois, puis leur ordre.',
      nom: 'Le plan d’un morceau', retenir: 'Couplet, refrain, pont : trois parties et un ordre, au lieu de cinquante mesures.',
      plan: [
        ['Couplet', 'Il raconte l’histoire. Ta ligne est souple, avec une note longue au début de chaque mesure.'],
        ['Refrain', 'C’est le moment fort, celui qu’on retient. Ta ligne devient un disco, en octaves.'],
        ['Couplet', ''], ['Refrain', ''],
        ['Pont', 'Il n’arrive qu’une fois. Tout se calme, pour que le dernier refrain fasse plus d’effet.'],
        ['Refrain', ''],
      ],
      remarque: 'C’est le plan de « Bal sous la halle », ton morceau de la semaine. Six parties à jouer, mais seulement trois à apprendre.',
    },
    rappels: { 's18-j1-r17a': ['S17-J2', 's17-j2-a'] },
    exercices: {
      's18-j1-a': {
        nom: 'Un couplet par cœur',
        description: 'Quatre mesures, trois accords, un seul rythme. Joue-les deux fois en regardant, puis cache l’écran avec ta main.',
        critere: 'Tu joues les quatre mesures sans regarder, sans t’arrêter.',
        gestes: [
          ['Retiens d’abord les accords', 'Mim, Mim, Do, Ré. Dis-les à voix haute, trois fois, sans la basse.', G4('Em Em C D')],
          ['Puis un seul rythme', 'Longue, courte, une noire, deux croches. Il est le même dans les quatre mesures.', R('1/4. 1/8 1/4 1/8 1')],
          ['Puis les notes', 'La fondamentale et sa quinte, c’est tout. Sur Do : index case 3, annulaire case 5.', M('3.3/1 5.2/3', [0, 1])],
        ],
        suite: 'De Mi à Do, seul l’endroit change. Le rythme, tu le connais déjà.',
        voir: [2, 3], pourquoi: 'C’est le premier changement d’accord.', gauche: 'forme', compte: true,
        basse: grid('Em Em C D Em Em C D', COUPLET),
        accords: 'Em Em C D Em Em C D', batterie: 'pop',
      },
      's18-j1-b': {
        nom: 'Un refrain par cœur',
        description: 'La deuxième partie : quatre autres accords, tout en croches. Apprends-la de la même façon, sans la mélanger avec le couplet.',
        critere: 'Tu joues les quatre mesures sans regarder, sans t’arrêter.',
        gestes: [
          ['D’abord les accords', 'Sol, Ré, Lam, Do. Dis-les à voix haute, puis joue seulement une note par accord.', G4('G D Am C')],
          ['Quatre fois la fondamentale', 'Puis quinte, quinte, octave, quinte. Sur Sol : cases 3 et 5.', M('3.4/1 5.3/3 5.2/4', [0, 1, 2])],
          ['La mineur, en bas du manche', 'La à vide, puis Mi et La aigu, tous les deux case 2. Couche le majeur sur les deux cordes.', M('0.3/0 2.2/2 2.1/2', [0, 1, 2])],
        ],
        suite: 'Même dessin sur Sol et sur Ré : une corde plus loin, deux cases plus haut.',
        gauche: 'forme', compte: true,
        basse: grid('G D Am C G D Am C', REFRAIN),
        accords: 'G D Am C G D Am C', batterie: 'rock',
      },
    },
    morceau: 'Ton nouveau morceau : un disco avec un couplet, un refrain et un pont. Aujourd’hui, joue peu de notes, et dis le nom de chaque partie en y entrant.',
    versions: ['simple'],
    chanson: ZOMBIE_PLAN,
  },
  'S18-J2': {
    aujourdhui: 'On se trompe surtout en changeant de partie. Aujourd’hui, tu travailles juste cet endroit, puis tu enchaînes seize mesures.',
    rappels: { 's18-j2-r12a': ['S12-J2', 's12-j2-a'] },
    exercices: {
      's18-j2-a': {
        nom: 'La couture : du couplet au refrain',
        description: 'Seulement la fin du couplet et le début du refrain, en boucle. C’est souvent là qu’on hésite.',
        critere: 'Tu entres dans le refrain sans retard, à chaque tour.',
        gestes: [
          ['La fin du couplet', 'Do, puis Ré. Le temps 4 de la mesure 2 est vide : c’est ton moment pour changer de place.', R('1/4. 1/8 1/4 r')],
          ['Le chemin de la main', 'De Ré, case 5 sur la corde de La, à Sol, case 3 sur la corde de Mi. Toujours avec l’index.', M('5.3/1 3.4/1', [0, 1])],
          ['Pense « Sol » avant de jouer', 'Dis le nom de l’accord pendant le silence. La main suit ce que tu as dit.', G4('C D G D', [1, 2])],
        ],
        suite: 'La mesure 2 respire, la mesure 3 repart en croches. Le silence est ta couture.',
        voir: [2, 3], pourquoi: 'C’est exactement le passage du couplet au refrain.', gauche: 'forme', compte: true,
        basse: grid('C D G D C D G D', [COUPLET, '1/4. 1/8 5/4 r', REFRAIN, REFRAIN]),
        accords: 'C D G D C D G D', batterie: 'pop',
      },
      's18-j2-c': {
        nom: 'Seize mesures d’un seul trait',
        description: 'Le couplet deux fois, puis le refrain deux fois, sans t’arrêter. Une erreur ? Continue, et reprends au prochain « 1 ».',
        critere: 'Tu vas jusqu’au bout, même avec des erreurs.',
        gestes: [
          ['Quatre lignes de quatre', 'Une ligne, c’est une partie. Couplet, couplet, refrain, refrain.', G4('Em Em C D Em Em C D G D Am C G D Am C')],
          ['Compte les tours', 'Dis « un » au premier couplet, « deux » au second. Le refrain vient juste après « deux ».', G4('Em Em C D Em Em C D G D Am C G D Am C', [0, 4])],
          ['Relâche à chaque ligne', 'Baisse les épaules au début de chaque partie. Seize mesures, c’est long.', D(4, 'micro', 'index')],
        ],
        suite: 'Ici, plus de silence pour changer : la dernière croche de Ré mène tout droit à Sol.',
        voir: [8, 9], pourquoi: 'C’est là que tu passes du couplet au refrain.', gauche: 'forme', compte: true,
        basse: suite(grid('Em Em C D Em Em C D', COUPLET), grid('G D Am C G D Am C', REFRAIN)),
        accords: 'Em Em C D Em Em C D G D Am C G D Am C', batterie: 'pop',
      },
      's18-j2-vitesse': {
        description: 'Quatre croches, puis deux noires pour relâcher. Si l’avant-bras durcit, arrête-toi et reprends une vitesse plus lente.',
        critere: 'Les notes restent égales et la main reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['Deux temps rapides, deux temps calmes', '« 1 et 2 et, 3, 4 ». La main souffle sur les noires.', R('1/8 1 1 1 1/4 1')],
          ['Index, majeur, sans jamais répéter', 'Des petits mouvements, un petit son. La vitesse vient de la souplesse.', D(4, 'micro', 'majeur')],
          ['Une case par mesure', 'Sol, Do, Ré : l’index fait tout. Ta main gauche ne serre pas.', M('3.4/1 3.3/1 5.3/1', [0, 1, 2])],
        ],
        suite: 'La semaine dernière, tu soufflais un temps sur deux. Maintenant, deux temps rapides de suite.',
        gauche: 'forme', compte: true,
        basse: grid('G G C C D D G G', '1/8 1 1 1 1/4 1'),
        accords: 'G G C C D D G G', batterie: 'rock',
      },
    },
    morceau: 'Le couplet, version complète. Toutes les quatre mesures, un silence te laisse respirer : c’est aussi ta couture vers la suite.',
    versions: ['section-a'],
  },
  'S18-J3': {
    aujourdhui: 'Tu tiens une note d’une mesure à l’autre sans la rejouer, puis tu mélanges l’ordre des parties.',
    rappels: { 's18-j3-r16b': ['S16-J3', 's16-j3-b'] },
    exercices: {
      's18-j3-b': {
        nom: 'La note qui traverse la barre',
        description: 'La dernière note de la mesure continue sur le « 1 » suivant. Tu ne la rejoues pas : tu la laisses sonner.',
        critere: 'Sur le « 1 » des mesures 2, 4, 6 et 8, ta main droite ne bouge pas.',
        gestes: [
          ['Une note commence sur « et »', 'La toute dernière croche de la mesure 1. Joue-la, et garde le doigt appuyé.', R('1/4 1 1 1/8 1')],
          ['Le « 1 » suivant ne se joue pas', 'La note continue. Tape du pied et dis « 1 », mais ne touche pas la corde. Tu rejoues sur « et ».', R('~/8 1 1/4 1 r')],
          ['Garde la pression', 'C’est la main gauche qui tient la note. Sur Do, l’index reste appuyé case 3.', M('3.3/1', [0])],
        ],
        suite: 'L’arc traverse la barre : une seule note, écrite en deux morceaux.',
        gauche: 'forme', compte: true,
        basse: grid('Em Em C C D D Em Em', ['1/4 1 5 1/8 1', '~/8 1 5/4 1 r']),
        accords: 'Em Em C C D D Em Em', batterie: 'pop',
      },
      's18-j3-c': {
        nom: 'Le refrain d’abord',
        description: 'Les mêmes parties qu’hier, dans un autre ordre : refrain, couplet, refrain, couplet. Tes doigts ne peuvent plus jouer par habitude.',
        critere: 'Chaque changement de partie est aussi sûr que le reste.',
        gestes: [
          ['Change toutes les quatre mesures', 'Refrain, couplet, refrain, couplet. Une ligne chacun.', G4('G D Am C Em Em C D G D Am C Em Em C D')],
          ['Une couture nouvelle', 'De Do à Mi : le refrain finit case 5, et le couplet commence par une corde à vide. Tu as tout ton temps.', G4('G D Am C Em Em C D', [3, 4])],
          ['Annonce la partie', 'Dis « couplet » ou « refrain » sur le temps 4 de la dernière mesure.', R('1/8 1 1 1 1 1 1 1')],
        ],
        suite: 'Des croches partout, puis une note longue. Ne garde pas l’élan du refrain dans le couplet.',
        voir: [4, 5], pourquoi: 'C’est la couture que tu n’as pas encore jouée.', gauche: 'forme', compte: true,
        basse: suite(...[0, 1].map(() => suite(grid('G D Am C', REFRAIN), grid('Em Em C D', COUPLET)))),
        accords: 'G D Am C Em Em C D G D Am C Em Em C D', batterie: 'pop',
      },
    },
    morceau: 'Deux parties aujourd’hui. Le refrain, en octaves, comme la semaine dernière. Ensuite le pont : deux notes par mesure, tout calme.',
    versions: ['section-b', 'section-c'],
  },
  'S18-J4': {
    aujourdhui: 'Tu lis huit mesures sans t’arrêter, avec une note tenue. Puis tu rejoues ton couplet, avec un trou sur « 4 ».',
    rappels: { 's18-j4-r14lecture': ['S14-J4', 's14-j4-lecture'] },
    exercices: {
      's18-j4-lecture': {
        description: 'La tablature est cachée. Une erreur ? Continue, sans revenir en arrière. Touche l’œil seulement à la fin.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Lis avec un temps d’avance', 'Pendant que tu joues une note, tes yeux sont déjà sur la suivante. Va assez lentement pour y arriver.', P([28, 31, 33, 35], [0, 1, 2, 3])],
          ['L’arc par-dessus la barre', 'À la mesure 6, le Si continue : ne le rejoue pas sur « 1 ». Repars sur « et ».', R('~/8 1 1/4 1 1')],
          ['Une note avec un dièse', 'Fa#, à la mesure 7 : corde de Mi, case 2. Le dièse vaut pour toute la mesure.', P([28, 30, 31], [1])],
        ],
        suite: 'La case pâle ne se joue pas : c’est le Si d’avant qui continue.',
        voir: [5, 6], pourquoi: 'C’est là que se trouve la note tenue.', noms: 'seuls', portee: true, compte: true,
        basse: read('E1/4. E1/8 G1/4 A1 | B1/4. B1/8 A1/4 G1 | C2/4 E2 D2 C2 | D2/8 D2 C2 C2 B1/2 | E1/4 G1 A1 B1/8 B1 | ~/8 C2 B1/4 A1 G1 | G1/8 A1 B1 G1 F#1/4 F#1 | E1/1'),
        accords: 'Em G C G Em G G Em', batterie: 'calme',
      },
      's18-j4-a': {
        nom: 'Le couplet qui respire',
        description: 'Ton couplet, avec un vrai silence sur « 4 ». Joue-le de mémoire : la partition est là seulement pour vérifier.',
        critere: 'Le silence dure un temps entier, à chaque mesure.',
        gestes: [
          ['Moins de notes', 'Longue, courte, quinte, silence. Les deux croches de la fin ont disparu.', R('1/4. 1/8 1/4 r')],
          ['Les mêmes accords', 'Mim, Mim, Do, Ré. Si tu les dis, tu les sais.', G4('Em Em C D')],
          ['Coupe la quinte', 'Sur Ré, annulaire case 7 : relâche-le juste avant « 4 ».', M('5.3/1 7.2/3', [1])],
        ],
        suite: 'Compte « 4 » dans le vide. Un silence appris par cœur, ça compte aussi.',
        voir: [2, 3], pourquoi: 'C’est le premier changement d’accord.', gauche: 'forme', compte: true,
        basse: grid('Em Em C D Em Em C D', '1/4. 1/8 5/4 r'),
        accords: 'Em Em C D Em Em C D', batterie: 'pop',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-c', 'entier'],
  },
  'S18-J5': {
    aujourdhui: 'Tu prépares le couplet du dernier défi du mois. Ensuite, tu passes presque toute la séance à jouer « Bal sous la halle ».',
    rappels: { 's18-j5-r14c': ['S14-J3', 's14-j3-c'] },
    exercices: {
      's18-j5-defi': {
        description: 'Le couplet du défi, joué deux fois. Quatre mesures, quatre petites idées. Le refrain arrive demain.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesures 1 et 2 : la note tenue', 'La dernière croche de la mesure 1 continue sur le « 1 » de la mesure 2. Rejoue sur « et ».', R('~/8 1 1/4 1 r')],
          ['Mesure 3 : le couplet qui respire', 'Sur Do : longue, courte, quinte, silence. Tu l’as jouée hier.', M('3.3/1 5.2/3', [0, 1])],
          ['Mesure 4 : l’élan vers le refrain', 'Ré, La, puis quatre croches : Ré, Ré, La, La.', R('1/4 1 1/8 1 1 1')],
        ],
        suite: 'La mesure 3 s’arrête, la mesure 4 se remplit : elle annonce la suite.',
        voir: [3, 4], pourquoi: 'C’est la fin du couplet. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme', compte: true,
        basse: grid('Em Em C D Em Em C D', PAR_COEUR),
        accords: 'Em Em C D Em Em C D', batterie: 'pop',
      },
    },
    morceau: 'Joue ces cinq versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'section-c', 'entier'],
    chanson: {
      ...ZOMBIE_PLAN, accroche: 'S’il te reste 5 minutes : joue-la en annonçant chaque partie.',
      etapes: ['Relis ton plan : l’ordre des couplets et des refrains que tu as noté.', 'Lance la chanson et joue la boucle Mi, Do, Sol, Ré. Dis « couplet » ou « refrain » en y entrant.', 'Joue doucement au couplet, fort au refrain. Le plan s’entend, même avec quatre notes.'],
    },
  },
  'S18-J6': {
    aujourdhui: 'La fin du mois 4 ! Tu compares avec la semaine 13, tu joues un couplet et un refrain par cœur, puis tu donnes ton concert.',
    rappels: { 's18-j6-r13defi': ['S13-J6', 's13-j6-defi'] },
    exercices: {
      's18-j6-defi': {
        description: 'Joue deux tours en regardant la partition, puis un tour sans la regarder. Un trou de mémoire ? Reprends au prochain « 1 ».',
        critere: 'Tu joues un tour complet de mémoire.',
        gestes: [
          ['Le couplet d’hier', 'Mim, Mim, Do, Ré, avec la note tenue au début. Rejoue-le une fois.', G4('Em Em C D G D Am C', [0, 1, 2, 3])],
          ['Le refrain : deux mesures en croches', 'Sol, puis Ré : fondamentale, quinte, octave, quinte.', M('5.3/1 7.2/3 7.1/4', [0, 1, 2])],
          ['Puis tout se pose', 'Mesure 7 : La, Do, Mi, Do, en noires. Mesure 8 : un long Do.', M('0.3/0 3.3/3 2.2/2', [0, 1, 2, 1])],
        ],
        suite: 'La couture : quatre croches sur Ré, et tu tombes sur Sol, au « 1 » du refrain.',
        voir: [4, 5], pourquoi: 'C’est le passage du couplet au refrain. Le couplet, tu l’as préparé hier.', gauche: 'forme', compte: true,
        basse: grid('Em Em C D G D Am C', [...PAR_COEUR, REFRAIN, '1/8 1 5 5 8 8 5 5', '1/4 3 5 3', '1/4. 1/8 1/2']),
        accords: 'Em Em C D G D Am C', batterie: 'pop',
      },
    },
  },
  // ───────────── SEMAINE 19 : les quatre places du temps ─────────────
  'S19-J1': {
    aujourdhui: 'Le mois 5 commence. Tu sais remplir un temps avec quatre notes. Maintenant, tu choisis lesquelles tu joues : c’est là que naît le groove.',
    comprendre: {
      texte: 'Un temps a quatre places : « 1 », « e », « et », « a ». En semaine 14, tu les jouais toutes. Cette semaine, tu en gardes deux ou trois, et le temps se met à sautiller.',
      nom: 'Les quatre places du temps', retenir: 'Longue et toute petite : « 1 » et « a ». Courte, longue, courte : « 1 », « e » et « a ».',
      motif: `${POINTEES} | ${SYNCOPES}`, titre: 'Deux notes, puis trois', intro: 'Touche un dessin : les deux durent un temps.', remarque: 'Compte toujours les quatre mots, même ceux que tu ne joues pas. Ils te disent où poser les autres.',
    },
    rappels: { 's19-j1-r18a': ['S18-J1', 's18-j1-a'] },
    exercices: {
      's19-j1-a': {
        nom: 'Deux temps pleins',
        description: 'Huit notes rapides de suite, puis deux noires. Sur les cordes à vide, pour écouter seulement ta main droite.',
        critere: 'Les huit notes ont la même force et la même longueur.',
        gestes: [
          ['Deux temps sans pause', '« 1 e et a, 2 e et a, 3, 4 ». En semaine 14, tu soufflais après quatre notes. Ici, après huit.', R('1/16 1 1 1 1 1 1 1 1/4 1')],
          ['Joue tout doucement', 'C’est la légèreté qui permet d’aller vite. Le doigt effleure la corde et repart.', avecSon(D(4, 'micro', 'index'), 'doux')],
          ['Relâche sur « 3 »', 'Chaque groupe part avec l’index. Laisse tomber les épaules pendant les deux noires.', D(4, 'micro', 'majeur')],
        ],
        suite: 'Huit petites notes, deux grandes. Vise l’égalité, pas la vitesse.',
        compte: true,
        basse: grid('E E A A D0 D0 E E', '1/16 1 1 1 1 1 1 1 1/4 1'),
        accords: 'E E A A D D E E', batterie: 'funk',
      },
      's19-j1-b': {
        nom: 'Une longue, une toute petite',
        description: 'La petite note arrive au tout dernier moment, juste avant le temps suivant. Une noire te laisse souffler entre deux.',
        critere: 'La petite note tombe sur « a », collée au temps suivant.',
        gestes: [
          ['« 1 … a, 2 »', 'Joue sur « 1 », laisse passer « e » et « et », joue sur « a ». Dis les quatre mots.', R('1/8. 1/16 1/4 1/8. 1/16 1/4')],
          ['Ce n’est pas le shuffle', 'Écoute celui-ci : en trois, la petite note arrive plus tôt et la musique balance. En quatre, elle claque.', R(SHUFFLE)],
          ['La fondamentale, puis la quinte', 'La, index case 5, sur les temps 1 et 2. Mi, annulaire case 7, sur le temps 3. Puis retour à La.', M('5.4/1 7.3/3', [0, 1])],
        ],
        suite: 'Ne laisse pas la petite note glisser vers le milieu du temps : attends « a ».',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm E7m A5m A5m Dm E7m', '1/8. 1/16 1/4 5/8. 5/16 1/4'),
        accords: 'Am Am Dm Em Am Am Dm Em', batterie: 'funk16',
      },
    },
    morceau: 'Ton nouveau morceau : une ballade R&B, lente et nocturne. Aujourd’hui, joue peu de notes et écoute la grosse caisse : elle joue déjà les « a ».',
    versions: ['simple'],
    chanson: SUPERSTITION,
  },
  'S19-J2': {
    aujourdhui: 'Tu changes de corde après huit notes rapides, puis tu découvres un rythme qui surprend : court, long, court.',
    rappels: { 's19-j2-r13b': ['S13-J3', 's13-j3-b'] },
    exercices: {
      's19-j2-a': {
        nom: 'Deux temps pleins, puis la quinte',
        description: 'Le même rythme qu’hier, avec la main gauche. La quinte sur « 4 » lance la mesure suivante.',
        critere: 'Aucune note rapide n’est plus forte que les autres.',
        gestes: [
          ['Huit notes sur une seule case', 'L’index appuie et ne bouge plus. Toute l’attention reste sur la main droite.', M('3.4/1', [0])],
          ['La quinte est déjà prête', 'Sur Sol : l’annulaire attend au-dessus de la case 5, corde de La, pendant les notes rapides.', M('3.4/1 5.3/3', [0, 1])],
          ['Si ça durcit, arrête-toi', 'Secoue la main, attends quelques secondes, puis repars plus lentement.', D(4, 'micro', 'index')],
        ],
        suite: 'De Mi à Sol, la main avance. Pars pendant la quinte.',
        voir: [2, 3], pourquoi: 'C’est là que tu passes de la corde à vide aux cases.', gauche: 'forme', compte: true,
        basse: grid('Em Em G A5 Em Em G A5', '1/16 1 1 1 1 1 1 1 1/4 5'),
        accords: 'Em Em G A Em Em G A', batterie: 'funk',
      },
      's19-j2-c': {
        nom: 'Court, long, court',
        description: 'Une seule fois par mesure, sur le temps 3. Les deux premiers temps restent calmes, pour t’installer.',
        critere: 'Le temps 4 retombe toujours juste.',
        gestes: [
          ['La longue commence trop tôt', '« 3 e … a » : une courte sur « 3 », la longue dès « e », une courte sur « a ». Rien sur « et ».', R('1/4 1 1/16 1/8 1/16 1/4')],
          ['D’abord avec la bouche', 'Dis « court, long, court » en tapant du pied. Le pied tombe sur le premier « court ».', D(4, 'micro', 'index')],
          ['La quinte au milieu', 'Sur La : index case 5, puis deux fois l’annulaire case 7, puis retour à l’index.', M('5.4/1 7.3/3', [0, 1, 0])],
        ],
        suite: 'Deux noires tranquilles, une petite bousculade, et tu retombes sur « 4 ».',
        gauche: 'forme', compte: true,
        basse: grid('Em Em G A5 Em Em G A5', '1/4 1 1/16 5/8 5/16 1/4'),
        accords: 'Em Em G A Em Em G A', batterie: 'funk',
      },
      's19-j2-vitesse': {
        description: 'Six croches, puis une noire : le repos raccourcit. Si l’avant-bras durcit, arrête-toi et reprends une vitesse plus lente.',
        critere: 'Les notes restent égales et la main reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['Trois temps, puis on souffle', '« 1 et 2 et 3 et, 4 ». La semaine dernière, tu avais deux temps pour te reposer.', R('1/8 1 1 1 1 1 1/4')],
          ['Un doigt par case', 'Do et Sol : annulaire case 3. Fa : index case 1. La : corde à vide. La main ne se déplace pas.', M('3.3/3 1.4/1 3.4/3', [0, 1, 2])],
          ['Joue doucement', 'Plus tu vas vite, plus le geste doit être petit.', D(3, 4, 'majeur')],
        ],
        suite: 'Prépare le doigt suivant pendant la noire. Le départ de la mesure sera facile.',
        gauche: UN_PAR_CASE, compte: true,
        basse: grid('C Am F G C Am F G', '1/8 1 1 1 1 1 1/4'),
        accords: 'C Am F G C Am F G', batterie: 'rock',
      },
    },
    morceau: 'Le couplet, version complète : « longue, toute petite » deux fois par mesure. Vise la grosse caisse avec ta petite note.',
    versions: ['section-a'],
  },
  'S19-J3': {
    aujourdhui: 'Tu enlèves les pauses : la petite note revient à chaque temps, puis « court, long, court » deux fois par mesure.',
    rappels: { 's19-j3-r17b': ['S17-J3', 's17-j3-b'] },
    exercices: {
      's19-j3-b': {
        nom: 'Trois petites notes de suite',
        description: 'Longue et toute petite, sur trois temps d’affilée. La note bouge en même temps : fondamentale, quinte, octave.',
        critere: 'Chaque petite note reste collée au temps suivant.',
        gestes: [
          ['Trois temps qui sautillent', '« 1 … a, 2 … a, 3 … a, 4 ». Chaque petite note te pousse vers le chiffre suivant.', R('1/8. 1/16 1/8. 1/16 1/8. 1/16 1/4')],
          ['Change de note sur « 3 »', 'La, index. Mi, annulaire. La aigu, auriculaire, sur « 4 ».', M('5.4/1 7.3/3 7.2/4', [0, 1, 2])],
          ['Les petites restent légères', 'La grosse caisse les joue avec toi. Ne les appuie pas plus que les autres.', D(4, 'micro', 'majeur')],
        ],
        suite: 'Fondamentale, fondamentale, quinte, octave. Le sautillement ne s’arrête qu’à « 4 ».',
        gauche: 'forme', compte: true,
        basse: grid('A5m A5m Dm E7m A5m A5m Dm E7m', '1/8. 1/16 1/8. 1/16 5/8. 5/16 8/4'),
        accords: 'Am Am Dm Em Am Am Dm Em', batterie: 'funk16',
      },
      's19-j3-c': {
        nom: 'Court, long, court, deux fois',
        description: 'Sur « 1 » et sur « 3 ». La deuxième fois monte à l’octave. Une noire après chacun, pour retomber sur tes pieds.',
        critere: 'Les temps 2 et 4 tombent exactement avec la batterie.',
        gestes: [
          ['Un temps bousculé, un temps droit', '« 1 e … a, 2, 3 e … a, 4 ». Le pied ne suit pas la bousculade : il reste régulier.', R('1/16 1/8 1/16 1/4 1/16 1/8 1/16 1/4')],
          ['La deuxième fois : quinte, octave, quinte', 'Sur La : annulaire, auriculaire, annulaire, tous les trois case 7.', M('5.4/1 7.3/3 7.2/4', [1, 2, 1])],
          ['Tu te perds ? Reviens aux noires', 'Joue une mesure de noires, puis réessaie. La place des temps est plus importante que le rythme.', R('1/4 1 1 1')],
        ],
        suite: 'La note longue du milieu ne commence pas sur le temps. Ton pied, si.',
        voir: [3, 4], pourquoi: 'Sur Sol et sur La, toute la main travaille.', gauche: 'forme', compte: true,
        basse: grid('Em Em G A5 Em Em G A5', '1/16 1/8 1/16 1/4 5/16 8/8 5/16 1/4'),
        accords: 'Em Em G A Em Em G A', batterie: 'funk',
      },
    },
    morceau: 'Deux parties aujourd’hui. Le refrain, avec sa petite note sur le temps 3. Ensuite le pont : une longue, une courte, tout doucement.',
    versions: ['section-b', 'section-c'],
  },
  'S19-J4': {
    aujourdhui: 'Tu lis ces nouveaux rythmes, tu relis des octaves, puis tu changes de corde au milieu de huit notes rapides.',
    rappels: { 's19-j4-r15lecture': ['S15-J4', 's15-j4-lecture'] },
    exercices: {
      's19-j4-lecture': {
        description: 'La tablature est cachée. Repère d’abord où tombent les quatre temps, frappe le rythme, puis joue. Touche l’œil pour vérifier.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Un point, puis une petite barre', 'Le point allonge la première note. La petite barre annonce la toute petite, sur « a ».', R('1/8. 1/16 1/4 1/8. 1/16 1/4')],
          ['Court, long, court', 'Deux petites barres, une de chaque côté, et une note sans rien au milieu : c’est elle, la longue.', R('1/16 1/8 1/16 1/4 1 1')],
          ['Les notes du début', 'Mi, Sol, La, Si. À la mesure 2, tu descends depuis Ré.', P([28, 31, 33, 35, 36, 38], [0, 1, 2, 3])],
        ],
        suite: 'Mesure 1 : deux fois « longue, petite ». Mesure 2 : une fois « court, long, court », puis trois noires.',
        noms: 'seuls', portee: true, compte: true,
        basse: read('E1/8. E1/16 G1/4 A1/8. A1/16 B1/4 | D2/16 C2/8 B1/16 A1/4 G1/4 A1 | B1/8. A1/16 G1/8. F#1/16 E1/2 | r/4 E1/8. G1/16 A1/4 B1 | C2/16 C2/8 D2/16 E2/4 D2/8. C2/16 B1/4 | A1/4 A1/16 C2/8 A1/16 G1/4 r | F#1/8. F#1/16 A1/4 B1/16 B1/8 D2/16 B1/4 | E1/1'),
        accords: 'Em G Em Em C Am D Em', batterie: 'calme',
      },
      's19-j4-a': {
        nom: 'Huit rapides sur deux cordes',
        description: 'Les notes rapides passent à la fin de la mesure, et changent de corde au milieu : quatre sur la fondamentale, quatre sur la quinte.',
        critere: 'Le changement de corde ne s’entend pas.',
        gestes: [
          ['D’abord, montre le chemin', 'Les deux noires jouent les deux notes que tu répéteras ensuite. Prépare tes doigts.', M('5.4/1 7.3/3', [0, 1])],
          ['Puis quatre et quatre', '« 3 e et a » sur la fondamentale, « 4 e et a » sur la quinte.', R('1/4 1 1/16 1 1 1 1 1 1 1')],
          ['La main droite change aussi', 'L’index attaque la nouvelle corde sur « 4 ». Le mouvement reste minuscule.', D(3, 4, 'index')],
        ],
        suite: 'Les rapides te jettent vers le « 1 » suivant. Arrive avec la batterie, pas avant.',
        voir: [3, 4], pourquoi: 'Sur Sol et sur La, les deux mains changent de corde ensemble.', gauche: 'forme', compte: true,
        basse: grid('Em Em G A5 Em Em G A5', '1/4 5 1/16 1 1 1 5 5 5 5'),
        accords: 'Em Em G A Em Em G A', batterie: 'funk',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-c', 'entier'],
  },
  'S19-J5': {
    aujourdhui: 'Tu prépares le début du défi de demain. Ensuite, tu passes presque toute la séance à jouer « Nuit au perchoir ».',
    rappels: { 's19-j5-r15c': ['S15-J3', 's15-j3-c'] },
    exercices: {
      's19-j5-defi': {
        description: 'Les 4 premières mesures du défi, jouées deux fois. Deux mesures à apprendre : les deux suivantes ont les mêmes rythmes, sur d’autres accords.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesure 1 : deux façons de sautiller', '« 1 … a, 2 », puis « 3 e … a, 4 ». Une longue et une petite, puis court, long, court.', R('1/8. 1/16 1/4 1/16 1/8 1/16 1/4')],
          ['Mesure 2 : quatre rapides d’abord', '« 1 e et a, 2 », puis « 3 … a, 4 ».', R('1/16 1 1 1 1/4 1/8. 1/16 1/4')],
          ['De Ré à Fa', 'La main recule de la case 5 à la case 1. Ré, corde de La ; Fa, corde de Mi. Toujours l’index.', M('5.3/1 1.4/1', [0, 1])],
        ],
        suite: 'Compte « 1 e et a » du début à la fin : les quatre mots ne changent jamais.',
        gauche: 'forme', compte: true,
        basse: grid('Dm Dm F G Dm Dm F G', deuxFois(QUATRE_PLACES.join(' | ')).split(' | ')),
        accords: 'Dm Dm F G Dm Dm F G', batterie: 'funk16',
      },
    },
    morceau: 'Joue ces cinq versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'section-c', 'entier'],
    chanson: {
      ...SUPERSTITION, accroche: 'S’il te reste 5 minutes : reprends-la, et cherche les notes qui tombent entre les temps.',
      etapes: ['Écoute le début, avec la batterie seule, et tape du pied.', 'Quand le clavier entre, dis « 1 e et a » avec lui. Lesquels de ces mots joue-t-il ?', 'Joue Mib sur « 1 » seulement, puis ajoute une toute petite note sur « a », juste avant.'],
    },
  },
  'S19-J6': {
    aujourdhui: 'C’est le jour du défi : les trois rythmes de la semaine se suivent. Tu connais déjà la première moitié.',
    rappels: { 's19-j6-r18defi': ['S18-J6', 's18-j6-defi'] },
    exercices: {
      's19-j6-defi': {
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Chaque « 1 » tombe exactement avec la grosse caisse.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : deux mesures sur Ré, une sur Fa, une sur Sol. Rejoue-la une fois.', R('1/8. 1/16 1/4 1/16 1/8 1/16 1/4')],
          ['Mesure 6 : huit rapides sur Fa', 'Quatre sur Fa, index case 1. Quatre sur Do, annulaire case 3. Puis Fa et son octave.', M('1.4/1 3.3/3 3.2/4', [0, 1, 0, 2])],
          ['Tu te perds ? Vise le « 1 »', 'Lâche les petites notes et retrouve le prochain « 1 ». Le reste se remplira la prochaine fois.', R('1/4 r r r')],
        ],
        suite: 'Après les huit rapides, deux noires pour respirer. Puis Sol, et la fin est toute proche.',
        voir: [6, 7], pourquoi: 'La mesure 6 est la plus chargée. Le début, tu l’as préparé au jour 5.', gauche: 'forme', compte: true,
        basse: grid('Dm Dm F G Dm F G Dm', [...QUATRE_PLACES, ...QUATRE_PLACES, QUATRE_PLACES[0], '1/16 1 1 1 5 5 5 5 1/4 8', QUATRE_PLACES[1], '1/1']),
        accords: 'Dm Dm F G Dm F G Dm', batterie: 'funk16',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 20 : jouer à l'oreille. Les exercices restent cachés : les gestes montrent la méthode, jamais la réponse. ─────────────
  'S20-J1': {
    aujourdhui: 'Cette semaine, tes yeux se reposent. Tu écoutes une phrase, tu la chantes, puis tu la cherches sur le manche.',
    comprendre: {
      texte: 'Jouer à l’oreille n’est pas un don : c’est une méthode, toujours dans le même ordre. Tu frappes le rythme, tu chantes, tu trouves la première note, puis tu suis la direction.',
      nom: 'Écouter, chanter, chercher', retenir: 'Le rythme, la première note, la direction. Et je vérifie à la fin.',
      gestes: [
        ['Frappe le rythme', 'Avant toute note, tape la phrase dans tes mains. Combien de notes ? Lesquelles sont longues ?', R('1/4 1 1/2')],
        ['Chante, puis trouve la première note', 'Chante-la et garde-la en tête. Avance case par case jusqu’à entendre la même. Commence par La, case 5.', M('5.4/1', [0])],
        ['Ça monte, ou ça descend ?', 'Chante la suite. Si elle monte, va vers la droite du manche, ou vers une corde plus fine.', M(GAMME_LA, [0, 1, 2])],
        ['Essaie : trois notes', 'Écoute, chante, cherche. La première est La. Ouvre la réponse seulement à la fin.', O(GAMME_LA, [0, 2, 1])],
      ],
      remarque: 'Pour trouver la note de repos d’un morceau, arrête-le à la fin d’une phrase. Chante la note où tu aurais envie de finir, puis cherche-la sur la corde de Mi.',
    },
    rappels: { 's20-j1-r19a': ['S19-J2', 's19-j2-a'] },
    exercices: {
      's20-j1-a': {
        nom: 'Écoute, puis réponds : tout près', libre: true, oreille: true,
        description: 'Ne regarde pas l’écran. Écoute une mesure de trois notes, puis rejoue-la dans la suivante. Deux phrases sur quatre commencent par La.',
        critere: 'Au moins 2 réponses justes sur 4.',
        gestes: [
          ['Quatre notes possibles', 'La, Do, Ré, Mi : cases 5 et 8 sur la corde de Mi, cases 5 et 7 sur la corde de La. Rien d’autre.', M('5.4/1 8.4/4 5.3/1 7.3/3', [0, 1, 2, 3])],
          ['Toujours le même rythme', 'Deux noires, puis une blanche. Tu n’as donc que les notes à chercher.', R('1/4 1 1/2')],
          ['Essaie une fois sans la batterie', 'La première note est La. Chante les trois avant de poser un doigt.', O('5.4/1 8.4/4 5.3/1 7.3/3', [0, 1, 3])],
        ],
        suite: '', gauche: CASES_5_8,
        basse: grid('A5m A5m A5m A5m A5m A5m A5m A5m', ['1/4 b3 1/2', 'r/1', '1/4 4 5/2', 'r/1', '5/4 4 5/2', 'r/1', '5/4 4 1/2', 'r/1']),
        accords: 'Am Am Am Am Am Am Am Am', batterie: 'calme',
      },
      's20-j1-b': {
        nom: 'Trouver la note de l’accord', oreille: true,
        description: 'Huit notes très longues, une par mesure. La première est La. Trouve chacune sur le manche avant que la suivante arrive.',
        critere: 'Au moins 5 notes justes sur 8.',
        gestes: [
          ['Six endroits possibles', 'Corde de Mi : Fa case 1, Sol case 3, La case 5. Corde de La : Do case 3, Ré case 5, Mi case 7.', M(FONDAMENTALES, [0, 1, 2, 3, 4, 5])],
          ['Chante la note tenue', 'Tu as quatre temps. Chante sur le premier, cherche sur les autres.', R('1/1')],
          ['Essaie : La, puis une autre', 'La deuxième est-elle plus haute ou plus basse que La ?', O(FONDAMENTALES, [2, 1])],
        ],
        suite: '', gauche: 'forme',
        basse: grid('A5 F C G A5 D E7 A5', '1/1'),
        accords: 'Am F C G Am Dm Em Am', batterie: 'calme',
      },
    },
    morceau: 'Une berceuse. Compte six par mesure : « 1 2 3, 4 5 6 », le pied sur 1 et 4. Cherche d’abord la note grave de chaque mesure, sans la lire. Puis vérifie avec la version simple.',
    versions: ['vide', 'simple'],
    chanson: BILLIE_JEAN,
  },
  'S20-J2': {
    aujourdhui: 'Tes phrases s’allongent jusqu’à l’octave, puis tu apprends un vrai motif sans le lire.',
    rappels: { 's20-j2-r14c': ['S14-J2', 's14-j2-c'] },
    exercices: {
      's20-j2-a': {
        nom: 'Écoute, puis réponds : jusqu’à l’octave', libre: true, oreille: true,
        description: 'Ne regarde pas l’écran. Une mesure pour écouter, une mesure pour répondre. Les phrases vont maintenant plus haut.',
        critere: 'Au moins 3 réponses justes sur 4.',
        gestes: [
          ['Six notes possibles', 'Toute la pentatonique de La : La, Do, Ré, Mi, Sol, La aigu.', M(GAMME_LA, [0, 1, 2, 3, 4, 5])],
          ['Reconnais l’octave', 'La grave, puis La aigu : on dirait la même note, en plus petit. Écoute-la bien.', M('5.4/1 7.2/3', [0, 1])],
          ['Essaie une fois', 'Trois notes qui montent. Combien de notes sautes-tu entre chacune ?', O(GAMME_LA, [0, 3, 4])],
        ],
        suite: '', gauche: CASES_5_8,
        basse: grid('A5m A5m A5m A5m A5m A5m A5m A5m', ['1/4 b3 4/2', 'r/1', '5/4 4 b3/2', 'r/1', '1/4 5 8/2', 'r/1', '8/4 b7 5/2', 'r/1']),
        accords: 'Am Am Am Am Am Am Am Am', batterie: 'pop',
      },
      's20-j2-c': {
        nom: 'Un motif en Fa# mineur', oreille: true,
        description: 'Quatre mesures, jouées deux fois. Écoute-les en entier, puis cherche deux mesures à la fois. Ouvre la partition seulement pour vérifier.',
        critere: 'Tu joues le motif de mémoire, sans la partition.',
        gestes: [
          ['La même forme, trois cases plus bas', 'La pentatonique, en partant de Fa#, case 2. Tes doigts la connaissent déjà.', M(GAMME_FA, [0, 1, 2, 3, 4, 5])],
          ['Trouve la note de repos', 'Chaque phrase se termine au même endroit. Chante cette note : c’est ton point de retour.', M(GAMME_FA, [0])],
          ['Essaie une fois', 'Trois notes. La première est Do#, annulaire case 4, corde de La.', O(GAMME_FA, [3, 4, 3])],
        ],
        suite: '', gauche: EN_SOL,
        basse: deuxFois(grid('F#m F#m F#m F#m', ['1/8 1 b3 4 5/4 4', 'b3/8 4 b3 1 1/2', '1/8 1 b3 4 5/4 b7', '5/8 4 b3 1 1/2'])),
        accords: 'F#m F#m F#m F#m F#m F#m F#m F#m', batterie: 'pop',
      },
      's20-j2-vitesse': {
        description: 'Une mesure entière de croches, une mesure presque vide. Si l’avant-bras durcit, arrête-toi et reprends une vitesse plus lente.',
        critere: 'Les notes restent égales et la main reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['Huit croches sans pause', 'La semaine dernière, tu en jouais six. Garde le même petit mouvement.', R(HUIT)],
          ['Puis presque rien', 'Une noire, un silence, deux fois. Secoue la main pendant les silences.', R('1/4 r 1 r')],
          ['Une case par mesure', 'Mi à vide, Sol case 3, La case 5 : l’index suffit.', M('0.4/0 3.4/1 5.4/1', [0, 1, 2])],
        ],
        suite: 'La mesure 2 n’est pas une pause pour la tête : compte jusqu’au bout.',
        gauche: 'forme', compte: true,
        basse: grid('Em Em G G A5 A5 Em Em', [HUIT, '1/4 r 1 r']),
        accords: 'Em Em G G A A Em Em', batterie: 'rock',
      },
    },
    morceau: 'Le couplet, version complète : deux notes par mesure, sur « 1 » et sur « 4 ». Tu peux aussi essayer de le trouver avant de le lire.',
    versions: ['section-a'],
  },
  'S20-J3': {
    aujourdhui: 'Tu nommes une nouvelle suite de notes longues, puis tu cherches un motif qui se compte en six.',
    rappels: { 's20-j3-r18b': ['S18-J1', 's18-j1-b'] },
    exercices: {
      's20-j3-b': {
        nom: 'Trouver la note de l’accord : autre suite', oreille: true,
        description: 'Huit nouvelles notes longues. Cette fois, la première est Fa. Cherche chacune sans regarder l’écran.',
        critere: 'Au moins 6 notes justes sur 8.',
        gestes: [
          ['Les mêmes six endroits', 'Fa, Sol, La sur la corde de Mi. Do, Ré, Mi sur la corde de La.', M(FONDAMENTALES, [0, 1, 2, 3, 4, 5])],
          ['Petit pas ou grand saut ?', 'De Fa à Sol, c’est un petit pas. De Fa à Do, un grand saut. Écoute cette différence d’abord.', M('1.4/1 3.4/1 3.3/1', [0, 2])],
          ['Essaie : Fa, puis une autre', 'Petit pas ou grand saut ? Chante les deux.', O(FONDAMENTALES, [0, 4])],
        ],
        suite: '', gauche: 'forme',
        basse: grid('F A5 D G C A5 E7 A5', '1/1'),
        accords: 'F Am Dm G C Am Em Am', batterie: 'calme',
      },
      's20-j3-c': {
        nom: 'Un motif qui se compte en six', oreille: true, mesure: '6 8',
        description: 'Huit mesures à retrouver, avec les notes d’hier. Écoute deux fois en tapant du pied, puis cherche deux mesures à la fois.',
        critere: 'Tu retrouves au moins quatre mesures sans la partition.',
        gestes: [
          ['Six croches, deux coups de pied', '« 1 2 3, 4 5 6 ». Le pied tape sur 1 et sur 4. C’est la mesure de ta berceuse.', R('1/8 1 1 1 1 1', '6 8')],
          ['Longue, puis trois petites', 'Beaucoup de mesures commencent ainsi : la longue dure « 1 2 3 », les petites tombent sur 4, 5, 6.', R('1/4. 1/8 1 1', '6 8')],
          ['Essaie une fois', 'Trois notes, avec la forme de Fa# mineur. La première est Fa#.', O(GAMME_FA, [0, 2, 3])],
        ],
        suite: '', gauche: EN_SOL,
        basse: grid('F#m F#m F#m F#m F#m F#m F#m F#m', ['1/4. b3/8 4 5', '4/4. 1', '1/4. b3/8 4 5', '8/4. 5', '8/8 b7 5 4/4.', '5/8 4 b3 1/4.', '1/4. b3/8 4 5', '1/2.']),
        accords: 'F#m Bm F#m F#m F#m F#m F#m F#m', batterie: 'sixhuit',
      },
    },
    morceau: 'Le refrain, version complète : six croches par mesure, fort. Tu montes l’accord, puis tu redescends. Le pied reste sur 1 et 4.',
    versions: ['section-b'],
  },
  'S20-J4': {
    aujourdhui: 'Tu lis une ligne qui se compte en six, avec un nouveau signe : le bémol. Puis tu retrouves de nouvelles phrases à l’oreille.',
    rappels: { 's20-j4-r16lecture': ['S16-J4', 's16-j4-lecture'] },
    exercices: {
      's20-j4-lecture': {
        description: 'La tablature est cachée. Compte six par mesure, le pied sur 1 et 4. Joue la ligne lentement, puis chante-la en la rejouant.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Le 6/8 au début', 'Six croches par mesure, en deux paquets de trois. Les barres réunissent chaque paquet.', R('1/8 1 1 1 1 1', '6 8')],
          ['Le bémol baisse d’une case', 'Sib est juste une case avant Si : corde de La, index case 1. Sur la portée, il est sur la ligne 2.', M('1.3/1 2.3/2', [0])],
          ['Trois croches, puis une longue', 'La noire pointée remplit à elle seule un paquet de trois.', R('1/8 1 1 1/4.', '6 8')],
        ],
        suite: 'Deux mesures, le même rythme. La mesure 2 commence par Sib.',
        noms: 'seuls', portee: true, compte: true, mesure: '6 8',
        basse: read('F1/8 A1 C2 F2/4. | Bb1/8 D2 F2 D2/4. | C2/4 A1/8 G1/4 A1/8 | C2/2. | D2/8 C2 Bb1 A1/4. | G1/4 Bb1/8 C2/4 D2/8 | F2/8 E2 D2 C2/4. | F1/2.'),
        accords: 'F Gm F C Dm Gm F F', batterie: 'sixhuit',
      },
      's20-j4-a': {
        nom: 'Écoute, puis réponds : autres départs', libre: true, oreille: true,
        description: 'Ne regarde pas l’écran. Les phrases ne commencent plus toujours par La : trouve d’abord la première note.',
        critere: 'Au moins 3 réponses justes sur 4.',
        gestes: [
          ['Compare avec La', 'Garde La en tête. La première note est-elle la même, plus haute, beaucoup plus haute ?', M(GAMME_LA, [0, 5])],
          ['Deux fois la même note', 'Une phrase peut répéter une note. Écoute avant de croire que ça bouge.', R('1/4 1 1/2')],
          ['Essaie une fois', 'La première est La aigu, case 7, corde de Ré. Ensuite, ça descend.', O(GAMME_LA, [5, 4, 2])],
        ],
        suite: '', gauche: CASES_5_8,
        basse: grid('A5m A5m A5m A5m A5m A5m A5m A5m', ['1/4 1 5/2', 'r/1', '8/4 5 1/2', 'r/1', 'b3/4 1 4/2', 'r/1', '5/4 b7 8/2', 'r/1']),
        accords: 'Am Am Am Am Am Am Am Am', batterie: 'pop',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si les deux vont bien, enchaîne-les avec le morceau entier.',
    versions: ['section-a', 'section-b', 'entier'],
  },
  'S20-J5': {
    aujourdhui: 'Tu prépares les deux premières phrases du défi. Ensuite, tu passes presque toute la séance avec « Berceuse du hérisson ».',
    rappels: { 's20-j5-r16c': ['S16-J2', 's16-j2-c'] },
    exercices: {
      's20-j5-defi': {
        libre: true, oreille: true,
        description: 'Deux phrases à trouver, chacune suivie d’une mesure pour répondre. Le tout est joué deux fois : la seconde, corrige-toi.',
        critere: 'Au moins 1 phrase juste sur 2.',
        gestes: [
          ['Quatre notes au lieu de trois', 'Les phrases sont plus longues, mais les notes possibles sont les mêmes.', M(GAMME_LA, [0, 1, 2, 3, 4, 5])],
          ['Retiens le début et la fin', 'Si tu en perds une au milieu, joue la première et la dernière. Le reste viendra au second passage.', R('1/4 1 1 1')],
          ['Essaie une fois', 'Quatre notes, tout près les unes des autres. La première est Do, case 8.', O(GAMME_LA, [1, 2, 1, 0])],
        ],
        suite: '', gauche: CASES_5_8,
        basse: deuxFois(grid('A5m A5m A5m A5m', PHRASES.slice(0, 4))),
        accords: 'Am Am Am Am Am Am Am Am', batterie: 'calme',
      },
    },
    morceau: 'Commence par le morceau sans la basse : joue ce que ton oreille a retenu. Puis vérifie avec les autres versions, et termine par le morceau entier.',
    versions: ['vide', 'simple', 'section-a', 'section-b', 'entier'],
    chanson: {
      ...BILLIE_JEAN, accroche: 'S’il te reste 5 minutes : cherche le début de la ligne de basse, à l’oreille.',
      etapes: ['Écoute les premières secondes : la basse est presque seule. Chante-la.', 'Ralentis la chanson si tu peux. La première note est Fa#, case 2, corde de Mi.', 'Cherche une note à la fois. Trois notes justes, c’est déjà une réussite.'],
    },
  },
  'S20-J6': {
    aujourdhui: 'C’est le jour du défi : quatre phrases, et seulement tes oreilles. Tu connais déjà les deux premières.',
    rappels: { 's20-j6-r19defi': ['S19-J6', 's19-j6-defi'] },
    exercices: {
      's20-j6-defi': {
        libre: true, oreille: true,
        description: 'Ne regarde pas l’écran. Écoute une mesure, chante-la, puis rejoue-la dans la suivante. Une phrase ratée ? Prépare-toi pour la prochaine.',
        critere: 'Au moins 3 phrases justes sur 4.',
        gestes: [
          ['Chauffe ta forme', 'Joue la pentatonique une fois en montant, une fois en descendant, en chantant chaque note.', M(GAMME_LA, [0, 1, 2, 3, 4, 5])],
          ['Phrases 3 et 4 : nouveaux départs', 'Elles ne commencent pas par La. Trouve d’abord la première note, le reste suivra.', M(GAMME_LA, [0])],
          ['Un dernier essai', 'Quatre notes. La première est Mi, annulaire case 7, corde de La.', O(GAMME_LA, [3, 2, 3, 4])],
        ],
        suite: '', gauche: CASES_5_8,
        basse: grid('A5m A5m A5m A5m A5m A5m A5m A5m', PHRASES),
        accords: 'Am Am Am Am Am Am Am7 Am7', batterie: 'calme',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 21 : transposer, la même forme ailleurs ─────────────
  'S21-J1': {
    aujourdhui: 'Un chanteur te dit : « C’est trop bas pour moi. » Cette semaine, tu apprends à déplacer toute ta ligne, sans la réapprendre.',
    comprendre: {
      texte: 'Transposer, c’est jouer le même air en partant d’une autre note. Sur la basse, c’est simple : tu déplaces la main, et tes doigts refont exactement la même forme.',
      nom: 'Une forme, plusieurs endroits', retenir: 'Deux cases plus haut, c’est un ton plus haut. La forme et les doigts ne changent pas.',
      degres: '1 b3 4', doigts: [1, 4, 1],
      formes: [{ titre: 'En Sol, case 3', racine: 'G' }, { titre: 'En La, case 5', racine: 'A5' }, { titre: 'En Do, case 8', racine: 'C8' }],
      remarque: 'Les noms des notes changent, mais pas leurs numéros : 1, ♭3, 4. C’est pour ça que les bassistes pensent en numéros. Seul piège : une corde à vide ne se déplace pas avec la main.',
    },
    rappels: { 's21-j1-r20a': ['S20-J2', 's20-j2-a'] },
    exercices: {
      's21-j1-a': {
        nom: 'Un riff, deux tonalités', degres: true,
        description: 'Deux mesures en Sol, deux mesures en La. C’est le même riff, deux cases plus haut.',
        critere: 'Tu ne t’arrêtes pas au moment où la main se déplace.',
        gestes: [
          ['Le riff en Sol', 'Trois notes : 1, ♭3 et 4. Index case 3, auriculaire case 6, puis l’index sur la corde de La.', M('3.4/1 6.4/4 3.3/1', [0, 1, 2])],
          ['Le même en La', 'Tout avance de deux cases : 5, 8 et 5. Les doigts sont exactement les mêmes.', M('5.4/1 8.4/4 5.3/1', [0, 1, 2])],
          ['Déplace-toi pendant le silence', 'La mesure 2 finit par un silence sur « 4 ». Vise seulement la nouvelle case de l’index.', M('3.4/1 5.4/1', [0, 1], 'deplace')],
        ],
        suite: 'Dis les numéros en jouant : « 1, 1, ♭3, 1, 4… ». Ils ne changeront plus.',
        gauche: 'forme',
        basse: grid('Gm Gm A5m A5m Gm Gm A5m A5m', RIFF_MINEUR),
        accords: 'Gm Gm Am Am Gm Gm Am Am', batterie: 'rock',
      },
      's21-j1-b': {
        nom: 'Un motif joyeux, trois tonalités', degres: true,
        description: 'Une autre forme, majeure cette fois : 1, 3, 5, 6. Deux mesures en Sol, en La, en Do, puis retour en Sol.',
        critere: 'Le motif sonne aussi joyeux partout.',
        gestes: [
          ['La forme en Sol', 'Majeur case 3, index case 2, auriculaire case 5, puis l’index sur la corde de Ré.', M('3.4/2 2.3/1 5.3/4 2.2/1', [0, 1, 2, 3])],
          ['En La, puis en Do', 'La fondamentale est au majeur : case 5 pour La, case 8 pour Do. Le reste suit.', M('8.4/2 7.3/1 10.3/4 7.2/1', [0, 1, 2, 3])],
          ['Vise avec le majeur', 'Ne cherche pas quatre notes. Trouve la case du majeur : les trois autres sont sous tes doigts.', M('3.4/2 5.4/2 8.4/2', [0, 1, 2])],
        ],
        suite: 'Deux fois 1, deux fois 3, puis 5, 5, 6, 5. Chante les numéros.',
        gauche: 'forme',
        basse: grid('G G A5 A5 C8 C8 G G', '1/8 1 3 3 5 5 6 5'),
        accords: 'G G A A C C G G', batterie: 'pop',
      },
    },
    morceau: 'Ton nouveau morceau change de tonalité au milieu : tout monte d’un ton. Aujourd’hui, joue la version simple et repère l’endroit où ça monte.',
    versions: ['simple'],
    chanson: SNA_AILLEURS,
  },
  'S21-J2': {
    aujourdhui: 'Tu joues ton riff dans quatre tonalités, puis une suite d’accords entière, deux cases plus haut.',
    rappels: { 's21-j2-r15b': ['S15-J3', 's15-j3-b'] },
    exercices: {
      's21-j2-a': {
        nom: 'Un riff, quatre tonalités', degres: true,
        description: 'Mi, Sol, La, Do : deux mesures à chaque endroit. Seul Mi est différent, parce qu’il utilise les cordes à vide.',
        critere: 'Aucune hésitation quand la tonalité change.',
        gestes: [
          ['En Mi : les cordes à vide', 'Mi à vide, Sol case 3, La à vide. Les numéros sont les mêmes, mais un seul doigt travaille.', M('0.4/0 3.4/3 0.3/0', [0, 1, 2])],
          ['Puis ta forme habituelle', 'Sol case 3, La case 5, Do case 8. Regarde seulement la case où l’index arrive.', M('3.4/1 5.4/1 8.4/1', [0, 1, 2])],
          ['Le plus grand saut', 'De La à Do : trois cases. Glisse la main le long du manche, le pouce suit.', M('5.4/1 8.4/1', [0, 1], 'deplace')],
        ],
        suite: 'De Mi à Sol, tu quittes les cordes à vide. Compare les numéros : ce sont les mêmes.',
        voir: [2, 3], pourquoi: 'C’est là que tu quittes les cordes à vide.', gauche: 'forme',
        basse: grid('Em Em Gm Gm A5m A5m C8m C8m', RIFF_MINEUR),
        accords: 'Em Em Gm Gm Am Am Cm Cm', batterie: 'rock',
      },
      's21-j2-c': {
        nom: 'Quatre accords, puis un ton plus haut', degres: true,
        description: 'Sol, Mim, Do, Ré. À la mesure 5, toute la suite monte de deux cases : La, Fa#m, Ré, Mi.',
        critere: 'Le changement de tonalité se fait sans pause.',
        gestes: [
          ['Le même dessin sur chaque accord', '1, 1, 3, 5, 3. Sur un accord mineur, la tierce est une case plus bas : ♭3.', M('3.4/2 2.3/1 5.3/4', [0, 1, 2])],
          ['Mim devient Fa#m', 'En Mi, tu jouais une corde à vide. Deux cases plus haut, elle devient la case 2 : l’index doit appuyer.', M('2.4/1 5.4/4 4.3/3', [0, 1, 2])],
          ['La couture : de Ré à La', 'La mesure 4 finit en Ré, case 5. La mesure 5 commence en La, case 5 aussi, une corde plus bas.', M('5.3/2 5.4/2', [0, 1])],
        ],
        suite: 'Le majeur reste case 5 et change seulement de corde. Tu es déjà dans la nouvelle tonalité.',
        voir: [4, 5], pourquoi: 'C’est là que toute la suite monte d’un ton.', gauche: 'forme',
        basse: grid('G Em C D A5 F#m D E7', '1/8 1 3/4 5 3'),
        accords: 'G Em C D A F#m D E', batterie: 'pop',
      },
      's21-j2-vitesse': {
        description: 'Deux mesures entières de croches, puis deux mesures calmes. Si l’avant-bras durcit, arrête-toi et reprends une vitesse plus lente.',
        critere: 'Les notes restent égales et la main reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['Seize croches de suite', 'La semaine dernière, tu soufflais après huit. Garde le même geste, encore plus petit.', R(HUIT)],
          ['La main ne se déplace pas', 'Ré, auriculaire case 5. La à vide. Si, index case 2. Sol, majeur case 3.', M('5.3/4 0.3/0 2.3/1 3.4/2', [0, 1, 2, 3])],
          ['Récupère vraiment', 'Quatre noires, puis trois avec un silence. Baisse les épaules.', R('1/4 1 r 1')],
        ],
        suite: 'De Ré à La, le doigt se lève et la corde sonne à vide. La main droite, elle, ne s’arrête pas.',
        gauche: EN_SOL, compte: true,
        basse: grid('D A Bm G D A Bm G', [HUIT, HUIT, '1/4 1 1 1', '1/4 1 r 1']),
        accords: 'D A Bm G D A Bm G', batterie: 'rock',
      },
    },
    morceau: 'Le couplet, deux fois : d’abord en Sol, puis en La. C’est la même ligne, deux cases plus haut. Une seule corde à vide change de forme.',
    versions: ['section-a', 'section-a2'],
  },
  'S21-J3': {
    aujourdhui: 'Tu inventes ta première vraie phrase de deux mesures, puis tu descends d’un ton au lieu de monter.',
    rappels: { 's21-j3-r19b': ['S19-J3', 's19-j3-b'] },
    exercices: {
      's21-j3-b': {
        nom: 'Deux mesures à toi', libre: true,
        description: 'Joue les deux mesures écrites en Sol, puis invente pendant les deux mesures marquées « À toi », en Do.',
        critere: 'Ta phrase contient un silence et finit sur Do.',
        gestes: [
          ['Ta réserve en Do', 'Do, Ré, Mi, Sol, La. La forme de Sol, cinq cases plus haut, avec une note de plus : Ré, case 10.', M('8.4/2 10.4/4 7.3/1 10.3/4 7.2/1', [0, 1, 2, 3, 4])],
          ['Une seule idée suffit', 'Prends deux ou trois notes et répète-les en changeant un peu le rythme.', R('1/4. 1/8 1/4 r')],
          ['Finis chez toi', 'Quelle que soit ta phrase, termine sur Do, case 8. On entendra que tu as voulu la finir.', M('8.4/2', [0])],
        ],
        suite: 'Deux mesures pour lancer l’idée. Pendant la longue note de la fin, déplace la main vers la case 8.',
        gauche: 'forme', compte: true,
        basse: grid('G G C8 C8 G G C8 C8', ['1/8 1 3 3 5 5 6 5', '1/4 3 5/2', 'r/1', 'r/1']),
        accords: 'G G C C G G C C', batterie: 'pop',
      },
      's21-j3-c': {
        nom: 'Quatre accords, puis un ton plus bas', degres: true,
        description: 'La suite d’hier, à l’envers : elle commence en La, puis tout descend de deux cases, en Sol.',
        critere: 'Tu descends aussi facilement que tu montais.',
        gestes: [
          ['Commence en La', 'Majeur case 5, index case 4, auriculaire case 7. La forme, tu la connais.', M('5.4/2 4.3/1 7.3/4', [0, 1, 2])],
          ['La couture : de Mi à Sol', 'La mesure 4 est en Mi, case 7. La mesure 5 est en Sol, case 3 : quatre cases vers la gauche.', M('7.3/2 3.4/2', [0, 1])],
          ['Fa#m redevient Mim', 'La case 2 redevient la corde à vide. N’appuie plus : laisse sonner.', M('0.4/0 3.4/3 2.3/2', [0, 1, 2])],
        ],
        suite: 'Un grand saut de la main. Pars pendant la dernière noire de Mi, sans la couper trop tôt.',
        voir: [4, 5], pourquoi: 'C’est là que toute la suite descend d’un ton.', gauche: 'forme',
        basse: grid('A5 F#m D E7 G Em C D', '1/8 1 3/4 5 3'),
        accords: 'A F#m D E G Em C D', batterie: 'pop',
      },
    },
    morceau: 'Le refrain, en Sol puis en La : 1, 3, 5, 3 sur chaque accord. Les deux dernières mesures changent : la première fois, Mi prépare la montée.',
    versions: ['section-b', 'section-b2'],
  },
  'S21-J4': {
    aujourdhui: 'Tu lis un dessin qui revient à trois hauteurs, puis tu joues les quatre mêmes notes à quatre endroits du manche.',
    rappels: { 's21-j4-r17lecture': ['S17-J4', 's17-j4-lecture'] },
    exercices: {
      's21-j4-lecture': {
        description: 'La tablature est cachée. Le même dessin part de Sol, puis de Do, puis de Mi. Repère-le avant de jouer.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Le dessin en Sol', 'Sol, Si, Ré, Mi : trois notes qui sautent, puis une toute proche. Regarde sa forme, pas chaque note.', P([31, 35, 38, 40], [0, 1, 2, 3])],
          ['Le même, plus haut', 'Do, Mi, Sol, La : la même forme, plus haut sur la portée.', P([36, 40, 43, 45], [0, 1, 2, 3])],
          ['Et sur Mi, presque pareil', 'Mi, Sol, Si, Do. Même dessin sur le papier, mais il sonne plus sombre.', P([28, 31, 35, 36], [0, 1, 2, 3])],
        ],
        suite: 'Il monte, puis il redescend. Aux mesures 3 et 4, tu liras la même chose à partir de Do.',
        noms: 'seuls', portee: true, compte: true,
        basse: read('G1/4 B1 D2 E2 | D2 B1 G1/2 | C2/4 E2 G2 A2 | G2 E2 C2/2 | E1/4 G1 B1 C2 | B1 G1 E1/2 | D2/8 E2 F#2 D2 A1/4 F#1 | G1/1'),
        accords: 'G G C C Em Em D G', batterie: 'calme',
      },
      's21-j4-a': {
        nom: 'Quatre endroits, les mêmes notes',
        description: 'La, Do, Ré, Mi : en bas du manche, à la case 5, à la case 7, puis à la case 12. Un endroit par mesure.',
        critere: 'Tu arrives à chaque nouvel endroit sans retard.',
        gestes: [
          ['Case 5, ta forme habituelle', 'Index, auriculaire, index, annulaire. Retiens cet ordre : il sert partout, sauf avec les cordes à vide.', M('5.4/1 8.4/4 5.3/1 7.3/3', [0, 1, 2, 3])],
          ['Case 7, deux cordes plus loin', 'La même forme sur les cordes de Ré et de Sol. Elle sonne une octave plus haut.', M('7.2/1 10.2/4 7.1/1 9.1/3', [0, 1, 2, 3])],
          ['Case 12, tout recommence', 'La case 12 donne les mêmes notes que les cordes à vide, une octave plus haut. Repère les deux points sur ton manche.', M('12.3/1 15.3/4 12.2/1 14.2/3', [0, 1, 2, 3])],
        ],
        suite: 'Le silence de « 4 » sert à voyager. Regarde la case d’arrivée, puis déplace toute la main.',
        voir: [2, 3], pourquoi: 'La même forme, à deux endroits du manche.', gauche: 'forme', compte: true,
        basse: deuxFois(cases('0.3/8 3.3 0.2/4 2.2 r | 5.4/8 8.4 5.3/4 7.3 r | 7.2/8 10.2 7.1/4 9.1 r | 12.3/8 15.3 12.2/4 14.2 r')),
        accords: 'Am Am Am Am Am Am Am Am', batterie: 'pop',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la dans les deux tonalités. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-a2', 'section-b2', 'entier'],
  },
  'S21-J5': {
    aujourdhui: 'Tu prépares le défi : un riff et sa réponse, qui changent d’endroit à chaque mesure. Puis tu joues « Une marche plus haut ».',
    rappels: { 's21-j5-r17c': ['S17-J3', 's17-j3-c'] },
    exercices: {
      's21-j5-defi': {
        degres: true,
        description: 'Quatre mesures, quatre tonalités : Mi, Sol, La, Do. Elles sont jouées deux fois. Pense en numéros, pas en noms de notes.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Le riff monte et redescend', '1, ♭3, 4, 5, 4, ♭3, 1. Tu le joues en Mi, puis en La.', M('5.4/1 8.4/4 5.3/1 7.3/3', [0, 1, 2, 3])],
          ['La réponse part de la quinte', '5, 4, ♭3, 4, 1, silence. Tu la joues en Sol, puis en Do.', M('3.4/1 6.4/4 3.3/1 5.3/3', [3, 2, 1, 0])],
          ['Trois déplacements', 'Mi à vide, puis l’index arrive case 3, case 5, case 8. Annonce le nom de l’accord avant d’y arriver.', M('3.4/1 5.4/1 8.4/1', [0, 1, 2])],
        ],
        suite: 'Le riff en La, la réponse en Do. Après la dernière note de La, la main saute de trois cases.',
        voir: [3, 4], pourquoi: 'C’est le plus grand saut. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme',
        basse: grid('Em Gm A5m C8m Em Gm A5m C8m', RIFF_REPONSE),
        accords: 'Em Gm Am Cm Em Gm Am Cm', batterie: 'rock',
      },
    },
    morceau: 'Joue ces versions dans l’ordre : la simple, le couplet dans ses deux tonalités, le refrain dans ses deux tonalités, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-a2', 'section-b', 'section-b2', 'entier'],
    chanson: {
      ...SNA_AILLEURS, accroche: 'S’il te reste 5 minutes : joue le riff deux cases plus bas, sans la chanson.',
      etapes: ['Joue le riff à sa place : Mi, Mi, Sol, Mi, Ré, Do, Si, soit les cases 7, 7, 10, 7, 5, 3, 2.', 'Retire deux cases partout : 5, 5, 8, 5, 3, 1, et corde à vide.', 'Chante l’air. C’est le même, un ton plus bas.'],
    },
  },
  'S21-J6': {
    aujourdhui: 'C’est le jour du défi : cinq tonalités, un riff et sa réponse. Tu connais déjà la première moitié.',
    rappels: { 's21-j6-r20defi': ['S20-J6', 's20-j6-defi'] },
    exercices: {
      's21-j6-defi': {
        degres: true,
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Tes doigts gardent la même forme partout, sauf en Mi.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : Mi, Sol, La, Do. Rejoue-la une fois.', M('3.4/1 5.4/1 8.4/1', [0, 1, 2])],
          ['Mesure 5 : Ré, une tonalité nouvelle', 'Le riff part de la case 5, corde de La. La forme passe simplement une corde plus loin.', M('5.3/1 8.3/4 5.2/1 7.2/3', [0, 1, 2, 3])],
          ['Puis tu rentres à la maison', 'Do, La, Mi : les mêmes endroits, dans l’autre sens. Dis chaque nom juste avant d’y arriver.', M('8.4/1 5.4/1', [0, 1], 'deplace')],
        ],
        suite: 'De Do, case 8 sur la corde de Mi, à Ré, case 5 sur la corde de La. Profite du silence.',
        voir: [4, 5], pourquoi: 'C’est l’arrivée en Ré. Le début, tu l’as préparé au jour 5.', gauche: 'forme',
        basse: grid('Em Gm A5m C8m Dm C8m A5m Em', [...RIFF_REPONSE, ...RIFF_REPONSE.slice(0, 3), '1/8 b3 4 b3 1/2']),
        accords: 'Em Gm Am Cm Dm Cm Am Em', batterie: 'rock',
      },
    },
    morceau: 'Pour finir la semaine, joue tout le morceau, version complète. Au milieu, tout monte d’un ton : prépare la case 5 pendant les deux mesures de Mi.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 22 : le rôle de chaque note, puis le bilan du mois ─────────────
  'S22-J1': {
    aujourdhui: 'Tu sais jouer beaucoup de lignes. Cette semaine, tu comprends pourquoi elles marchent, pour pouvoir inventer les tiennes.',
    comprendre: {
      texte: 'Dans une ligne de basse, chaque note a un rôle. Elle donne l’accord, elle relie deux notes, ou elle annonce l’accord suivant. Quand tu connais ce rôle, tu n’apprends plus par cœur : tu comprends.',
      nom: 'Trois rôles pour une note', retenir: 'Accord : elle est dans l’accord. Passage : elle relie. Approche : elle annonce le suivant.',
      gestes: [
        ['Quatre accords, quatre numéros', 'On compte à partir de Sol : Sol est le 1, Mim le 6, Do le 4, Ré le 5. Des centaines de chansons utilisent cette suite.', SUITE_1645],
        ['Les notes de l’accord', 'Sur Sol : Sol, Si, Ré, soit 1, 3 et 5. Elles sonnent toujours juste. Pose-les sur les temps.', M('3.4/2 2.3/1 5.3/4', [0, 1, 2])],
        ['Les notes de passage', 'La relie Sol à Si, Do relie Si à Ré. Elles ne s’arrêtent pas : elles traversent.', M('3.4/2 5.4/4 2.3/1 3.3/2 5.3/4', [1, 3])],
        ['La note d’approche', 'Fa#, juste une case avant Sol. Jouée sur « 4 », elle donne très envie d’entendre Sol.', M('2.4/1 3.4/2', [0, 1])],
      ],
      remarque: 'Les musiciens écrivent souvent ces accords en chiffres romains : I, vi, IV, V. Les petites lettres veulent dire « mineur ».',
    },
    rappels: { 's22-j1-r21a': ['S21-J4', 's21-j4-a'] },
    exercices: {
      's22-j1-a': {
        nom: '1, 3, 5, puis l’approche', degres: true, roles: true,
        description: 'Les trois notes de l’accord sur 1, 2 et 3. Sur « 4 », une note d’approche, à une case de l’accord suivant.',
        critere: 'Tu dis « un, trois, cinq, approche » en jouant.',
        gestes: [
          ['Donne l’accord', 'Sur Do : majeur case 3, index case 2, auriculaire case 5. Tu connais cette forme.', M('3.3/2 2.2/1 5.2/4', [0, 1, 2])],
          ['Puis annonce le suivant', 'Après Do vient Ré, case 5. L’approche est juste au-dessus : case 6, avec l’auriculaire.', M('6.3/4 5.3/2', [0, 1])],
          ['De Ré à Sol', 'Cette fois, l’approche vient d’en dessous : Fa#, case 2, puis Sol, case 3.', M('2.4/1', [0])],
        ],
        suite: 'La flèche montre l’approche : écoute comme elle appelle le « 1 » suivant.',
        voir: [3, 4], pourquoi: 'On y voit une approche par le dessus, puis une par le dessous.', gauche: 'forme',
        basse: grid('G Em C D G Em C D', ['1/4 3 5 >', '1/4 3 5 >', '1/4 3 5 >', '1/4 3 5 <']),
        accords: 'G Em C D G Em C D', batterie: 'pop',
      },
      's22-j1-b': {
        nom: 'Relier les notes de l’accord', degres: true, roles: true,
        description: 'Entre 1, 3 et 5, il reste des trous. Tu les remplis avec 2 et 4 : ce sont les notes de passage.',
        critere: 'Tu sais dire lesquelles sont de passage.',
        gestes: [
          ['D’abord sans les passages', 'Sol, Si, Ré : 1, 3, 5. Entends bien ces trois notes avant d’ajouter les autres.', M('3.4/2 2.3/1 5.3/4', [0, 1, 2])],
          ['Puis remplis les trous', 'Sol, La, Si, Do, Ré. Les passages tombent sur les « et », entre deux temps.', M('3.4/2 5.4/4 2.3/1 3.3/2 5.3/4', [0, 1, 2, 3, 4])],
          ['Sur Do, une surprise', 'Le passage entre Mi et Sol est Fa#, pas Fa. Le morceau est en Sol, et en Sol, tous les Fa sont dièse.', M('3.3/2 5.3/4 2.2/1 4.2/3 5.2/4', [3])],
        ],
        suite: 'Les numéros entre parenthèses sont les passages. Joue-les un peu plus légers.',
        gauche: 'forme',
        basse: grid('G C D G G C D G', ['1/8 2 3 4 5/4 3/8 1', '1/8 2 3 #4 5/4 3/8 1', '1/8 2 3 4 5/4 3/8 1', '1/8 2 3 4 5/4 3/8 1']),
        accords: 'G C D G G C D G', batterie: 'pop',
      },
    },
    morceau: 'Ton nouveau morceau : de la soul, avec tes quatre accords. Aujourd’hui, joue la version simple et annonce les numéros : 1, 6, 4, 5.',
    versions: ['simple'],
    chanson: EVERY_BREATH,
  },
  'S22-J2': {
    aujourdhui: 'Tu mets l’approche dans un vrai groove, puis tu places ton premier fill : une petite phrase qui mène à la suite.',
    rappels: { 's22-j2-r16b': ['S16-J1', 's16-j1-b'] },
    exercices: {
      's22-j2-a': {
        nom: 'L’approche dans un groove', degres: true, roles: true,
        description: 'Longue, courte, quinte, approche. Il ne reste que l’essentiel : la fondamentale, et une note qui annonce la suite.',
        critere: 'Tu connais l’accord suivant avant de jouer l’approche.',
        gestes: [
          ['Un rythme qui respire', 'Longue et courte, puis deux noires. L’approche est toujours sur « 4 ».', R('1/4. 1/8 1/4 1')],
          ['Pense un accord en avance', 'Dès « 3 », dis le nom de l’accord suivant. Ton doigt sait alors où aller.', SUITE_1645],
          ['De Mim à Do', 'Do est case 3, corde de La. L’approche est case 4, juste au-dessus : tu recules d’une case.', M('4.3/4', [0])],
        ],
        suite: 'De Sol à Mim : Fa, case 1, puis Mi à vide. Une seule case vers le grave.',
        gauche: 'forme',
        basse: grid('G Em C D G Em C D', ['1/4. 1/8 5/4 >', '1/4. 1/8 5/4 >', '1/4. 1/8 5/4 >', '1/4. 1/8 5/4 <']),
        accords: 'G Em C D G Em C D', batterie: 'pop',
      },
      's22-j2-c': {
        nom: 'Trois mesures de groove, un fill', degres: true, roles: true,
        description: 'Trois mesures simples, puis une petite phrase sur les temps 3 et 4 : c’est un fill. Il sert à ramener au début.',
        critere: 'Le « 1 » qui suit le fill tombe exactement avec la batterie.',
        gestes: [
          ['Le fill, tout seul', 'La, Fa#, Ré, Fa# : quinte, tierce, fondamentale, approche. Quatre croches sur « 3 et 4 et ».', M('5.3/2 4.2/1 7.2/4 2.4/1', [2, 1, 0, 3])],
          ['Son rythme', 'Deux noires normales, puis le fill. Ne l’accélère pas : il a la même vitesse que le reste.', R('1/4 1 1/8 1 1 1')],
          ['Vise le « 1 » d’après', 'Avant de lancer le fill, regarde déjà la case 3, corde de Mi. C’est là que tu dois atterrir.', M('2.4/1 3.4/1', [0, 1])],
        ],
        suite: 'La mesure 3 attend, la mesure 4 parle. Un fill raté, ce n’est pas grave. Un « 1 » raté, si.',
        voir: [3, 4], pourquoi: 'La fin du groove, puis le fill.', gauche: 'forme',
        basse: grid('G Em C D G Em C D', [GROOVE_SOUL, GROOVE_SOUL, GROOVE_SOUL, FILL]),
        accords: 'G Em C D G Em C D', batterie: 'pop',
      },
      's22-j2-vitesse': {
        description: 'Trois mesures de croches, puis une mesure pour respirer. Si l’avant-bras durcit, arrête-toi et reprends une vitesse plus lente.',
        critere: 'Les notes restent égales et la main reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['Trois mesures d’affilée', 'Vingt-quatre croches. La semaine dernière, tu en jouais seize. Le geste reste minuscule.', R(HUIT)],
          ['La main gauche change en silence', 'Do et Sol, annulaire case 3. La à vide. Fa, index case 1. La droite ne doit rien remarquer.', M('3.3/3 3.4/3 0.3/0 1.4/1', [0, 1, 2, 3])],
          ['Souffle sur Fa', 'Deux noires, puis une blanche. Laisse tomber les épaules.', R('1/4 1 1/2')],
        ],
        suite: 'De Do à Sol, l’annulaire change seulement de corde, dans la même case.',
        gauche: UN_PAR_CASE, compte: true,
        basse: grid('C G Am F C G Am F', [HUIT, HUIT, HUIT, '1/4 1 1/2']),
        accords: 'C G Am F C G Am F', batterie: 'rock',
      },
    },
    morceau: 'Le couplet, version complète : ton groove et ton fill, exactement comme dans l’exercice. Le « 1 » qui suit est plus important que le fill.',
    versions: ['section-a'],
  },
  'S22-J3': {
    aujourdhui: 'Tu relies les notes en descendant, puis tu inventes ton propre fill.',
    rappels: { 's22-j3-r20b': ['S20-J3', 's20-j3-b'] },
    exercices: {
      's22-j3-b': {
        nom: 'Descendre vers la fondamentale', degres: true, roles: true,
        description: 'La même idée qu’au jour 1, à l’envers : 5, 4, 3, 2, 1. Chaque passage te rapproche de la fondamentale.',
        critere: 'Tu sens la phrase se poser sur « 3 ».',
        gestes: [
          ['Commence par la quinte', 'Sur Sol : Ré, auriculaire case 5, corde de La. On ne sait pas encore où tu vas.', M('5.3/4 3.4/2', [0])],
          ['Descends jusqu’à Sol', 'Ré, Do, Si, La, Sol. Les passages sont encore sur les « et ».', M('3.4/2 5.4/4 2.3/1 3.3/2 5.3/4', [4, 3, 2, 1, 0])],
          ['Laisse un vide après', 'La fondamentale sur « 3 », puis silence. La phrase est finie : ne rajoute rien.', R('1/8 1 1 1 1/4 r')],
        ],
        suite: 'À chaque note, demande-toi : accord ou passage ? Les parenthèses te donnent la réponse.',
        gauche: 'forme',
        basse: grid('G C D G G C D G', ['5/8 4 3 2 1/4 r', '5/8 #4 3 2 1/4 r', '5/8 4 3 2 1/4 r', '5/8 4 3 2 1/4 r']),
        accords: 'G C D G G C D G', batterie: 'pop',
      },
      's22-j3-c': {
        nom: 'Invente ton fill', libre: 'fin', degres: true, roles: true,
        description: 'Le même groove, mais aux mesures 4 et 8, les temps 3 et 4 sont à toi. Quatre notes au maximum.',
        critere: 'Ton fill est court, et le « 1 » suivant est juste.',
        gestes: [
          ['Ta réserve sur Ré', 'Ré, Fa#, La : 1, 3 et 5. Choisis dans ces trois notes, tu ne peux pas te tromper.', M('5.3/2 4.2/1 7.2/4', [0, 1, 2])],
          ['Commence avec deux notes', 'Une sur « 3 », une sur « 4 ». Si c’est solide, passe à quatre croches.', R('1/4 1 1 1')],
          ['Une belle sortie', 'Pour finir, Fa# case 2 : il annonce Sol. C’est facultatif, mais très efficace.', M('2.4/1 3.4/2', [0, 1])],
        ],
        suite: 'Deux temps écrits, deux temps à toi. Décide de ton fill avant d’y arriver.',
        voir: [3, 4], pourquoi: 'C’est là que se trouve ta place.', gauche: [{ 3: 2, 5: 4 }, { 2: 2 }, { 3: 2, 5: 4 }, { 5: 2 }],
        basse: grid('G Em C D G Em C D', [GROOVE_SOUL, GROOVE_SOUL, GROOVE_SOUL, '1/4 1 r/2']),
        accords: 'G Em C D G Em C D', batterie: 'pop',
      },
    },
    morceau: 'Deux parties aujourd’hui. Le refrain, plein d’approches sur « 4 ». Ensuite le pont, tout doux, avec un glissé au milieu de la mesure.',
    versions: ['section-b', 'section-c'],
  },
  'S22-J4': {
    aujourdhui: 'Tu découvres un dièse placé au début de la portée, puis tu ajoutes une quatrième note à tes accords.',
    rappels: { 's22-j4-r18lecture': ['S18-J4', 's18-j4-lecture'] },
    exercices: {
      's22-j4-lecture': {
        description: 'La tablature est cachée. Le dièse du début vaut pour tous les Fa de la ligne. Joue-la, puis rejoue-la en disant : 1, 6, 4 ou 5.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Un seul dièse pour toute la ligne', 'Il est sur la ligne du Fa, juste après la clé. Tous les Fa deviennent Fa#, sans autre signe.', M('4.2/3', [0])],
          ['Chaque mesure raconte un accord', 'Sol, Si, Ré, Si : c’est l’accord de Sol. Lis la forme, pas quatre notes séparées.', P([31, 35, 38], [0, 1, 2])],
          ['Puis Do', 'Do, Mi, Sol, Mi : la même forme, plus haut sur la portée.', P([36, 40, 43], [0, 1, 2])],
        ],
        suite: 'À la mesure 4, la deuxième note est un Fa : pense au dièse du début.',
        voir: [3, 4], pourquoi: 'La mesure 4 contient deux Fa, à jouer Fa#.', noms: 'seuls', portee: true, compte: true, armure: true,
        basse: read('G1/4 B1 D2 B1 | E1 G1 B1 G1 | C2 E2 G2 E2 | D2 F#2 A2/8 F#2 D2 A1 | G1/8 A1 B1/4 D2/8 B1 G1/4 | E1/4. G1/8 B1/4 E2 | C2/8 D2 E2/4 G2 E2 | G1/1'),
        accords: 'G Em C D G Em C G', batterie: 'calme',
      },
      's22-j4-a': {
        nom: 'Des accords à quatre notes', degres: true,
        description: '1, 3, 5, puis une note de plus : la septième. Elle rend l’accord plus riche, plus soul.',
        critere: 'La quatrième note est juste sur les quatre accords.',
        gestes: [
          ['Sur Sol et Do : une case sous l’octave', 'C’est la septième majeure, « 7 ». Sur Sol : Fa#, annulaire case 4, corde de Ré.', M('3.4/2 2.3/1 5.3/4 4.2/3', [0, 1, 2, 3])],
          ['Sur Mim et Ré : deux cases sous l’octave', 'C’est la septième mineure, « ♭7 ». Sur Ré : Do, majeur case 5, corde de Sol.', M('5.3/2 4.2/1 7.2/4 5.1/2', [0, 1, 2, 3])],
          ['Écoute la couleur', 'Joue les trois premières, puis la quatrième. L’accord semble s’ouvrir.', M('3.3/2 2.2/1 5.2/4 4.1/3', [0, 1, 2, 3])],
        ],
        suite: 'Regarde la dernière note de chaque mesure : « 7 » sur Do, « ♭7 » sur Ré.',
        voir: [3, 4], pourquoi: 'Les deux sortes de septième, l’une après l’autre.', gauche: 'forme',
        basse: grid('G Em C D G Em C D', ['1/4 3 5 7', '1/4 3 5 b7', '1/4 3 5 7', '1/4 3 5 b7']),
        accords: 'Gmaj7 Em7 Cmaj7 D7 Gmaj7 Em7 Cmaj7 D7', batterie: 'calme',
      },
    },
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-c', 'entier'],
  },
  'S22-J5': {
    aujourdhui: 'Tu prépares le début du dernier défi du mois. Ensuite, tu passes presque toute la séance à jouer « Samedi au marché ».',
    rappels: { 's22-j5-r18c': ['S18-J3', 's18-j3-c'] },
    exercices: {
      's22-j5-defi': {
        degres: true, roles: true,
        description: 'Les 4 premières mesures du défi, jouées deux fois : l’accord, les passages, l’approche, puis le fill. Une idée par mesure.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesure 1 : l’accord', '1, 3, 5, 3 sur Sol. Rien d’autre : on pose le décor.', M('3.4/2 2.3/1 5.3/4', [0, 1, 2, 1])],
          ['Mesure 2 : les passages', 'Mi, Fa#, Sol, La, Si. Le dernier Si sert aussi d’approche : Do est juste au-dessus.', M('0.4/0 2.4/2 3.4/3 0.3/0 2.3/2', [0, 1, 2, 3, 4])],
          ['Mesure 4 : le fill', 'Quinte, tierce, fondamentale, approche. Celui du jour 2.', M('5.3/2 4.2/1 7.2/4 2.4/1', [2, 1, 0, 3])],
        ],
        suite: 'La mesure 3 finit par une approche, la mesure 4 par un fill. Les deux annoncent la suite.',
        voir: [3, 4], pourquoi: 'L’approche, puis le fill. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme',
        basse: grid('G Em C D G Em C D', RACONTE),
        accords: 'G Em C D G Em C D', batterie: 'pop',
      },
    },
    morceau: 'Joue ces cinq versions dans l’ordre. Commence par la plus simple, puis chaque partie en boucle, puis tout, sans t’arrêter.',
    versions: ['simple', 'section-a', 'section-b', 'section-c', 'entier'],
    chanson: {
      ...EVERY_BREATH, accroche: 'S’il te reste 5 minutes : reprends-la, et ajoute une note d’approche.',
      etapes: ['Rejoue la suite avec des notes longues : 1, 6, 4, 5.', 'Juste avant chaque changement, joue la note une case à côté de l’accord suivant.', 'Une seule approche bien placée vaut mieux que quatre. Choisis ta préférée.'],
    },
  },
  'S22-J6': {
    aujourdhui: 'La fin du mois 5 ! Tu compares avec la semaine 17, tu joues ton défi, puis tu donnes ton concert.',
    rappels: { 's22-j6-r17defi': ['S17-J6', 's17-j6-defi'] },
    exercices: {
      's22-j6-defi': {
        degres: true, roles: true,
        description: 'Prépare-le 2 mesures à la fois : pour les répéter, glisse dessus sur la partition. Puis joue tout, une seule fois, avec le groupe.',
        critere: 'Le « 1 » qui suit chaque fill est en place.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : l’accord, les passages, l’approche, le fill. Rejoue-la une fois.', G4('G Em C D G Em D G', [0, 1, 2, 3])],
          ['Mesure 5 : tu relies tout', '1, 2, 3, 4, 5, puis 3. Les notes de passage du jour 1, sur Sol.', M('3.4/2 5.4/4 2.3/1 3.3/2 5.3/4', [0, 1, 2, 3, 4])],
          ['Trop juste ? Raccourcis le fill', 'Garde seulement ses deux premières notes, puis tais-toi. Le « 1 » passe avant tout.', R('1/4 1 1/8 1 r/4')],
        ],
        suite: 'Le deuxième fill mène à la toute dernière note : un long Sol. Atterris dessus.',
        voir: [7, 8], pourquoi: 'Les deux dernières mesures. Le début, tu l’as préparé au jour 5.', gauche: 'forme',
        basse: grid('G Em C D G Em D G', [...RACONTE, '1/8 2 3 4 5/4 3', '1/4. 1/8 5/4 <', FILL, '1/1']),
        accords: 'G Em C D G Em D G', batterie: 'pop',
      },
    },
  },
  // ───────────── SEMAINE 23 : une seule chanson, apprise tout seul. Les exercices en sont tirés, sauf la ligne inconnue et le passage du défi. ─────────────
  'S23-J1': {
    aujourdhui: 'Le dernier mois commence. Cette semaine, une seule chanson, et une méthode que tu garderas toute ta vie : du plus simple au plus complet.',
    comprendre: {
      texte: 'Tu n’apprends plus une chanson note par note. Tu la joues en entier dès le premier jour, avec très peu de notes, puis tu ajoutes une chose à la fois. À chaque étape, tu peux déjà la jouer.',
      nom: 'Du simple au complet', retenir: 'Le plan, les fondamentales, le rythme, les autres notes, puis ce qui résiste.',
      gestes: [
        ['Jour 1 : le plan', 'Écoute trois fois et écris l’ordre des parties. Puis note les accords de chaque partie : ici, ceux du couplet.', G4('Em G C D')],
        ['Jour 2 : les fondamentales', 'Une seule note par accord, du début à la fin. C’est pauvre, mais c’est déjà la chanson.', M('3.4/2 3.3/2 5.3/2', [0, 1, 2])],
        ['Jour 3 : le rythme', 'Frappe le vrai rythme dans tes mains, puis joue-le sur ces mêmes fondamentales.', R('1/8 r 1 1 1/4 1')],
        ['Jour 4 : les autres notes', 'Ajoute la tierce et la quinte. Tes doigts sont déjà au bon endroit.', M('3.4/2 2.3/1 5.3/4', [0, 1, 2])],
        ['Jour 5 : ce qui résiste', 'Sors les deux temps difficiles, joue-les seuls, puis remets-les à leur place.', R('1/8 r 1 1 r/2')],
      ],
      remarque: 'Jour 6 : tu joues la chanson entière. Une version simplifiée compte autant qu’une version complète.',
    },
    rappels: { 's23-j1-r22a': ['S22-J4', 's22-j4-a'] },
    exercices: {
      's23-j1-a': {
        nom: 'Le couplet, en trois versions',
        description: 'Les quatre accords du couplet, joués trois fois : deux notes par mesure, puis le vrai rythme, puis toutes les notes.',
        critere: 'Chaque version est solide avant de passer à la suivante.',
        gestes: [
          ['Mesures 1 à 4 : les fondamentales', 'Mi à vide, puis Sol, Do et Ré avec le majeur. Deux notes par mesure.', M('0.4/0 3.4/2 3.3/2 5.3/2', [0, 1, 2, 3])],
          ['Mesures 5 à 8 : le rythme', 'Les mêmes notes. Une croche, un silence, puis deux croches et deux noires.', R('1/8 r 1 1 1/4 1')],
          ['Mesures 9 à 12 : toutes les notes', 'Sur Sol : majeur, index, auriculaire. Le rythme ne change plus.', M('3.4/2 2.3/1 5.3/4', [0, 1, 2])],
        ],
        suite: 'À gauche, une seule note répétée. À droite, trois notes différentes. Le rythme, tu l’as déjà appris à la mesure 5.',
        voir: [8, 9], pourquoi: 'C’est là que tu passes du rythme seul à la ligne complète.', gauche: COUPLET_TRAM, compte: true,
        basse: suite(grid('Em G C D', '1/2 1'), grid('Em G C D', ['1/8 r 1 1 1/4 1', '1/8 r 1 1 1/4 1', '1/8 r 1 1 1/4 1', '1/4 1 1 r']), grid('Em G C D', ['1/8 r 1 3 5/4 3', '1/8 r 1 3 5/4 3', '1/8 r 1 3 5/4 3', '1/4 3 5 r'])),
        accords: 'Em G C D Em G C D Em G C D', batterie: 'rock',
      },
      's23-j1-b': {
        nom: 'Sortir deux temps, puis les replacer',
        description: 'Le début du couplet peut surprendre : un trou au milieu du temps 1. Tu le joues seul quatre fois, puis dans la phrase.',
        critere: 'Tu n’hésites pas quand le passage revient dans la phrase.',
        gestes: [
          ['Le passage, tout seul', '« 1 », silence, « 2 et ». Deux temps, puis deux temps pour respirer et recommencer.', R('1/8 r 1 1 r/2')],
          ['Seulement trois notes', 'Mi, Mi, Sol : corde à vide deux fois, puis le majeur case 3.', M('0.4/0 3.4/2', [0, 1])],
          ['Puis dans la phrase', 'Ajoute les temps 3 et 4 : Si, puis Sol. Le début ne doit pas changer.', M('0.4/0 3.4/2 2.3/1', [0, 1, 2, 1])],
        ],
        suite: 'À gauche, le passage seul. À droite, le même, suivi de la fin de la mesure.',
        voir: [4, 5], pourquoi: 'C’est là que le passage retrouve sa place.', gauche: [...Array(4).fill(COUPLET_TRAM[0]), ...COUPLET_TRAM], compte: true,
        basse: grid('Em Em Em Em Em G C D', [...Array(4).fill('1/8 r 1 3 r/2'), '1/8 r 1 3 5/4 3', '1/8 r 1 3 5/4 3', '1/8 r 1 3 5/4 3', '1/4 3 5 r']),
        accords: 'Em Em Em Em Em G C D', batterie: 'rock',
      },
    },
    morceau: 'Écoute-le trois fois et écris son plan : couplet, montée, refrain… Puis joue la version simple, du début à la fin.',
    versions: ['simple'],
    chanson: KNOCKIN,
  },
  'S23-J2': {
    aujourdhui: 'Jour des fondamentales. Tu joues toute ta chanson avec une seule note par accord, sans jamais t’arrêter.',
    exercices: {
      's23-j2-c': {
        nom: 'Le refrain, note de départ seulement',
        description: 'Quatre mesures en blanches, puis quatre mesures avec le vrai rythme. Toujours la même note dans chaque mesure.',
        critere: 'Tu annonces chaque accord avant de le jouer.',
        gestes: [
          ['Le chemin du refrain', 'Do, Ré, Sol, Sol. Puis Do, Ré, et deux mesures de Mim.', G4('C D G G C D Em Em')],
          ['Toujours l’index', 'Do case 3, Ré case 5 sur la corde de La. Sol case 3, corde de Mi.', M('3.3/1 5.3/1 3.4/1', [0, 1, 2])],
          ['Puis le vrai rythme', 'Longue, courte, deux noires. Tu l’as déjà joué souvent.', R('1/4. 1/8 1/4 1')],
        ],
        suite: 'De deux notes à quatre. L’accord change aussi : Sol, puis Do.',
        voir: [4, 5], pourquoi: 'C’est là que le vrai rythme arrive.', gauche: 'forme', compte: true,
        basse: suite(grid('C D G G', '1/2 1'), grid('C D Em Em', '1/4. 1/8 1/4 1')),
        accords: 'C D G G C D Em Em', batterie: 'pop',
      },
      's23-j2-vitesse': {
        description: 'Huit mesures de croches, un seul repos tout au bout. Si l’avant-bras durcit, arrête-toi et reprends une vitesse plus lente.',
        critere: 'Les notes restent égales et la main reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['La plus longue de toutes', 'Presque huit mesures sans pause. En semaine 17, tu soufflais un temps sur deux.', R(HUIT)],
          ['Quatre notes, un seul doigt', 'Mi à vide. Do, Sol et Ré avec l’index. La main gauche ne serre jamais.', M('0.4/0 3.3/1 3.4/1 5.3/1', [0, 1, 2, 3])],
          ['Respire en jouant', 'Souffle au début de chaque mesure. On bloque souvent sa respiration sans s’en rendre compte.', D(4, 'micro', 'index')],
        ],
        suite: 'Change d’accord sans prévenir la main droite : elle continue, tout simplement.',
        gauche: 'forme', compte: true,
        basse: grid('Em C G D Em C G D', [...Array(7).fill(HUIT), '1/8 1 1 1 1/2']),
        accords: 'Em C G D Em C G D', batterie: 'rock',
      },
    },
    morceau: 'Toujours la version simple, en entier. Aujourd’hui, ne t’arrête à aucune erreur, et essaie la vitesse au-dessus si tout va bien.',
    versions: ['simple'],
  },
  'S23-J3': {
    aujourdhui: 'Jour du rythme. Tu joues le vrai rythme de ta chanson, puis tu prépares tout seul une ligne que personne ne t’explique.',
    exercices: {
      's23-j3-b': {
        nom: 'Sortir un passage rapide',
        description: 'La même méthode, avec des doubles croches. Ce passage ne vient pas de ta chanson : il te prépare au défi du jour 6.',
        critere: 'Tu n’hésites pas quand le passage revient dans la phrase.',
        gestes: [
          ['Quatre rapides, puis deux croches', '« 1 e et a, 2 et ». Six notes qui montent.', R('1/16 1 1 1 1/8 1 r/2')],
          ['Le chemin des doigts', 'Mi, Sol, La, Si, Ré, Mi aigu : corde à vide, case 3, corde à vide, case 2, corde à vide, case 2.', M('0.4/0 3.4/3 0.3/0 2.3/2 0.2/0 2.2/2', [0, 1, 2, 3, 4, 5])],
          ['Lent, mais sans trou', 'Si tu t’arrêtes au milieu, ralentis encore. Un passage difficile se gagne lentement.', D(4, 'micro', 'majeur')],
        ],
        suite: 'Le passage seul, puis suivi de deux noires. Garde exactement la même vitesse.',
        voir: [4, 5], pourquoi: 'C’est là que le passage retrouve sa place.', gauche: 'forme', compte: true,
        basse: grid('Em Em Em Em Em G Em G', [...Array(4).fill('1/16 b3 4 5 b7/8 8 r/2'), '1/16 b3 4 5 b7/8 8 1/4 5', '1/4. 1/8 1/4 5', '1/16 b3 4 5 b7/8 8 1/4 5', '1/4. 1/8 1/2']),
        accords: 'Em Em Em Em Em G Em G', batterie: 'rock',
      },
      's23-j3-c': {
        nom: 'Une ligne inconnue, tout seul',
        description: 'Huit mesures jamais vues. Applique la méthode : d’abord les fondamentales, puis le rythme, puis toutes les notes.',
        critere: 'Tu joues les huit mesures sans t’arrêter.',
        gestes: [
          ['Trouve les fondamentales', 'La première note de chaque mesure : Mi, Do, Sol, Ré. Joue seulement celles-là, une fois en entier.', G4('Em C G D Em C G D')],
          ['Puis le rythme', 'Aux mesures 1 et 2, le temps 3 commence par un silence. Frappe-le avant de le jouer.', R('1/4. 1/8 r/8 1 1/4')],
          ['Puis choisis tes doigts', 'Choisis-les avant d’accélérer, et garde-les. Sur Ré : index, annulaire, auriculaire.', M('5.3/1 7.2/3 7.1/4', [0, 1, 2])],
        ],
        suite: 'Voici le début. La suite, c’est à toi de la préparer.',
        gauche: 'forme', compte: true,
        basse: grid('Em C G D Em C G D', ['1/4. 1/8 r/8 3 5/4', '1/4. 1/8 r/8 3 5/4', '1/4 3 5 3', '1/8 5 8 5 1/2']),
        accords: 'Em C G D Em C G D', batterie: 'pop',
      },
    },
    morceau: 'Le couplet avec son vrai rythme, puis la montée : quatre mesures de croches qui mènent au refrain. Joue-la un peu plus fort à chaque mesure.',
    versions: ['section-a', 'section-c'],
  },
  'S23-J4': {
    aujourdhui: 'Jour des autres notes. Tu lis une ligne d’un seul coup, puis tu enrichis ton refrain, une note à la fois.',
    exercices: {
      's23-j4-lecture': {
        description: 'Lecture à vue : regarde 30 secondes, puis joue une seule fois, sans t’arrêter. La tablature ne sert qu’après.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Trente secondes pour regarder', 'Cherche la note la plus grave, la plus aiguë, et la mesure la plus chargée. N’essaie pas de tout retenir.', P([28, 31, 33, 35, 36, 38, 40], [0, 6])],
          ['Attention au dièse', 'Fa#, corde de Mi, case 2 : il est aux mesures 3 et 7.', P([28, 30, 31], [1])],
          ['Le rythme avant les notes', 'Si tu hésites, garde le rythme et joue n’importe quelle note de la mesure. Mais ne t’arrête pas.', R('1/4. 1/8 1/4 1')],
        ],
        suite: 'Voici les deux premières mesures. Le reste, tu le découvres en jouant.',
        noms: 'seuls', portee: true, compte: true,
        basse: read('E1/4 G1 B1 D2 | C2/4. B1/8 A1/4 G1 | F#1/8 F#1 A1 A1 B1/4 r | G1/4 A1/8 B1 C2/4 A1 | D2/4. E2/8 D2/4 B1 | C2/8 D2 E2 C2 B1/4 r | B1/4. A1/8 G1/4 F#1 | E1/1'),
        accords: 'Em C D G D C G Em', batterie: 'calme',
      },
      's23-j4-a': {
        nom: 'Le refrain, une note de plus à chaque fois',
        description: 'Quatre mesures de refrain, trois fois : la fondamentale seule, puis avec la quinte, puis avec l’octave.',
        critere: 'Le rythme reste le même dans les trois versions.',
        gestes: [
          ['D’abord la fondamentale', 'Longue, courte, deux noires. C’est ce que tu joues depuis hier.', R('1/4. 1/8 1/4 1')],
          ['Puis la quinte', 'Sur Do : index case 3, annulaire case 5, corde de Ré. Elle prend la place de deux notes.', M('3.3/1 5.2/3', [0, 1])],
          ['Puis l’octave', 'Auriculaire case 5, corde de Sol, sur « 3 ». Le refrain s’ouvre.', M('3.3/1 5.2/3 5.1/4', [0, 1, 2])],
        ],
        suite: 'À droite, l’octave arrive sur « 3 ». C’est la seule nouveauté.',
        voir: [8, 9], pourquoi: 'C’est là que l’octave s’ajoute.', gauche: 'forme', compte: true,
        basse: suite(grid('C D G G', '1/4. 1/8 1/4 1'), grid('C D G G', '1/4. 5/8 1/4 5'), grid('C D G G', ['1/4. 5/8 8/4 5', '1/4. 5/8 8/4 5', '1/4. 5/8 8/4 5', '1/4. 5/8 1/2'])),
        accords: 'C D G G C D G G C D G G', batterie: 'pop',
      },
    },
    morceau: 'Le refrain, version complète : tu viens d’en apprendre les quatre premières mesures. Garde les fondamentales partout ailleurs si tu en as besoin.',
    versions: ['section-b', 'simple'],
  },
  'S23-J5': {
    aujourdhui: 'Jour de ce qui résiste. Tu prépares le début du défi, puis tu répares les endroits où ta chanson accroche encore.',
    rappels: { 's23-j5-r19c': ['S19-J2', 's19-j2-c'] },
    exercices: {
      's23-j5-defi': {
        description: 'Quatre mesures inconnues, jouées deux fois. Applique ta méthode : fondamentales, rythme, puis toutes les notes.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Les fondamentales', 'La case 5, Fa case 1, Do case 3 sur la corde de La, Sol case 3. Joue-les d’abord seules.', M('5.4/1 1.4/1 3.3/1 3.4/2', [0, 1, 2, 3])],
          ['Deux silences à repérer', 'Mesure 2 : silence sur « 1 ». Mesure 3 : silence sur « 3 ». Frappe ces deux mesures.', R('r/8 1 1 1 1/4 1')],
          ['Puis toutes les notes', 'Sur Fa : Fa, La à vide, Do, Fa aigu. Index, rien, annulaire, auriculaire.', M('1.4/1 0.3/0 3.3/3 3.2/4', [0, 1, 2, 3])],
        ],
        suite: 'Deux silences à des endroits différents. Ce sont eux qui surprennent, pas les notes.',
        voir: [2, 3], pourquoi: 'Les deux silences. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme', compte: true,
        basse: grid('A5m F C G A5m F C G', INCONNUE),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
    },
    morceau: 'Joue le morceau entier une fois et repère où ça accroche. Reprends seulement cette partie, lentement, puis rejoue tout.',
    versions: ['entier', 'section-a', 'section-c', 'section-b'],
  },
  'S23-J6': {
    aujourdhui: 'Le jour du défi, puis de ta chanson entière. Tu l’as apprise presque tout seul : c’est la plus belle réussite de ces six mois.',
    rappels: { 's23-j6-r22defi': ['S22-J6', 's22-j6-defi'] },
    exercices: {
      's23-j6-defi': {
        description: 'Une mesure résiste plus que les autres. Trouve-la, joue-la seule, puis remets-la à sa place. Ensuite, joue tout, une seule fois.',
        critere: 'La mesure difficile passe aussi bien que les autres.',
        gestes: [
          ['La première moitié', 'C’est celle d’hier : La, Fa, Do, Sol, et ses deux silences. Rejoue-la une fois.', M('5.4/1 1.4/1 3.3/1 3.4/2', [0, 1, 2, 3])],
          ['La mesure qui résiste', 'Quatre rapides, deux croches, deux noires : le rythme que tu as sorti de sa phrase au jour 3.', R('1/16 1 1 1 1/8 1 1/4 1')],
          ['Sur Ré, trois cordes', 'Ré, Fa, Sol, La, Do, Ré aigu : index, auriculaire, index, annulaire, index, annulaire.', M('5.3/1 8.3/4 5.2/1 7.2/3 5.1/1 7.1/3', [0, 1, 2, 3, 4, 5])],
        ],
        suite: 'La mesure chargée, puis Fa qui respire. Vise ce Fa : c’est ton arrivée.',
        voir: [5, 6], pourquoi: 'La plus difficile, et celle qui la suit. Le début, tu l’as préparé hier.', gauche: 'forme', compte: true,
        basse: grid('A5m F C G Dm F G A5m', [...INCONNUE, '1/16 b3 4 5 b7/8 8 1/4 5', '1/4. 5/8 8/4 5', '1/4 3 5/8 3 1 <', '1/1']),
        accords: 'Am F C G Dm F G Am', batterie: 'pop',
      },
    },
    morceau: 'Le morceau entier, une fois, sans t’arrêter. Ensuite, si tu en as envie, joue la version sans la basse : le groupe n’a plus que toi.',
    versions: ['entier', 'vide'],
  },
  // ───────────── SEMAINE 24 : le répertoire, et quatre styles à faire entendre ─────────────
  'S24-J1': {
    aujourdhui: 'On te dit : « Joue-nous quelque chose ! » Cette semaine, tu choisis 3 ou 4 morceaux que tu pourras jouer n’importe quand.',
    comprendre: {
      texte: 'Quatre morceaux entiers valent mieux que quinze débuts. Choisis-les différents : un qui avance, un calme, un qui balance, un qui danse. Écoute ces quatre rythmes, puis pense aux morceaux que tu aimes jouer.',
      nom: 'Ton répertoire', retenir: 'Trois ou quatre morceaux entiers, de styles différents, un par jour à tour de rôle.',
      gestes: [
        ['Un morceau qui avance', 'Des croches droites : le rock, la pop. Comme « La route du village » ou « La charge du bélier ».', R(HUIT)],
        ['Un morceau calme', 'Des notes longues et de l’espace. Comme « Plumes au vent » ou « Berceuse du hérisson ».', R('1/4. 1/8 1/2')],
        ['Un morceau qui balance', 'Longue, courte : le blues. Comme « Minuit à la ferme ».', R(SHUFFLE)],
        ['Un morceau qui danse', 'Un moteur régulier, ou des petites notes entre les temps. Comme « Bal sous la halle » ou « Funk à plumes ».', R('1/8. 1/16 1/8 1 1/8. 1/16 1/8 1')],
      ],
      remarque: 'Pour l’entretenir, joue-en un par jour, en entier. Le lendemain, ne retravaille que les mesures qui ont accroché.',
    },
    rappels: { 's24-j1-r23a': ['S23-J1', 's23-j1-a'] },
    exercices: {
      's24-j1-a': {
        nom: 'Style rock : droit et franc',
        description: 'Des croches bien droites, un son clair. Toutes les quatre mesures, la phrase se pose. Apprends-la par cœur.',
        critere: 'Tu la joues de mémoire, sans t’arrêter.',
        gestes: [
          ['Un son clair', 'Joue entre le micro et le chevalet. Le son est plus net, il traverse la batterie.', { type: 'zone', montre: 1 }],
          ['Une noire, puis des croches', '« 1, 2 et 3 et, 4 ». L’octave tombe sur « 4 » et y reste.', R('1/4 1/8 1 1 1 1/4')],
          ['La main sur Do', 'Index case 3, annulaire case 5, auriculaire case 5, corde de Sol.', M('3.3/1 5.2/3 5.1/4', [0, 1, 2])],
        ],
        suite: 'La mesure 4 se pose : deux noires, puis la quinte tenue.',
        voir: [3, 4], pourquoi: 'La phrase qui avance, puis celle qui se pose.', gauche: 'forme', compte: true,
        basse: grid('Em C G D Em C G D', ['1/4 1/8 1 1 5 8/4', '1/4 1/8 1 1 5 8/4', '1/4 1/8 1 1 5 8/4', '1/4 1 5/2']),
        accords: 'Em C G D Em C G D', batterie: 'rock',
      },
      's24-j1-b': {
        nom: 'Style soul : rond et chantant',
        description: 'Une note tenue, puis une petite mélodie avec la tierce et la sixte. Joue-la comme si tu la chantais.',
        critere: 'La note longue dure vraiment jusqu’au « et » de 2.',
        gestes: [
          ['Un son rond', 'Joue près du manche, avec la pulpe du doigt. Compare avec le rock : c’est presque un autre instrument.', { type: 'zone', montre: 0 }],
          ['Une longue, puis tu chantes', 'Longue, courte, puis quatre croches. Tiens bien la première.', R('1/4. 1/8 1 1 1 1')],
          ['La mélodie sur Sol', 'Si, Ré, Mi, Ré : index, auriculaire, index, auriculaire.', M('3.4/2 2.3/1 5.3/4 2.2/1', [1, 2, 3, 2])],
        ],
        suite: 'La même mélodie sur Sol, puis sur Do. Les doigts ne changent pas, seulement les cordes.',
        gauche: 'forme', compte: true,
        basse: grid('G C D G G C D G', ['1/4. 1/8 3/8 5 6 5', '1/4. 1/8 3/8 5 6 5', '1/4. 1/8 3/8 5 6 5', '1/4. 3/8 1/2']),
        accords: 'G C D G G C D G', batterie: 'pop',
      },
    },
    repertoire: 'Choisis tes morceaux dans la liste, puis joue le premier en entier. Prends ceux que tu as envie de jouer, pas les plus difficiles.',
    morceau: 'Ton nouveau morceau : du funk-soul, avec quatre mesures où il ne reste que toi et la batterie. Aujourd’hui, joue la version simple.',
    versions: ['simple'],
    chanson: AU_REPERTOIRE,
  },
  'S24-J2': {
    aujourdhui: 'Deux styles énergiques : un rock qui monte, puis un disco régulier. Et le deuxième morceau de ton répertoire.',
    rappels: { 's24-j2-r13c': ['S13-J2', 's13-j2-c'] },
    exercices: {
      's24-j2-a': {
        nom: 'Style rock : la montée',
        description: 'Des croches du début à la fin, qui montent en trois marches : fondamentale, quinte, octave.',
        critere: 'Les huit croches ont la même force, même quand tu montes.',
        gestes: [
          ['Trois marches', 'Quatre fois la fondamentale, deux fois la quinte, deux fois l’octave.', M('3.4/1 5.3/3 5.2/4', [0, 1, 2])],
          ['Ne pousse pas en montant', 'On a envie de jouer plus fort et plus vite vers l’aigu. Garde le même geste.', R(HUIT)],
          ['Redescends d’un coup', 'De l’octave à la fondamentale suivante : la main revient d’un bloc, sur « 1 ».', M('5.2/4 5.3/1', [0, 1])],
        ],
        suite: 'Chaque mesure grimpe, puis la suivante repart d’en bas. Prépare le retour dès « 4 ».',
        voir: [3, 4], pourquoi: 'De Sol à Ré, le plus grand déplacement.', gauche: 'forme', compte: true,
        basse: grid('Em C G D Em C G D', '1/8 1 1 1 5 5 8 8'),
        accords: 'Em C G D Em C G D', batterie: 'rock',
      },
      's24-j2-c': {
        nom: 'Style disco : octaves et petite phrase',
        description: 'Deux temps d’octaves, puis une petite phrase qui se pose sur « 4 ». Des notes un peu courtes, pour danser.',
        critere: 'La vitesse ne baisse pas avant la fin.',
        gestes: [
          ['Le moteur', 'Grave, aigu, grave, aigu : index case 5, annulaire case 7, corde de Ré.', M('5.4/1 7.2/3', [0, 1])],
          ['Puis la phrase', 'Mi, Sol, La aigu : annulaire, index, annulaire.', M('7.3/3 5.2/1 7.2/3', [0, 1, 2])],
          ['Des notes courtes', 'Relâche chaque note juste avant la suivante. La noire de « 4 », elle, dure un temps entier.', R('1/8 1 1 1 1 1 1/4')],
        ],
        suite: 'Deux temps qui tournent, un temps qui parle, un temps qui se pose.',
        gauche: 'forme', compte: true,
        basse: grid('A5m Dm E7m A5m A5m Dm E7m A5m', '1/8 8 1 8 5 b7 8/4'),
        accords: 'Am Dm Em Am Am Dm Em Am', batterie: 'disco',
      },
      's24-j2-vitesse': {
        description: 'La deuxième moitié de chaque mesure passe sur la quinte. Si l’avant-bras durcit, arrête-toi et reprends une vitesse plus lente.',
        critere: 'Les notes restent égales et la main reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['Quatre et quatre', 'Quatre croches sur la fondamentale, quatre sur la quinte. La main droite change de corde sans ralentir.', R(HUIT)],
          ['Le doigt attend déjà', 'Sur Sol : l’annulaire se tient au-dessus de la case 5 pendant les quatre premières notes.', M('3.4/1 5.3/3', [0, 1])],
          ['Le pouce ne serre pas', 'Laisse-le posé, sans appuyer. C’est souvent lui qui fatigue l’avant-bras.', D(4, 'micro', 'pouce')],
        ],
        suite: 'Le changement de corde tombe sur « 3 ». C’est le seul endroit à surveiller.',
        gauche: 'forme', compte: true,
        basse: grid('G D Em C G D Em C', '1/8 1 1 1 5 5 5 5'),
        accords: 'G D Em C G D Em C', batterie: 'rock',
      },
    },
    repertoire: 'Le deuxième morceau, en entier. À partir d’aujourd’hui, la partition est cachée : ouvre-la seulement là où tu t’arrêtes.',
    morceau: 'Le couplet, version complète. La dernière note de la mesure 1 continue sur le « 1 » suivant : tu connais ce geste depuis la semaine 18.',
    versions: ['section-a'],
  },
  'S24-J3': {
    aujourdhui: 'Ta ligne soul monte dans l’aigu, autour de la case 10. Puis le disco revient, sans la petite pause.',
    rappels: { 's24-j3-r22b': ['S22-J1', 's22-j1-b'] },
    exercices: {
      's24-j3-b': {
        nom: 'Style soul : dans l’aigu',
        description: 'Une mélodie presque pareille, beaucoup plus haut sur le manche. Les cases y sont plus serrées : appuie doucement.',
        critere: 'Les notes aiguës sont aussi rondes que les graves.',
        gestes: [
          ['Trouve la case 10', 'Sol est case 10, corde de La, avec le majeur. L’index se place juste avant, case 9.', M('10.3/2 9.2/1 12.2/4 9.1/1', [0, 1])],
          ['La mélodie redescend', 'Ré, Mi, Ré, Si : auriculaire, index, auriculaire, index.', M('10.3/2 9.2/1 12.2/4 9.1/1', [2, 3, 2, 1])],
          ['Do et Ré, corde de Mi', 'Do case 8, Ré case 10, toujours avec le majeur. La même forme, une corde plus bas.', M('8.4/2 10.4/2', [0, 1])],
        ],
        suite: 'De Sol à Do : tu changes de corde et tu recules de deux cases. Ta main garde sa forme.',
        gauche: 'forme', compte: true,
        basse: grid('G10 C8 D10 G10 G10 C8 D10 G10', '1/4. 1/8 5/8 6 5 3'),
        accords: 'G C D G G C D G', batterie: 'pop',
      },
      's24-j3-c': {
        nom: 'Style disco : sans la pause',
        description: 'Hier, une noire te reposait sur « 4 ». Aujourd’hui, le moteur ne s’arrête qu’aux mesures 4 et 8.',
        critere: 'Tu tiens les huit mesures sans ralentir.',
        gestes: [
          ['Trois allers-retours, puis Sol', 'La grave, La aigu, trois fois. Puis Sol, juste avant de recommencer.', M('5.4/1 7.2/3 5.2/1', [0, 1, 2])],
          ['Le Sol relance', 'Il tombe sur « 4 ». Il ne se fait pas remarquer : il pousse vers la mesure suivante.', R(HUIT)],
          ['Tiens la dernière note', 'Mesure 4 : deux temps d’octaves, puis une blanche. Respire là.', R('1/8 1 1 1 1/2')],
        ],
        suite: 'Le moteur tourne, puis s’arrête sur une note tenue.',
        voir: [3, 4], pourquoi: 'La mesure qui tourne, puis celle qui se pose.', gauche: 'forme', compte: true,
        basse: grid('A5m Dm E7m A5m A5m Dm E7m A5m', ['1/8 8 1 8 1 8 b7 8', '1/8 8 1 8 1 8 b7 8', '1/8 8 1 8 1 8 b7 8', '1/8 8 1 8 1/2']),
        accords: 'Am Dm Em Am Am Dm Em Am', batterie: 'disco',
      },
    },
    repertoire: 'Le troisième morceau, sans regarder. Si tu t’arrêtes, note l’endroit sur une feuille : tu commenceras par là demain.',
    morceau: 'Le refrain, version complète, puis « Basse et batterie » : le piano se tait. Les deux dernières mesures montent à la case 12.',
    versions: ['section-b', 'section-c'],
  },
  'S24-J4': {
    aujourdhui: 'Tu lis deux notes très aiguës pour la première fois, puis tu joues un rock avec un silence bien net.',
    rappels: { 's24-j4-r20lecture': ['S20-J4', 's20-j4-lecture'] },
    exercices: {
      's24-j4-lecture': {
        description: 'Lecture à vue : regarde 30 secondes, puis joue une seule fois, sans t’arrêter. Deux notes nouvelles t’attendent à la mesure 3.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Si aigu', 'Juste au-dessus de la portée. Sur le manche : corde de Sol, case 4.', P([45, 47, 48], [1])],
          ['Do aigu', 'Sur une petite ligne ajoutée au-dessus. Corde de Sol, case 5.', P([45, 47, 48], [2])],
          ['Trois notes qui se suivent', 'La case 2, Si case 4, Do case 5, toutes sur la corde de Sol.', M('2.1/1 4.1/3 5.1/4', [0, 1, 2])],
        ],
        suite: 'La mesure 3 monte jusqu’à Do, puis redescend. Un petit pas à chaque fois.',
        voir: [3, 4], pourquoi: 'C’est là que se trouvent les deux notes nouvelles.', noms: 'seuls', portee: true, compte: true,
        basse: read('A1/4 C2/8 D2 E2/4 D2 | F2/4 E2/8 D2 C2/2 | A2/4 B2 C3 B2 | A2/4 G2 E2/2 | A1/4. C2/8 E2/4 A2 | G2/8 F2 E2 D2 C2/4 r | Bb1/4 D2 F2/8 D2 Bb1/4 | A1/1'),
        accords: 'Am F Am Am Am C Gm Am', batterie: 'calme',
      },
      's24-j4-a': {
        nom: 'Style rock : le silence net',
        description: 'Six croches sur une seule note, puis plus rien. Dans le rock, un silence bien coupé frappe autant qu’une note.',
        critere: 'Le silence de « 4 » est total : aucune corde ne résonne.',
        gestes: [
          ['Trois temps, puis stop', '« 1 et 2 et 3 et », silence. Compte « 4 » dans ta tête.', R('1/8 1 1 1 1 1 r/4')],
          ['Coupe avec les deux mains', 'La main gauche relâche la pression, la main droite se pose sur la corde.', D(4, 'micro', 'silence')],
          ['Mi à vide : plus difficile', 'Rien à relâcher à gauche. Pose les doigts de la main gauche à plat sur la corde pour l’étouffer.', M('0.4/0', [0])],
        ],
        suite: 'Écoute le trou : tout le groupe y respire.',
        gauche: 'forme', compte: true,
        basse: grid('Em C G D Em C G D', '1/8 1 1 1 1 1 r/4'),
        accords: 'Em C G D Em C G D', batterie: 'rock',
      },
    },
    repertoire: 'Le quatrième morceau, ou le premier si tu en as trois. Avant de commencer, chante deux mesures pour trouver la bonne vitesse.',
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-c', 'entier'],
  },
  'S24-J5': {
    aujourdhui: 'Tu passes d’un style à l’autre sans pause. Ensuite, tout ton répertoire, l’un après l’autre.',
    rappels: { 's24-j5-r20c': ['S20-J3', 's20-j3-c'] },
    exercices: {
      's24-j5-defi': {
        description: 'Quatre mesures de rock, puis quatre de soul. Change de son en même temps que de style. Le disco s’ajoute demain.',
        critere: 'On entend clairement deux musiques différentes.',
        gestes: [
          ['Le rock d’abord', 'Une noire, puis six croches qui montent et redescendent. Près du milieu, son clair.', M('3.4/1 5.3/3 5.2/4', [0, 1, 2, 1])],
          ['Puis la soul', 'Longue, courte, tierce, sixte, quinte. Avance la main droite vers le manche : le son s’arrondit.', M('3.4/2 2.3/1 5.3/4 2.2/1', [0, 1, 3, 2])],
          ['La couture', 'De Ré à Sol. Entends déjà la soul dans ta tête pendant la mesure 4.', M('5.3/1 3.4/2', [0, 1])],
        ],
        suite: 'À gauche, la dernière mesure de rock. À droite, la première de soul : tout se calme.',
        voir: [4, 5], pourquoi: 'C’est là que le style change.', gauche: 'forme', compte: true,
        basse: suite(...STYLES.slice(0, 2)),
        accords: 'Em C G D G C D G', batterie: 'rock pop',
      },
    },
    repertoire: 'Tous tes morceaux aujourd’hui, l’un après l’autre. Respire entre deux. Ensuite, reprends seulement les mesures qui ont accroché.',
    morceau: 'S’il te reste du temps : la version simple, chaque partie, puis le morceau entier. Il a peut-être sa place dans ton répertoire.',
    versions: ['simple', 'section-a', 'section-b', 'section-c', 'entier'],
    chanson: AU_REPERTOIRE,
  },
  'S24-J6': {
    aujourdhui: 'C’est le jour du défi : trois styles à la suite. Puis deux morceaux de ton répertoire, enchaînés comme sur une scène.',
    rappels: { 's24-j6-r23defi': ['S23-J6', 's23-j6-defi'] },
    exercices: {
      's24-j6-defi': {
        description: 'Quatre mesures de rock, quatre de soul, quatre de disco. Prépare chaque style, puis joue les douze mesures, une seule fois.',
        critere: 'Tu ne t’arrêtes pas quand le style change.',
        gestes: [
          ['Les deux premiers styles', 'Ce sont ceux d’hier : rock, puis soul. Rejoue-les une fois.', M('3.4/2 2.3/1 5.3/4 2.2/1', [0, 1, 3, 2])],
          ['Le disco', 'Octaves, avec la quinte sur « 3 ». Index, auriculaire, annulaire : cases 5 et 7.', M('5.4/1 7.2/4 7.3/3', [0, 1, 0, 1, 2, 1])],
          ['Entends le style suivant', 'Une mesure avant chaque changement, imagine-le. Ta main suivra.', R(HUIT)],
        ],
        suite: 'De Sol à La, tu avances de deux cases, et le moteur démarre aussitôt.',
        voir: [8, 9], pourquoi: 'C’est là que la soul devient un disco. Le début, tu l’as préparé hier.', gauche: 'forme', compte: true,
        basse: suite(...STYLES),
        accords: 'Em C G D G C D G Am Dm Em Am', batterie: 'rock pop disco',
      },
    },
    repertoire: 'Deux morceaux enchaînés, sans pause entre les deux, comme en concert. Une erreur ? Personne ne s’arrête : toi non plus.',
    morceau: 'S’il te reste de l’énergie : « Dimanche en fête » en entier, version complète. Quand le couplet revient, ses mesures 4 et 8 changent un peu.',
    versions: ['entier'],
  },
  // ───────────── SEMAINE 25 : inventer ses lignes, une idée à la fois ─────────────
  'S25-J1': {
    aujourdhui: 'Tu as joué des centaines de lignes. Cette semaine, tu écris les tiennes, avec une recette simple : une idée courte, répétée.',
    comprendre: {
      texte: 'Pour inventer, ne cherche pas beaucoup de notes. Prends un rythme d’une mesure, choisis quatre notes, et garde la même idée sur tous les accords. C’est la répétition qui en fait une vraie ligne.',
      nom: 'Une recette pour inventer', retenir: 'Un rythme, des notes de l’accord, un silence, et la même idée partout.',
      compose: true, remarque: 'Ta ligne est gardée. Tu la retrouves chaque jour de la semaine, à l’étape du morceau, dans « Ma ligne ».',
    },
    rappels: { 's25-j1-r24a': ['S24-J2', 's24-j2-a'] },
    exercices: {
      's25-j1-a': {
        nom: 'Le squelette', degres: true, roles: true,
        description: 'Fondamentale, tierce, quinte, approche. C’est la base solide que tu vas transformer toute la semaine.',
        critere: 'Toutes les tierces sont justes.',
        gestes: [
          ['Quatre accords', 'Lam, Fa, Do, Sol. Dis-les à voix haute : tu composeras toujours sur cette suite.', M('5.4/1 1.4/1 3.3/2 3.4/2', [0, 1, 2, 3])],
          ['Sur Lam', 'La, Do, Mi : index case 5, auriculaire case 8, annulaire case 7.', M('5.4/1 8.4/4 7.3/3', [0, 1, 2])],
          ['Puis l’approche', 'Fa#, case 2 : une case au-dessus de Fa. Elle annonce l’accord suivant.', M('2.4/1 1.4/1', [0, 1])],
        ],
        suite: 'Un squelette : rien d’original, mais tout tient. Demain, tu commences à enlever.',
        gauche: 'forme',
        basse: grid('A5m F C G A5m F C G', ['1/4 3 5 >', '1/4 3 5 <', '1/4 3 5 <', '1/4 3 5 <']),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
      's25-j1-b': {
        nom: 'Le squelette, avec du rythme', degres: true,
        description: 'Les mêmes accords, mais une note tenue, un silence, et deux petites notes à la fin. Tout de suite, ça devient de la musique.',
        critere: 'Le silence de « 3 » est bien vide.',
        gestes: [
          ['Un trou au milieu', 'Longue, courte, silence, deux croches. Frappe-le quatre fois avant de jouer.', R('1/4. 1/8 r/4 1/8 1')],
          ['En bas du manche', 'La à vide, Mi case 2, Do case 3. Tu changes d’endroit : les numéros, eux, restent 1, 5 et 3.', M('0.3/0 2.2/2 3.3/3', [0, 1, 2])],
          ['La même idée partout', 'Sur Fa, Do et Sol, le rythme ne change pas. C’est lui, ton idée.', M('3.3/2 5.2/4 2.2/1', [0, 1, 2, 1])],
        ],
        suite: '1, 5, silence, tierce, 5 : la même idée sur deux accords.',
        gauche: 'forme',
        basse: grid('Am F C G Am F C G', '1/4. 5/8 r/4 3/8 5'),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
    },
    composer: 'Reprends la ligne que tu as commencée dans la leçon. Change une seule chose, écoute, et garde ce que tu préfères.',
    morceau: 'Ton nouveau morceau est fait pour être complété. Aujourd’hui, joue la version simple : ce sera ton terrain de jeu.',
    versions: ['simple'],
    chanson: TERRAIN_DE_JEU,
  },
  'S25-J2': {
    aujourdhui: 'Tu enlèves des notes au lieu d’en ajouter. Puis quatre mesures écrites, et quatre mesures rien qu’à toi.',
    rappels: { 's25-j2-r15a': ['S15-J4', 's15-j4-a'] },
    exercices: {
      's25-j2-a': {
        nom: 'Le squelette, une note en moins', degres: true, roles: true,
        description: 'La quinte a disparu : à sa place, un silence. L’approche qui suit n’en est que plus forte.',
        critere: 'Tu entends le silence comme une note.',
        gestes: [
          ['Trois notes suffisent', 'La fondamentale, la tierce, un silence, puis l’approche.', R('1/4 1 r 1')],
          ['Sur Do', 'Do, Mi, silence, puis Fa#, case 2, corde de Mi : elle mène à Sol.', M('3.3/2 2.2/1 2.4/1', [0, 1, 2])],
          ['Enlève encore, pour essayer', 'Joue un tour sans la tierce. Quelle version préfères-tu ? Il n’y a pas de mauvaise réponse.', M('5.4/1 2.4/1', [0, 1])],
        ],
        suite: 'Le vide de « 3 » attire l’oreille vers « 4 ».',
        gauche: 'forme',
        basse: grid('A5m F C G A5m F C G', ['1/4 3 r >', '1/4 3 r <', '1/4 3 r <', '1/4 3 r <']),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
      's25-j2-c': {
        nom: 'Quatre mesures écrites, quatre à toi', libre: true,
        description: 'Joue la ligne, puis invente pendant les quatre mesures marquées « À toi », sur les mêmes accords : Lam, Fa, Do, Sol.',
        critere: 'Tu répètes une idée au moins deux fois, et tu laisses des silences.',
        gestes: [
          ['Ta réserve : cinq notes', 'La, Do, Ré, Mi, Sol : la pentatonique. Elle convient sur les quatre accords.', M(GAMME_LA, [0, 1, 2, 3, 4, 5])],
          ['Vise une note au changement', 'Au début de chaque mesure, joue la fondamentale : La, Fa, Do, Sol. Entre deux, tu es libre.', M('5.4/1 1.4/1 3.3/1 3.4/1', [0, 1, 2, 3])],
          ['Une idée, puis la même', 'Joue deux ou trois notes. À la mesure suivante, rejoue le même rythme. C’est déjà une phrase.', R('1/4. 1/8 1/4 r')],
        ],
        suite: 'Chante ta phrase avant de la jouer. Tes doigts suivront, au lieu de décider.',
        voir: [4, 5], pourquoi: 'C’est là que la place devient la tienne.', gauche: 'forme', compte: true,
        basse: grid('A5m F C G A5m F C G', ['1/4. 1/8 3/4 5', '1/4. 1/8 3/4 5', '1/4. 1/8 3/4 5', '1/8 1 3 5 1/4 r', 'r/1', 'r/1', 'r/1', 'r/1']),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
      's25-j2-vitesse': {
        description: 'Six croches, puis l’octave et la quinte sur « 4 ». Si l’avant-bras durcit, arrête-toi et reprends une vitesse plus lente.',
        critere: 'Les notes restent égales et la main reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['La dernière ligne rapide', 'Tu approches 110 BPM : la vitesse de beaucoup de vraies chansons. En semaine 17, tu commençais à 62.', R(HUIT)],
          ['Prépare le temps 4', 'Sur Do : l’auriculaire et l’annulaire attendent case 5 pendant les six premières croches.', M('3.3/1 5.1/4 5.2/3', [0, 1, 2])],
          ['La main reste ouverte', 'Ne crispe pas les doigts qui attendent. Ils flottent, tout près des cordes.', D(3, 4, 'index')],
        ],
        suite: 'Six fois la même note, puis deux sauts. Garde la même force partout.',
        gauche: 'forme', compte: true,
        basse: grid('Am F C G Am F C G', '1/8 1 1 1 1 1 8 5'),
        accords: 'Am F C G Am F C G', batterie: 'rock',
      },
    },
    composer: 'Remplace une note par un silence. Joue ta ligne sur ta basse, en boucle, jusqu’à ne plus regarder.',
    morceau: 'Le couplet, version complète : c’est le rythme du jour 1. Retiens-le, tu vas bientôt le remplacer par le tien.',
    versions: ['section-a'],
  },
  'S25-J3': {
    aujourdhui: 'Tu ajoutes une note liée à ton idée, puis tu inventes encore, à partir de presque rien.',
    rappels: { 's25-j3-r23b': ['S23-J1', 's23-j1-b'] },
    exercices: {
      's25-j3-b': {
        nom: 'Une note tenue, un silence, une note liée', degres: true,
        description: 'Une seule idée sur huit mesures. Ta main droite ne joue presque rien, et pourtant la ligne chante.',
        critere: 'La note liée est aussi forte que les autres.',
        gestes: [
          ['Le rythme de ton idée', 'Longue, courte, silence, deux croches. Tu le connais depuis le jour 1.', R('1/4. 1/8 r/4 1/8 1')],
          ['La fin se joue à gauche', 'Ré, case 5, puis l’annulaire tombe case 7 : Mi sonne sans la main droite.', M('5.3/1 7.3/3', [0, 1], 'arc')],
          ['Ta variante', 'Une fois la ligne connue, change une chose : un silence de plus, ou une note en moins. Écris-la sur une feuille.', M('5.4/1 5.3/1 7.3/3', [0, 1, 2])],
        ],
        suite: 'Quatre notes, trois attaques. L’arc remplace la dernière.',
        gauche: 'forme',
        basse: grid('A5m A5m Dm A5m A5m A5m Dm A5m', '1/4. 5/8 r/4 4h/8 5'),
        accords: 'Am Am Dm Am Am Am Dm Am', batterie: 'pop',
      },
      's25-j3-c': {
        nom: 'Presque rien, puis à toi', libre: true,
        description: 'La ligne écrite n’a qu’une note par mesure. À toi de décider ce qui manque, et surtout ce qui ne manque pas.',
        critere: 'Ton idée revient au moins deux fois.',
        gestes: [
          ['Écoute le vide', 'Une blanche, puis deux temps de silence. Que chantes-tu dans ce trou ? C’est ta phrase.', R('1/2 r')],
          ['Une question, une réponse', 'Mesure 5, ta question reste en l’air. Mesure 6, ta réponse se pose sur une fondamentale.', M('5.4/1 8.4/4 7.3/3', [0, 1, 2])],
          ['Trop de notes ?', 'Joue deux fois moins. Une bonne ligne laisse de la place aux autres.', D(4, 'micro', 'silence')],
        ],
        suite: 'Une note et du silence, puis ta place. Ne te précipite pas pour la remplir.',
        voir: [4, 5], pourquoi: 'C’est là que la place devient la tienne.', gauche: 'forme', compte: true,
        basse: grid('A5m F C G A5m F C G', ['1/2 r', '1/2 r', '1/2 r', '1/2 r', 'r/1', 'r/1', 'r/1', 'r/1']),
        accords: 'Am F C G Am F C G', batterie: 'calme',
      },
    },
    composer: 'Essaie un autre rythme, avec les mêmes notes. Laquelle des deux versions te ressemble le plus ? Garde celle-là.',
    morceau: 'Le refrain, version complète : le squelette du jour 1, joué fort. L’approche de « 4 » t’emmène d’un accord à l’autre.',
    versions: ['section-b'],
  },
  'S25-J4': {
    aujourdhui: 'Tu lis une ligne, puis tu la changes. Ensuite, tu ajoutes une quatrième note à tes accords.',
    rappels: { 's25-j4-r21lecture': ['S21-J4', 's21-j4-lecture'] },
    exercices: {
      's25-j4-lecture': {
        description: 'La tablature est cachée. Lis la ligne une fois. Puis rejoue-la en changeant le rythme du temps 3, avec les mêmes notes.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['D’abord comme c’est écrit', 'Longue, courte, une noire, silence. Trois mesures commencent de cette façon.', R('1/4. 1/8 1/4 r')],
          ['Puis change le temps 3', 'Deux croches à la place de la noire, sur la même note. Tu viens de créer une variante.', R('1/4. 1/8 1/8 1 r/4')],
          ['Les notes de Lam', 'La, Do, Mi : les trois notes de la première mesure.', P([33, 36, 40], [0, 1, 2])],
        ],
        suite: 'Lam, puis Fa : le même rythme, d’autres notes. Quelqu’un a déjà appliqué ta recette.',
        noms: 'seuls', portee: true, compte: true,
        basse: read('A1/4. C2/8 E2/4 r | F1/4. A1/8 C2/4 r | C2/4. E2/8 G2/4 r | G1/4 B1 D2/2 | A1/8 C2 E2/4 D2/8 C2 A1/4 | F1/8 A1 C2/4 A2/8 F2 C2/4 | E2/4. D2/8 C2/4 G1 | A1/1'),
        accords: 'Am F C G Am F C Am', batterie: 'calme',
      },
      's25-j4-a': {
        nom: 'Quatre notes par accord, sur ta suite', degres: true,
        description: '1, 3, 5 et la septième, comme en semaine 22, mais sur tes accords. Une couleur de plus pour tes lignes.',
        critere: 'La quatrième note est juste sur les quatre accords.',
        gestes: [
          ['Lam et Sol : deux cases sous l’octave', 'C’est la « ♭7 ». Sur Lam : Sol, index case 5, corde de Ré.', M('5.4/1 8.4/4 7.3/3 5.2/1', [0, 1, 2, 3])],
          ['Fa et Do : une case sous l’octave', 'C’est la « 7 ». Sur Do : Si, annulaire case 4, corde de Sol.', M('3.3/2 2.2/1 5.2/4 4.1/3', [0, 1, 2, 3])],
          ['Commence par la fin', 'Quand c’est facile, joue une mesure sur deux à l’envers, en partant de la septième. Écoute la surprise.', M('5.4/1 8.4/4 7.3/3 5.2/1', [3, 2, 1, 0])],
        ],
        suite: 'Quatre notes, quatre numéros. Laquelle aimerais-tu mettre dans ta ligne ?',
        gauche: 'forme',
        basse: grid('A5m F C G A5m F C G', ['1/4 3 5 b7', '1/4 3 5 7', '1/4 3 5 7', '1/4 3 5 b7']),
        accords: 'Am7 Fmaj7 Cmaj7 G7 Am7 Fmaj7 Cmaj7 G7', batterie: 'calme',
      },
    },
    composer: 'Ajoute une approche à la dernière place, si tu n’en as pas. Joue ta ligne quatre fois de suite, sans rien changer.',
    morceau: 'Le morceau sans la basse. Pendant les 8 mesures du premier couplet, joue ta ligne : les accords sont les mêmes. Ensuite, reprends la version simple.',
    versions: ['vide', 'simple'],
  },
  'S25-J5': {
    aujourdhui: 'Tu prépares le défi : deux mesures écrites, deux mesures à toi. Puis tu joues le morceau avec ta propre ligne.',
    rappels: { 's25-j5-r21c': ['S21-J2', 's21-j2-c'] },
    exercices: {
      's25-j5-defi': {
        libre: true,
        description: 'Deux mesures écrites, sur Lam et Fa. Puis les mesures 3 et 4, sur Do et Sol, sont à toi. Le tout est joué deux fois.',
        critere: 'Tu ne t’arrêtes pas, même si ton idée est toute simple.',
        gestes: [
          ['Écoute ce qui est écrit', 'Longue, courte, deux noires. Puis longue, courte, silence, approche. Garde l’un de ces deux rythmes.', R('1/4. 1/8 1/4 1')],
          ['Ta réserve sur Do', 'Do, Mi, Sol : majeur, index, auriculaire.', M('3.3/2 2.2/1 5.2/4', [0, 1, 2])],
          ['Ta réserve sur Sol', 'La même forme, une corde plus bas : Sol, Si, Ré.', M('3.4/2 2.3/1 5.3/4', [0, 1, 2])],
        ],
        suite: 'Fa finit par une approche : elle te donne le Do. À toi de continuer.',
        voir: [2, 3], pourquoi: 'C’est là que tu prends la suite. Les mesures 5 à 8 rejouent les quatre premières.', gauche: 'forme', compte: true,
        basse: deuxFois(grid('A5m F C G', ['1/4. 1/8 3/4 5', '1/4. 5/8 r/4 <', 'r/1', 'r/1'])),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
    },
    composer: 'Ta ligne est presque finie. Joue-la les yeux fermés. Si tu hésites quelque part, simplifie cet endroit.',
    morceau: 'La version simple, chaque partie, puis « sans la basse » : ta ligne pendant 8 mesures, puis pendant 16. Termine par le morceau entier.',
    versions: ['simple', 'section-a', 'section-b', 'vide', 'entier'],
    chanson: TERRAIN_DE_JEU,
  },
  'S25-J6': {
    aujourdhui: 'C’est le jour du défi : la moitié des mesures est à toi. Puis tu joues un morceau entier avec ta propre basse.',
    rappels: { 's25-j6-r24defi': ['S24-J6', 's24-j6-defi'] },
    exercices: {
      's25-j6-defi': {
        libre: true,
        description: 'Quatre mesures sont vides : 3 et 4, puis 6 et 7. Prépare une idée pour chacune, puis joue tout, une seule fois.',
        critere: 'Tes mesures suivent les accords et contiennent un silence.',
        gestes: [
          ['Mesures 3 et 4 : Do, puis Sol', 'Celles d’hier. Reprends l’idée que tu as trouvée.', M('3.3/2 2.2/1 5.2/4', [0, 1, 2])],
          ['Mesures 6 et 7 : Fa, puis Do', 'Sur Fa : Fa, La à vide, Do. Garde le même rythme qu’avant, et change seulement les notes.', M('1.4/1 0.3/0 3.3/3', [0, 1, 2])],
          ['Prends quelque chose à la ligne écrite', 'Son rythme, ou sa dernière note. C’est ce qui fera tenir l’ensemble.', R('1/8 1 1 1 1/4 r')],
        ],
        suite: 'La mesure 5 est écrite, la mesure 6 est à toi. Réponds-lui avec le même rythme.',
        voir: [5, 6], pourquoi: 'C’est la deuxième place vide. La première, tu l’as préparée hier.', gauche: 'forme', compte: true,
        basse: grid('A5m F C G A5m F C G', ['1/4. 1/8 3/4 5', '1/4. 5/8 r/4 <', 'r/1', 'r/1', '1/8 1 3 3 5/4 r', 'r/1', 'r/1', '1/1']),
        accords: 'Am F C G Am F C G', batterie: 'pop',
      },
    },
    composer: 'Voici ta ligne, terminée. Joue-la une dernière fois ici, puis emmène-la dans le morceau.',
    morceau: 'Le morceau entier, sans la basse : la basse, c’est toi. Ta ligne sur les couplets, les fondamentales sur les refrains. Une seule fois, jusqu’au bout.',
    versions: ['vide', 'entier'],
  },
  // ───────────── SEMAINE 26 : tout revoir, le concert final, le bilan des six mois ─────────────
  'S26-J1': {
    aujourdhui: 'La dernière semaine. Rien de nouveau à apprendre : tu revois tes rythmes, ton blues, et tu prépares ton concert.',
    comprendre: {
      texte: 'Pour savoir où tu en es, joue un morceau en entier et écoute une seule chose. « C’est nul » n’aide personne. « La mesure 6 est en retard », ça, tu peux le travailler dès demain.',
      nom: 'Écouter une seule chose à la fois', retenir: 'La vitesse, les notes, les silences, le son : un seul à la fois.',
      gestes: [
        ['La vitesse', 'Es-tu avec la batterie du début à la fin ? Écoute surtout le « 1 » qui suit chaque changement de partie.', R('1/4 1 1 1')],
        ['Les notes', 'Sont-elles justes, nettes, sans bruit autour ? Repère la mesure où ça accroche, et écris son numéro.', M('5.4/1 8.4/4 7.3/3', [0, 1, 2])],
        ['Les silences', 'S’arrêtent-ils vraiment ? Un silence qui résonne n’est plus un silence.', R('1/4 r 1 r')],
        ['Le son', 'Rond près du manche, clair près du chevalet. As-tu choisi, ou joué au hasard ?', { type: 'zone', montre: 1 }],
      ],
      remarque: 'Après chaque morceau, trouve un point réussi et un point à travailler. Toujours les deux.',
    },
    rappels: { 's26-j1-r25a': ['S25-J4', 's25-j4-a'] },
    exercices: {
      's26-j1-a': {
        nom: 'Tes rythmes, deux mesures chacun',
        description: 'À côté du temps, puis trois par temps, puis quatre par temps. Deux mesures de chaque, et ton pied ne change jamais.',
        critere: 'Ton pied et la batterie restent ensemble du début à la fin.',
        gestes: [
          ['Mesures 1 et 2 : à côté du temps', 'Les « et » seulement, puis une noire sur « 4 ». La semaine 7, tu te souviens ?', R('r/8 1 r 1 r 1 1/4')],
          ['Mesures 3 et 4 : trois par temps', '« 1-o-let, 2 ». C’était la semaine 13.', R('1/8t 1 1 1/4 1/8t 1 1 1/4')],
          ['Mesures 5 et 6 : quatre par temps', '« 1 e et a, 2 ». La semaine 14. Et tu finis par deux mesures calmes.', R('1/16 1 1 1 1/4 1/16 1 1 1 1/4')],
        ],
        suite: 'De deux à trois notes par temps. Pense au rythme suivant dès « 4 ».',
        voir: [2, 3], pourquoi: 'C’est le premier changement de rythme.', gauche: 'forme', compte: true,
        basse: grid('Em Em G G A5 A5 Em Em', ['r/8 1 r 1 r 1 1/4', 'r/8 1 r 1 r 1 1/4', '1/8t 1 1 1/4 1/8t 1 1 1/4', '1/8t 1 1 1/4 1/8t 1 1 1/4', '1/16 1 1 1 1/4 1/16 1 1 1 1/4', '1/16 1 1 1 1/4 1/16 1 1 1 1/4', '1/4 5 8 5', '1/1']),
        accords: 'Em Em G G A A Em Em', batterie: 'pop',
      },
      's26-j1-b': {
        nom: 'Le blues, tout simple',
        description: 'La grille de la semaine 8 : fondamentale, tierce, quinte, tierce. Au deuxième tour, change la note de « 3 » à ton goût.',
        critere: 'Tu ne perds jamais la grille, même quand tu changes une note.',
        gestes: [
          ['La grille, de mémoire', 'Quatre Mi, deux La, deux Mi, puis Si, La, Mi, Si. Récite-la avant de jouer.', B([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])],
          ['Les trois notes de Mi', 'Mi à vide, Sol# case 4, Si case 2. La main reste en bas du manche.', M('0.4/0 4.4/4 2.3/2', [0, 1, 2])],
          ['Puis à ta façon', 'Garde « 1 » : c’est lui qui dit l’accord. Sur « 3 », joue ce que tu veux, ou tais-toi.', R('1/4 1 1 1')],
        ],
        suite: 'De Mi à La, la même forme, une corde plus loin.',
        voir: [4, 5], pourquoi: 'C’est le premier changement de la grille.', gauche: UN_PAR_CASE, compte: true,
        basse: grid(BLUES.join(' '), '1/4 3 5 3'),
        accords: BLUES_7, batterie: 'rock',
      },
    },
    repertoire: 'Ces morceaux seront ton concert. Joue le premier en entier et écoute une seule chose : la vitesse.',
    morceau: 'Le tout dernier morceau : un couplet, un refrain disco, un pont doux. Aujourd’hui, la version simple, du début à la fin.',
    versions: ['simple'],
    chanson: SIX_MOIS_APRES,
  },
  'S26-J2': {
    aujourdhui: 'Tes rythmes les plus rapides, puis une ligne avec seulement l’essentiel. À la fin, la vitesse d’une vraie chanson.',
    rappels: { 's26-j2-r20c': ['S20-J3', 's20-j3-c'] },
    exercices: {
      's26-j2-a': {
        nom: 'Tes rythmes rapides, deux mesures chacun',
        description: 'Le galop, puis « longue, toute petite », puis « court, long, court ». Tous se comptent « 1 e et a ».',
        critere: 'Tu passes d’un rythme à l’autre sans que ton pied hésite.',
        gestes: [
          ['Mesures 1 et 2 : le galop', 'Longue, courte, courte. La semaine 16.', R('1/8 1/16 1 1/4 1/8 1/16 1 1/4')],
          ['Mesures 3 et 4 : la toute petite', 'Elle tombe sur « a », collée au temps suivant. La semaine 19.', R('1/8. 1/16 1/4 1/8. 1/16 1/4')],
          ['Mesures 5 et 6 : la bousculade', 'Court, long, court, sur « 3 ». Tu retombes sur « 4 ».', R('1/4 1 1/16 1/8 1/16 1/4')],
        ],
        suite: 'Le galop perd sa note du milieu : il ne reste que « 1 » et « a ».',
        voir: [2, 3], pourquoi: 'C’est là que le galop laisse la place au rythme suivant.', gauche: 'forme', compte: true,
        basse: grid('Em Em G G A5 A5 Em Em', ['1/8 1/16 1 1/4 1/8 1/16 1 1/4', '1/8 1/16 1 1/4 1/8 1/16 1 1/4', '1/8. 1/16 1/4 1/8. 1/16 1/4', '1/8. 1/16 1/4 1/8. 1/16 1/4', '1/4 1 1/16 1/8 1/16 1/4', '1/4 1 1/16 1/8 1/16 1/4', '1/4 5 8 5', '1/1']),
        accords: 'Em Em G G A A Em Em', batterie: 'funk',
      },
      's26-j2-c': {
        nom: 'L’essentiel, et rien de plus',
        description: 'Quatre accords, très peu de notes, un silence à chaque mesure. Joue-la comme un morceau, pas comme un exercice.',
        critere: 'On a envie de t’écouter, même avec si peu de notes.',
        gestes: [
          ['Trois notes et un silence', 'Longue, courte, quinte, silence. Six mesures sur huit.', R('1/4. 1/8 1/4 r')],
          ['Une petite phrase sur Ré', 'Ré, silence, puis La, Fa#, Ré : elle ramène à Sol.', M('5.3/2 7.2/4 4.2/1', [0, 1, 2, 0])],
          ['Choisis ton son', 'Doux et rond, ou clair et franc ? Décide avant de jouer, et tiens-le jusqu’au bout.', { type: 'zone', montre: 0 }],
        ],
        suite: 'Trois mesures qui respirent, puis une petite phrase.',
        voir: [3, 4], pourquoi: 'La mesure qui respire, puis celle qui parle.', gauche: 'forme', compte: true,
        basse: grid('G Em C D G Em C D', ['1/4. 1/8 5/4 r', '1/4. 1/8 3/4 r', '1/4. 1/8 5/4 r', '1/4 r 5/8 3 1/4']),
        accords: 'G Em C D G Em C D', batterie: 'pop',
      },
      's26-j2-vitesse': {
        description: 'Une suite entière, à la vitesse de beaucoup de chansons. Si l’avant-bras durcit, arrête-toi et reprends une vitesse plus lente.',
        critere: 'Les notes restent égales et la main reste souple jusqu’à la dernière mesure.',
        gestes: [
          ['Pense à la ligne', 'À cette vitesse, on ne pense plus à chaque note. Pense à l’accord, et laisse la main tourner.', R(HUIT)],
          ['Une seule position', 'Ré, auriculaire case 5. La à vide. Si, index case 2. Sol, majeur case 3. La main ne bouge pas.', M('5.3/4 0.3/0 2.3/1 3.4/2', [0, 1, 2, 3])],
          ['Tout petit, tout souple', 'Six mois plus tard, le conseil est le même : petit geste, pouce posé, épaules basses.', D(4, 'micro', 'index')],
        ],
        suite: 'Le meilleur signe de réussite : tu pourrais parler en jouant.',
        gauche: EN_SOL, compte: true,
        basse: grid('D A Bm G G A D D', [HUIT, HUIT, HUIT, '1/8 1 1 1 5 5 5 5', HUIT, HUIT, HUIT, '1/1']),
        accords: 'D A Bm G G A D D', batterie: 'rock',
      },
    },
    repertoire: 'Le deuxième morceau, partition cachée. Aujourd’hui, écoute seulement les notes. Repère une mesure à améliorer.',
    morceau: 'Le couplet, version complète. À la mesure 4, une petite descente ramène au début : c’est un fill, comme en semaine 22.',
    versions: ['section-a'],
  },
  'S26-J3': {
    aujourdhui: 'Un blues qui marche, avec toutes les notes que tu connais. Puis la ligne d’hier, complète cette fois.',
    rappels: { 's26-j3-r24b': ['S24-J3', 's24-j3-b'] },
    exercices: {
      's26-j3-b': {
        nom: 'Le blues qui marche',
        description: 'Une noire par temps, sans jamais répéter une mesure. Joue-le une fois comme écrit, puis change la note de « 3 » quand tu veux.',
        critere: 'La grille tient, même quand les notes changent.',
        gestes: [
          ['Elle marche, elle ne saute pas', 'Mi, Sol#, Si, Ré : elle monte. Puis Mi, Ré, Do#, Si : elle redescend.', M('0.4/0 4.4/4 2.3/2 0.2/0', [0, 1, 2, 3])],
          ['Toujours vers quelque part', 'La dernière note de chaque mesure mène à la suivante. Écoute où elle veut aller.', B([4, 5])],
          ['Le son d’une contrebasse', 'Joue près du manche, avec la pulpe, et laisse durer chaque noire jusqu’à la suivante.', { type: 'zone', montre: 0 }],
        ],
        suite: 'Voici le début. Une mesure monte, l’autre descend : tu vas marcher comme ça pendant douze mesures.',
        gauche: UN_PAR_CASE, compte: true,
        basse: grid(BLUES.join(' '), ['1/4 3 5 b7', '8/4 b7 6 5', '1/4 2 3 5', '8/4 5 3 <', '1/4 3 5 b7', '8/4 b7 5 >', '1/4 3 5 6', '5/4 3 2 <', '1/4 5 3 >', '1/4 5 8 >', '1/4 5 8 <', '1/4 3 5 >']),
        accords: 'E7 E7 E7 E7 A7 A7 E7 E B7 A7 E7 B7', batterie: 'rock',
      },
      's26-j3-c': {
        nom: 'La ligne finale', degres: true, roles: true,
        description: 'Hier, l’essentiel. Aujourd’hui, tout : notes de l’accord, silences, approches, et un fill. Tu sais expliquer chaque note.',
        critere: 'Aucune erreur ne t’arrête.',
        gestes: [
          ['Six mois dans une mesure', 'Fondamentale, quinte, approche : trois rôles, trois semaines différentes.', M('3.4/3 5.3/4 1.4/1', [0, 1, 2])],
          ['Un trou, puis ça repart', 'Mesure 3 : une croche, un silence, deux croches, deux noires.', R('1/8 r 1 1 1/4 1')],
          ['Le fill', 'Mesure 4 : Ré, silence, puis La, Fa#, Ré, Fa#. Et tu atterris sur Sol.', M('5.3/2 7.2/4 4.2/1 2.4/1', [0, 1, 2, 0, 3])],
        ],
        suite: 'Numéros, flèches, silences : tu lis tout ça maintenant.',
        voir: [3, 4], pourquoi: 'Les deux mesures les plus riches.', gauche: 'forme',
        basse: grid('G Em C D G Em C D', ['1/4. 1/8 5/4 >', '1/4. 1/8 3/4 <', '1/8 r 1 3 5/4 >', '1/4 r 5/8 3 1 <']),
        accords: 'G Em C D G Em C D', batterie: 'pop',
      },
    },
    repertoire: 'Le troisième morceau, partition cachée. Aujourd’hui, écoute seulement les silences : s’arrêtent-ils vraiment ?',
    morceau: 'Le refrain, version complète : un disco en octaves, fort. Puis le pont, tout doux : deux notes par mesure.',
    versions: ['section-b', 'section-c'],
  },
  'S26-J4': {
    aujourdhui: 'Ta dernière lecture. Puis tous tes rythmes, un par mesure : le tour complet de tes six mois.',
    rappels: { 's26-j4-r22lecture': ['S22-J4', 's22-j4-lecture'] },
    exercices: {
      's26-j4-lecture': {
        description: 'Lecture à vue : regarde 30 secondes, puis joue une seule fois, sans t’arrêter. Le dièse du début vaut pour tous les Fa.',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
        gestes: [
          ['Trente secondes bien utilisées', 'Le dièse après la clé, le rythme le plus serré, la note la plus aiguë. C’est tout.', R('1/8. 1/16 1/4 1/8 1 1/4')],
          ['La note la plus aiguë', 'Si aigu, à la mesure 6 : corde de Sol, case 4.', P([43, 45, 47], [2])],
          ['Souviens-toi du mois 1', 'Tu cherchais où se trouve Mi sur la portée. Maintenant, tu lis une ligne que personne ne t’a montrée.', P([28, 31, 33], [0])],
        ],
        suite: 'La mesure 4 commence par Fa#, sans aucun signe devant : le dièse du début suffit.',
        voir: [3, 4], pourquoi: 'La mesure 4 a le rythme le plus serré de la ligne.', noms: 'seuls', portee: true, compte: true, armure: true,
        basse: read('G1/4 B1/8 D2 E2/4 D2 | C2/4. D2/8 E2/4 C2 | A1/8 A1 C2 C2 D2/4 r | F#1/8. A1/16 D2/4 F#2/8 E2 D2/4 | G1/4 B1/8 D2 G2/4 A2 | B2/4 A2/8 G2 E2/4 r | C2/8 E2 D2 C2 B1/4 A1 | G1/1'),
        accords: 'G C Am D G Em C G', batterie: 'calme',
      },
      's26-j4-a': {
        nom: 'Le tour complet : un rythme par mesure',
        description: 'Noires, croches, longue et courte, à côté du temps, trois par temps, quatre par temps, galop, ronde. Huit mesures, tout ton parcours.',
        critere: 'Tu changes de rythme à chaque mesure sans perdre ton pied.',
        gestes: [
          ['Les mois 1 et 2', 'Noires, croches, longue et courte, puis à côté du temps.', R('1/4. 1/8 1/4. 1/8')],
          ['Les mois 3 et 4', 'Trois par temps, quatre par temps, et le galop.', R('1/8 1/16 1 1/8 1/16 1 1/8 1/16 1 1/4')],
          ['Et une ronde', 'Tiens-la quatre temps entiers. La plus simple, et la plus belle quand elle est bien jouée.', R('1/1')],
        ],
        suite: 'Trois par temps, puis quatre : le passage le plus délicat du parcours.',
        voir: [5, 6], pourquoi: 'De trois à quatre notes par temps, sans que le pied bouge.', gauche: 'forme', compte: true,
        basse: grid('Em Em G G A5 A5 Em Em', ['1/4 1 1 1', HUIT, '1/4. 1/8 1/4. 1/8', 'r/8 1 r 1 r 1 1/4', '1/8t 1 1 1/4 1/8t 1 1 1/4', '1/16 1 1 1 1/4 1/16 1 1 1 1/4', '1/8 1/16 1 1/8 1/16 1 1/8 1/16 1 1/4', '1/1']),
        accords: 'Em Em G G A A Em Em', batterie: 'pop',
      },
    },
    repertoire: 'Le quatrième morceau, ou le premier si tu en as trois. Aujourd’hui, écoute seulement le son : près du manche, ou près du chevalet ?',
    morceau: 'Choisis la partie qui te résiste le plus, et joue-la lentement. Si tout va bien, enchaîne avec le morceau entier.',
    versions: ['section-a', 'section-b', 'section-c', 'entier'],
  },
  'S26-J5': {
    aujourdhui: 'La répétition générale. Tu prépares la moitié du grand défi, puis tu joues ton concert une première fois, debout.',
    rappels: { 's26-j5-r22c': ['S22-J3', 's22-j3-c'] },
    exercices: {
      's26-j5-defi': {
        description: 'Les 8 premières mesures du grand défi : l’accord et l’approche, puis les octaves, puis le galop. La suite arrive demain.',
        critere: 'Tu joues cette partie sans t’arrêter, même lentement.',
        gestes: [
          ['Mesures 1 à 4 : la ligne', 'Longue, courte, deux noires. À la mesure 4, un silence, puis le fill de la semaine 22.', R('1/4. 1/8 1/4 1')],
          ['Mesures 5 et 6 : les octaves', 'Sur Sol : index case 3, auriculaire case 5, corde de Ré. Sur Mi : à vide, puis case 2.', M('3.4/1 5.2/4 5.3/3', [0, 1])],
          ['Mesures 7 et 8 : le galop', 'Deux galops, puis deux noires. Garde la main souple.', R('1/8 1/16 1 1/8 1/16 1 1/4 1')],
        ],
        suite: 'Les octaves s’arrêtent, le galop démarre. Prends appui sur le « 1 ».',
        voir: [6, 7], pourquoi: 'Le changement le plus brusque de cette moitié.', gauche: 'forme', compte: true,
        basse: grid('G Em C D G Em C D A5m', GRAND_DEFI.slice(0, 9)).split(' | ').slice(0, 8).join(' | '),
        accords: 'G Em C D G Em C D', batterie: 'pop pop disco galop',
      },
    },
    repertoire: 'La répétition générale : tous tes morceaux, debout, l’un après l’autre. Soigne le début et la fin de chacun : c’est ce qu’on retient.',
    morceau: 'Le dernier bal : la version simple, chaque partie, puis le morceau entier. Demain, il fermera ton concert.',
    versions: ['simple', 'section-a', 'section-b', 'section-c', 'entier'],
    chanson: SIX_MOIS_APRES,
  },
  'S26-J6': {
    aujourdhui: 'Le dernier jour. Tu mesures ton chemin, tu joues le grand défi, puis tu donnes ton concert final. Profite de chaque note.',
    rappels: { 's26-j6-r12defi': ['S12-J6', 's12-j6-defi'] },
    exercices: {
      's26-j6-defi': {
        description: 'Seize mesures, quatre idées, presque tout ce que tu as appris. Va jusqu’au bout, même avec des erreurs. Et savoure la dernière note.',
        critere: 'Tu arrives à la dernière mesure.',
        gestes: [
          ['Mesure 9 : les notes liées', 'Sur Lam : l’annulaire tombe deux fois, sur deux cordes. C’était la semaine 15.', M('5.3/1 7.3/3', [0, 1], 'arc')],
          ['Mesures 10 à 12 : à côté, puis les « tocs »', 'Les « et » sur Fa et sur Do, puis une note étouffée entre deux notes de Sol.', R('1/8 x 1 x 1/4 r')],
          ['Mesures 13 à 16 : les triolets, et la fin', '« 1-o-let, 2 », deux fois. Un dernier fill, l’accord de Sol, et un long Sol.', R('1/8t 1 1 1/4 1/8t 1 1 1/4')],
        ],
        suite: 'Le galop finit par une approche, et les notes liées commencent sur La.',
        voir: [8, 9], pourquoi: 'C’est l’entrée de la seconde moitié. La première, tu l’as préparée hier.', gauche: 'forme', compte: true,
        basse: grid('G Em C D G Em C D A5m F C G D D G G', GRAND_DEFI),
        accords: 'G Em C D G Em C D Am F C G D D G G', batterie: 'pop pop disco galop pop pop shuffle pop',
      },
    },
  },
};

/** La ligne avec ses doigts : main gauche si on appuie, main droite sur les cordes à vide, rien en lecture. */
function doigtee({ basse, gauche, noms }: ExerciceGuide): string {
  if (noms === 'seuls') return basse;
  if (Array.isArray(gauche)) return basse.split(' | ').map((m, i) => doigtee({ basse: m, gauche: gauche[i % gauche.length] } as ExerciceGuide)).join(' | ');
  if (!gauche) return avecMainDroite(basse, 'alterne');
  if (gauche === 'forme') return avecDoigts(basse, parMesure);
  return avecDoigts(basse, (_, f) => { if (!gauche[f]) throw new Error(`Aucun doigt pour la case ${f}`); return gauche[f]; });
}

/** Une mesure vide à inventer est marquée sur la partition. */
const aToi = (e: ExerciceGuide, basse: string): string => (e.libre ? basse.split(' | ').map((m) => (m === 'r.1' ? 'r.1{txt "À toi"}' : e.libre === 'fin' ? m.replace(/ r\.2$/, ' r.2{txt "À toi"}') : m)).join(' | ') : basse);

/** Remplace, dans une séance déjà construite, ce que la nouvelle forme change. Minutes et identifiants ne bougent pas. */
export function guider(session: CourseSession): CourseSession {
  const g = SEANCES[session.id];
  if (!g) return session;
  const { degres = '1 b3 4 5 b7 8', doigts = [1, 4, 1, 3, 1, 3] } = g.comprendre && 'formes' in g.comprendre ? g.comprendre : {};
  const exercices = session.exercices.map((ex): CourseExercise => {
    const source = g.rappels?.[ex.id];
    if (source) {
      const s = SEANCES[source[0]].exercices[source[1]];
      return { ...ex, nom: s.nom ? ex.nom.replace(/^(Rappel, semaine \d+ · ).*$/, `$1${s.nom}`) : ex.nom.replace(/ \(variante\)$/, ''), noteTab: null, critereReussite: s.critere, description: s.oreille ? `Tu connais cet exercice. Ne regarde pas l’écran : ${s.libre ? 'écoute une mesure, puis rejoue-la dans la suivante' : 'écoute, cherche les notes à l’oreille, puis vérifie'}.` : /^Ton bilan du mois/.test(ex.description) ? `Ton bilan du mois : le même défi qu’en semaine ${Number(source[0].slice(1, 3))}. Joue-le, puis compare avec la première fois.` : source[1].endsWith('lecture') ? `Tu as lu cette ligne en semaine ${Number(source[0].slice(1, 3))}. Relis-la d’une traite : elle doit te paraître plus facile.` : `Tu l’as joué ${Number(session.id.slice(1, 3)) - Number(source[0].slice(1, 3)) === 1 ? 'la semaine dernière' : `en semaine ${Number(source[0].slice(1, 3))}`}. Essaie d’abord de mémoire, puis vérifie.`, alphaTex: avecGroupe(ex.nom, ex.paliers[0], `${s.armure ? '\\ks G ' : ''}${aToi(s, doigtee(s))}`, s.batterie, s.accords, s.mesure) };
    }
    const e = g.exercices[ex.id];
    if (!e) return ex;
    const basse = doigtee(e);
    const gestes: PathStep['gestes'] = [
      ...(typeof e.gestes === 'string' ? GUIDES[e.gestes].etapes : e.gestes).map(([titre, texte, dessin]) => ({ titre, texte, dessin })),
      ...(e.oreille ? [] : [{ titre: 'Enchaîne', texte: e.suite, dessin: { type: 'suite' as const } }]),
    ];
    const mesures = basse.split(' | ');
    const nom = e.nom ?? ex.nom;
    const racines = e.degres ? grilleDe(e.basse)!.split(' ') : [];
    /** Le numéro d'une note, compté depuis la fondamentale de sa mesure. */
    const numero = (midi: number, mesure: number): string => { const [r] = forme(racines[mesure], '1'); return DEGRES[(midi - VIDE[r.corde] - r.case + 24) % 12]; };
    /** Son rôle : la dernière note, à une case d'un accord suivant différent, est une approche. */
    const role = (midi: number, mesure: number, derniere: boolean): string => {
      const suivante = racines[(mesure + 1) % racines.length];
      if (!e.roles) return numero(midi, mesure);
      const [r] = forme(suivante, '1');
      if (derniere && suivante !== racines[mesure] && [1, 11].includes((midi - VIDE[r.corde] - r.case + 24) % 12)) return '→';
      const n = numero(midi, mesure);
      return ['1', '♭3', '3', '5', '♭7', '7'].includes(n) ? n : `(${n})`;
    };
    const montrees = (e.voir ?? [1, 2]).flatMap((n) => lireSuite(mesures[n - 1], true, mesures[n - 2]).map((m) => m.map((x, k) => (e.degres && x.midi !== null ? { ...x, degre: role(x.midi, n - 1, k === m.length - 1) } : x)))).map((m) => m.map((n) => {
      if (e.libre && n.midi === null && (e.libre === 'fin' ? n.duree === 2 : m.length === 1)) return { ...n, nom: 'À toi' };
      if (!e.noms || n.midi === null || n.tenue) return n;
      const note = (n.bemol ? BEMOLS[n.midi % 12] : undefined) ?? NOMS[n.midi % 12];
      return e.noms === 'seuls' ? { ...n, mot: note } : { ...n, nom: note };
    }));
    return {
      ...ex, nom, description: e.description, critereReussite: e.critere, noteTab: null,
      alphaTex: avecGroupe(nom, ex.paliers[0], `${e.armure ? '\\ks G ' : ''}${aToi(e, basse)}`, e.batterie, e.accords, e.mesure),
      guide: { gestes, suite: { noire: 60 / ex.paliers[0], mesures: montrees, ...(e.voir ? { extrait: { numeros: e.voir, total: mesures.length, pourquoi: e.pourquoi! } } : {}), ...(e.portee ? { portee: true } : {}), ...(e.compte ? { compte: true } : {}), ...(e.armure ? { armure: true } : {}), ...(e.mesure ? { signature: e.mesure.split(' ').map(Number) as [number, number] } : {}) } },
    };
  });
  return {
    ...session, exercices,
    guidee: {
      aujourdhui: g.aujourdhui, morceau: g.morceau ?? '', ...(g.repertoire ? { repertoire: g.repertoire } : {}), ...(g.composer ? { composer: g.composer } : {}), versions: g.versions ?? [], chanson: g.chanson ?? SEANCES[`${session.id.slice(0, 3)}-J1`].chanson!, chansonDuJour: Boolean(g.chanson),
      ...(g.comprendre ? { comprendre: { texte: g.comprendre.texte, ...('motif' in g.comprendre ? { ...(g.comprendre.nom ? { nom: g.comprendre.nom } : {}), ...(g.comprendre.retenir ? { retenir: g.comprendre.retenir } : {}), rythme: rythmeDe(g.comprendre.motif, '', 1), titre: g.comprendre.titre, intro: g.comprendre.intro, remarque: g.comprendre.remarque } : 'pas' in g.comprendre ? { pas: g.comprendre.pas } : 'gestes' in g.comprendre ? { nom: g.comprendre.nom, retenir: g.comprendre.retenir, gestes: g.comprendre.gestes.map(([titre, texte, dessin]) => ({ titre, texte, dessin })), remarque: g.comprendre.remarque } : 'plan' in g.comprendre ? { nom: g.comprendre.nom, retenir: g.comprendre.retenir, plan: g.comprendre.plan.map(([nom, texte]) => ({ nom, texte })), remarque: g.comprendre.remarque } : 'compose' in g.comprendre ? { nom: g.comprendre.nom, retenir: g.comprendre.retenir, compose: true, remarque: g.comprendre.remarque } : 'nuances' in g.comprendre ? { nom: g.comprendre.nom, retenir: g.comprendre.retenir, nuances: true, remarque: g.comprendre.remarque } : 'grille' in g.comprendre ? { nom: g.comprendre.nom, retenir: g.comprendre.retenir, grille: g.comprendre.grille, remarque: g.comprendre.remarque } : 'formes' in g.comprendre ? { nom: g.comprendre.nom, retenir: g.comprendre.retenir, formes: g.comprendre.formes.map((f) => ({ titre: f.titre, notes: forme(f.racine, f.degres ?? degres).map((n, i) => ({ ...n, doigt: (f.doigts ?? doigts)[i] })) })), ...(g.comprendre.remarque ? { remarque: g.comprendre.remarque } : {}) } : { departs: g.comprendre.departs }) } } : {}),
    },
  };
}
