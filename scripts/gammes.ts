/**
 * Les 16 gammes du parcours libre. Chacune se travaille dans le même ordre : la gamme lentement, deux phrases de
 * 8 mesures, une grille d'accords avec un groupe, puis l'improvisation. Les doigts de la main gauche sont écrits sur chaque note.
 */
import type { NeckShape, PathStep } from '../src/features/pedagogy/courseModel.ts';
import { avecDoigts, parMesure, type Doigte } from './doigts.ts';
import { forme, grid, GRID_12_BARS_A, grilleDe } from './bassNotation.ts';
import { nomAccord } from './bassNotation.ts';
import { avecSeptieme } from './morceauIntegre.ts';

interface Gamme {
  /** Identifiant fixe : changer l'ordre des étapes ne mélange pas les réussites déjà enregistrées. */
  n: number;
  nom: string; degres: string; doigts: string; usage: string; critere: string; erreur: string; bpm: [number, number];
  /** Une ou deux phrases sans vocabulaire : ce que c'est, et à quoi ça sert. */
  bref: string;
  /** À quoi elle ressemble, à quoi elle sert, comment la déplacer. */
  explication: string;
  /** Trois conseils pour improviser, du plus simple au plus libre. */
  conseils: [string, string, string];
  /** Doigts par corde, de la corde de Mi vers l'aigu ; absent quand la main se déplace d'un accord à l'autre. */
  cordes?: number[][];
  /** Fondamentale et degrés de la forme, quand elle tient dans une position. */
  forme: [titre: string, racine: string, degres: string][];
  lente?: string;
  a: string; b: string;
  /** Une grille entière : fondamentales et ligne de basse. */
  grille: string; surGrille: string;
  /** Les deux mesures qui servent de question avant d'improviser, et les accords qui tournent dessous. */
  question: string; tourne: string;
  /** Accords des phrases, quand ils ne se lisent pas dans les fondamentales. */
  accordsA?: string; accordsB?: string; accordsGrille?: string;
  batterie: string; instrument: [number, string];
  morceau?: number;
}

const L = (r: string, p: string[]) => grid(r, p);
const fois = (x: string, n: number) => Array(n).fill(x).join(' ');
const PIA: [number, string] = [0, 'un piano']; const PIE: [number, string] = [4, 'un piano électrique']; const ORG: [number, string] = [16, 'un orgue'];
const FOL: [number, string] = [25, 'une guitare folk']; const ELE: [number, string] = [27, 'une guitare électrique']; const COR: [number, string] = [48, 'des cordes'];

/** La gamme montée puis descendue : quatre mesures en noires, puis la même chose en croches. */
function lente(racine: string, degres: string): string {
  const montee = degres.split(' ');
  const notes = [...montee, ...montee.slice(0, -1).reverse()];
  const ligne = (double: boolean) => {
    const temps = notes.slice(0, -1).map((d) => (double ? `${d}/8 ${d}` : `${d}/4`));
    temps.push('1/2');
    const mesures: string[] = [];
    let cours: string[] = []; let plein = 0;
    for (const t of temps) {
      const vaut = t === '1/2' ? 2 : 1;
      if (plein + vaut > 4) throw new Error(`Gamme qui ne tombe pas juste : ${degres}`);
      cours.push(t); plein += vaut;
      if (plein === 4) { mesures.push(cours.join(' ')); cours = []; plein = 0; }
    }
    if (plein && plein < 4) mesures.push([...cours, ...Array(4 - plein).fill('r/4')].join(' '));
    while (mesures.length < 4) mesures.push('r/1');
    return mesures;
  };
  return grid(fois(racine, 8), [...ligne(false), ...ligne(true)]);
}

const penta2 = '14.1.8 12.1.8 9.1.4 7.1.4 r.4 | 10.2.8 7.2.8 5.2.4 7.3.4 r.4 | 5.3.8 7.3.8 5.2.4 7.2.4 10.2.4 | 7.2.2 r.2';

