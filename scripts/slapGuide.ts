/**
 * Slap : 22 étapes originales, du premier coup de pouce au pouce aller-retour, avec un niveau entier pour « Men in Black ».
 * Les gestes viennent des sources listées dans scripts/slapSources.ts ; les lignes, elles, sont écrites pour ce parcours.
 */
import type { Drawing, PathStep, PracticePath } from '../src/features/pedagogy/courseModel.ts';
import { S, type Source } from './slapSources.ts';
import { alphaTex } from './bassNotation.ts';
import { avecDoigts, parMesure } from './doigts.ts';
import { avecSon, lireSuite, M } from './techniqueGuidee.ts';

type Groupe = (titre: string, bpm: number, basse: string, batterie: string, mesure: string, accords?: string[], instrument?: number) => string;
type Vue = Extract<Drawing, { type: 'slap' }>['montre'];
const V = (montre: Vue, corde = 4): Drawing => ({ type: 'slap', montre, corde });

/** Une mesure et son accord. */
type Mesure = [accord: string, notes: string];
interface EtapeSlap {
  id: string; nom: string; bref: string;
  gestes: [titre: string, texte: string, dessin: Drawing][];
  suite: string; erreur: string; remede: string; critere: string;
  bpm: number[]; exercice: Mesure[]; musique: Mesure[]; seul: Mesure[]; batterie?: string;
  /** Où ce geste se trouve dans la chanson visée. */
  chanson?: string;
  sources: Source[];
  /** Armure de la portée, quand la ligne a des bémols. */
  armure?: string;
  /** Deux mesures à montrer, quand ce ne sont pas les premières. */
  voir?: { numeros: [number, number]; pourquoi: string };
}

const LETTRE: Record<string, string> = { S: 'S', P: 'P', M: 'MG', U: '↑' };
/**
 * « S0.4/8 » : pouce, case 0, corde 4, croche. P : l'index tire ; M : la main gauche tape ; U : le pouce remonte ; x : étouffé.
 * « h » lie à la note suivante, « s » y glisse ; la durée vaut jusqu'à la suivante.
 */
export function ecrire(notes: string): string {
  let duree = '4';
  return notes.split(' ').map((mot) => {
    const [tete, d] = mot.split('/');
    // La lettre de liaison peut suivre la case ou la durée : « S0.3/8h ».
    const lie = /[hs]$/.exec(mot)?.[0];
    if (d) duree = d.replace(/[hs]$/, '');
    const m = /^(\d+)(\.?)(t?)$/.exec(duree)!;
    const p = /^([SPMU]?)(r|x|\d+)(?:\.([1-4]))?[hs]?$/.exec(tete);
    if (!p) throw new Error(`Slap illisible : ${mot}`);
    const temps = [m[2] && 'd', m[3] && 'tu 3', p[1] && `txt "${LETTRE[p[1]]}"`].filter(Boolean).join(' ');
    const fin = `.${m[1]}${temps ? `{${temps}}` : ''}`;
    if (p[2] === 'r') return `r${fin}`;
    return `${p[2]}.${p[3]}${lie ? `{${lie === 'h' ? 'h' : 'sl'}}` : ''}${fin}`;
  }).join(' ');
}
/** Huit mesures : la phrase se répète. */
const huit = (m: Mesure[]) => Array.from({ length: 8 }, (_, i) => m[i % m.length]);
const ligne = (m: Mesure[]) => avecDoigts(m.map(([, n]) => ecrire(n)).join(' | '), parMesure);
const accordsDe = (m: Mesure[]) => m.map(([a]) => a);
/** Sans les lettres S et P : la main doit savoir seule. */
const sansLettres = (tex: string) => tex.replace(/ ?txt "[^"]*"/g, '').replace(/\{\}/g, '');

const LENT = [60, 70, 80, 90];
const MOYEN = [60, 72, 84, 96];
const SERRE = [50, 58, 66, 74, 82];

