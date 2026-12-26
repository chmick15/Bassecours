/**
 * Technique : pour chaque exercice (notes dans technique.ts), le geste montré étape par étape, une ligne pour l'utiliser
 * en musique, et la même chose sans aide. Les textes se passent du vocabulaire savant.
 */
import type { Drawing, PathStep, Nuance, Son } from '../src/features/pedagogy/courseModel.ts';
import { alphaTex, grid, grilleDe, nomAccord } from './bassNotation.ts';
import { avecDoigts, parMesure } from './doigts.ts';
import type { ExoTechnique } from './technique.ts';

type Groupe = (titre: string, bpm: number, basse: string, batterie: string, mesure: string, accords?: string[], instrument?: number) => string;
type Doigt = (corde: number, frette: number, mesure: [number, number][]) => number;
type Etape = [titre: string, texte: string, dessin: Drawing];
interface Guide {
  bref: string;
  etapes: Etape[];
  /** Texte de la dernière étape, celle qui enchaîne. */
  suite: string;
  erreur?: string; remede?: string; critere?: string;
  /** Main droite : ordre des doigts. Main gauche : quel doigt pour quelle case. */
  main: { droite: 'alterne' | 'rateau' | string[] } | { gauche: Doigt | number[] };
  /** Ligne avec le groupe, puis la même idée sans aide ; huit mesures chacune, jouées deux fois. */
  musique: Ligne; seul: Ligne;
  batterie?: string; morceau?: number;
}
interface Ligne { basse: string; accords: string[] }

export const D = (corde: number, pouce: 'micro' | number, montre: 'pouce' | 'index' | 'majeur' | 'silence'): Drawing => ({ type: 'droite', corde, pouce, montre });
const Z = (montre: 0 | 1 | 2): Drawing => ({ type: 'zone', montre });
/** « 5.3/1 7.3/3 » : case.corde/doigt ; `montre` : les notes de l'étape. */
export const M = (notes: string, montre: number[], lien?: 'arc' | 'glisse' | 'deplace'): Drawing => ({ type: 'manche', montre, ...(lien ? { lien } : {}), notes: notes.split(' ').map((n) => { const [f, c, d] = n.split(/[./]/).map(Number); return { corde: c, case: f, doigt: d }; }) });
/** Précise ce que « Écouter » fait entendre. */
export const avecSon = (dessin: Drawing, son: Son): Drawing => ({ ...dessin, son });
const L = (racines: string, motifs: string | string[], accords?: string): Ligne => {
  const basse = grid(racines, motifs);
  return { basse, accords: accords ? accords.split(' ') : grilleDe(basse)!.split(' ').map(nomAccord) };
};
/** Ligne écrite en cases ; elle se répète jusqu'à huit mesures. */
const brut = (basse: string, accords: string): Ligne => {
  const m = basse.split(' | '); const a = accords.split(' ');
  return { basse: Array.from({ length: 8 }, (_, i) => m[i % m.length]).join(' | '), accords: Array.from({ length: 8 }, (_, i) => a[i % a.length]) };
};
/** Huit croches, une seule forte. */
const accent = (note: string, k: number) => Array.from({ length: 8 }, (_, i) => `${note}.8{dy ${i === k ? 'f' : 'p'}}`).join(' ');
const caseMoins = (n: number): Doigt => (_, f) => Math.max(1, Math.min(4, f - n));
const octave: Doigt = (_, f, m) => (f === Math.min(...m.map(([, x]) => x)) ? 1 : 4);
const VIDES = 'Em A D G Em A D G';