export const GAMMES: Gamme[] = [
  { n: 1, bref: 'Cinq notes faciles, qui sonnent bien ensemble. C’est la première gamme à apprendre : elle sert dans le rock, le blues et le funk.', nom: 'Pentatonique mineure', degres: '1 ♭3 4 5 ♭7', doigts: 'Index sur la case 5, auriculaire sur la case 8, annulaire sur la case 7', usage: 'Rock, blues, funk, et tous les accords mineurs.', critere: 'La ligne entière, sans hésiter en changeant de corde.', erreur: 'Réciter la gamme de haut en bas : joue plutôt de petites phrases.', bpm: [50, 70],
    explication: '« Penta » veut dire cinq : cinq notes seulement, et aucune ne sonne vraiment faux sur un accord mineur. C’est pour cela qu’on commence par elle. En La : La, Do, Ré, Mi, Sol. Quand l’accord change, déplace la même forme : la note 1 se pose sur le nom du nouvel accord.',
    conseils: ['Commence avec deux notes seulement, La et Do. Change le rythme, pas les notes.', 'Joue une idée courte, tais-toi un temps ou deux, puis rejoue-la en changeant la fin.', 'Finis sur La, la fondamentale : on entend que ta phrase est terminée.'],
    cordes: [[1, 4], [1, 3], [1, 3]], forme: [['La mineur pentatonique', 'A5', '1 b3 4 5 b7 8']],
    a: L(fois('A5m', 8), ['1/4 b3 4/2', '5/4 b7 8/2', '8/4 b7 5/2', '4/4 b3 1/2', '5/8 b7 8/4 5/2', 'b7/8 5 4/4 b3/2', '1/8 1 b3/4 4 b3', '1/2 r']),
    b: L(fois('A5m', 8), ['1/8 1 r b3 4/4 b3/8 1', '1/8 1 r b3 4 5 b7/4', '1/8 1 r b3 4/4 b3/8 1', '1/8 1 r b3 4 5 b7/4', '1/8 1 r b3 4/4 b3/8 1', '1/8 1 r b3 4 5 b7/4', '8/8 b7 5 4 b3/4 1', 'b3/8 4 b3 1 1/4 r']),
    grille: 'A5m A5m Dm Dm A5m A5m E7m A5m', surGrille: '1/8 1 b3 4 5/4 b7|5/8 4 b3 4 1/4 r', question: L('A5m A5m', ['1/4 b3 4 r', '5/8 4 b3 4 1/2']), tourne: 'Am Am Dm Am', batterie: 'rock', instrument: ELE, morceau: 5 },
  { n: 3, bref: 'La gamme « do ré mi », claire et joyeuse. Elle sert dans la pop et pour jouer des mélodies.', nom: 'Gamme majeure', degres: '1 2 3 4 5 6 7', doigts: 'Commence avec le majeur, case 3 : la main couvre les cases 2 à 5', usage: 'Pop, soul, mélodies ; elle sert à nommer tout le reste.', critere: 'La ligne entière, puis la même chose en partant de La (case 5).', erreur: 'Commencer avec l’index : la main devrait alors se déplacer.', bpm: [50, 70],
    explication: 'C’est la gamme « do ré mi » : lumineuse et stable. En Sol : Sol, La, Si, Do, Ré, Mi, Fa#. Elle contient toutes les notes d’une chanson en Sol majeur. Dans une ligne de basse, elle sert surtout à marcher d’un accord à l’autre.',
    conseils: ['Joue seulement 1, 2 et 3, comme le début d’une comptine.', 'Pose-toi sur 1, 3 ou 5 : ce sont les notes de l’accord. Les autres servent à passer.', 'Le 7 appelle le 8 : garde-le pour la fin d’une phrase.'],
    cordes: [[2, 4], [1, 2, 4], [1, 3, 4]], forme: [['Sol majeur', 'G', '1 2 3 4 5 6 7 8']],
    a: L(fois('G', 8), ['1/8 2 3/4 2/8 3 4/4', '3/8 4 5/4 4/8 5 6/4', '5/8 6 7/4 6/8 7 8/4', '8/4 5 3 1', '5/8 4 3/4 2/8 3 4/4', '6/8 5 4/4 3/2', '5/4 6 7 8', '8/2 r']),
    b: L(fois('G', 8), ['3/4 4/8 5 5/4 3', '2/4 3/8 4 4/4 2', '1/4 2/8 3 5/4 4', '3/4 2 1/2', '3/4 4/8 5 5/4 3', '2/4 3/8 4 4/4 2', '5/8 4 3 2 3/4 5', '4/8 3 2/4 1/2']),
    grille: 'G C D G G C D G', surGrille: '1/4 2 3 5|1/4 3 5 3', question: L('G G', ['3/4 4/8 5 5/4 3', '2/4 3/8 2 1/2']), tourne: 'G C D G', batterie: 'pop', instrument: PIA, morceau: 6 },
  { n: 2, bref: 'Les trois notes qui forment un accord, jouées une par une. Avec elles, tu accompagnes presque toutes les chansons.', nom: 'Accords majeurs et mineurs', degres: '1 3 5 · 1 ♭3 5', doigts: 'Accord majeur : commence avec le majeur. Accord mineur : commence avec l’index', usage: 'Suivre n’importe quelle grille de chanson.', critere: 'La ligne entière, sans te tromper entre majeur et mineur.', erreur: 'Jouer la forme majeure sur un accord mineur : dis le nom de l’accord avant de le jouer.', bpm: [50, 70],
    explication: 'Ce n’est pas une gamme mais un arpège : les trois notes d’un accord, jouées l’une après l’autre. Seule la tierce change : 3 pour un accord majeur, clair ; ♭3 pour un accord mineur, plus sombre. Avec ces deux formes, tu accompagnes presque toutes les chansons.',
    conseils: ['Joue 1 sur le premier temps de chaque accord, et rien d’autre. Ajoute ensuite une seule note.', 'Dis « majeur » ou « mineur » avant chaque accord : ta main choisit alors la bonne forme.', 'Change l’ordre : 1-5-3, ou 5-3-1. Les notes restent bonnes.'],
    forme: [['Sol majeur', 'G', '1 3 5 8'], ['La mineur', 'A5', '1 b3 5 8']],
    lente: L('G G A5m A5m C C D D', ['1/4 3 5 8', '8/4 5 3 1']),
    a: L('G A5m C D G A5m C D', ['1/4. 3/8 5/4 8', '1/4. 3/8 5/4 8', '1/4. 3/8 5/4 8', '1/4. 3/8 5/4 8', '1/8 3 5 3 8/4 5', '1/8 3 5 3 8/4 5', '1/8 3 5 3 8/4 5', '5/8 3 5 3 1/2']),
    b: L('G A5m C D G A5m C D', ['8/8 5 3 5 1/2', '8/8 5 3 5 1/2', '8/8 5 3 5 1/2', '8/8 5 3 5 1/2', '8/8 5 3 5 1/2', '8/8 5 3 5 1/2', '1/4 3 5 3', '5/4 3 1/2']),
    grille: 'C Am F G C Am F G', surGrille: '1/4. 3/8 5/4 3', question: L('G A5m', ['1/4. 3/8 5/4 8', '1/4. 3/8 5/4 8']), tourne: 'G Am C D', batterie: 'pop', instrument: FOL, morceau: 11 },
  { n: 4, bref: 'Cinq notes lumineuses, sans aucune note difficile. Elle sert dans la soul, la country et les refrains.', nom: 'Pentatonique majeure', degres: '1 2 3 5 6', doigts: 'Commence avec le majeur, case 3 : index case 2, auriculaire case 5', usage: 'Soul, country, refrains lumineux.', critere: 'La ligne entière, sans hésiter quand l’accord change.', erreur: 'Ajouter d’autres notes : cette gamme n’en a que cinq.', bpm: [54, 74],
    explication: 'La gamme majeure sans ses deux notes délicates, le 4 et le 7. Il reste cinq notes qui sonnent bien sur tout accord majeur. En Sol : Sol, La, Si, Ré, Mi. Son 6e degré donne la couleur chaude des lignes de soul et de country.',
    conseils: ['Joue 1-3-5-6 dans l’ordre, puis change une seule note à chaque tour.', 'Appuie-toi sur 5 et 6 : l’aller-retour entre les deux suffit à faire une phrase.', 'Quand l’accord change, déplace la forme entière sur sa nouvelle note 1.'],
    cordes: [[2, 4], [1, 4], [1, 4]], forme: [['Sol majeur pentatonique', 'G', '1 2 3 5 6 8']],
    a: L('G C D G G C D G', ['1/8 1 3 5 6/4 5', '8/8 6 5 3 1/4 r', '1/8 1 3 5 6/4 5', '8/8 6 5 3 1/4 r', '1/4 2/8 3 5/4 6', '8/8 6 5/4 3/2', '6/8 5 3 2 3/4 5', '1/2 r']),
    b: L(fois('G', 8), ['1/4. 2/8 3/4 5', '6/4. 5/8 3/2', '1/4. 2/8 3/4 5', '6/4. 5/8 3/2', '1/4. 2/8 3/4 5', '6/4. 5/8 3/2', '8/8 6 5 3 5/4 6', '5/8 3 2/4 1/2']),
    grille: 'G G C C D D G G', surGrille: '1/8 1 2 3 5/4 6|5/8 6 5 3 2/4 1', question: L('G G', ['1/4. 2/8 3/4 5', '6/4. 5/8 3/2']), tourne: 'G G C D', batterie: 'country', instrument: FOL, morceau: 22 },
  { n: 5, bref: 'La gamme des chansons tristes ou rêveuses. Elle sert dans le rock et les ballades.', nom: 'Gamme mineure naturelle', degres: '1 2 ♭3 4 5 ♭6 ♭7', doigts: 'Commence avec l’index, case 5 : annulaire case 7, auriculaire case 8', usage: 'Rock et ballades en mineur.', critere: 'La ligne entière : on entend Fa, la note triste, retomber sur Mi.', erreur: 'Jouer Fa# à la place de Fa : c’est une case trop haut.', bpm: [54, 78],
    explication: 'La pentatonique mineure plus deux notes : le 2 et le ♭6. Elle est plus mélancolique, et plus chantante. En La : La, Si, Do, Ré, Mi, Fa, Sol. Ces notes sont celles d’une chanson en La mineur. Le ♭6 retombe naturellement sur le 5.',
    conseils: ['Pars de la pentatonique que tu connais, et ajoute seulement le 2.', 'Joue ♭6 puis 5 : cette petite chute fait toute l’émotion de la gamme.', 'Laisse durer tes notes : une ballade a besoin de peu.'],
    cordes: [[1, 3, 4], [1, 3, 4], [1, 3]], forme: [['La mineur naturel', 'A5', '1 2 b3 4 5 b6 b7 8']],
    a: L(fois('A5m', 8), ['1/8 2 b3/4 5 b6/8 5', '4/8 b3 2/4 1/2', '8/4 b7 b6 5', '4/8 b3 2 b3 1/2', '1/4 b3 5 b6', '5/4. 4/8 b3/2', '2/4 b3 4 2', '1/2 r']),
    b: L(fois('A5m', 8), ['8/4 b7/8 b6 5/2', '4/4 b3/8 2 1/2', '5/4 b6 5 b3', '2/4 b3 1/2', '8/4 b7/8 b6 5/2', '4/4 b3/8 2 1/2', '5/8 b6 5 4 b3/4 2', 'b3/8 2 1/4 1/2']),
    grille: 'A5m F G A5m A5m F G A5m', surGrille: '1/8 2 b3/4 5 b6/8 5|1/4 3 5 3|1/4 3 5 3|5/8 4 b3 2 1/2', question: L('A5m A5m', ['1/8 2 b3/4 5 b6/8 5', '4/8 b3 2/4 1/2']), tourne: 'Am F G Am', batterie: 'calme', instrument: COR, morceau: 9 },
  { n: 6, bref: 'Toutes les cases, l’une après l’autre. Tu en tireras une seule astuce : la petite note qui annonce l’accord suivant.', nom: 'Gamme chromatique', degres: 'Les 12 notes, demi-ton par demi-ton', doigts: '1-2-3-4 sur chaque corde ; la main recule d’une case à chaque corde', usage: 'Notes d’approche, lignes de blues et de jazz.', critere: 'La petite note d’approche tombe exactement sur le temps 4.', erreur: 'Oublier de reculer la main d’une case en changeant de corde.', bpm: [58, 78],
    explication: 'Toutes les cases, l’une après l’autre. On ne la joue presque jamais en entier dans une chanson : on en prend une note. Placée juste avant un nouvel accord, à une case de sa fondamentale, elle donne envie d’arriver. C’est la note d’approche.',
    conseils: ['Joue la fondamentale trois temps, puis une seule approche sur le temps 4.', 'Essaie l’approche par-dessous, puis par-dessus : choisis celle que tu préfères.', 'Ne t’arrête jamais sur une approche : elle doit toujours tomber sur la note suivante.'],
    forme: [['De Sol à Sol, case par case', '', '3.4 4.4 5.4 6.4 2.3 3.3 4.3 5.3 1.2 2.2 3.2 4.2 5.2']],
    lente: '3.4.4 4.4.4 5.4.4 6.4.4 | 2.3.4 3.3.4 4.3.4 5.3.4 | 1.2.4 2.2.4 3.2.4 4.2.4 | 5.2.1 | 5.2.4 4.2.4 3.2.4 2.2.4 | 1.2.4 5.3.4 4.3.4 3.3.4 | 2.3.4 6.4.4 5.4.4 4.4.4 | 3.4.1',
    a: L('G C D G G C D G', ['1/4 5 1 <', '1/4 5 1 <', '1/4 5 1 <', '1/4 5 1/2', '1/4 3 5 <', '1/4 3 5 <', '1/4 3 5 >', '1/2 r']),
    b: L('A5 D E7 A5 A5 D E7 A5', ['1/4 1 5 <', '1/4 5 8 >', '1/4 1 5 <', '1/4 5 8 >', '1/4 1 5 <', '1/4 5 8 >', '1/4 5 1 >', '1/2 1/4 r']),
    grille: 'A5 A5 D D E7 E7 A5 A5', surGrille: '1/4 3 5 3|1/4 3 5 <', question: L('A5 D', ['1/4 1 5 <', '1/4 1 5 <']), tourne: 'A D E A', batterie: 'country', instrument: PIA, morceau: 12 },
  { n: 7, bref: 'La pentatonique mineure, plus une note qui grince un peu. C’est cette note qui donne le son du blues.', nom: 'Gamme blues', degres: '1 ♭3 4 ♭5 5 ♭7', doigts: 'Index case 5, majeur case 6, annulaire case 7, auriculaire case 8', usage: 'Blues, rock, funk.', critere: 'Mib ne fait que passer : il mène toujours à Ré ou à Mi.', erreur: 'S’arrêter sur Mib, la note qui grince.', bpm: [58, 78],
    explication: 'La pentatonique mineure avec une note de plus : la ♭5, coincée entre le 4 et le 5. On l’appelle la « note bleue ». Seule, elle grince ; de passage, elle donne tout le caractère du blues. On la joue même sur des accords majeurs : le frottement fait partie du style.',
    conseils: ['Joue 4-♭5-5 en croches : ces trois notes suffisent à sonner blues.', 'Pose une question sur deux mesures, puis réponds avec le même rythme.', 'Laisse un silence après la fin de ta phrase : le groupe la fait respirer.'],
    cordes: [[1, 4], [1, 2, 3], [1, 3]], forme: [['La blues', 'A5', '1 b3 4 b5 5 b7 8']],
    a: L(fois('A5m', 8), ['1/8 b3 4 b5 5/2', '8/8 b7 5 b5 4/4 r', '1/8 1 b3 4 b5 4 b3 1', '1/2 r', '1/8 b3 4 b5 4 b3 1/4', '5/4 b5/8 4 b3/2', '8/8 b7 5 b5 4/4 b3', '1/2 r']),
    b: L(fois('A5m', 8), ['1/4 r/8 b3 4 b5 5/4', 'b7/8 5 4 b3 1/4 r', '1/4 r/8 b3 4 b5 5/4', 'b7/8 5 4 b3 1/4 r', '1/4 r/8 b3 4 b5 5/4', 'b7/8 5 4 b3 1/4 r', '5/8 b5 4 b3 1/4 r', 'b3/8 4 b3 1 1/2']),
    accordsA: fois('A7', 8), accordsB: fois('A7', 8),
    grille: GRID_12_BARS_A, surGrille: '1/4 1/8 b3 4 b5 5/4|8/8 b7 5 4 b3/4 1', question: L('A5m A5m', ['1/4 r/8 b3 4 b5 5/4', 'b7/8 5 4 b3 1/4 r']), tourne: 'A7 A7 D7 A7', batterie: 'rock', instrument: ORG },
  { n: 8, bref: 'Un accord de quatre notes, joué note par note. C’est le son du blues et du funk.', nom: 'Arpège de septième', degres: '1 3 5 ♭7', doigts: 'Commence avec le majeur : index une case avant, auriculaire deux cases après', usage: 'Blues et funk : La7, Ré7, Mi7.', critere: 'Une grille entière sans arrêt.', erreur: 'Jouer Sol# à la place de Sol : c’est une case trop haut.', bpm: [58, 78],
    explication: 'Un accord majeur plus sa ♭7 : quatre notes au lieu de trois. Cette quatrième note crée une tension qui pousse vers l’accord suivant. C’est l’accord du blues et du funk ; on l’écrit avec un 7 : La7, Ré7, Mi7.',
    conseils: ['Joue seulement 1 et ♭7 : c’est déjà du funk.', 'Monte sur un accord, descends sur le suivant.', 'Garde la ♭7 pour la fin de la mesure : elle annonce le changement.'],
    forme: [['La7', 'A5', '1 3 5 b7 8']],
    lente: L('A5 A5 D D E7 E7 A5 A5', ['1/4 3 5 b7', '8/4 b7 5 3', '1/4 3 5 b7', '8/4 b7 5 3', '1/4 3 5 b7', '8/4 b7 5 3', '1/4 3 5 b7', '8/2 1']),
    a: L('A5 D E7 A5 A5 D E7 A5', ['1/4 3 5 b7', '1/4 3 5 b7', '1/4 3 5 b7', '1/4 3 5 b7', '1/8 3 5 b7 8/4 b7', '1/8 3 5 b7 8/4 b7', '1/8 3 5 b7 8/4 b7', '1/2 r']),
    b: L('A5 D E7 A5 A5 D E7 A5', ['1/8 1 r b7 8/4 5', '1/8 1 r b7 8/4 5', '1/8 1 r b7 8/4 5', '1/8 1 r b7 8/4 5', '1/8 1 r b7 8/4 5', '1/8 1 r b7 8/4 5', '1/8 1 r b7 8/4 b7', '5/4 3 1/2']),
    accordsA: 'A7 D7 E7 A7 A7 D7 E7 A7', accordsB: 'A7 D7 E7 A7 A7 D7 E7 A7',
    grille: GRID_12_BARS_A, surGrille: '1/4 3 5 b7|8/4 b7 5 3', question: L('A5 D', ['1/8 1 r b7 8/4 5', '1/8 1 r b7 8/4 5']), tourne: 'A7 D7 E7 A7', batterie: 'rock', instrument: ORG, morceau: 13 },
  { n: 9, bref: 'La gamme majeure avec une seule note changée. Elle sonne joyeuse, avec un petit goût de blues.', nom: 'Mode mixolydien', degres: '1 2 3 4 5 6 ♭7', doigts: 'Commence avec le majeur, case 3 : la main couvre les cases 2 à 5', usage: 'La gamme majeure des accords de septième : funk, rock, blues.', critere: 'On entend bien Fa, la note qui change tout.', erreur: 'Jouer Fa# par habitude, comme dans la gamme majeure.', bpm: [58, 78],
    explication: 'Un mode est une gamme avec sa propre couleur. Celui-ci est la gamme majeure avec une seule note changée : le 7 baisse d’une case et devient ♭7. Il va avec les accords de septième : Sol7, Do7, Ré7. Joyeux, mais jamais tout à fait posé.',
    conseils: ['Joue 1-3-5, puis glisse la ♭7 à la fin de la mesure.', 'Descends 8-♭7-6-5 : c’est la phrase la plus typique de ce mode.', 'Reste sur un motif de deux mesures et répète-le : en funk, la répétition fait danser.'],
    cordes: [[2, 4], [1, 2, 4], [1, 2, 4]], forme: [['Sol mixolydien', 'G', '1 2 3 4 5 6 b7 8']],
    a: L(fois('G', 8), ['1/8 1 3 4 5/4 b7', '8/8 b7 6 5 3/4 1', '1/8 1 3 4 5/4 b7', '8/8 b7 6 5 3/4 1', '1/8 2 3 4 5/4 6', 'b7/8 6 5/4 4/8 3 2/4', '1/8 1 3 5 6/4 b7', '8/2 r']),
    b: L(fois('G', 8), ['1/8 r/16 1 3/8 4 5 b7 8/4', '8/8 b7 r 5 3 4 1/4', '1/8 r/16 1 3/8 4 5 b7 8/4', '8/8 b7 r 5 3 4 1/4', '1/8 r/16 1 3/8 4 5 b7 8/4', '8/8 b7 r 5 3 4 1/4', '8/8 b7 6 5 4/4 3', '2/8 3 1/4 1/2']),
    accordsA: fois('G7', 8), accordsB: fois('G7', 8),
    grille: 'G G C C G G D G', surGrille: '1/8 1 3 4 5/4 b7|8/8 b7 6 5 3/4 1', question: L('G G', ['1/8 1 3 4 5/4 b7', '8/8 b7 6 5 3/4 1']), tourne: 'G7 G7 C7 G7', batterie: 'funk', instrument: ELE },
  { n: 10, bref: 'Trois accords doux, joués note par note. C’est le son de la soul et du jazz.', nom: 'Arpèges m7 et maj7', degres: 'm7 : 1 ♭3 5 ♭7 · 7 : 1 3 5 ♭7 · maj7 : 1 3 5 7', doigts: 'm7 : commence avec l’index. 7 et maj7 : commence avec le majeur', usage: 'Soul, jazz, bossa. La grille : Rém7 – Sol7 – Do maj7.', critere: 'Tu nommes chaque accord avant de le jouer.', erreur: 'Se tromper sur la dernière note d’un accord : une seule case fait la différence.', bpm: [58, 78],
    explication: 'Trois accords à quatre notes, trois couleurs : m7, doux et mineur ; 7, tendu ; maj7, rêveur. À la suite, Rém7 – Sol7 – Do maj7 forment la grille la plus jouée du jazz : départ, tension, repos.',
    conseils: ['Joue seulement 1 et 5 au premier tour, pour entendre la grille.', 'Au deuxième tour, ajoute la septième de chaque accord sur le temps 4.', 'Relie les accords par la note la plus proche, au lieu de repartir toujours de 1.'],
    forme: [['Ré mineur 7', 'D', '1 b3 5 b7 8'], ['Sol 7', 'G', '1 3 5 b7 8'], ['Do maj7', 'C', '1 3 5 7 8']],
    lente: L('Dm Dm G G C C C C', ['1/4 3 5 b7', '8/4 b7 5 3', '1/4 3 5 b7', '8/4 b7 5 3', '1/4 3 5 7', '8/4 7 5 3', '1/4 3 5 7', '8/2 1']),
    a: L('Dm G C C Dm G C C', ['1/4 3 5 b7', '1/4 3 5 b7', '1/4 3 5 7', '8/4 5 1/2', '1/8 3 5 b7 8/4 5', 'b7/4 5 3 1', '1/8 3 5 7 8/4 5', '1/2 r']),
    b: L('Dm G C C Dm G C C', ['1/4. b7/8 5/4 3', '1/4. b7/8 5/4 3', '1/4. 7/8 5/4 3', '1/2 r', '1/4. b7/8 5/4 3', '1/4. b7/8 5/4 3', '1/4 3 5 7', '8/2 r']),
    accordsA: 'Dm7 G7 Cmaj7 Cmaj7 Dm7 G7 Cmaj7 Cmaj7', accordsB: 'Dm7 G7 Cmaj7 Cmaj7 Dm7 G7 Cmaj7 Cmaj7', accordsGrille: 'Dm7 G7 Cmaj7 Cmaj7',
    grille: 'Dm G C C Dm G C C', surGrille: '1/4 3 5 b7|8/4 b7 5 3|1/4 3 5 7|8/4 7 5 3', question: L('Dm G', ['1/4. b7/8 5/4 3', '1/4. b7/8 5/4 3']), tourne: 'Dm7 G7 Cmaj7 Cmaj7', batterie: 'calme', instrument: PIE, morceau: 22 },
  { n: 11, bref: 'Une gamme mineure moins triste que les autres. Elle sert dans le funk et la soul.', nom: 'Mode dorien', degres: '1 2 ♭3 4 5 6 ♭7', doigts: 'Index case 5 ; sur la corde de Ré, la main recule d’une case', usage: 'Funk et soul en mineur.', critere: 'On entend Fa#, la note claire de cette gamme.', erreur: 'Jouer Fa par habitude, comme dans la gamme mineure.', bpm: [58, 80],
    explication: 'La gamme mineure avec un 6 au lieu d’un ♭6. Une seule case plus haut, et la tristesse disparaît : il reste un mineur qui groove. On le reconnaît quand un accord mineur alterne avec un accord majeur placé une quarte plus haut, comme Lam et Ré.',
    conseils: ['Joue 5-6-5 : le 6 est la note qui fait le mode.', 'Quand l’accord de Ré arrive, vise Fa#, le 6 de La : c’est sa tierce.', 'Garde un motif d’une mesure et change seulement sa dernière note.'],
    cordes: [[1, 3, 4], [1, 3], [1, 2, 4]], forme: [['La dorien', 'A5', '1 2 b3 4 5 6 b7 8']],
    a: L(fois('A5m', 8), ['1/8 1 r 6 5/4 b3', '4/8 5 6 b7 8/4 r', '1/8 1 r 6 5/4 b3', '4/8 5 6 b7 8/4 r', '1/8 2 b3 4 5/4 6', 'b7/8 6 5/4 4/8 b3 2/4', '1/8 1 b3 5 6/4 5', '1/2 r']),
    b: L(fois('A5m', 8), ['1/16 1 r/8 b3 4 5 6 b7 r', '8/8 r b7 6 5 b3 1/4', '1/16 1 r/8 b3 4 5 6 b7 r', '8/8 r b7 6 5 b3 1/4', '1/16 1 r/8 b3 4 5 6 b7 r', '8/8 r b7 6 5 b3 1/4', '8/8 b7 6 5 4/4 b3', '2/8 b3 1/4 1/2']),
    grille: 'A5m D A5m D A5m D A5m A5m', surGrille: '1/8 1 r 6 5/4 b3|1/8 1 3 5 6/4 5', question: L('A5m A5m', ['1/8 1 r 6 5/4 b3', '4/8 5 6 b7 8/4 r']), tourne: 'Am D Am D', batterie: 'funk', instrument: PIE },
  { n: 12, bref: 'Une gamme mineure à la couleur orientale. On l’utilise juste avant de revenir à l’accord de départ.', nom: 'Gamme mineure harmonique', degres: '1 2 ♭3 4 5 ♭6 7', doigts: 'Index case 5 ; sur la corde de Ré, majeur case 6 et annulaire case 7', usage: 'Le passage de l’accord de tension au repos, en mineur.', critere: 'Sol# monte toujours vers La.', erreur: 'Étirer la main entre Fa et Sol# : change plutôt de corde.', bpm: [58, 78],
    explication: 'La gamme mineure avec un 7 au lieu de la ♭7. Entre ♭6 et 7, il y a trois cases : ce saut lui donne une couleur orientale ou classique. On ne la joue pas partout : elle sert sur l’accord de tension, Mi7, juste avant de rentrer à La mineur.',
    conseils: ['Reste en mineur naturel sur Lam, et ne joue le 7 (Sol#) que sur l’accord de Mi.', 'Finis par 7 puis 8 : Sol#, La. La tension se résout.', 'Joue le saut ♭6-7 lentement : c’est lui qu’on doit entendre.'],
    cordes: [[1, 3, 4], [1, 3, 4], [2, 3]], forme: [['La mineur harmonique', 'A5', '1 2 b3 4 5 b6 7 8']],
    a: L(fois('A5m', 8), ['1/8 2 b3 4 5 b6 7 8', '8/8 7 b6 5 4/4 b3', '2/8 b3 4 5 b6/4 7', '8/2 1', '1/4 b3 5 8', '7/8 b6 5/4 4/8 b3 2/4', '1/8 2 b3 5 b6/4 7', '8/2 r']),
    b: L('E7 A5m E7 A5m E7 A5m E7 A5m', ['1/8 3 5 b7 8/2', '1/4 b3 5 8', '1/8 3 5 b7 8/2', '1/4 b3 5 8', '1/8 3 5 b7 8/2', '1/4 b3 5 8', '1/4 3 5 b7', '1/2 r']),
    accordsA: 'Am Am E7 Am Am E7 E7 Am', accordsB: 'E7 Am E7 Am E7 Am E7 Am', accordsGrille: 'Am Am Dm Dm E7 E7 Am Am',
    grille: 'A5m A5m Dm Dm E7 E7 A5m A5m', surGrille: '1/8 2 b3 4 5/4 b3|8/4 7 b6 5|1/4 3 5 8|5/4 3 1/2|1/4 3 5 b7|8/4 b7 5 3|1/8 2 b3 5 8/4 5|1/2 r', question: L('A5m A5m', ['1/8 2 b3 4 5 b6 7 8', '8/8 7 b6 5 4/4 b3']), tourne: 'Am Am E7 Am', batterie: 'calme', instrument: COR },
  { n: 15, bref: 'Un accord tendu, qui donne envie d’entendre la suite. On le trouve surtout dans le jazz.', nom: 'Arpège m7♭5', degres: '1 ♭3 ♭5 ♭7', doigts: 'Depuis Si (case 7, corde de Mi) : index case 7, majeur case 8, annulaire case 9, auriculaire case 10', usage: 'Le deuxième accord des grilles de jazz en mineur.', critere: 'La grille Si – Mi – La mineur, de mémoire.', erreur: 'Jouer Fa# à la place de Fa sur le premier accord : c’est une case trop haut.', bpm: [58, 78],
    explication: 'Un accord mineur dont la quinte baisse d’une case. Seul, il est instable ; il ne sert qu’à avancer. Il ouvre la grille Si m7♭5 – Mi7 – La mineur, le départ, la tension et le repos en mineur : on l’entend dans le jazz et dans beaucoup de chansons tristes.',
    conseils: ['Repère d’abord la ♭5 : corde suivante, une seule case plus loin que la note 1.', 'Joue la même phrase sur les trois accords, en changeant seulement les notes qui doivent changer.', 'Repose-toi vraiment sur La mineur : deux mesures presque vides.'],
    forme: [['Si m7♭5', 'B7', '1 b3 b5 b7 8'], ['Mi 7', 'E7', '1 3 5 b7 8']],
    lente: L('B7m B7m E7 E7 A5m A5m A5m A5m', ['1/4 3 b5 b7', '8/4 b7 b5 3', '1/4 3 5 b7', '8/4 b7 5 3', '1/4 3 5 b7', '8/4 b7 5 3', '1/4 3 5 b7', '8/2 1']),
    a: L('B7m E7 A5m A5m B7m E7 A5m A5m', ['1/4 3 b5 b7', '1/4 3 5 b7', '1/4 3 5 b7', '1/1', 'b7/4 b5 3 1', 'b7/4 5 3 1', '8/4 b7 5 3', '1/2 r']),
    b: L('B7m E7 A5m A5m B7m E7 A5m A5m', ['b7/8 b5 3 1 b5/2', 'b7/8 5 3 1 3/2', '8/8 5 3 5 1/2', '1/2 r', 'b7/8 b5 3 1 b5/2', 'b7/8 5 3 1 3/2', '1/4 3 5 8', '1/2 r']),
    accordsA: 'Bm7b5 E7 Am7 Am7 Bm7b5 E7 Am7 Am7', accordsB: 'Bm7b5 E7 Am7 Am7 Bm7b5 E7 Am7 Am7', accordsGrille: 'Bm7b5 E7 Am7 Am7',
    grille: 'B7m E7 A5m A5m B7m E7 A5m A5m', surGrille: '1/8 3 b5 b7 b5/4 3|1/8 3 5 b7 5/4 3|1/4 3 5 b7|8/4 5 1/2', question: L('B7m E7', ['1/4 3 b5 b7', '1/4 3 5 b7']), tourne: 'Bm7b5 E7 Am7 Am7', batterie: 'calme', instrument: PIA },
  { n: 13, bref: 'Les cinq notes que tu connais, puis les mêmes plus haut sur le manche.', nom: 'Pentatonique mineure sur 2 octaves', degres: '1 ♭3 4 5 ♭7, deux fois', doigts: 'Corde de Ré : l’index glisse de la case 5 à la 7. Corde de Sol : l’index glisse de la 7 à la 9, puis l’auriculaire de la 12 à la 14', usage: 'Longs riffs, fills et solos.', critere: 'Le changement de position ne s’entend pas.', erreur: 'Se précipiter au moment du déplacement.', bpm: [58, 78],
    explication: 'Les cinq notes que tu connais, puis les mêmes une octave plus haut. L’intérêt n’est pas d’aller vite : c’est de pouvoir poser une question dans le grave et répondre dans l’aigu. Le déplacement se fait sur la corde de Ré, avec l’index qui glisse.',
    conseils: ['Joue une phrase dans le grave, puis la même dans l’aigu.', 'Déplace la main pendant un silence : personne ne l’entend.', 'Redescends toujours vers La grave pour finir : le groupe a besoin de toi en bas.'],
    forme: [['La mineur pentatonique, 2 octaves', '', '5.4 8.4 5.3 7.3 5.2 7.2 10.2 7.1 9.1 12.1 14.1']],
    lente: '5.4.4 8.4.4 5.3.4 7.3.4 | 5.2.4 7.2.4 10.2.4 7.1.4 | 9.1.4 12.1.4 14.1.2 | r.1 | 14.1.4 12.1.4 9.1.4 7.1.4 | 10.2.4 7.2.4 5.2.4 7.3.4 | 5.3.4 8.4.4 5.4.2 | r.1',
    a: `5.4.8 8.4.8 5.3.8 7.3.8 5.2.8 7.2.8 10.2.8 7.1.8 | 9.1.8 12.1.8 14.1.4 12.1.8 9.1.8 r.4 | 5.4.8 8.4.8 5.3.8 7.3.8 5.2.8 7.2.8 10.2.8 7.1.8 | 9.1.8 12.1.8 14.1.4 12.1.8 9.1.8 r.4 | ${penta2}`,
    b: `${fois('5.4.4 7.3.8 5.3.8 8.4.4 r.4 | 7.2.4 10.2.8 7.1.8 9.1.4 r.4 |', 3)} 9.1.8 7.1.8 10.2.4 7.2.4 r.4 | 5.2.8 7.3.8 5.3.4 5.4.2`,
    accordsA: fois('Am', 8), accordsB: fois('Am', 8), accordsGrille: 'Am Am F G',
    grille: '', surGrille: `${fois('5.4.4 8.4.8 5.3.8 7.3.4 5.2.4 | 7.2.8 5.2.8 7.3.4 5.3.4 r.4 | 7.2.4 10.2.8 7.1.8 9.1.4 12.1.4 | 14.1.8 12.1.8 9.1.4 7.1.4 r.4 |', 3)} 5.4.4 8.4.8 5.3.8 7.3.4 5.2.4 | 7.2.8 5.2.8 7.3.4 5.3.4 r.4 | 7.2.4 10.2.8 7.1.8 9.1.4 12.1.4 | 5.4.1`,
    question: '5.4.4 7.3.8 5.3.8 8.4.4 r.4 | 7.2.4 10.2.8 7.1.8 9.1.4 r.4', tourne: 'Am Am F G', batterie: 'rock', instrument: ELE },
  { n: 14, bref: 'La gamme « do ré mi », du grave jusqu’à l’aigu, sur presque tout le manche.', nom: 'Gamme majeure sur 2 octaves', degres: '1 2 3 4 5 6 7, deux fois', doigts: 'La main se place cases 2 à 5, puis cases 7 à 10, puis cases 9 à 12', usage: 'Mélodies et lignes chantantes.', critere: 'Les notes restent égales, sans trou aux déplacements.', erreur: 'Garder le pouce accroché au même endroit.', bpm: [58, 78],
    explication: 'La gamme de Sol majeur, de la case 3 de la corde de Mi à la case 12 de la corde de Sol. Deux déplacements suffisent. Dans le grave, tu accompagnes ; dans l’aigu, tu peux jouer une vraie mélodie, comme un chanteur.',
    conseils: ['Choisis une seule position et improvise dedans pendant quatre mesures.', 'Regarde la case d’arrivée avant de bouger, et laisse le pouce suivre la main.', 'Chante une petite mélodie, puis cherche-la dans l’aigu.'],
    forme: [['Sol majeur, 2 octaves', '', '3.4 5.4 2.3 3.3 5.3 2.2 4.2 5.2 7.2 9.2 10.2 7.1 9.1 11.1 12.1']],
    lente: '3.4.4 5.4.4 2.3.4 3.3.4 | 5.3.4 2.2.4 4.2.4 5.2.4 | 7.2.4 9.2.4 10.2.4 7.1.4 | 9.1.4 11.1.4 12.1.2 | 12.1.4 11.1.4 9.1.4 7.1.4 | 10.2.4 9.2.4 7.2.4 5.2.4 | 4.2.4 2.2.4 5.3.4 3.3.4 | 2.3.4 5.4.4 3.4.2',
    a: `${fois('3.4.8 5.4.8 2.3.8 3.3.8 5.3.8 2.2.8 4.2.8 5.2.8 | 7.2.8 9.2.8 10.2.8 7.1.8 9.1.8 11.1.8 12.1.4 |', 2)} 12.1.8 11.1.8 9.1.4 7.1.4 r.4 | 10.2.8 9.2.8 7.2.4 5.2.4 r.4 | 4.2.8 5.2.8 2.2.4 5.3.4 2.3.4 | 3.4.2 r.2`,
    b: `${fois('3.4.8 2.3.8 5.3.4 5.2.2 | 5.2.8 9.2.8 7.1.4 12.1.2 |', 3)} 9.1.8 7.1.8 10.2.4 9.2.4 7.2.4 | 5.2.4 4.2.4 5.2.2`,
    accordsA: fois('G', 8), accordsB: fois('G', 8), accordsGrille: 'G Em C D',
    grille: '', surGrille: `${fois('3.4.4 2.3.8 5.3.8 5.2.4 4.2.4 | 2.2.4 5.2.8 4.2.8 2.2.4 2.3.4 | 10.2.4 9.2.8 10.2.8 9.1.4 7.1.4 | 7.1.4 11.1.8 9.1.8 7.1.4 9.2.4 |', 3)} 3.4.4 2.3.8 5.3.8 5.2.4 4.2.4 | 2.2.4 5.2.8 4.2.8 2.2.4 2.3.4 | 10.2.4 9.2.8 10.2.8 9.1.4 7.1.4 | 3.4.1`,
    question: '3.4.8 2.3.8 5.3.4 5.2.2 | 5.2.8 9.2.8 7.1.4 12.1.2', tourne: 'G G C D', batterie: 'pop', instrument: PIA },
  { n: 16, bref: 'La même petite phrase, jouée à plusieurs endroits du manche. Tu apprends à te déplacer sans te perdre.', nom: 'Tout le manche', degres: 'La même phrase à quatre endroits', doigts: 'Corde à vide, puis l’index se pose cases 5, 7 et 12', usage: 'Improviser n’importe où, sans chercher.', critere: 'Les quatre endroits, sans regarder l’écran.', erreur: 'Compter les cases une par une : repère plutôt où se trouve chaque La.', bpm: [68, 96],
    explication: 'Une seule gamme, La mineur pentatonique, à quatre endroits. Repère d’abord chaque La : corde de La à vide, case 5 de la corde de Mi, case 7 de la corde de Ré, case 12 de la corde de La. Autour de chacun, tes doigts retrouvent la même forme.',
    conseils: ['Passe quatre mesures à chaque endroit avant de bouger.', 'Joue toujours la même phrase : seul l’endroit change.', 'Ensuite, relie deux endroits voisins par un silence, puis par un glissé.'],
    forme: [['Autour de la case 5', '', '5.4 8.4 5.3 7.3'], ['Autour de la case 7', '', '7.2 10.2 7.1 9.1'], ['Autour de la case 12', '', '12.3 15.3 12.2 14.2']],
    lente: '0.3.4 3.3.4 0.2.4 2.2.4 | 0.2.4 3.3.4 0.3.2 | 5.4.4 8.4.4 5.3.4 7.3.4 | 5.3.4 8.4.4 5.4.2 | 7.2.4 10.2.4 7.1.4 9.1.4 | 7.1.4 10.2.4 7.2.2 | 12.3.4 15.3.4 12.2.4 14.2.4 | 12.2.4 15.3.4 12.3.2',
    a: '0.3.8 3.3.8 0.2.4 2.2.4 r.4 | 5.4.8 8.4.8 5.3.4 7.3.4 r.4 | 7.2.8 10.2.8 7.1.4 9.1.4 r.4 | 12.3.8 15.3.8 12.2.4 14.2.4 r.4 | 12.2.8 14.2.8 15.3.4 12.3.4 r.4 | 9.1.8 7.1.8 10.2.4 7.2.4 r.4 | 7.3.8 5.3.8 8.4.4 5.4.4 r.4 | 0.3.2 r.2',
    b: `${fois('8.4.4 5.3.8 7.3.8 5.2.4 7.2.4 | 7.2.8 5.2.8 7.3.4 8.4.2 | 8.4.4 5.3.8 7.3.8 5.2.4 7.2.4 | 5.2.8 7.3.8 8.4.4 5.4.2 |', 1)} 7.2.4 10.2.8 7.1.8 9.1.4 7.1.4 | 9.1.8 7.1.8 10.2.4 7.2.2 | 7.2.8 10.2.8 7.1.4 9.1.4 7.1.4 | 10.2.4 7.2.4 7.2.2`,
    accordsA: fois('Am', 8), accordsB: 'Am Am Am Am Am Am Am Am', accordsGrille: 'Am F C Am',
    grille: '', surGrille: `${fois('0.3.4 0.3.8 3.3.8 0.2.4 2.2.4 | 5.4.4 5.4.8 8.4.8 5.3.4 7.3.4 | 7.2.4 7.2.8 10.2.8 7.1.4 9.1.4 | 12.3.4 14.2.8 12.2.8 15.3.4 12.3.4 |', 3)} 0.3.4 0.3.8 3.3.8 0.2.4 2.2.4 | 5.4.4 5.4.8 8.4.8 5.3.4 7.3.4 | 7.2.4 7.2.8 10.2.8 7.1.4 9.1.4 | 12.3.1`,
    question: '0.3.8 3.3.8 0.2.4 2.2.4 r.4 | 5.4.8 8.4.8 5.3.4 7.3.4 r.4', tourne: 'Am F C Am', batterie: 'rock', instrument: ORG },
];