export const ETAPES: { nom: string; etapes: EtapeSlap[] }[] = [
  { nom: 'Le pouce', etapes: [
    {
      id: 'l01', sources: [S.premier, S.dummies, S.electrique], nom: 'Où frappe le pouce',
      bref: 'En slap, tu ne pinces plus la corde : tu la frappes avec le côté du pouce. Elle tape contre les dernières barres du manche, et c’est ce choc qui donne le son.',
      gestes: [
        ['Vise la fin du manche', 'Ferme la main sans serrer et sors le pouce, comme pour faire du stop. Place-le au-dessus de la dernière barre, presque dans le sens des cordes.', V('place')],
        ['Frappe avec le côté', 'C’est la partie dure, au bord de l’articulation, qui touche la corde. Ni le bout, ni l’ongle.', V('frappe')],
        ['Tourne l’avant-bras', 'Le geste ressemble à celui de tourner une clé. Le pouce ne pousse pas tout seul, et le poignet reste souple.', V('rebond')],
      ],
      suite: 'Une frappe, un silence. Profite du silence pour replacer ton pouce au même endroit.',
      erreur: 'Frapper fort pour avoir du son.', remede: 'Frappe doucement et précisément, et monte plutôt le volume de l’ampli.', critere: 'Huit frappes de suite ont le même son.',
      bpm: LENT, batterie: 'rock',
      exercice: [['Em', 'S0.4/4 r S0.4 r'], ['Em', 'S0.4/4 r S0.4 r'], ['Am', 'S0.3/4 r S0.3 r'], ['Am', 'S0.3/4 r S0.3 r']],
      musique: [['Em', 'S0.4/4 S0.4 S0.4 r'], ['Em', 'S0.4/4 S0.4 r r'], ['Am', 'S0.3/4 S0.3 S0.3 r'], ['Am', 'S0.3/4 S0.3 r r']],
      seul: [['Am', 'S0.3/2 S0.3/4 r'], ['Em', 'S0.4/2 S0.4/4 r'], ['Am', 'S0.3/4 r S0.3/2'], ['Em', 'S0.4/4 r S0.4/2']],
    },
    {
      id: 'l02', sources: [S.bassetbass, S.electrique, S.gw], nom: 'Le pouce rebondit',
      bref: 'Si ton pouce reste posé sur la corde, il l’étouffe. Il touche et repart aussitôt, comme une baguette sur un tambour.',
      gestes: [
        ['Touche', 'Laisse tomber le pouce sur la corde, sans l’écraser.', V('frappe')],
        ['Repars tout de suite', 'La corde le renvoie : accompagne ce mouvement au lieu de le retenir.', V('rebond')],
        ['Écoute la note durer', 'Si elle s’éteint aussitôt, ton pouce est resté trop longtemps.', avecSon(V('rebond'), 'long')],
      ],
      suite: 'Quatre frappes, une par temps. Entre deux frappes, la note sonne encore.',
      erreur: 'Crisper le bras pour aller plus vite.', remede: 'Arrête-toi, secoue la main, et reprends plus lentement.', critere: 'Chaque note dure jusqu’à la suivante.',
      bpm: LENT, batterie: 'rock',
      exercice: [['Em', 'S0.4/4 S0.4 S0.4 S0.4'], ['Em', 'S0.4/4 S0.4 S0.4 S0.4'], ['Am', 'S0.3/4 S0.3 S0.3 S0.3'], ['Am', 'S0.3/4 S0.3 S0.3 S0.3']],
      musique: [['Em', 'S0.4/4 S0.4/8 S0.4 S0.4/4 r'], ['Em', 'S0.4/4 S0.4/8 S0.4 S0.4/4 r'], ['Am', 'S0.3/4 S0.3/8 S0.3 S0.3/4 r'], ['Am', 'S0.3/4 S0.3/8 S0.3 S0.3/4 r']],
      seul: [['Am', 'S0.3/8 S0.3 S0.3/4 S0.3/8 S0.3 S0.3/4'], ['Em', 'S0.4/8 S0.4 S0.4/4 S0.4/8 S0.4 S0.4/4']],
    },
    {
      id: 'l03', sources: [S.premier, S.berklee], nom: 'Une seule corde à la fois',
      bref: 'Le pouce change de corde. La difficulté : toucher celle que tu veux, et aucune autre.',
      gestes: [
        ['La corde de Mi', 'Repère la place de ta main quand le pouce tombe pile dessus.', V('place', 4)],
        ['La corde de La', 'Toute la main descend d’une corde vers le sol. Le pouce garde le même angle.', V('place', 3)],
        ['La main gauche surveille', 'Pose des doigts à plat sur les cordes que tu ne joues pas : elles se taisent.', V('gauche')],
      ],
      suite: 'Grave, plus aiguë, grave, plus aiguë. Regarde ton pouce au début, puis ferme les yeux.',
      erreur: 'Toucher deux cordes à la fois.', remede: 'Fais un geste plus petit, et ralentis.', critere: 'On n’entend jamais deux cordes ensemble.',
      bpm: LENT, batterie: 'rock',
      exercice: [['Em7', 'S0.4/4 S0.3 S0.4 S0.3'], ['Am', 'S0.3/4 S0.2 S0.3 r']],
      musique: [['G', 'S3.4/4 S3.4 S0.3 S2.3'], ['C', 'S3.3/4 S3.3 S0.3 r'], ['Am', 'S0.3/4 S0.3 S2.3 S3.3'], ['D', 'S0.2/4 S0.2 S0.3 S2.4']],
      seul: [['Em', 'S0.4/4 S0.4 S3.4 S0.3'], ['Am', 'S0.3/4 S0.3 S2.3 S3.3'], ['C', 'S3.3/4 S3.3 S2.3 S0.3'], ['D', 'S0.2/4 S0.2 S0.3 r']],
    },
  ] },
  { nom: 'L’index tire', etapes: [
    {
      id: 'l04', sources: [S.bassetbass, S.better, S.electrique], nom: 'Tirer, relâcher',
      bref: 'Le pop : l’index passe sous une corde aiguë, la tire un peu, puis la lâche. Elle claque contre le manche, avec un son sec et brillant.',
      gestes: [
        ['Glisse le bord de l’index', 'Juste le bord du doigt sous la corde de Ré ou de Sol. S’il passe trop loin, il reste coincé.', V('tire', 2)],
        ['Tire à peine', 'Quelques millimètres suffisent. Tirer fort donne un son dur et peut casser la corde.', V('tire', 1)],
        ['Lâche d’un coup', 'La corde claque toute seule. La main reste près de la basse, elle ne s’envole pas.', V('claque', 1)],
      ],
      suite: 'Un pop, un silence. Cherche le plus petit geste qui claque encore.',
      erreur: 'Éloigner toute la main de la basse.', remede: 'Garde l’avant-bras posé sur le bord de la basse.', critere: 'Le pop claque sans que tu forces.',
      bpm: LENT, batterie: 'rock',
      exercice: [['Em', 'P2.2/4 r P2.2 r'], ['Em', 'P2.2/4 r P2.2 r'], ['G', 'P0.1/4 r P0.1 r'], ['G', 'P0.1/4 r P0.1 r']],
      musique: [['Em', 'P2.2/4 P2.2 r P0.2'], ['G', 'P0.1/4 P0.1 r P2.2'], ['D', 'P0.2/4 P0.2 r P2.2'], ['Em', 'P2.2/4 P2.2 r r']],
      seul: [['Am', 'P2.1/4 r P2.1 P0.1'], ['G', 'P0.1/4 r P0.1 P2.1'], ['Am', 'P2.1/4 r P2.1 P0.1'], ['Em', 'P2.2/4 r P2.2 r']],
    },
    {
      id: 'l05', sources: [S.sbl, S.gw], nom: 'Pouce, index',
      bref: 'Le pouce joue le grave, comme une grosse caisse. L’index répond dans l’aigu, comme une caisse claire. À toi seul, tu deviens la batterie.',
      gestes: [
        ['Le pouce descend', 'Frappe Mi à vide. Pendant ce temps, l’index arrive déjà sous la corde de Ré.', V('frappe', 4)],
        ['L’index remonte avec la main', 'Quand l’avant-bras revient, l’index tire. C’est un seul mouvement : descendre, remonter.', V('tire', 2)],
        ['La même note, plus haut', 'Mi à vide et Mi case 2, corde de Ré : les deux s’appellent Mi.', M('0.4/0 2.2/2', [0, 1])],
      ],
      suite: 'S : le pouce frappe. P : l’index tire. Le geste va et vient, sans s’arrêter.',
      erreur: 'Jouer le pop plus fort que le pouce.', remede: 'Tire moins. Le pouce doit rester le plus solide des deux.', critere: 'Le pouce et l’index ont le même volume.',
      bpm: LENT, batterie: 'pop',
      exercice: [['Em', 'S0.4/4 P2.2 S0.4 P2.2'], ['Em', 'S0.4/4 P2.2 S0.4 P2.2'], ['Am', 'S0.3/4 P2.1 S0.3 P2.1'], ['Am', 'S0.3/4 P2.1 S0.3 P2.1']],
      musique: [['Em', 'S0.4/8 r P2.2 r S0.4 S0.4 P2.2 r'], ['Em', 'S0.4/8 r P2.2 r S0.4 S0.4 P2.2 r'], ['Am', 'S0.3/8 r P2.1 r S0.3 S0.3 P2.1 r'], ['Am', 'S0.3/8 r P2.1 r S0.3 S0.3 P2.1 r']],
      seul: [['Am', 'S0.3/4 r/8 P2.1 S0.3 S0.3 P2.1/4'], ['Em', 'S0.4/4 r/8 P2.2 S0.4 S0.4 P2.2/4']],
    },
    {
      id: 'l06', sources: [S.sbl, S.electrique], nom: 'La forme qui voyage',
      bref: 'La note grave et la même note aiguë dessinent toujours la même forme : deux cordes et deux cases plus loin. Tu peux la poser partout.',
      gestes: [
        ['Pose la forme', 'Index case 3, corde de Mi. Auriculaire case 5, corde de Ré.', M('3.4/1 5.2/4', [0, 1])],
        ['Change de corde', 'La même forme sur les cordes de La et de Sol : tu joues Do.', M('3.3/1 5.1/4', [0, 1])],
        ['Couche un peu l’index', 'Il touche la corde du milieu sans appuyer : elle ne sonne pas.', V('gauche')],
      ],
      suite: 'Garde l’écart entre tes doigts, et déplace toute la main.',
      erreur: 'Laisser sonner la corde du milieu.', remede: 'Couche l’index un peu plus à plat.', critere: 'Quatre accords de suite, sans bruit entre eux.',
      bpm: MOYEN, batterie: 'disco',
      exercice: [['G', 'S3.4/4 P5.2 S3.4 P5.2'], ['C', 'S3.3/4 P5.1 S3.3 P5.1'], ['Am', 'S5.4/4 P7.2 S5.4 P7.2'], ['D', 'S5.3/4 P7.1 S5.3 P7.1']],
      musique: [['G', 'S3.4/8 P5.2 S3.4 P5.2 S3.4 P5.2 S3.4/4'], ['C', 'S3.3/8 P5.1 S3.3 P5.1 S3.3 P5.1 S3.3/4'], ['Am', 'S5.4/8 P7.2 S5.4 P7.2 S5.4 P7.2 S5.4/4'], ['D', 'S5.3/8 P7.1 S5.3 P7.1 S5.3 P7.1 S5.3/4']],
      seul: [['Am', 'S5.4/4 P7.2/8 S5.4 r S5.4 P7.2/4'], ['D', 'S5.3/4 P7.1/8 S5.3 r S5.3 P7.1/4'], ['G', 'S3.4/4 P5.2/8 S3.4 r S3.4 P5.2/4'], ['C', 'S3.3/4 P5.1/8 S3.3 r S3.3 P5.1/4']],
    },
  ] },
  { nom: 'Faire taire', etapes: [
    {
      id: 'l07', sources: [S.notreble, S.better], nom: 'Longue ou courte',
      bref: 'La main droite lance la note, la main gauche décide quand elle s’arrête. C’est ce qui sépare un slap brouillon d’un slap qui danse.',
      gestes: [
        ['Garde appuyé', 'Tant que le doigt appuie, la note dure.', M('3.4/1', [0])],
        ['Relâche juste assez', 'Desserre le doigt sans quitter la corde. Elle se tait net.', avecSon(M('3.4/1', [0]), 'court')],
        ['Pour une corde à vide', 'Il n’y a rien à relâcher : pose les doigts de la main gauche à plat dessus.', V('gauche')],
      ],
      suite: 'Une longue, une courte. Seule la main gauche change quelque chose.',
      erreur: 'Couper la note avec le pouce.', remede: 'Laisse le pouce rebondir : c’est le doigt de gauche qui relâche.', critere: 'On entend clairement la différence entre longue et courte.',
      bpm: MOYEN, batterie: 'pop',
      exercice: [['G', 'S3.4/4 S3.4/8 r S3.4/4 S3.4/8 r'], ['C', 'S3.3/4 S3.3/8 r S3.3/4 S3.3/8 r']],
      musique: [['G', 'S3.4/4 S3.4/8 r P5.2/4 r'], ['C', 'S3.3/4 S3.3/8 r P5.1/4 r'], ['Am', 'S5.4/4 S5.4/8 r P7.2/4 r'], ['D', 'S5.3/4 S5.3/8 r P7.1/4 r']],
      seul: [['Am', 'S5.4/8 r S5.4/4 P7.2/8 r S5.4/4'], ['G', 'S3.4/8 r S3.4/4 P5.2/8 r S3.4/4'], ['D', 'S5.3/8 r S5.3/4 P7.1/8 r S5.3/4'], ['C', 'S3.3/8 r S3.3/4 P5.1/8 r S3.3/4']],
    },
    {
      id: 'l08', sources: [S.berklee, S.bassetbass, S.essentials], nom: 'Le toc du pouce, le toc de l’index',
      bref: 'Un « toc », c’est une corde frappée ou tirée pendant que la main gauche l’étouffe. On n’entend aucune note, seulement le choc. C’est la percussion du slap.',
      gestes: [
        ['Pose la main gauche à plat', 'Plusieurs doigts sur les cordes, sans appuyer. Trop léger, la note sonne à moitié ; trop fort, elle sonne en entier.', V('gauche')],
        ['Frappe la corde étouffée', 'Même geste du pouce, même force que pour une vraie note.', avecSon(V('frappe', 4), 'toc')],
        ['Tire la corde étouffée', 'Même chose avec l’index : un claquement, sans note.', avecSon(V('tire', 2), 'toc')],
      ],
      suite: 'La croix veut dire toc. La lettre dit toujours quelle main joue : S pour le pouce, P pour l’index.',
      erreur: 'Jouer les tocs plus doucement, par timidité.', remede: 'Même geste, même force : seule la main gauche change.', critere: 'On ne reconnaît aucune note dans les tocs.',
      bpm: MOYEN, batterie: 'funk',
      exercice: [['Em', 'S0.4/4 Sx.4 S0.4 Sx.4'], ['Em', 'S0.4/4 Px.2 S0.4 Px.2']],
      musique: [['Em', 'S0.4/8 Sx.4 P2.2 Sx.4 S0.4 Sx.4 P2.2 r'], ['Am', 'S0.3/8 Sx.3 P2.1 Sx.3 S0.3 Sx.3 P2.1 r']],
      seul: [['Am', 'S0.3/8 Px.1 S0.3 P2.1 Sx.3 S0.3 P2.1/4'], ['Em', 'S0.4/8 Px.2 S0.4 P2.2 Sx.4 S0.4 P2.2/4']],
    },
    {
      id: 'l09', sources: [S.better, S.bassetbass], nom: 'Un groove avec des trous',
      bref: 'Tu réunis tout : pouce, index, tocs et silences. Peu de notes, bien placées. C’est déjà du vrai slap.',
      gestes: [
        ['Le squelette', 'Joue seulement les vraies notes, et laisse vides les autres places.', M('0.4/0 2.2/2', [0, 1])],
        ['Ajoute le toc', 'Il se glisse juste avant le pop, comme un petit élan.', avecSon(V('frappe', 4), 'toc')],
        ['Garde les trous', 'Pendant un silence, ta main droite peut faire le geste dans le vide : elle garde le rythme.', V('rebond')],
      ],
      suite: 'Frappe, trou, toc, pop, trou, frappe, pop, trou.',
      erreur: 'Remplir les silences.', remede: 'Compte « 1 et 2 et » à voix haute. Apprends dans cet ordre : le pouce, puis les pops, puis les tocs.', critere: 'Quelqu’un pourrait danser dessus.',
      bpm: MOYEN, batterie: 'funk',
      exercice: [['Em', 'S0.4/8 r Sx.4 P2.2 r S0.4 P2.2 r'], ['G', 'S3.4/8 r Sx.4 P5.2 r S3.4 P5.2 r']],
      musique: [['Em', 'S0.4/8 r Sx.4 P2.2 r S0.4 P2.2 r'], ['G', 'S3.4/8 r Sx.4 P5.2 r S3.4 P5.2 r'], ['Am', 'S0.3/8 r Sx.3 P2.1 r S0.3 P2.1 r'], ['D', 'S5.3/8 r Sx.3 P7.1 r S5.3 P7.1 r']],
      seul: [['Am', 'S0.3/4 Sx.3/8 S0.3 r P2.1 Sx.3 S0.3'], ['D', 'S5.3/4 Sx.3/8 S5.3 r P7.1 Sx.3 S5.3'], ['Em', 'S0.4/4 Sx.4/8 S0.4 r P2.2 Sx.4 S0.4'], ['Em', 'S0.4/4 Sx.4/8 S0.4 r P2.2 r/4']],
    },
  ] },
  { nom: 'La main gauche chante', etapes: [
    {
      id: 'l10', sources: [S.berklee, S.bonedo], nom: 'Une frappe, deux notes',
      bref: 'Le pouce frappe une fois. Un doigt de la main gauche tombe ensuite sur la corde et donne la deuxième note. Tu joues plus, sans bouger plus.',
      gestes: [
        ['Frappe La à vide', 'Le pouce lance le son sur la corde de La.', V('frappe', 3)],
        ['Le majeur tombe case 2', 'Vite, tout près de la barre. La note change sans nouvelle frappe.', M('0.3/0 2.3/2', [0, 1], 'arc')],
        ['L’index finit la phrase', 'Un pop sur la corde de Ré, case 2 : le même doigt de gauche se couche sur les deux cordes.', V('tire', 2)],
      ],
      suite: 'L’arc relie deux notes : le pouce ne joue que la première.',
      erreur: 'Frapper aussi la deuxième note.', remede: 'Joue d’abord très lentement, en regardant ton pouce rester immobile.', critere: 'La deuxième note s’entend presque aussi bien que la première.',
      bpm: MOYEN, batterie: 'funk',
      exercice: [['Em', 'S0.4/4 S0.3/8h 2.3 P2.2/4 r'], ['Am', 'S0.3/4 S0.2/8h 2.2 P2.1/4 r']],
      musique: [['Em', 'S0.4/8 S0.4 S0.3h 2.3 P2.2 r S0.4/4'], ['Em', 'S0.4/8 S0.4 S0.3h 2.3 P2.2 r S0.4/4'], ['Am', 'S0.3/8 S0.3 S0.2h 2.2 P2.1 r S0.3/4'], ['Am', 'S0.3/8 S0.3 S0.2h 2.2 P2.1 r S0.3/4']],
      seul: [['Em', 'S0.4/8 r S0.3h 2.3 S0.4 r P0.2h 2.2'], ['Am', 'S0.3/8 r S0.2h 2.2 S0.3 r P0.1h 2.1']],
    },
    {
      id: 'l11', sources: [S.bonedo, S.artist], nom: 'Le pop qui descend',
      bref: 'L’index tire une fois, puis le doigt de gauche se retire en accrochant un peu la corde. Une deuxième note sonne, plus grave.',
      gestes: [
        ['Tire Mi, case 2', 'Corde de Ré, avec le majeur de la main gauche appuyé.', V('tire', 2)],
        ['Décroche le doigt', 'Retire-le en grattant légèrement la corde vers le sol. Ré à vide sonne.', M('2.2/2 0.2/0', [0, 1], 'arc')],
        ['Le pouce revient', 'Il est déjà au-dessus de Mi, prêt à frapper.', V('place', 4)],
      ],
      suite: 'Un pop, deux notes qui descendent, puis le pouce.',
      erreur: 'Soulever le doigt tout droit.', remede: 'Tire un peu la corde en partant, sinon la deuxième note est muette.', critere: 'Les deux notes du pop sont régulières.',
      bpm: MOYEN, batterie: 'funk',
      exercice: [['Em', 'S0.4/4 r P2.2/8h 0.2 S0.4/4'], ['Am', 'S0.3/4 r P2.1/8h 0.1 S0.3/4']],
      musique: [['Em', 'S0.4/8 S0.4 r P2.2 r P2.2h 0.2 S0.4'], ['Am', 'S0.3/8 S0.3 r P2.1 r P2.1h 0.1 S0.3']],
      seul: [['Em', 'S0.4/8 r P2.2h 0.2 S0.3h 2.3 S0.4/4'], ['Am', 'S0.3/8 r P2.1h 0.1 S0.2h 2.2 S0.3/4']],
    },
    {
      id: 'l12', sources: [S.berklee, S.bonedo], nom: 'Arriver en glissant',
      bref: 'Le pouce frappe deux cases trop bas, et la main gauche glisse jusqu’à la vraie note. Ça donne un son un peu paresseux, très funk.',
      gestes: [
        ['Frappe case 3', 'Index de la main gauche sur la corde de Mi.', M('3.4/1 5.4/1 7.2/4', [0])],
        ['Glisse jusqu’à la case 5', 'Garde le doigt appuyé. Le pouce ne rejoue pas.', M('3.4/1 5.4/1 7.2/4', [0, 1], 'glisse')],
        ['Le pop répond', 'La forme de l’octave est déjà là : auriculaire case 7, corde de Ré.', M('3.4/1 5.4/1 7.2/4', [2])],
      ],
      suite: 'Frappe, glisse, pop, silence.',
      erreur: 'Relâcher le doigt pendant le trajet.', remede: 'Appuie juste assez pour que la note continue.', critere: 'La note d’arrivée est nette et dans le rythme.',
      bpm: MOYEN, batterie: 'funk',
      exercice: [['Am7', 'S3.4/4s 5.4/4 P7.2 r'], ['Dm7', 'S3.3/4s 5.3/4 P7.1 r']],
      musique: [['Am7', 'S3.4/8s 5.4 P7.2 r S5.4 S5.4 P7.2 r'], ['Dm7', 'S3.3/8s 5.3 P7.1 r S5.3 S5.3 P7.1 r']],
      seul: [['Am7', 'S5.4/4 r P5.2/8s 7.2 S5.4/4'], ['Dm7', 'S5.3/4 r P5.1/8s 7.1 S5.3/4']],
    },
  ] },
  { nom: 'Quatre notes par temps', etapes: [
    {
      id: 'l13', sources: [S.playbetter, S.talking], nom: 'Le pouce rapide',
      bref: 'Quatre frappes dans un seul temps, rien qu’au pouce. Ce geste revient dans « Men in Black », au niveau 6.',
      gestes: [
        ['Rapproche le pouce', 'Plus tu vas vite, plus le geste est petit. Garde le pouce à un centimètre de la corde.', V('place', 4)],
        ['Laisse la corde travailler', 'Chaque rebond prépare la frappe suivante, comme un ballon.', V('rebond')],
        ['Repose-toi après', 'Quatre rapides, puis une noire. Relâche l’épaule sur la noire.', avecSon(V('rebond'), 'long')],
      ],
      suite: '« 1, 2 e et a, 3 ». Les quatre rapides sont sur « 2 ».',
      erreur: 'Durcir l’avant-bras.', remede: 'Au premier signe de fatigue, arrête-toi et baisse la vitesse. Une douleur n’est jamais normale.', critere: 'Les quatre frappes sont égales, et ton bras reste souple.',
      bpm: SERRE, batterie: 'pop',
      exercice: [['Em', 'S0.4/4 S0.4/16 S0.4 S0.4 S0.4 S0.4/4 r'], ['Am', 'S0.3/4 S0.3/16 S0.3 S0.3 S0.3 S0.3/4 r']],
      musique: [['Em', 'S0.4/8 S0.4/16 S0.4 P2.2/4 S0.4/16 S0.4 S0.4 S0.4 S0.4/4'], ['Am', 'S0.3/8 S0.3/16 S0.3 P2.1/4 S0.3/16 S0.3 S0.3 S0.3 S0.3/4']],
      seul: [['Am', 'S0.3/16 S0.3 S0.3/8 P2.1/4 S0.3/16 S0.3 S0.3/8 P2.1/4'], ['Em', 'S0.4/16 S0.4 S0.4/8 P2.2/4 S0.4/16 S0.4 S0.4/8 P2.2/4']],
    },
    {
      id: 'l14', sources: [S.sbl, S.essentials, S.bonedo], nom: 'La main gauche tape aussi',
      bref: 'Entre deux frappes du pouce, les doigts de la main gauche tombent à plat sur les cordes. Ce « toc » est gratuit : la main droite se repose.',
      gestes: [
        ['Le pouce frappe', 'Mi à vide. La main gauche est ouverte, juste au-dessus des cordes.', V('frappe', 4)],
        ['La main gauche tombe', 'Trois ou quatre doigts à plat, d’un petit coup sec. Elle coupe la note et fait « toc » en même temps.', V('tape')],
        ['Alterne', 'Droite, gauche, droite, gauche, comme sur un djembé.', V('tape')],
      ],
      suite: 'MG veut dire main gauche : c’est elle qui fait le toc.',
      erreur: 'Appuyer jusqu’aux barres du manche.', remede: 'Frappe et reste léger : une note qui sonne veut dire que tu appuies trop.', critere: 'Droite et gauche s’enchaînent sans trou.',
      bpm: SERRE, batterie: 'funk',
      exercice: [['Em', 'S0.4/8 Mx.4 S0.4 Mx.4 S0.4 Mx.4 S0.4 Mx.4'], ['Am', 'S0.3/8 Mx.3 S0.3 Mx.3 S0.3 Mx.3 S0.3 Mx.3']],
      musique: [['Em', 'S0.4/16 Mx.4 S0.4 P2.2 S0.4/4 S0.4/16 Mx.4 S0.4 P2.2 r/4'], ['Am', 'S0.3/16 Mx.3 S0.3 P2.1 S0.3/4 S0.3/16 Mx.3 S0.3 P2.1 r/4']],
      seul: [['Am', 'S0.3/16 Mx.3 S0.3 P2.1 r/4 S0.3/8 Mx.3 P2.1/4'], ['Em', 'S0.4/16 Mx.4 S0.4 P2.2 r/4 S0.4/8 Mx.4 P2.2/4']],
    },
    {
      id: 'l15', sources: [S.obc, S.better], nom: 'Le groove complet',
      bref: 'Frappes, tocs, notes liées et pops dans la même mesure. Apprends-la temps par temps, puis colle les morceaux.',
      gestes: [
        ['Le premier temps', 'Une frappe, puis un toc et une frappe, deux fois plus rapides.', avecSon(V('frappe', 4), 'puis toc')],
        ['Le milieu', 'Un pop, puis un toc : la main monte, puis redescend.', V('claque', 2)],
        ['La fin', 'Une frappe et sa note liée, puis un pop qui conclut.', M('0.3/0 2.3/2', [0, 1], 'arc')],
      ],
      suite: 'Dis les lettres à voix haute avant de jouer : elles te donnent tout le geste.',
      erreur: 'Vouloir jouer toute la mesure d’un coup.', remede: 'Un temps en boucle, puis deux, puis la mesure entière.', critere: 'Huit mesures de suite, sans te perdre dans les gestes.',
      bpm: SERRE, batterie: 'funk',
      exercice: [['Em', 'S0.4/8 Sx.4/16 S0.4 P2.2/8 Sx.4 S0.3h 2.3 P2.2/4'], ['G', 'S3.4/8 Sx.4/16 S3.4 P5.2/8 Sx.4 S3.4 S3.4 P5.2/4']],
      musique: [['Em', 'S0.4/8 Sx.4/16 S0.4 P2.2/8 Sx.4 S0.3h 2.3 P2.2/4'], ['G', 'S3.4/8 Sx.4/16 S3.4 P5.2/8 Sx.4 S3.4 S3.4 P5.2/4'], ['Am', 'S0.3/8 Sx.3/16 S0.3 P2.1/8 Sx.3 S0.2h 2.2 P2.1/4'], ['D', 'S5.3/8 Sx.3/16 S5.3 P7.1/8 Sx.3 S5.3 S5.3 P7.1/4']],
      seul: [['Em', 'S0.4/16 S0.4 Sx.4/8 P2.2/4 r/8 S0.4 P0.2h 2.2'], ['Am', 'S0.3/16 S0.3 Sx.3/8 P2.1/4 r/8 S0.3 P0.1h 2.1']],
    },
  ] },
  { nom: 'Men in Black', etapes: [
    {
      id: 'l20', nom: 'Les notes de la chanson', armure: 'Bb', sources: [S.mib, S.hein],
      chanson: '« Men in Black » reprend « Forget Me Nots ». La tablature que tu vas importer est en Sol mineur : tu apprends ici ses notes, aux mêmes cases.',
      bref: 'Avant le riff, tu installes ta main au bon endroit et tu apprends les sept notes que la chanson utilise.',
      gestes: [
        ['Les graves, au pouce', 'Corde de Mi : Sol case 3. Corde de La : La à vide, Si bémol case 1, Do case 3.', M('3.4/3 0.3/0 1.3/1 3.3/3', [0, 1, 2, 3])],
        ['Les aiguës, à l’index', 'Corde de Ré : Ré à vide, Mi bémol case 1, Fa case 3. Puis la corde de Sol, à vide.', M('0.2/0 1.2/1 3.2/3 0.1/0', [0, 1, 2, 3])],
        ['La maison', 'Sol grave case 3, et Sol aigu à vide. Pour couper la corde à vide, pose un doigt gauche dessus sans appuyer.', M('3.4/3 0.1/0', [0, 1])],
      ],
      suite: 'Monte au pouce, puis à l’index. Dis le nom de chaque note.',
      erreur: 'Déplacer toute la main à chaque note.', remede: 'Reste entre les cases 1 et 3 : tout est sous tes doigts.', critere: 'Tu trouves chaque note sans regarder longtemps le manche.',
      bpm: LENT, batterie: 'pop',
      exercice: [['Gm', 'S3.4/4 S0.3 S1.3 S3.3'], ['Gm', 'P0.2/4 P1.2 P3.2 P0.1'], ['Gm', 'P0.1/4 P3.2 P1.2 P0.2'], ['Cm', 'S3.3/4 S1.3 S0.3 S3.4']],
      musique: [['Gm', 'S3.4/4 S3.4 S1.3 S3.3'], ['Eb', 'P1.2/4 P1.2 P0.2 S1.3'], ['Cm', 'S3.3/4 S3.3 P1.2 P3.2'], ['F', 'P3.2/4 P3.2 P1.2 P0.2']],
      seul: [['Gm', 'P0.1/4 P3.2 P0.2 S3.4'], ['Cm', 'S3.3/4 P1.2 S3.3 S1.3'], ['Eb', 'P1.2/4 P0.2 S3.3 S1.3'], ['F', 'S1.4/4 S1.4 S0.3 r']],
    },
    {
      id: 'l21', nom: 'Rythme, mesure 1 : passer par-dessus le 3', armure: 'Bb', sources: [S.hein, S.fmn],
      chanson: 'La première mesure du riff est construite comme ça : « 1 et 2 et », rien sur le 3, « et 4 ». Il restera deux petites notes à ajouter dans l’étape du vrai riff.',
      bref: 'La note du deuxième « et » dure jusqu’après le 3. Ton pied tape le 3, ta main ne joue pas : c’est ce trou qui fait danser.',
      gestes: [
        ['Tape du pied et compte', '« 1 et 2 et … et 4 ». Sur le 3, le pied tape et la note d’avant continue.', { type: 'rythme', temps: [{ duree: 1, cases: [{ mot: '1', etat: 'note' }, { mot: 'et', etat: 'note' }] }, { duree: 1, cases: [{ mot: '2', etat: 'note' }, { mot: 'et', etat: 'note' }] }, { duree: 1, cases: [{ mot: '3', etat: 'tenue' }, { mot: 'et', etat: 'note' }] }, { duree: 1, cases: [{ mot: '4', etat: 'note' }, { mot: 'et', etat: 'tenue' }] }], notes: [{ valeur: 0.5, midi: 31 }, { valeur: 0.5, midi: 43 }, { valeur: 0.5, midi: 31 }, { valeur: 1, midi: 43 }, { valeur: 0.5, midi: 43 }, { valeur: 1, midi: 31 }] }],
        ['Le pouce sur 1, 2 et 4', 'Sol grave, case 3, bien sur le temps.', V('frappe', 4)],
        ['Le pop sur les « et »', 'La corde de Sol à vide. Laisse sonner le deuxième pop : il passe par-dessus le 3.', V('claque', 1)],
      ],
      suite: 'Frappe, pop, frappe, pop long, pop, frappe.',
      erreur: 'Jouer sur le 3.', remede: 'Dis « trois » à voix haute pendant que la note continue, sans bouger la main droite.', critere: 'On entend la batterie seule sur le 3.',
      bpm: [60, 72, 84, 96, 108], batterie: 'pop',
      exercice: [['Gm', 'S3.4/8 P0.1 S3.4 P0.1/4 P0.1/8 S3.4/4'], ['Gm', 'S3.4/8 P0.1 S3.4 P0.1/4 P0.1/8 S3.4/4'], ['Eb', 'S6.3/8 P8.1 S6.3 P8.1/4 P8.1/8 S6.3/4'], ['Cm', 'S3.3/8 P5.1 S3.3 P5.1/4 P5.1/8 S3.3/4']],
      musique: [['Gm', 'S3.4/8 P0.1 S3.4 P0.1/4 P0.1/8 S3.4/4'], ['Eb', 'S6.3/8 P8.1 S6.3 P8.1/4 P8.1/8 S6.3/4'], ['Cm', 'S3.3/8 P5.1 S3.3 P5.1/4 P5.1/8 S3.3/4'], ['F', 'S1.4/8 P3.2 S1.4 P3.2/4 P3.2/8 S1.4/4']],
      seul: [['Cm', 'S3.3/8 P5.1 S3.3 P5.1/4 P5.1/8 S3.3/4'], ['Gm', 'S3.4/8 P0.1 S3.4 P0.1/4 P0.1/8 S3.4/4']],
    },
    {
      id: 'l22', nom: 'Rythme : la note juste avant le « 1 »', armure: 'Bb', sources: [S.hein],
      chanson: 'Entre deux mesures du riff, une note tombe juste avant le « 1 », et une autre pile dessus. C’est ce petit élan qu’on reconnaît.',
      bref: 'Deux frappes serrées par-dessus la barre de mesure : « a 1 ». La première donne l’élan, la seconde pose le temps.',
      gestes: [
        ['Compte « 4 e et a »', 'La note tombe sur « a », la toute dernière case avant le « 1 » suivant.', { type: 'rythme', temps: [{ duree: 1, cases: [{ mot: '1', etat: 'note' }, { mot: 'e', etat: 'tenue' }, { mot: 'et', etat: 'tenue' }, { mot: 'a', etat: 'tenue' }] }, { duree: 1, cases: [{ mot: '2', etat: 'silence' }, { mot: 'e', etat: 'silence' }, { mot: 'et', etat: 'silence' }, { mot: 'a', etat: 'silence' }] }, { duree: 1, cases: [{ mot: '3', etat: 'note' }, { mot: 'e', etat: 'tenue' }, { mot: 'et', etat: 'tenue' }, { mot: 'a', etat: 'tenue' }] }, { duree: 1, cases: [{ mot: '4', etat: 'silence' }, { mot: 'e', etat: 'silence' }, { mot: 'et', etat: 'silence' }, { mot: 'a', etat: 'note' }] }], notes: [{ valeur: 1, midi: 31 }, { valeur: 1, silence: true, midi: null }, { valeur: 1, midi: 31 }, { valeur: 0.5, point: true, silence: true, midi: null }, { valeur: 0.25, midi: 31 }] }],
        ['Joue la note de l’accord suivant', 'Tu frappes déjà la note de la mesure d’après. Le groupe, lui, change d’accord juste derrière toi.', M('3.4/1 6.3/4', [0, 1])],
        ['Retombe sur « 1 »', 'Le pouce rebondit et refrappe aussitôt. Le « 1 » reste la note la plus solide des deux.', V('rebond')],
      ],
      suite: '« 1, 3, a », et tout de suite « 1 ».',
      erreur: 'Jouer le « a » trop tôt, comme un « et ».', remede: 'Dis « 4 e et a 1 » à voix haute. Le « a » doit presque toucher le « 1 ».', critere: 'Le « 1 » tombe avec la batterie, et le « a » juste devant.',
      bpm: [60, 72, 84, 96, 108], batterie: 'pop',
      exercice: [['Gm', 'S3.4/4 r S3.4 r/8. S3.4/16'], ['Gm', 'S3.4/4 P0.1 S3.4 r']],
      musique: [['Gm', 'S3.4/4 P0.1 S3.4 r/8. S6.3/16'], ['Eb', 'S6.3/4 P8.1 S6.3 r'], ['Cm', 'S3.3/4 P5.1 S3.3 r/8. S1.4/16'], ['F', 'S1.4/4 P3.2 S1.4 r']],
      seul: [['Cm', 'S3.3/4 P5.1/8 S3.3 r/4 r/8. S3.4/16'], ['Gm', 'S3.4/4 P0.1/8 S3.4 P0.1/4 r']],
    },
    {
      id: 'l23', nom: 'Vitesse, mesure 4 : les frappes rapides', armure: 'Bb', sources: [S.talking, S.playbetter],
      chanson: 'La quatrième mesure du riff contient des notes très rapides, toutes frappées au pouce. C’est la plus trompeuse.',
      bref: 'Quatre frappes de pouce dans un temps, suivies d’un pop. Tu les as apprises au niveau 5 : ici, tu les amènes à la vitesse de la chanson.',
      gestes: [
        ['Quatre frappes égales', 'Petit geste, pouce à un centimètre de la corde. Le rebond fait la moitié du travail.', V('rebond')],
        ['Le pop donne la sortie', 'Vise le pop qui suit, pas les quatre frappes : elles viendront toutes seules.', V('claque', 2)],
        ['Relâche', 'Après le pop, laisse tomber l’épaule. Si elle monte, baisse la vitesse.', avecSon(V('rebond'), 'long')],
      ],
      suite: '« 1 e et a, 2 ». Reste à cette vitesse jusqu’à quatre réussites de suite, puis monte de 4 ou 5 BPM.',
      erreur: 'Frapper plus fort pour aller plus vite.', remede: 'Joue doucement et petit. C’est la précision qui donne la vitesse.', critere: 'Quatre fois de suite, sans note plus faible ni plus forte.',
      bpm: [50, 60, 72, 84, 96, 108], batterie: 'pop',
      exercice: [['Gm', 'S3.4/16 S3.4 S3.4 S3.4 P0.1/4 S3.4 r'], ['F', 'S1.4/4 P3.2 S1.4/16 S1.4 S1.4 S1.4 P3.2/4']],
      musique: [['Gm', 'S3.4/4 P0.1 S3.4 r'], ['F', 'S1.4/16 S1.4 S1.4 S1.4 P3.2/4 S1.4/16 S1.4 S1.4 S1.4 P3.2/4']],
      seul: [['Cm', 'S3.3/4 P5.1 S3.3/16 S3.3 S3.3 S3.3 P5.1/4'], ['F', 'S1.4/16 S1.4 S1.4 S1.4 P3.2/4 S1.4/4 r']],
    },
    {
      id: 'l18', nom: 'Notes, rythme et vitesse ensemble', armure: 'Bb', sources: [S.obc, S.fmn, S.bpm],
      chanson: 'Le rythme est celui des quatre mesures du riff, à une toute petite note près, juste après le 3. Les notes, elles, sont celles du cours : les vraies t’attendent dans l’étape suivante.',
      bref: 'Tu colles les morceaux : les « et », les notes en avance, les frappes rapides. Apprends chaque mesure seule, puis deux par deux.',
      gestes: [
        ['Mesure 1', '« 1 et 2 et », rien sur le 3, « et 4 », puis une note juste avant la mesure suivante.', M('3.4/1 0.1/0', [0, 1])],
        ['Mesures 2 et 3', 'La 2 a deux longues puis un trot de croches. La 3 reprend le rythme de la 1.', V('rebond')],
        ['Mesure 4', 'Les quatre frappes rapides, un pop, puis des croches jusqu’au retour.', M('1.4/1 3.2/4', [0, 1])],
      ],
      suite: 'Ne passe à la mesure suivante que lorsque celle-ci est propre. Joue ensuite tout avec la batterie, sans accélérer.',
      erreur: 'Ralentir à la quatrième mesure.', remede: 'Choisis la vitesse où elle passe, et joue tout le reste à cette vitesse.', critere: 'Quatre tours de suite, sans ralentir.',
      bpm: [60, 70, 80, 92, 108], batterie: 'pop', voir: { numeros: [3, 4], pourquoi: 'La fin de la phrase : la mesure en avance, puis les frappes rapides.' },
      exercice: [['Gm', 'S3.4/8 P0.1 S3.4 P0.1/4 P0.1/8 S3.4/8. S6.3/16'], ['Eb', 'S6.3/4 S6.3/8. P8.1/16 S6.3/8 P8.1 S6.3 S6.3/16 P8.1'], ['Gm', 'S3.4/8 P0.1 S3.4 P0.1/4 P0.1/8 S3.4/8. S1.4/16'], ['F', 'S1.4/16 S1.4 S1.4 S1.4 P3.2/8. S1.4/16 S1.4/8 P3.2 S1.4 P3.2']],
      musique: [['Gm', 'S3.4/8 P0.1 S3.4 P0.1/4 P0.1/8 S3.4/8. S6.3/16'], ['Eb', 'S6.3/4 S6.3/8. P8.1/16 S6.3/8 P8.1 S6.3 S6.3/16 P8.1'], ['Gm', 'S3.4/8 P0.1 S3.4 P0.1/4 P0.1/8 S3.4/8. S1.4/16'], ['F', 'S1.4/16 S1.4 S1.4 S1.4 P3.2/8. S1.4/16 S1.4/8 P3.2 S1.4 P3.2']],
      seul: [['Cm', 'S3.3/8 P5.1 S3.3 P5.1/4 P5.1/8 S3.3/8. S6.3/16'], ['Eb', 'S6.3/4 S6.3/8. P8.1/16 S6.3/8 P8.1 S6.3 S6.3/16 P8.1'], ['Cm', 'S3.3/8 P5.1 S3.3 P5.1/4 P5.1/8 S3.3/8. S1.4/16'], ['F', 'S1.4/16 S1.4 S1.4 S1.4 P3.2/8. S1.4/16 S1.4/8 P3.2 S1.4 P3.2']],
    },
  ] },
  { nom: 'Les gestes des virtuoses', etapes: [
    {
      id: 'l16', sources: [S.wooten], nom: 'Le triolet à trois gestes',
      bref: 'Une frappe à vide, un doigt qui tombe, un pop : trois notes, trois gestes différents. Victor Wooten explique ses passages rapides avec ce mouvement.',
      gestes: [
        ['Le pouce, à vide', 'Frappe Mi à vide. Ce son est surtout là pour le rythme.', V('frappe', 4)],
        ['L’index gauche tombe', 'Case 3, corde de Mi : Sol sonne sans la main droite.', M('0.4/0 3.4/1 5.2/4', [0, 1], 'arc')],
        ['Le pop', 'L’index droit tire la corde de Ré, case 5.', M('0.4/0 3.4/1 5.2/4', [2])],
      ],
      suite: 'Trois notes égales : « 1-o-let ». Le pouce seulement sur le chiffre.',
      erreur: 'Coller les deux premières notes.', remede: 'Compte « 1-o-let » à voix haute, avec le clic.', critere: 'Les trois notes sont régulières.',
      bpm: SERRE, batterie: 'pop',
      exercice: [['Em', 'S0.4/8th 3.4 P5.2 S0.4/4 S0.4/8th 3.4 P5.2 r/4'], ['Am', 'S0.3/8th 3.3 P5.1 S0.3/4 S0.3/8th 3.3 P5.1 r/4']],
      musique: [['Em', 'S0.4/8th 3.4 P5.2 S0.4/8th 3.4 P5.2 S0.4/4 r'], ['Em', 'S0.4/4 r S0.4/8th 3.4 P5.2 S0.4/4'], ['Am', 'S0.3/8th 3.3 P5.1 S0.3/8th 3.3 P5.1 S0.3/4 r'], ['Am', 'S0.3/4 r S0.3/8th 3.3 P5.1 S0.3/4']],
      seul: [['Am', 'S0.3/8th 3.3 P5.1 r/4 S0.3/4 S0.3'], ['Em', 'S0.4/8th 3.4 P5.2 r/4 S0.4/4 S0.4']],
    },
    {
      id: 'l17', sources: [S.aller, S.sbl], nom: 'Le pouce aller-retour',
      bref: 'Le pouce descend à travers la corde, puis remonte et l’accroche au retour, comme un médiator. Deux notes pour un seul aller-retour. C’est long à apprendre : un professeur parle de quatre mois.',
      gestes: [
        ['Traverse la corde', 'Cette fois, le pouce ne rebondit pas : il passe à travers et s’arrête sur la corde voisine.', V('traverse')],
        ['Remonte', 'Au retour, le bord du pouce accroche la corde par-dessous.', V('remonte')],
        ['Une seule vitesse', 'L’aller et le retour durent autant l’un que l’autre. Reste très lent au début.', V('traverse')],
      ],
      suite: 'S : le pouce descend. La flèche : il remonte.',
      erreur: 'Accélérer trop tôt.', remede: 'Reste plusieurs jours à la première vitesse. Ici, la vitesse vient de la précision.', critere: 'L’aller et le retour ont le même son.',
      bpm: [40, 46, 52, 60, 68], batterie: 'pop',
      exercice: [['Em', 'S0.4/8 U0.4 S0.4 U0.4 S0.4/4 r'], ['Am', 'S0.3/8 U0.3 S0.3 U0.3 S0.3/4 r']],
      musique: [['Em', 'S0.4/8t U0.4 P2.2 S0.4/4 S0.4/8t U0.4 P2.2 S0.4/4'], ['Am', 'S0.3/8t U0.3 P2.1 S0.3/4 S0.3/8t U0.3 P2.1 S0.3/4']],
      seul: [['Am', 'S0.3/16 U0.3 S0.3 U0.3 P2.1/4 S0.3/8 U0.3 P2.1/4'], ['Em', 'S0.4/16 U0.4 S0.4 U0.4 P2.2/4 S0.4/8 U0.4 P2.2/4']],
    },
  ] },
];