export const GUIDES: Record<string, Guide> = {
  // ───────────── Les deux mains se posent ─────────────
  t01: {
    bref: 'Tu joues avec deux doigts, l’un après l’autre, comme deux jambes qui marchent : index, majeur, index, majeur. Tu iras plus vite, et tu te fatigueras moins.',
    etapes: [
      ['Pose ton pouce', 'Pose le pouce de la main droite sur le micro, sans appuyer. Il sert de point d’appui.', D(4, 'micro', 'pouce')],
      ['L’index joue', 'Pousse la corde de Mi avec le bout de l’index, d’un petit geste. Il finit sa course contre le pouce. Ne tire pas la corde vers le haut : elle claquerait.', D(4, 'micro', 'index')],
      ['Le majeur prend le relais', 'Même geste avec le majeur, pendant que l’index revient en place. Cherche deux sons pareils.', D(4, 'micro', 'majeur')],
    ],
    suite: 'Joue trois notes, puis repose un doigt sur la corde pour la faire taire. Tu continues à alterner : la mesure suivante commence donc avec l’autre doigt.',
    erreur: 'Recommencer chaque mesure avec l’index.', remede: 'Dis le nom du doigt à voix haute juste avant de repartir.', critere: 'Les yeux fermés, on n’entend pas quel doigt joue.',
    main: { droite: 'alterne' }, musique: L('E E A A D0 D0 G0 G0', '1/4 1 1 r', 'Em Em A A D D G G'), seul: L('E A D0 G0 G0 D0 A E', '1/4 1 1 r', 'Em A D G G D A Em'), morceau: 1,
  },
  t02: {
    bref: 'Ton pouce ne reste pas au même endroit : il suit la corde que tu joues. En se posant sur les grosses cordes, il les empêche de sonner toutes seules.',
    etapes: [
      ['Corde de Mi : pouce sur le micro', 'Pour la plus grosse corde, le pouce reste sur le micro.', D(4, 'micro', 'pouce')],
      ['Cordes de La et de Ré : pouce sur Mi', 'Pose le pouce sur la corde de Mi, sans appuyer. Elle ne peut plus sonner.', D(3, 4, 'pouce')],
      ['Corde de Sol : pouce sur La', 'Le pouce se pose sur la corde de La et touche aussi celle de Mi. Les deux grosses cordes se taisent.', D(1, 3, 'pouce')],
    ],
    suite: 'Deux notes, puis une longue. Pendant la note longue, prépare la place suivante du pouce.',
    main: { droite: 'alterne' }, musique: L('E A D0 G0 E A D0 G0', '1/4 1 1 r', VIDES), seul: L('E D0 A G0 E D0 A G0', '1/4 1 1/2', 'Em D A G Em D A G'), morceau: 1,
  },
  t03: {
    bref: 'Tu passes d’une corde à une autre en sautant celle du milieu. Ta main reste presque immobile : seuls les doigts s’ouvrent un peu.',
    etapes: [
      ['D’abord la corde de Mi', 'Joue Mi avec l’index. Le pouce est sur le micro.', D(4, 'micro', 'index')],
      ['Puis la corde de Ré', 'Le majeur passe au-dessus de La sans la toucher. Le pouce vient se poser sur Mi, qui se tait.', D(2, 4, 'majeur')],
      ['Le plus grand saut : de Mi à Sol', 'Même idée avec deux cordes à sauter. Va lentement : c’est la précision qui compte.', D(1, 3, 'majeur')],
    ],
    suite: 'Grave, aigu, grave, aigu. Garde le geste petit, même quand le saut est grand.',
    main: { droite: 'alterne' }, musique: L('E A E A E A E A', '1/4 b7 1 b7', 'Em7 Am7 Em7 Am7 Em7 Am7 Em7 Am7'), seul: L('A E A E A E A E', '1/4 1 b7 1', 'Am7 Em7 Am7 Em7 Am7 Em7 Am7 Em7'),
  },
  t04: {
    bref: 'Appuyer sur une corde demande moins de force que tu ne crois. Ici, tu apprends à appuyer juste assez, puis à relâcher.',
    etapes: [
      ['Pose l’index juste avant la barre', 'Mets l’index case 5, tout près de la barre de métal, du côté du corps de la basse. C’est là qu’il faut le moins de force.', M('5.3/1 6.3/2 7.3/3 8.3/4', [0])],
      ['Cherche la force minimale', 'Joue, puis appuie de moins en moins, jusqu’à ce que la note grésille. Ajoute un tout petit peu : c’est assez.', M('5.3/1 6.3/2 7.3/3 8.3/4', [0])],
      ['Même chose avec les autres doigts', 'Un doigt par case : majeur case 6, annulaire case 7, auriculaire case 8. Le petit doigt a le droit d’être plus lent.', M('5.3/1 6.3/2 7.3/3 8.3/4', [1, 2, 3])],
    ],
    suite: 'Appuie pendant deux temps, relâche pendant deux temps sans quitter la corde. Profite du silence pour détendre toute la main.',
    erreur: 'Serrer le manche entre le pouce et les doigts.', remede: 'Décolle le pouce une seconde : si la note sonne encore, tu serrais trop.',
    main: { gauche: caseMoins(4) }, musique: L('G A5 C D G A5 C D', '1/2 r'), seul: L('C D A5 G C D A5 G', '1/2 r'), morceau: 2,
  },
  t05: {
    bref: 'La fin de ta séance : tu joues très doucement et tu relâches tout. Il n’y a rien à réussir ici.',
    etapes: [
      ['Pose-toi', 'Pouce sur le micro, épaules basses. Souffle lentement.', D(4, 'micro', 'pouce')],
      ['Effleure la corde', 'Joue Mi avec l’index, le plus doucement possible, et écoute-la s’éteindre.', avecSon(D(4, 'micro', 'index'), 'doux')],
    ],
    suite: 'Une seule note par mesure. Inspire sur une note, souffle sur la suivante.',
    critere: 'Tes mains et tes épaules sont relâchées.',
    main: { droite: 'alterne' }, musique: L('E A D0 A E A D0 A', '1/1', 'Em A D A Em A D A'), seul: L('A D0 A E A D0 A E', '1/1', 'A D A Em A D A Em'), batterie: 'calme',
  },
  // ───────────── Se déplacer sans forcer ─────────────
  t06: {
    bref: 'Près de la tête de la basse, les cases sont larges. Au lieu d’écarter les doigts, tu en utilises trois : l’auriculaire fait le travail de l’annulaire.',
    etapes: [
      ['Index case 1', 'Pose l’index case 1. Garde le poignet presque droit.', M('1.4/1 2.4/2 3.4/4', [0])],
      ['Majeur case 2', 'Le majeur tombe juste à côté.', M('1.4/1 2.4/2 3.4/4', [1])],
      ['Auriculaire case 3', 'C’est l’auriculaire, et non l’annulaire, qui joue la case 3. L’annulaire l’aide en se posant derrière lui.', M('1.4/1 2.4/2 3.4/4', [2])],
    ],
    suite: 'Trois notes, puis un silence pour relâcher. Si ça tire, joue la même chose à partir de la case 5.',
    main: { gauche: (_, f) => (f >= 3 ? 4 : f) }, musique: L('F F G G C C F F', ['1/4 1 2 r', '1/4 2 1 r', '1/4 1 -b7 r', '1/4 -b7 1 r', '1/4 1 -b7 r', '1/4 -b7 1 r', '1/4 1 2 r', '1/2 r']), seul: L('C C G G F F C C', ['1/4 1 -b7 r', '1/4 -b7 1 r', '1/4 1 -b7 r', '1/4 -b7 1 r', '1/4 1 2 r', '1/4 2 1 r', '1/4 1 -b7 r', '1/2 r']),
  },
  t07: {
    bref: 'Tes doigts apprennent à bouger l’un sans l’autre. Tu ne les joues plus dans l’ordre : index, annulaire, majeur, auriculaire.',
    etapes: [
      ['Index, puis annulaire', 'Case 5, puis case 7. Le majeur ne bouge pas, il attend près de la corde.', M('5.3/1 6.3/2 7.3/3 8.3/4', [0, 2])],
      ['Majeur, puis auriculaire', 'Case 6, puis case 8. C’est le plus difficile : va lentement.', M('5.3/1 6.3/2 7.3/3 8.3/4', [1, 3])],
      ['Garde les autres doigts près des cordes', 'Un doigt qui ne joue pas reste à un centimètre de la corde. S’il s’envole, il arrivera en retard.', M('5.3/1 6.3/2 7.3/3 8.3/4', [0, 1, 2, 3])],
    ],
    suite: 'Cases 5, 7, 6, 8. Puis le chemin inverse : 8, 6, 7, 5.',
    main: { gauche: caseMoins(4) }, musique: L('A5m A5m Dm Dm A5m A5m E7m A5m', ['1/4 b3 2 4', '1/4 2 b3 1']), seul: L('Dm Dm A5m A5m Dm Dm A5m A5m', ['1/4 b3 2 4', '1/4 2 b3 1']),
  },
  t08: {
    bref: 'Pour changer d’endroit sur le manche, on déplace toute la main d’un bloc, pendant un silence. Personne ne l’entend.',
    etapes: [
      ['Joue à la case 3', 'Index sur Sol, case 3. L’annulaire joue la corde suivante, deux cases plus loin.', M('3.4/1 5.3/3', [0, 1])],
      ['Relâche', 'Pendant le silence, cesse d’appuyer, mais garde les doigts sur les cordes. Regarde déjà la case d’arrivée.', M('3.4/1 5.4/1', [1])],
      ['Glisse toute la main', 'La main entière avance de deux cases, et le pouce suit derrière le manche. Tes doigts gardent la même forme.', M('5.4/1 7.3/3', [0, 1])],
    ],
    suite: 'Trois notes, puis un silence pour voyager. La forme de la main ne change jamais.',
    main: { gauche: parMesure }, musique: L('G A5 C8 A5 G A5 C8 G', '1/4 5 1 r'), seul: L('C8 B7m A5m G C8 B7m A5m G', '1/4 1 5 r'), morceau: 4,
  },
  t09: {
    bref: 'Deux notes à la même case, sur deux cordes voisines : un seul doigt suffit. Il ne saute pas, il roule.',
    etapes: [
      ['Appuie avec le bout du doigt', 'Index case 3, corde de Mi. C’est le bout du doigt qui appuie.', M('3.4/1 3.3/1', [0])],
      ['Fais rouler le doigt', 'Bascule le doigt à plat vers la corde de La. Le bout se relève et la première note s’arrête.', M('3.4/1 3.3/1', [1])],
      ['Reviens en roulant', 'Fais le chemin inverse, sans jamais lever le doigt.', M('3.4/1 3.3/1', [0])],
    ],
    suite: 'Bout du doigt, à plat, bout du doigt, à plat. On ne doit jamais entendre les deux notes ensemble.',
    main: { gauche: () => 1 }, musique: L('A5m A5m Dm Dm A5m A5m Dm A5m', '1/4 4 1 r'), seul: L('Dm Dm A5m A5m Dm Dm A5m A5m', '1/4 1 4 1'),
  },
  t10: {
    bref: 'La longueur d’une note se décide avec la main gauche : tant que tu appuies, elle sonne ; dès que tu relâches, elle s’arrête.',
    etapes: [
      ['Une note longue', 'Index case 3. Garde la pression jusqu’à la note suivante : il ne doit pas y avoir de trou.', M('3.4/1', [0])],
      ['Une note courte', 'Joue, puis relâche tout de suite la pression, sans quitter la corde. Le son s’arrête net.', M('3.4/1', [0])],
    ],
    suite: 'Une mesure de notes longues, une mesure de notes courtes. Ton pied, lui, ne change rien.',
    main: { gauche: () => 1 }, musique: L('A5m A5m C C G G D D', ['1/4 1 1 1', '1/8 r 1 r 1 r 1 r']), seul: L('G G D D A5m A5m C C', ['1/8 r 1 r 1 r 1 r', '1/4 1 1 1']), morceau: 7,
  },
  // ───────────── Son et propreté ─────────────
  t11: {
    bref: 'Pour descendre vers les grosses cordes, un seul doigt suffit : il traverse les cordes d’un geste, comme un râteau.',
    etapes: [
      ['Commence sur la corde de Ré', 'L’index joue la corde de Ré et finit sa course contre celle de La.', D(2, 4, 'index')],
      ['Il est déjà en place', 'Ne relève pas le doigt : il touche déjà la corde de La. Attends le temps suivant, puis pousse.', D(3, 4, 'index')],
      ['Encore une fois vers Mi', 'Même geste jusqu’à la plus grosse corde. Un seul doigt a joué trois notes.', D(4, 'micro', 'index')],
    ],
    suite: 'Trois notes avec l’index. À la mesure suivante, trois notes avec le majeur.',
    erreur: 'Jouer la troisième note trop tôt.', critere: 'Les trois notes sont égales, et une seule sonne à la fois.',
    main: { droite: 'rateau' }, musique: L('C G A5m D C G A5m D', '8/4 5 1/2'), seul: L('D A5m G C D A5m G C', '8/4 5 1/2'),
  },
  t12: {
    bref: 'Pour monter, tu alternes les deux doigts. Pour redescendre, un seul doigt traverse les cordes. Tu choisis toujours le chemin le plus court.',
    etapes: [
      ['Monte en alternant', 'Index, majeur, index : un doigt différent pour chaque corde.', D(3, 4, 'majeur')],
      ['Arrivé en haut, garde un doigt', 'La note du haut est jouée une deuxième fois, avec le majeur.', D(2, 4, 'majeur')],
      ['Redescends d’un seul geste', 'Le même majeur continue vers les grosses cordes, sans se relever.', D(4, 'micro', 'majeur')],
    ],
    suite: 'Trois notes qui montent, trois notes qui descendent, puis un silence pour te replacer.',
    erreur: 'Faire le râteau en montant.', remede: 'Un doigt ne traverse les cordes que vers les plus grosses.',
    main: { droite: ['index', 'majeur', 'index', 'majeur', 'majeur', 'majeur'] }, musique: L('A5m C G D A5m C G D', '1/8 5 8 8 5 1 r/4'), seul: L('D G C A5m D G C A5m', '1/8 5 8 8 5 1 r/4'),
  },
  t13: {
    bref: 'Tous les doigts se posent d’abord. Ensuite, tu en enlèves un à la fois : la note suivante est déjà prête en dessous.',
    etapes: [
      ['Pose les quatre doigts', 'Cases 9 à 12 : les cases y sont serrées, c’est confortable. Seul l’auriculaire appuie vraiment.', M('9.3/1 10.3/2 11.3/3 12.3/4', [3])],
      ['Enlève l’auriculaire', 'L’annulaire était déjà posé, case 11 : sa note sonne aussitôt.', M('9.3/1 10.3/2 11.3/3 12.3/4', [2])],
      ['Enlève l’annulaire', 'Le majeur prend la suite, case 10. Repose ensuite tous les doigts pendant le silence.', M('9.3/1 10.3/2 11.3/3 12.3/4', [1])],
    ],
    suite: 'Trois notes qui descendent sans trou, puis un silence pour tout reposer. Deux minutes suffisent.',
    critere: 'Les notes s’enchaînent sans trou, et rien ne fait mal.',
    main: { gauche: caseMoins(8) }, musique: brut('12.3.4 10.3.4 9.3.4 r.4 | 12.2.4 11.2.4 9.2.4 r.4 | 12.3.4 10.3.4 9.3.4 r.4 | 12.2.4 10.2.4 9.2.4 r.4', 'D Bm D G'), seul: brut('12.2.4 10.2.4 9.2.4 r.4 | 12.3.4 10.3.4 9.3.4 r.4 | 12.2.4 11.2.4 9.2.4 r.4 | 12.3.4 10.3.4 9.3.4 r.4', 'G D Bm D'),
  },
  t14: {
    bref: 'La même note change de son selon l’endroit où tu joues : ronde près du manche, claire et sèche près du chevalet.',
    etapes: [
      ['Près du manche', 'Avance toute la main droite vers le manche. Le son est rond et doux.', Z(0)],
      ['Au milieu', 'C’est ta place habituelle : un son équilibré.', Z(1)],
      ['Près du chevalet', 'Recule vers le chevalet. La corde est plus dure, le son plus sec. N’appuie pas plus fort.', Z(2)],
    ],
    suite: 'Joue la même ligne trois fois, une fois à chaque endroit.',
    critere: 'Tu entends trois sons différents, à la même vitesse.',
    main: { droite: 'alterne' }, musique: L('A5m F C G A5m F C G', '1/4 1 5 1'), seul: L('Dm A5m F G Dm A5m F G', '1/4 5 1 1'),
  },
  t15: {
    bref: 'Le silence change de place à chaque mesure. Pour bien couper le son, les deux mains travaillent ensemble.',
    etapes: [
      ['Joue', 'L’index joue normalement. La main gauche appuie case 5.', D(4, 'micro', 'index')],
      ['Coupe avec la main droite', 'Pour le silence, repose les deux doigts sur la corde.', D(4, 'micro', 'silence')],
      ['Coupe aussi avec la main gauche', 'Au même moment, relâche la pression sans quitter la corde. Le silence est vraiment muet.', avecSon(M('5.4/1', [0]), 'court')],
    ],
    suite: 'Le silence est sur le temps 4, puis il avance : temps 3, temps 2, temps 1. Dis son numéro à voix haute.',
    main: { droite: 'alterne' }, musique: L('A5m C G D A5m C G D', ['1/4 1 5 r', '1/4 5 r 1', '1/4 r 5 1', 'r/4 1 5 1']), seul: L('G D A5m C G D A5m C', ['1/4 1 5 r', '1/4 5 r 1', '1/4 r 5 1', 'r/4 1 5 1']), morceau: 7,
  },
  // ───────────── Accents et positions ─────────────
  t16: {
    bref: 'Une note forte au milieu de notes douces : on l’appelle un accent. C’est lui qui donne du relief à une ligne.',
    etapes: [
      ['Joue très doucement', 'Commence par les notes douces, avec un tout petit geste. Plus elles sont douces, plus l’accent s’entendra.', avecSon(D(3, 4, 'majeur'), 'doux')],
      ['Puis une note forte', 'Pour l’accent, le doigt part d’un peu plus loin et pousse plus vite. Le bras ne bouge pas.', avecSon(D(3, 4, 'index'), 'fort')],
    ],
    suite: 'Huit notes par mesure, une seule forte. Elle change de place à chaque mesure : écoute-la avancer.',
    erreur: 'Jouer toutes les notes fort.', critere: 'On entend bien l’accent, et la vitesse ne change pas.',
    main: { droite: 'alterne' }, musique: brut([accent('5.4', 0), accent('3.3', 4), accent('3.4', 0), accent('5.3', 4)].join(' | '), 'Am C G D'), seul: brut([accent('3.4', 2), accent('5.3', 6), accent('5.4', 2), accent('3.3', 6)].join(' | '), 'G D Am C'), batterie: 'calme',
  },
  t17: {
    bref: 'Le doigt qui commence dépend de l’accord. Accord majeur, clair : commence avec le majeur. Accord mineur, sombre : commence avec l’index.',
    etapes: [
      ['Accord majeur : commence avec le majeur', 'Sol majeur : majeur case 3, index case 2, auriculaire case 5. La main ne bouge pas.', M('3.4/2 2.3/1 5.3/4', [0, 1, 2])],
      ['Accord mineur : commence avec l’index', 'Sol mineur : index case 3, auriculaire case 6, annulaire case 5 de la corde de La.', M('3.4/1 6.4/4 5.3/3', [0, 1, 2])],
      ['Change pendant le silence', 'Dis « majeur » ou « mineur » à voix haute : ta main prépare le bon doigt.', M('3.4/2 2.3/1 5.3/4', [0])],
    ],
    suite: 'Trois notes, puis un silence pour changer de doigt.',
    erreur: 'Commencer toujours avec le même doigt.', critere: 'Tu n’étires jamais la main, et chaque accord sonne juste.',
    main: { gauche: parMesure }, musique: L('A5m C D G A5m C D G', '1/4 3 5 3'), seul: L('G C A5m D G C A5m D', '1/8 1 3 3 5/4 r'), morceau: 11,
  },
  t18: {
    bref: 'Toute une gamme sur une seule corde. Tu ne peux pas y arriver en étirant les doigts : ta main doit voyager.',
    etapes: [
      ['Première place', 'Corde de Sol à vide, puis index case 2 et auriculaire case 4.', M('2.1/1 4.1/4', [0, 1])],
      ['Déplace la main', 'L’index saute case 5, l’annulaire joue case 7. Le pouce a suivi.', M('5.1/1 7.1/3', [0, 1])],
      ['Dernière place', 'Index case 9, annulaire case 11, auriculaire case 12. Regarde la case d’arrivée avant de bouger.', M('9.1/1 11.1/3 12.1/4', [0, 1, 2])],
    ],
    suite: 'Monte jusqu’à la case 12, puis redescends par le même chemin.',
    main: { gauche: (_, f) => ({ 2: 1, 4: 4, 5: 1, 7: 3, 9: 1, 11: 3, 12: 4 })[f]! }, musique: brut('0.1.4 4.1.4 7.1.4 4.1.4 | 5.1.4 4.1.4 2.1.4 0.1.4 | 7.1.4 9.1.4 11.1.4 7.1.4 | 12.1.2 7.1.2', 'G C D G'), seul: brut('7.1.4 5.1.4 4.1.4 2.1.4 | 5.1.4 9.1.4 7.1.4 5.1.4 | 4.1.4 5.1.4 7.1.4 4.1.4 | 12.1.4 11.1.4 9.1.4 7.1.4', 'D C G G'),
  },
  t19: {
    bref: 'Trois notes égales par temps, avec seulement deux doigts : celui qui commence change donc à chaque temps. C’est normal.',
    etapes: [
      ['Le premier temps commence avec l’index', 'Index, majeur, index. Dis « tri-o-let ».', D(4, 'micro', 'index')],
      ['Le suivant commence avec le majeur', 'Majeur, index, majeur. Ne remets pas l’index exprès : laisse les doigts alterner.', D(4, 'micro', 'majeur')],
    ],
    suite: 'Suis les doigts des yeux : ils alternent sans jamais s’arrêter, même quand le temps change.',
    critere: 'Les trois notes sont égales, quel que soit le doigt qui commence.',
    main: { droite: 'alterne' }, musique: L('A5m A5m Dm Dm A5m A5m E7m A5m', ['1/8t 1 1 5/4 1/8t 1 1 5/4', '1/8t 1 1 5 5 5 8/2']), seul: L('C C G G A5m A5m G G', ['1/8t 1 1 5/4 1/8t 1 1 5/4', '1/8t 1 1 5 5 5 8/2']), morceau: 13,
  },
  t20: {
    bref: 'Une note grave tenue, puis la même en plus aigu, très courte. C’est le geste du disco et du funk.',
    etapes: [
      ['La note grave', 'Index case 3, corde de Mi. Laisse-la sonner un temps entier.', M('3.4/1 5.2/4', [0])],
      ['La note aiguë', 'Auriculaire, deux cordes et deux cases plus loin. Relâche-le aussitôt : la note est courte.', avecSon(M('3.4/1 5.2/4', [1]), 'court')],
      ['Fais taire la corde du milieu', 'Pose l’index un peu à plat : il touche la corde de La sans appuyer, et elle ne sonne pas.', M('3.4/1 5.2/4', [0, 1])],
    ],
    suite: 'Long, court, long, court. L’écart entre tes deux doigts reste toujours le même.',
    critere: 'La note aiguë est nette et s’arrête franchement.',
    main: { gauche: octave }, musique: L('A5m C G D A5m C G D', '1/8 1 8 r 1 1 8 r'), seul: L('D G C A5m D G C A5m', '1/4 8/8 r 1/4 8/8 r'), batterie: 'disco', morceau: 18,
  },
  // ───────────── Notes liées et étouffées ─────────────
  t21: {
    bref: 'Tu attaques une seule fois et tu obtiens deux notes. La deuxième vient d’un doigt de la main gauche qui tombe sur la corde.',
    etapes: [
      ['Joue avec l’index', 'Index case 5. Joue la note, et garde le doigt appuyé.', M('5.2/1 7.2/3', [0])],
      ['Fais tomber l’annulaire', 'Sans rejouer avec la main droite, laisse tomber l’annulaire case 7, vite, tout près de la barre. La note change toute seule.', M('5.2/1 7.2/3', [0, 1], 'arc')],
      ['Essaie chaque doigt', 'Majeur case 6, annulaire case 7, auriculaire case 8. Le dernier sera le plus faible : c’est normal.', M('5.2/1 6.2/2 7.2/3 8.2/4', [0, 3], 'arc')],
    ],
    suite: 'Une attaque, deux notes. L’arc au-dessus des notes te dit de ne pas rejouer la deuxième.',
    main: { gauche: parMesure }, musique: L('A5m A5m Dm Dm A5m A5m E7m A5m', '4h/8 5 1/4 4h/8 5 r/4'), seul: L('Dm Dm A5m A5m E7m E7m A5m A5m', '1/4 4h/8 5 b7h 8 1/4'), morceau: 15,
  },
  t22: {
    bref: 'Le contraire du doigt qui tombe : ici, un doigt quitte la corde en l’accrochant un peu, et la note d’en dessous sonne.',
    etapes: [
      ['Pose les deux doigts', 'Index case 5 et annulaire case 7, en même temps. Joue : on entend la case 7.', M('5.2/1 7.2/3', [1, 0])],
      ['Décroche l’annulaire', 'Tire-le un peu vers le sol en le retirant, comme pour gratter la corde. La case 5 sonne sans la main droite.', M('5.2/1 7.2/3', [1, 0], 'arc')],
      ['Garde l’index bien appuyé', 'S’il bouge, la deuxième note s’éteint.', M('5.2/1 7.2/3', [0])],
    ],
    suite: 'Une attaque, deux notes qui descendent.',
    main: { gauche: parMesure }, musique: L('A5m A5m Dm Dm A5m A5m E7m A5m', '5h/8 4 1/4 5h/8 4 1/4'), seul: L('Dm Dm A5m A5m E7m E7m A5m A5m', '8h/8 b7 5/4 5h/8 4 1/4'), morceau: 15,
  },
  t23: {
    bref: 'La note liée doit tomber pile sur le temps. Le piège est de la jouer trop tôt, parce que le doigt est pressé.',
    etapes: [
      ['Prépare la première note', 'Index case 5. Elle arrive entre deux temps, sur le « et ».', M('5.3/1 7.3/3', [0])],
      ['Tombe sur le temps', 'L’annulaire tombe case 7 exactement quand ton pied tape.', M('5.3/1 7.3/3', [0, 1], 'arc')],
    ],
    suite: 'Joue d’abord toutes les notes avec la main droite. Quand le rythme est bon, ajoute les liaisons sans rien changer.',
    erreur: 'Jouer la note liée en avance.', critere: 'Avec ou sans liaison, le rythme est le même.',
    main: { gauche: parMesure }, musique: L('A5m A5m Dm Dm A5m A5m E7m A5m', '1/8 4h 5/4 r/8 b7h 8/4'), seul: L('Dm Dm A5m A5m E7m E7m A5m A5m', '1/4 r/8 4h 5/4 1'), morceau: 15,
  },
  t24: {
    bref: 'Le doigt glisse d’une case à l’autre sans quitter la corde. Il emmène toute la main : c’est la façon la plus douce de changer de place.',
    etapes: [
      ['Joue la note de départ', 'Index case 3, corde de Mi. Tiens-la un temps entier.', M('3.4/1 5.4/1 7.3/3', [0])],
      ['Glisse sans relâcher', 'Garde le doigt appuyé et avance jusqu’à la case 5. Ne rejoue pas : le son glisse avec toi.', M('3.4/1 5.4/1 7.3/3', [0, 1], 'glisse')],
      ['La suite est sous tes doigts', 'Ta main est arrivée avec l’index : l’annulaire tombe tout seul case 7, corde de La.', M('3.4/1 5.4/1 7.3/3', [2])],
    ],
    suite: 'Une note, un glissé, une note, un silence. Regarde la case d’arrivée, pas ton doigt.',
    main: { gauche: [1, 1, 3, 1] }, musique: brut('3.4{sl}.4 5.4.4 7.3.4 5.4.4 | 5.4{sl}.4 3.4.4 5.3.4 3.4.4 | 3.3{sl}.4 5.3.4 7.2.4 5.3.4 | 5.3{sl}.4 3.3.4 5.2.4 3.3.4', 'Am G D C'), seul: brut('3.3{sl}.4 5.3.4 7.2.4 r.4 | 5.3{sl}.4 3.3.4 5.2.4 r.4 | 3.4{sl}.4 5.4.4 7.3.4 r.4 | 5.4{sl}.4 3.4.4 5.3.4 r.4', 'D C Am G'), morceau: 15,
  },
  t25: {
    bref: 'Un petit « toc » sans vraie note, entre deux notes : on l’appelle une note fantôme. On la sent plus qu’on ne l’entend.',
    etapes: [
      ['Joue une vraie note', 'Index case 5, appuyé normalement.', M('5.4/1', [0])],
      ['Étouffe la corde', 'Relâche la pression et laisse au moins deux doigts posés sur la corde, sans appuyer.', avecSon(M('5.4/1 6.4/2 7.4/3', [0, 1, 2]), 'toc')],
      ['Joue la corde étouffée', 'La main droite joue comme d’habitude, mais plus doucement. Tu entends « toc » : c’est ça.', avecSon(D(4, 'micro', 'majeur'), 'toc')],
    ],
    suite: 'Note, toc, note, toc. Sur la tablature, le toc est écrit avec une croix.',
    erreur: 'Entendre un petit son aigu à la place du toc.', remede: 'Pose un doigt de plus sur la corde.', critere: 'On n’entend aucune note dans le toc.',
    main: { gauche: parMesure }, musique: L('A5m A5m C C G G D D', '1/4 x 5 x'), seul: L('G G D D A5m A5m C C', '1/8 x 1/4 x/8 1 5/4'), batterie: 'funk', morceau: 14,
  },
  // ───────────── Endurance et phrases ─────────────
  t26: {
    bref: 'Des petits « tocs » entre les vraies notes, comme un moteur discret. La main droite ne s’arrête jamais, la main gauche décide de ce qu’on entend.',
    etapes: [
      ['L’index joue les vraies notes', 'Une vraie note sur chaque temps, avec l’index.', D(4, 'micro', 'index')],
      ['Le majeur joue les tocs', 'Entre les temps, la main gauche relâche et le majeur joue la corde étouffée, deux fois plus doucement.', avecSon(D(4, 'micro', 'majeur'), 'toc')],
    ],
    suite: 'Joue d’abord sans les tocs. Ajoute-les ensuite : la mélodie ne doit pas changer.',
    main: { droite: 'alterne' }, musique: L('A5m C G D A5m C G D', '1/8 x 1 x 8 x 5/4'), seul: L('D G C A5m D G C A5m', '1/8 x 5 x 1 x 8/4'), batterie: 'funk', morceau: 14,
  },
  t27: {
    bref: 'Un petit « toc » juste avant la note, comme un pas d’élan. Il fait avancer la musique sans prendre de place.',
    etapes: [
      ['Le majeur donne l’élan', 'Main gauche relâchée, le majeur joue un toc, juste avant le temps.', avecSon(D(4, 'micro', 'majeur'), 'toc')],
      ['L’index se pose sur le temps', 'Appuie avec la main gauche et joue la vraie note. Le toc et la note sont presque collés.', D(4, 'micro', 'index')],
    ],
    suite: 'Compte « 1 e et a » pendant le silence : le toc tombe sur « a », la note sur le chiffre suivant.',
    erreur: 'Jouer le toc trop tôt.', critere: 'La note qui suit le toc tombe avec la batterie.',
    main: { droite: 'alterne' }, musique: L('A5m A5m C C G G D D', '1/4 r/8. x/16 5/4 r/8. x/16'), seul: L('D D G G C C A5m A5m', '1/4 r/8. x/16 8/4 r/8. x/16'), batterie: 'funk16', morceau: 19,
  },
  t28: {
    bref: 'Long, court, court, puis une note et un silence. Avec quatre notes par groupe, tu recommences toujours avec l’index.',
    etapes: [
      ['L’index lance le galop', 'Une note un peu plus longue, avec l’index.', D(4, 'micro', 'index')],
      ['Majeur, index : les deux rapides', 'Deux petites notes légères. Ne force pas : c’est la légèreté qui donne la vitesse.', D(4, 'micro', 'majeur')],
      ['Le majeur s’arrête sur le temps', 'La quatrième note tombe sur le temps. Coupe-la et relâche la main.', D(4, 'micro', 'silence')],
    ],
    suite: 'Index, majeur, index, majeur, silence. Le même ordre à chaque fois.',
    erreur: 'Jouer trois notes égales au lieu de long, court, court.', remede: 'Dis « long – court-court » avant de jouer.', critere: 'L’ordre des doigts ne change jamais, et ton avant-bras reste souple.',
    main: { droite: 'alterne' }, musique: L('A5m G C D A5m G C D', '1/8 1/16 1 1/8 r 1/8 1/16 1 5/4'), seul: L('D C G A5m D C G A5m', '1/8 1/16 1 5/8 r 1/8 1/16 1 1/4'), batterie: 'galop', morceau: 16,
  },
  t29: {
    bref: 'Une mesure rapide, puis une mesure pour te reposer. Tu deviens endurant sans jamais te faire mal.',
    etapes: [
      ['Joue léger', 'Index, majeur, de tout petits gestes. Si tu veux plus de son, monte l’ampli, pas la force.', D(4, 'micro', 'index')],
      ['Repose-toi vraiment', 'Pendant la mesure calme, joue une note, puis secoue doucement la main droite.', D(4, 'micro', 'silence')],
    ],
    suite: 'Huit notes rapides, puis une note et du silence. Trois minutes au maximum : si l’avant-bras durcit, arrête-toi.',
    erreur: 'Forcer pour garder la vitesse.', remede: 'Choisis la vitesse du dessous et monte le volume de l’ampli.', critere: 'La dernière mesure sonne comme la première, et rien n’est tendu.',
    main: { droite: 'alterne' }, musique: L('A5m A5m C C G G D D', ['1/8 1 1 1 5 5 5 5', '1/2 r']), seul: L('D D G G C C A5m A5m', ['1/8 1 5 5 1 1 5 5', '1/2 r']),
  },
  t30: {
    bref: 'Tout ce que tu as appris, dans une seule petite phrase : une note, un toc, une liaison, puis une descente.',
    etapes: [
      ['Une note, un toc', 'Index case 5, corde de Mi, puis la même corde étouffée.', avecSon(M('5.4/1 5.3/1 7.3/3 7.2/4', [0]), 'puis toc')],
      ['Une liaison', 'Index case 5, corde de La, et l’annulaire tombe case 7.', M('5.4/1 5.3/1 7.3/3 7.2/4', [1, 2], 'arc')],
      ['Une descente', 'Case 7 sur la corde de Ré, case 7 sur la corde de La, case 5 sur la corde de Mi. Un seul doigt de la main droite suffit, comme un râteau.', M('5.4/1 5.3/1 7.3/3 7.2/4', [3, 2, 0])],
    ],
    suite: 'Apprends chaque morceau seul. Assemble-les ensuite, deux à la fois.',
    critere: 'Quatre tours identiques, et ta main reste détendue.',
    main: { gauche: parMesure }, musique: L('A5m A5m Dm A5m A5m A5m E7m A5m', '1/8 x 4h 5 8 5 1/4'), seul: L('Dm Dm A5m A5m E7m E7m A5m A5m', '1/8 x 1 r 4h 5 8/4'), batterie: 'funk', morceau: 15,
  },
};