// ───────────── Doigts de cette page (règles communes : doigts.ts) ─────────────
const VIDE: Record<number, number> = { 4: 28, 3: 33, 2: 38, 1: 43 };
const POSITIONS: Record<number, Record<string, number>> = {
  14: { '3.4': 2, '5.4': 4, '2.3': 1, '3.3': 2, '5.3': 4, '2.2': 1, '4.2': 3, '5.2': 4, '7.2': 1, '9.2': 3, '10.2': 4, '7.1': 1, '9.1': 1, '11.1': 3, '12.1': 4 },
  13: { '5.4': 1, '8.4': 4, '5.3': 1, '7.3': 3, '5.2': 1, '10.2': 4, '7.1': 1, '9.1': 1, '12.1': 4, '14.1': 4 },
};
function doigteDe(x: Gamme): Doigte {
  // Chromatique : quatre doigts par corde ; avec des accords, la main reste sur la forme de l'accord.
  if (x.n === 6) return (c, f, m, racine) => parMesure(c, f, racine ? m : m.filter(([k]) => k === c));
  if (POSITIONS[x.n]) return (c, f, m) => POSITIONS[x.n][`${f}.${c}`] ?? (m.some(([k, v]) => k === 1 || v >= 9) || m.length < 2 ? 1 : 3);
  if (!x.cordes) return parMesure;
  const carte = new Map<string, number>();
  const notes = forme(x.forme[0][1], x.forme[0][2]);
  x.cordes.forEach((doigts, i) => notes.filter((n) => n.corde === 4 - i).map((n) => n.case).sort((a, b) => a - b).forEach((f, k) => carte.set(`${f}.${4 - i}`, doigts[k])));
  const depart = notes[0];
  const mineure = x.degres.includes('♭3');
  return (c, f, m, racine = '') => {
    if (!racine) return carte.get(`${f}.${c}`) ?? parMesure(c, f, m);
    // La même forme se déplace avec l'accord, si l'accord a la même couleur que la gamme ; sinon, un doigt par case.
    if (x.n !== 7 && /m$/.test(racine) !== mineure) return parMesure(c, f, m);
    const ici = forme(racine.replace(/m$/, ''), '1')[0];
    return carte.get(`${f - ici.case + depart.case}.${c - ici.corde + depart.corde}`) ?? parMesure(c, f, m);
  };
}
const DEGRE = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
function formes(x: Gamme): NeckShape[] {
  const doigt = doigteDe(x);
  return x.forme.map(([titre, racine, degres]) => {
    const notes = racine ? forme(racine, degres) : degres.split(' ').map((p) => {
      const [f, corde] = p.split('.').map(Number);
      const base = x.n === 14 || x.n === 6 ? 7 : 9;
      const ton = (VIDE[corde] + f - base + 120) % 12;
      return { corde, case: f, degre: DEGRE[ton] };
    });
    const tous = notes.map((n): [number, number] => [n.corde, n.case]);
    return { titre, notes: notes.map((n) => ({ ...n, ...(n.case ? { doigt: doigt(n.corde, n.case, tous) } : {}) })) };
  });
}