/** Le son de basse slappée du synthétiseur, à la place de la basse aux doigts. */
const enSlap = (tex: string) => tex.replace('\\instrument 33', '\\instrument 36');
const legende = (m: Mesure[]) => {
  const t = m.map(([, n]) => n).join(' ');
  return [/S/.test(t) && 'S : le pouce frappe', /P/.test(t) && 'P : l’index tire', /M/.test(t) && 'MG : la main gauche tape', /U/.test(t) && '↑ : le pouce remonte'].filter(Boolean).join('. ') + '.';
};

function etapeSlap(x: EtapeSlap, groupe: Groupe): PathStep {
  const batterie = x.batterie ?? 'funk';
  const v = x.bpm;
  const base = huit(x.exercice);
  const cle = x.armure ? `\\ks ${x.armure} ` : '';
  const deux = (m: Mesure[]) => [...huit(m), ...huit(m)];
  const exo = (k: number, nom: string, description: string, tex: string, critere?: string) => ({ id: `${x.id}-${k}`, nom, description, paliers: v, alphaTex: enSlap(tex), ...(critere ? { critere } : {}) });
  const lente = Array.from({ length: 8 }, (_, i) => x.exercice[i % 2]);
  return {
    id: x.id, nom: x.nom, infos: [], bref: x.bref, ...(x.chanson ? { chanson: x.chanson } : {}), erreur: x.erreur, remede: x.remede, critere: x.critere,
    gestes: [...x.gestes.map(([titre, texte, dessin]) => ({ titre, texte, dessin })), { titre: 'Enchaîne', texte: x.suite, dessin: { type: 'suite' as const } }],
    suite: { noire: 60 / v[0], compte: true, mesures: x.voir ? lireSuite(ligne(base).split(' | ').slice(x.voir.numeros[0] - 1).join(' | ')) : lireSuite(ligne(base)), ...(x.voir ? { extrait: { ...x.voir, total: base.length } } : {}) },
    exercices: [
      exo(2, 'Deux mesures, lentement', `Seulement le début, en boucle, avec le clic. Le geste compte plus que la vitesse. ${legende(lente)}`, alphaTex(x.nom, v[0], cle + ligne(lente)), 'Tu ne te trompes jamais de geste.'),
      exo(1, 'L’exercice entier', `Huit mesures avec la batterie. ${legende(base)}`, groupe(x.nom, v[0], cle + ligne(base), batterie, '')),
      exo(3, 'Avec le groupe', `Seize mesures avec batterie et piano électrique. ${legende(x.musique)}`, groupe(x.nom, v[0], cle + ligne(deux(x.musique)), batterie, '', accordsDe(deux(x.musique)))),
      exo(4, 'Sans les lettres', 'Seize mesures. Les lettres ont disparu et la ligne change un peu : ta main sait quoi faire.', groupe(x.nom, v[0], cle + sansLettres(ligne(deux(x.seul))), batterie, '', accordsDe(deux(x.seul)))),
    ],
    valide: [`${x.id}-1`],
  };
}

export const parcoursSlap = (groupe: Groupe): PracticePath => ({
  id: 'slap', nom: 'Slap', texte: 'Frapper avec le pouce, tirer avec l’index : du premier coup de pouce jusqu’à « Men in Black ». Facultatif, plutôt à partir du mois 4.',
  niveaux: ETAPES.map((n) => ({ nom: n.nom, etapes: n.etapes.map((x) => etapeSlap(x, groupe)) })),
});