// ───────────── Fabrique ─────────────
const jetons = (mesure: string) => mesure.match(/(?:\{[^}]*\}|[^\s{])+/g) ?? [];
const NOTE = /^(r|x|-|\d+)(?:\.(\d))?(\{[^}]*\})?\.(\d+)(\{([^}]*)\})?$/;
/** Écrit au-dessus de chaque note le doigt de la main droite. */
export function avecMainDroite(basse: string, ordre: 'alterne' | 'rateau' | string[]): string {
  let k = 0;
  return basse.split(' | ').map((m, i) => {
    let n = 0;
    return jetons(m).map((t) => {
      const p = NOTE.exec(t);
      if (!p || p[1] === 'r' || p[1] === '-') return t;
      const mot = ordre === 'alterne' ? (k++ % 2 ? 'majeur' : 'index') : ordre === 'rateau' ? (i % 2 ? 'majeur' : 'index') : ordre[n++ % ordre.length];
      return p[5] ? t.replace(/\}$/, ` txt "${mot}"}`) : `${t}{txt "${mot}"}`;
    }).join(' ');
  }).join(' | ');
}
const VIDE: Record<string, number> = { 4: 28, 3: 33, 2: 38, 1: 43 };
/** Ce que l'élève voit case par case, lu dans la partition elle-même. */
/** `nuances` : garde aussi la force écrite, pour la montrer sous la portée. */
/** `avant` : la mesure précédente, d'où peut venir une note tenue. */
export function lireSuite(basse: string, nuances = false, avant = ''): NonNullable<PathStep['suite']>['mesures'] {
  let sonne = jetons(avant).filter((t) => /^\d/.test(t)).at(-1);
  return basse.split(' | ').slice(0, 2).map((m) => jetons(m).map((t) => {
    if (/^\d/.test(t)) sonne = t;
    const p = NOTE.exec(t)!;
    const props = p[6] ?? '';
    const duree = (4 / Number(p[4])) * (/\bd\b/.test(props) ? 1.5 : 1) * (/tu 3/.test(props) ? 2 / 3 : 1);
    const forme = { valeur: 4 / Number(p[4]), ...(/\bd\b/.test(props) ? { point: true } : {}), ...(/tu 3/.test(props) ? { triolet: true } : {}) };
    if (p[1] === '-') { const s = NOTE.exec(sonne!)!; return { mot: '', duree, midi: VIDE[s[2]] + Number(s[1]), corde: Number(s[2]), case: Number(s[1]), tenue: true, ...forme }; }
    if (p[1] === 'r') return { mot: null, duree, midi: null, silence: true, ...forme };
    const droite = /txt "([^"]+)"/.exec(props)?.[1];
    const gauche = /lf (\d)/.exec(p[3] ?? '')?.[1];
    return { mot: droite ?? (p[1] === 'x' ? 'toc' : gauche ? String(Number(gauche) - 1) : '0'), duree, midi: p[1] === 'x' ? null : VIDE[p[2]] + Number(p[1]), corde: Number(p[2]), case: Number(p[1]) || 0, ...(/\b(h|sl)\b/.test(p[3] ?? '') ? { lie: true } : {}), ...(/\bsl\b/.test(p[3] ?? '') ? { glisse: true } : {}), ...(/\bacc b\b/.test(p[3] ?? '') ? { bemol: true } : {}), ...(nuances && /\bdy \w+/.test(props) ? { nuance: /\bdy (\w+)/.exec(props)![1] as Nuance } : {}), ...forme };
  }));
}