type Groupe = (titre: string, bpm: number, basse: string, batterie: string, mesure: string, accords: string[], instrument: number) => string;
const compte = (basse: string) => basse.split(' | ').length;
const tourner = (accords: string, n: number) => { const t = accords.split(' '); return Array.from({ length: n }, (_, i) => t[i % t.length]); };
const FR: Record<string, string> = { C: 'Do', D: 'Ré', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
const nomFrancais = (c: string) => c.replace(/^[A-G]/, (l) => FR[l]).replace('m7b5', ' m7♭5').replace('maj7', ' maj7');
/** Le nom de l'accord au-dessus de chaque mesure : dans une mesure vide, c'est le seul repère. */
const avecAccords = (basse: string, accords: string[]) => basse.split(' | ').map((m, i) => {
  if (i && accords[i] === accords[i - 1] && i % 4) return m;
  const [premier, ...reste] = m.match(/(?:\{[^}]*\}|[^\s{])+/g)!;
  const texte = `txt "${nomFrancais(accords[i])}"`;
  return [/\.\d+\{[^}]*\}$/.test(premier) ? premier.replace(/\}$/, ` ${texte}}`) : `${premier}{${texte}}`, ...reste].join(' ');
}).join(' | ');
const enFrancais = (accords: string[]) => {
  const suite: string[] = [];
  for (const c of accords) { const nom = nomFrancais(c); if (suite.at(-1) !== nom) suite.push(nom); }
  const demi = suite.length / 2;
  return (Number.isInteger(demi) && suite.slice(0, demi).join() === suite.slice(demi).join() ? suite.slice(0, demi) : suite).join(' – ');
};