const INSTRUMENTS: [number, string][] = [[27, 'guitare électrique'], [0, 'piano'], [16, 'orgue'], [4, 'piano électrique'], [25, 'guitare folk']];

export function etapeTechnique(x: ExoTechnique, paliers: (b: [number, number]) => number[], groupe: Groupe): PathStep {
  const g = GUIDES[x.id];
  const [numero, instrument] = INSTRUMENTS[(Number(x.id.slice(1)) - 1) % INSTRUMENTS.length];
  const batterie = g.batterie ?? 'rock';
  const v = paliers(x.bpm);
  const lent = paliers([Math.round(x.bpm[0] * 0.8), Math.round((x.bpm[0] + x.bpm[1]) / 2)]);
  const main = g.main;
  const aide = (basse: string) => {
    if ('droite' in main) return avecMainDroite(basse, main.droite);
    const regle = main.gauche;
    if (typeof regle === 'function') return avecDoigts(basse, regle);
    return basse.split(' | ').map((m) => { let k = 0; return avecDoigts(m, () => regle[k++ % regle.length]); }).join(' | ');
  };
  const mesures = x.tex.split(' | ');
  const tourner = (n: number, de = mesures) => Array.from({ length: n }, (_, i) => de[i % de.length]).join(' | ');
  const exercice = aide(tourner(8));
  const deuxTours = (l: Ligne) => [l.basse, l.basse].join(' | ');
  const accords = (l: Ligne) => [...l.accords, ...l.accords];
  const doigts = 'droite' in main ? 'Le doigt de la main droite est écrit au-dessus de chaque note.' : 'La couleur de la note te dit quel doigt de la main gauche poser.';
  const exo = (k: number, nom: string, description: string, alphaTexte: string, vitesses = v, critere?: string) => ({ id: `${x.id}-${k}`, nom, description, paliers: vitesses, alphaTex: alphaTexte, ...(critere ? { critere } : {}) });
  return {
    id: x.id, nom: x.nom, infos: [], bref: g.bref, erreur: g.erreur ?? x.erreur[0], remede: g.remede ?? x.erreur[1], critere: g.critere ?? x.critere,
    ...(g.morceau ? { morceau: g.morceau } : {}),
    gestes: [...g.etapes.map(([titre, texte, dessin]) => ({ titre, texte, dessin })), { titre: 'Enchaîne', texte: g.suite, dessin: { type: 'suite' as const } }],
    suite: { noire: 60 / v[0], mesures: lireSuite(exercice) },
    exercices: [
      exo(2, 'Deux mesures, lentement', `Seulement le début, en boucle, avec le clic. ${doigts}`, alphaTex(x.nom, lent[0], aide(tourner(8, mesures.slice(0, 2)))), lent, 'Tu ne te trompes jamais de doigt.'),
      exo(1, 'L’exercice entier', `Huit mesures avec la batterie. ${doigts}`, groupe(x.nom, v[0], exercice, batterie, '')),
      exo(3, 'Avec le groupe', `Seize mesures avec batterie et ${instrument}. Le même geste, dans une ligne qui suit des accords.`, groupe(x.nom, v[0], aide(deuxTours(g.musique)), batterie, '', accords(g.musique), numero)),
      exo(4, 'Sans aide', 'Seize mesures. Les doigts ne sont plus indiqués, et la ligne change un peu : ta main sait quoi faire.', groupe(x.nom, v[0], deuxTours(g.seul), batterie, '', accords(g.seul), numero)),
    ],
    valide: [`${x.id}-1`],
  };
}