export function etapeGamme(x: Gamme, paliers: (b: [number, number]) => number[], groupe: Groupe): PathStep {
  const id = `g${String(x.n).padStart(2, '0')}`;
  const v = paliers(x.bpm);
  const doigt = doigteDe(x);
  const simple = x.forme[0];
  const premiere = x.lente ?? lente(simple[1], simple[2]);
  const accords = (tex: string, voulu?: string) => (voulu ? voulu.split(' ') : grilleDe(tex)?.split(' ').map(nomAccord)) ?? tourner(x.tourne, compte(tex));
  const septieme = x.n === 7 || x.n === 8 || x.n === 9;
  // La grille : deux tours de 8 mesures, le dernier finit sur la fondamentale ; un blues fait 12 mesures.
  const racines = x.grille.split(' ');
  const motifs = x.surGrille.split('|');
  const tours = racines.length === 12 ? racines : [...racines, ...racines];
  const surGrille = x.grille ? grid(tours.join(' '), tours.map((_, i) => (i === tours.length - 1 ? '1/1' : motifs[i % motifs.length]))) : x.surGrille;
  const grille = x.accordsGrille ? tourner(x.accordsGrille, compte(surGrille)) : grilleDe(surGrille)!.split(' ').map((r) => (septieme ? avecSeptieme(nomAccord(r)) : nomAccord(r)));
  if (!x.grille) grille[grille.length - 1] = x.tourne.split(' ')[0];
  const exo = (k: number, nom: string, description: string, basse: string, chords: string[]) => ({
    id: `${id}-${k}`, nom, description, paliers: v, ...(k === 3 ? { libre: true, critere: 'Tu réponds sans perdre le groupe, avec au moins un silence, et tu finis sur la note de départ.' } : {}), alphaTex: groupe(x.nom, v[0], k === 3 || k === 5 ? avecAccords(avecDoigts(basse, doigt), chords) : avecDoigts(basse, doigt), x.batterie, '', chords, x.instrument[0]),
  });
  const vide = (n: number) => Array(n).fill('r.1').join(' | ');
  const impro = `${x.question} | ${vide(2)} | ${x.question} | ${vide(10)}`;
  return {
    id, nom: x.nom, erreur: x.erreur, critere: x.critere, bref: x.bref, explication: x.explication, conseils: x.conseils, formes: formes(x),
    infos: [{ label: 'Degrés', texte: x.degres }, { label: 'Doigts', texte: x.doigts }, { label: 'Pour jouer', texte: x.usage }],
    ...(x.morceau ? { morceau: x.morceau } : {}),
    exercices: [
      exo(4, 'La gamme, lentement', 'Monte, puis redescends : d’abord une note par temps, puis deux. Écoute une fois, puis joue avec. La couleur de la note te dit quel doigt poser.', premiere, accords(premiere, x.n === 6 ? fois('G', 8) : x.n === 13 || x.n === 16 ? fois('Am', 8) : x.n === 14 ? fois('G', 8) : x.n === 10 ? 'Dm7 Dm7 G7 G7 Cmaj7 Cmaj7 Cmaj7 Cmaj7' : x.n === 15 ? 'Bm7b5 Bm7b5 E7 E7 Am7 Am7 Am7 Am7' : x.n === 8 ? 'A7 A7 D7 D7 E7 E7 A7 A7' : undefined)),
      exo(1, 'Première phrase', 'Huit mesures : une idée, puis sa réponse. Écoute-la une fois avant de jouer.', x.a, accords(x.a, x.accordsA)),
      exo(2, 'Deuxième phrase', 'La même gamme en motif répété, comme dans une chanson. Les deux dernières mesures concluent.', x.b, accords(x.b, x.accordsB)),
      exo(5, 'Dans un morceau', `${compte(surGrille)} mesures avec batterie et ${x.instrument[1]}. Accords : ${enFrancais(racines.length === 12 ? grille : grille.slice(0, x.grille ? 8 : 4))}. Ta ligne les suit.`, surGrille, grille),
      exo(3, 'À toi d’inventer', 'Seize mesures avec le groupe. Joue les deux mesures écrites, réponds pendant deux mesures, une deuxième fois, puis les huit dernières sont à toi.', impro, tourner(x.tourne, 16)),
    ],
    valide: [`${id}-1`, `${id}-2`],
  };
}
