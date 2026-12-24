/**
 * Parcours libres : Rythme, Gammes, Technique. On les suit quand on veut, dans l'ordre ou non, à côté du programme.
 *
 * Ordre du rythme : guidé par les épreuves de Trinity (Rock & Pop Bass), RSL et ABRSM ; ordre des gammes : Rockschool et StudyBass.
 * Les exercices sont originaux. Les vitesses et les critères sont des choix de ce parcours, pas des normes.
 */
import type { PathStep, PracticePath } from '../src/features/pedagogy/courseModel.ts';
import { alphaTex, grid } from './bassNotation.ts';
import { DRUM, PIANO } from './morceauIntegre.ts';
import { TECHNIQUE } from './technique.ts';

const paliers = ([a, b]: [number, number]) => [0, 1, 2, 3].map((i) => (i === 3 ? b : Math.round((a + ((b - a) * i) / 3) / 2) * 2)).filter((v, i, t) => t.indexOf(v) === i);

const K = '(KickHit HiHatClosed)'; const S = '(SnareHit HiHatClosed)'; const H = 'HiHatClosed';
const BATTERIE: Record<string, string> = {
  ...DRUM,
  douze: `${K}.8 ${H}.8 ${H}.8 ${S}.8 ${H}.8 ${H}.8 ${K}.8 ${H}.8 ${H}.8 ${S}.8 ${H}.8 ${H}.8`,
  cinq: `${K}.4 ${H}.4 ${H}.4 ${S}.4 ${H}.4`,
  sept: `${K}.8 ${H}.8 ${S}.8 ${H}.8 ${K}.8 ${S}.8 ${H}.8`,
};

/** Basse accompagnée d'une batterie et, si les accords sont donnés, d'un clavier. */
function groupe(titre: string, bpm: number, basse: string, batterie: string, mesure: string, accords?: string[]): string {
  const ts = mesure ? `\\ts (${mesure}) ` : '';
  const n = basse.split(' | ').length;
  return [
    `\\title "${titre}"`, `\\tempo ${bpm}`, '.',
    '\\track "Basse"', '\\staff {tabs score}', '\\tuning G2 D2 A1 E1', '\\instrument 33', ts + basse,
    ...(accords ? ['\\track "Accords"', '\\staff {score}', '\\tuning piano', '\\instrument 4', ts + accords.map((c) => {
      if (!PIANO[c]) throw new Error(`Accord inconnu : ${c}`);
      return `(${PIANO[c]}).1`;
    }).join(' | ')] : []),
    '\\track "Batterie"', '\\staff {score}', '\\instrument percussion', '\\articulation defaults', ts + Array(n).fill(BATTERIE[batterie]).join(' | '),
  ].join('\n');
}

// ───────────── Rythme ─────────────
type Rythme = [n: number, nom: string, rythme: string, compter: string, erreur: string, critere: string, bpm: [number, number], mesure: string, batterie: string, morceau?: number];
const RYTHMES: Rythme[] = [
  [1, 'Noires, blanches, ronde', '1/4 1 1 1 | 1/2 1 | 1/1 | 1/2 1/4 1', '1 2 3 4 · 1 (2) 3 (4) · 1 (2 3 4) · 1 (2) 3 4', 'Couper la note longue avant la fin.', '4 boucles : chaque note tient jusqu’à la suivante.', [50, 80], '', 'rock', 1],
  [2, 'Le soupir : un temps de silence', '1/4 r 1 r | r 1 r 1', '1 (chut) 3 (chut) · (chut) 2 (chut) 4', 'Laisser sonner la corde pendant le silence.', '4 boucles : silence vraiment muet, pied régulier.', [50, 80], '', 'rock', 2],
  [3, 'Les croches', '1/8 1 1 1 1 1 1 1', '1 et 2 et 3 et 4 et', 'Le « et » arrive trop tôt.', '4 boucles avec des « et » au milieu exact.', [46, 72], '', 'rock', 3],
  [4, 'Noire et deux croches', '1/4 1/8 1 1/4 1/8 1', '1 · 2 et · 3 · 4 et', 'Accélérer sur les croches.', '4 boucles sans que le tempo bouge.', [46, 72], '', 'rock'],
  [5, 'La mesure à trois temps', '1/2. | 1/4 1/8 1 1/4', '1 (2 3) · 1 · 2 et · 3', 'Ajouter un quatrième temps.', '4 boucles : le « 1 » revient toujours au bon moment.', [60, 96], '3 4', 'valse', 10],
  [6, 'Le contretemps', 'r/8 1 r 1 r 1 r 1 | 1/4 r/2.', '(1) et (2) et (3) et (4) et · 1', 'Glisser sur le temps sans s’en rendre compte.', '4 boucles : le « 1 » final tombe sur le clic.', [54, 84], '', 'rock'],
  [7, 'Noire pointée et croche', '1/4. 1/8 1/4. 1/8', '1 (et 2) ET · 3 (et 4) ET', 'Jouer la croche sur le temps 2 ou 4.', '4 boucles : la croche tombe entre deux clics.', [56, 90], '', 'rock', 7],
  [8, 'La syncope', '1/8 1/4 1/4 1/4 1/8', '1 ET (2) ET (3) ET (4) ET', 'Rejouer la note sur le temps.', '4 boucles : le pied tape 2, 3 et 4 sans note.', [50, 84], '', 'rock'],
  [9, 'La note tenue par-dessus la barre', '1/4 1 1 1/8 1 | ~/8 1/8 1/4 1 1', '1 2 3 4 ET · (1) et 2 3 4', 'Réattaquer la note sur le 1.', '4 boucles : rien ne sonne de nouveau sur le 1.', [50, 80], '', 'rock'],
  [10, 'Trois, trois, deux', '1/4. 1/4. 1/4', '1 (et 2) ET (3 et) 4', 'Faire trois notes égales, comme un triolet.', '4 boucles : la dernière note tombe sur le temps 4.', [60, 96], '', 'rock'],
  [11, 'Style rock', '1/8 1 r 1 1 1 r 1', '1 et (2) et 3 et (4) et', 'Remplir les trous des temps 2 et 4.', '8 mesures avec la batterie, trous muets.', [56, 84], '', 'rock'],
  [12, 'Style reggae', 'r/4 1/8 1 1/4 r', '(1) · 2 et · 3 · (4)', 'Jouer le temps 1 par habitude.', '8 mesures : temps 1 vide, temps 3 bien posé.', [60, 80], '', 'onedrop', 17],
  [13, 'Style disco', '1/8 8 1 8 1 8 1 8', '1 et 2 et 3 et 4 et', 'L’octave plus forte que la note grave.', '8 mesures, toutes les notes de même longueur.', [56, 84], '', 'disco', 18],
  [14, 'Style bossa', '1/4. 5/8 5/4. 1/8 | 1/4 r/8 5 5/4. 1/8', '1 (et 2) ET · 3 (et 4) ET · 1 (2) ET · 3 (et 4) ET', 'Balancer les croches : ici elles restent droites.', '8 mesures souples, la croche courte et légère.', [60, 110], '', 'calme'],
  [15, 'Quatre doubles croches', '1/16 1 1 1 1/4 1/16 1 1 1 1/4', '1 e et a · 2 · 3 e et a · 4', 'Se crisper et accélérer.', '4 boucles, quatre notes égales, main souple.', [44, 70], '', 'rock'],
  [16, 'Deux doubles et une croche', '1/16 1 1/8 1/4 1/16 1 1/8 1/4', '1 e ET · 2 · 3 e ET · 4', 'En faire un triolet.', '4 boucles : le « et » reste au milieu du temps.', [44, 72], '', 'rock', 14],
  [17, 'Une croche et deux doubles (galop)', '1/8 1/16 1 1/4 1/8 1/16 1 1/4', '1 ET a · 2 · 3 ET a · 4', 'Coller les deux doubles au temps suivant.', '4 boucles : le « et » tombe juste.', [44, 76], '', 'rock', 16],
  [18, 'Le triolet', '1/8t 1 1 1/4 1/8t 1 1 1/4', 'tri-o-let · 2 · tri-o-let · 4', 'Jouer deux notes rapides et une longue.', '4 boucles, trois notes de même durée.', [44, 72], '', 'rock'],
  [19, 'Le shuffle (blues)', '1/4t 1/8t 1/4t 1/8t 1/4t 1/8t 1/4t 1/8t', 'TRI (o) LET, quatre fois', 'Revenir à des croches droites.', '12 mesures de blues sans perdre le balancement.', [56, 100], '', 'shuffle', 13],
  [20, 'Le swing', '1/4 1/4t 1/8t 1/4 1/4t 1/8t', '1 · DEUX (o) let · 3 · QUATRE (o) let', 'Croire que le balancement est toujours le même.', '8 mesures : noires égales, petite note légère.', [70, 120], '', 'shuffle'],
  [21, 'Le 6/8', '1/4. 1/8 1 1 | 1/4 1/8 1/4 1/8', '1 (2 3) 4 5 6 · 1 (2) 3 4 (5) 6', 'Compter trois temps au lieu de deux.', '4 boucles : le pied tape seulement sur 1 et 4.', [60, 99], '6 8', 'sixhuit', 20],
  [22, 'Le 12/8 (blues lent)', '1/4. 1/4 1/8 1/4. 1/4 1/8', '1 (o let) · 2 (o) let · 3 (o let) · 4 (o) let', 'Presser parce que c’est lent.', '4 boucles : quatre temps larges et égaux.', [60, 99], '12 8', 'douze'],
  [23, 'Croche pointée et double', '1/8. 1/16 1/4 1/8. 1/16 1/4', '1 (e et) a · 2 · 3 (e et) a · 4', 'En faire un shuffle.', '2 mesures ainsi, 2 en shuffle : la différence s’entend.', [46, 72], '', 'rock', 19],
  [24, 'Double et croche pointée', '1/16 1/8. 1/4 1/16 1/8. 1/4', '1 e (et a) · 2 · 3 e (et a) · 4', 'Mettre l’accent sur la deuxième note.', '4 boucles : la première note est sur le clic.', [44, 68], '', 'rock'],
  [25, 'Double, croche, double', '1/16 1/8 1/16 1/4 1/16 1/8 1/16 1/4', '1 E (et) a · 2 · 3 E (et) a · 4', 'Rejouer le « et ».', '4 boucles : les temps 2 et 4 restent justes.', [42, 66], '', 'rock'],
  [26, 'Les quatre places du temps', '1/16 r/8. r/16 1 r/8 r/8 1/16 r r/8. 1/16', '1 (e et a) · (2) e (et a) · (3 e) ET (a) · (4 e et) a', 'Attendre d’entendre le clic pour jouer.', '4 boucles : chaque note à sa place, sans hésiter.', [40, 60], '', 'rock'],
  [27, 'Style funk', '1/8. 1/16 r/8 1 r/16 1 1/8 1/4', '1 (e et) a · (2 e) ET · (3) e ET · 4', 'Jouer plus fort pour tenir le tempo.', '8 mesures légères, silences muets.', [50, 84], '', 'funk'],
  [28, 'Le 5/4', '1/4 1 1 1 1 | 1/4. 1/8 1/4 1 1', '1 2 3 · 1 2', 'Ajouter un sixième temps.', '4 boucles en sentant 3 + 2.', [60, 100], '5 4', 'cinq'],
  [29, 'Le 7/8', '1/4 1 1/4 1/8 | 1/8 1 1 1 1 1 1', '1 2 · 1 2 · 1 2 3', 'Arrondir à huit croches.', '4 boucles en sentant 2 + 2 + 3.', [40, 66], '7 8', 'sept'],
  [30, 'Trois contre deux', '1/4t 1 1 1/2 | 1/4t 1 1 1/4 1', 'TRI o LET tri O let · 3 (4)', 'Jouer noire pointée, noire pointée, noire.', '4 boucles : le pied garde ses deux temps.', [50, 76], '', 'rock'],
];
const NIVEAUX_RYTHME: [string, number][] = [['Noires et croches', 5], ['Contretemps et premiers styles', 14], ['Doubles croches', 17], ['Triolets, shuffle et 6/8', 22], ['Placements précis', 27], ['Rythmes rares', 30]];

function etapeRythme([n, nom, rythme, compter, erreur, critere, bpm, mesure, batterie, morceau]: Rythme): PathStep {
  const id = `r${String(n).padStart(2, '0')}`;
  const motif = rythme.split(' | ');
  const total = motif.length === 1 ? 4 : motif.length === 2 ? 4 : motif.length;
  const v = paliers(bpm);
  const surMi = groupe(nom, v[0], grid(Array(total).fill('E').join(' '), motif), batterie, mesure);
  // Chaque accord dure un motif entier : une note liée ne change donc jamais d'accord.
  const racines = ['G', 'C', 'D', 'G'].flatMap((c) => Array<string>(motif.length).fill(c));
  const exo = (k: number, titre: string, description: string, tex: string) => ({ id: `${id}-${k}`, nom: titre, description, alphaTex: tex, paliers: v });
  return {
    id, nom, erreur, critere, morceau,
    infos: [{ label: 'Compte', texte: compter }, ...(n === 1 ? [{ label: 'Durées', texte: 'Noire = 1 temps, blanche = 2, ronde = 4.' }] : []), ...(mesure ? [{ label: 'Mesure', texte: mesure.replace(' ', '/') }] : [])],
    exercices: [
      exo(1, 'Écoute, compte et frappe', 'Pose la basse. Écoute une boucle, compte à voix haute, puis frappe le rythme dans tes mains. Ce qui est entre parenthèses se compte sans frapper.', surMi),
      exo(2, 'Joue sur une seule corde', n === 13 ? 'Mi à vide et son octave (case 2, corde de Ré), avec la batterie.' : n === 14 ? 'Mi à vide et sa quinte (case 2, corde de La), avec la batterie.' : 'Le même rythme sur la corde de Mi à vide, avec la batterie.', surMi),
      exo(3, 'Joue sur trois accords', 'Le même rythme sur Sol (case 3, corde de Mi), Do (case 3, corde de La) et Ré (case 5, corde de La).', groupe(nom, v[0], grid(racines.join(' '), motif), batterie, mesure)),
    ],
    valide: [`${id}-2`],
  };
}

// ───────────── Gammes ─────────────
interface Gamme { nom: string; degres: string; doigts: string; usage: string; bpm: [number, number]; critere: string; erreur: string; a: string; b: string; c: { accords: string; basse: string } }
const g = (r: string, p: string | string[]) => grid(r, p);
/** Deux mesures écrites, deux mesures vides pour improviser, sur un accord tenu. */
const impro = (racine: string, motif: string[], accords: string) => ({ accords, basse: `${grid(Array(motif.length).fill(racine).join(' '), motif)} | r.1 | r.1` });
const E_G_B = 'Corde de Mi · La · Ré : ';
const GAMMES: Gamme[] = [
  { nom: 'Pentatonique mineure', degres: '1 ♭3 4 5 ♭7', doigts: `${E_G_B}1-4 · 1-3 · 1-3`, usage: 'Rock, blues, et tous les accords mineurs.', bpm: [50, 70], critere: '4 boucles propres, silences nets.', erreur: 'Réciter la gamme de haut en bas : joue plutôt de petites phrases.',
    a: g('A5m A5m A5m A5m', ['1/4 b3 4/2', '5/4 b7 8/2', '8/4 b7 5/2', '4/4 b3 1/2']), b: g('A5m A5m', ['1/8 1 r b3 4/4 b3/8 1', '1/8 1 r b3 4 5 b7/4']), c: impro('A5m', ['1/4 b3 4 r', '5/8 4 b3 4 1/2'], 'Am Am Am Am') },
  { nom: 'Gamme majeure', degres: '1 2 3 4 5 6 7', doigts: `${E_G_B}2-4 · 1-2-4 · 1-3-4`, usage: 'Pop, soul, mélodies ; elle sert à nommer tout le reste.', bpm: [50, 70], critere: '4 boucles, puis la même chose en partant de La (case 5).', erreur: 'Commencer avec l’index : la main devrait alors se déplacer.',
    a: g('G G G G', ['1/8 2 3/4 2/8 3 4/4', '3/8 4 5/4 4/8 5 6/4', '5/8 6 7/4 6/8 7 8/4', '8/4 5 3 1']), b: g('G G G G', ['3/4 4/8 5 5/4 3', '2/4 3/8 4 4/4 2', '1/4 2/8 3 5/4 4', '3/4 2 1/2']), c: impro('G', ['3/4 4/8 5 5/4 3', '2/4 3/8 2 1/2'], 'G G G G') },
  { nom: 'Accords majeurs et mineurs', degres: '1 3 5 · 1 ♭3 5', doigts: 'Majeur : 2 · 1-4. Mineur : 1-4 · 3', usage: 'Suivre n’importe quelle grille de chanson.', bpm: [50, 70], critere: '4 boucles sans tierce fausse.', erreur: 'Jouer une tierce majeure sur un accord mineur : annonce l’accord avant de le jouer.',
    a: g('G A5m C D', '1/4. 3/8 5/4 8'), b: g('G A5m C D', '8/8 5 3 5 1/2'), c: { accords: 'G Am C D', basse: `${grid('G A5m', '1/4. 3/8 5/4 8')} | r.1 | r.1` } },
  { nom: 'Pentatonique majeure', degres: '1 2 3 5 6', doigts: `${E_G_B}2-4 · 1-4 · 1-4`, usage: 'Soul, country, refrains lumineux.', bpm: [54, 74], critere: '4 boucles, le 6e degré bien juste.', erreur: 'Ajouter le 4 ou le 7 : cette gamme n’a que cinq notes.',
    a: g('G C D G', ['1/8 1 3 5 6/4 5', '8/8 6 5 3 1/4 r']), b: g('G G', ['1/4. 2/8 3/4 5', '6/4. 5/8 3/2']), c: impro('G', ['1/4. 2/8 3/4 5', '6/4. 5/8 3/2'], 'G G G G') },
  { nom: 'Gamme mineure naturelle', degres: '1 2 ♭3 4 5 ♭6 ♭7', doigts: `${E_G_B}1-3-4 · 1-3-4 · 1-3`, usage: 'Rock et ballades en mineur.', bpm: [54, 78], critere: '4 boucles : on entend la couleur du ♭6.', erreur: 'Jouer le 6e degré de la gamme majeure par habitude.',
    a: g('A5m A5m A5m A5m', ['1/8 2 b3/4 5 b6/8 5', '4/8 b3 2/4 1/2', '8/4 b7 b6 5', '4/8 b3 2 b3 1/2']), b: g('A5m A5m A5m A5m', ['8/4 b7/8 b6 5/2', '4/4 b3/8 2 1/2', '5/4 b6 5 b3', '2/4 b3 1/2']), c: impro('A5m', ['1/8 2 b3/4 5 b6/8 5', '4/8 b3 2/4 1/2'], 'Am Am Am Am') },
  { nom: 'Gamme chromatique', degres: 'Les 12 notes, demi-ton par demi-ton', doigts: '1-2-3-4 sur chaque corde ; la main recule d’une case à chaque corde', usage: 'Notes d’approche, lignes de blues et de jazz.', bpm: [58, 78], critere: 'L’approche tombe exactement sur le temps 4.', erreur: 'Oublier de reculer la main en changeant de corde.',
    a: '3.4.4 4.4.4 5.4.4 6.4.4 | 2.3.4 3.3.4 4.3.4 5.3.4 | 1.2.4 2.2.4 3.2.4 4.2.4 | 5.2.1', b: g('A5 D E7 A5', ['1/4 1 5 <', '1/4 5 8 >']), c: { accords: 'A D E A', basse: `${grid('A5 D', '1/4 1 5 <')} | r.1 | r.1` } },
  { nom: 'Gamme blues', degres: '1 ♭3 4 ♭5 5 ♭7', doigts: `${E_G_B}1-4 · 1-2-3 · 1-3`, usage: 'Blues, rock, funk.', bpm: [58, 78], critere: 'La ♭5 ne fait que passer : elle mène toujours au 4 ou au 5.', erreur: 'S’arrêter sur la ♭5.',
    a: g('A5m A5m A5m A5m', ['1/8 b3 4 b5 5/2', '8/8 b7 5 b5 4/4 r', '1/8 1 b3 4 b5 4 b3 1', '1/2 r']), b: g('A5m A5m', ['1/4 r/8 b3 4 b5 5/4', 'b7/8 5 4 b3 1/4 r']), c: impro('A5m', ['1/4 r/8 b3 4 b5 5/4', 'b7/8 5 4 b3 1/4 r'], 'Am Am Am Am') },
  { nom: 'Arpège de septième', degres: '1 3 5 ♭7', doigts: `${E_G_B}2 · 1-4 · 2-4`, usage: 'Blues et funk : A7, D7, E7.', bpm: [58, 78], critere: 'Une grille entière sans arrêt.', erreur: 'Jouer la 7e majeure, une case trop haut.',
    a: g('A5 D E7 A5', '1/4 3 5 b7'), b: g('A5 D E7 A5', '1/8 1 r b7 8/4 5'), c: { accords: 'A7 D7 E7 A7', basse: `${grid('A5 D', '1/8 1 r b7 8/4 5')} | r.1 | r.1` } },
  { nom: 'Mode mixolydien', degres: '1 2 3 4 5 6 ♭7', doigts: `${E_G_B}2-4 · 1-2-4 · 1-2-4`, usage: 'La gamme majeure des accords de septième : funk, rock, blues.', bpm: [58, 78], critere: 'On entend la ♭7 à chaque passage.', erreur: 'Retomber dans la gamme majeure en montant à la 7e.',
    a: g('G G', ['1/8 1 3 4 5/4 b7', '8/8 b7 6 5 3/4 1']), b: g('G G', ['1/8 r/16 1 3/8 4 5 b7 8/4', '8/8 b7 r 5 3 4 1/4']), c: impro('G', ['1/8 1 3 4 5/4 b7', '8/8 b7 6 5 3/4 1'], 'G G G G') },
  { nom: 'Arpèges m7 et maj7', degres: '1 ♭3 5 ♭7 · 1 3 5 7', doigts: 'm7 : 1-4 · 3 · 1-3. maj7 : 2 · 1-4 · 3-4', usage: 'Soul, jazz, bossa.', bpm: [58, 78], critere: 'Tu nommes chaque accord avant de le jouer.', erreur: 'Confondre ♭7 et 7 : une seule case les sépare.',
    a: g('Dm G C C', ['1/4 3 5 b7', '1/4 3 5 b7', '1/4 3 5 7', '8/4 5 1/2']), b: g('Dm G C C', ['1/4. b7/8 5/4 3', '1/4. b7/8 5/4 3', '1/4. 7/8 5/4 3', '1/2 r']), c: { accords: 'Dm G C C', basse: `${grid('Dm G', '1/4. b7/8 5/4 3')} | r.1 | r.1` } },
  { nom: 'Mode dorien', degres: '1 2 ♭3 4 5 6 ♭7', doigts: `${E_G_B}1-3-4 · 1-3 · 1-2-4, en reculant d’une case sur la corde de Ré`, usage: 'Funk et soul en mineur.', bpm: [58, 80], critere: 'On entend le 6e degré : plus clair que le ♭6 du mineur naturel.', erreur: 'Jouer ♭6 par habitude.',
    a: g('A5m A5m', ['1/8 1 r 6 5/4 b3', '4/8 5 6 b7 8/4 r']), b: g('A5m A5m', ['1/16 1 r/8 b3 4 5 6 b7 r', '8/8 r b7 6 5 b3 1/4']), c: impro('A5m', ['1/8 1 r 6 5/4 b3', '4/8 5 6 b7 8/4 r'], 'Am D Am D') },
  { nom: 'Gamme mineure harmonique', degres: '1 2 ♭3 4 5 ♭6 7', doigts: `${E_G_B}1-3-4 · 1-3-4 · 2-3`, usage: 'Le passage de l’accord de tension au repos, en mineur.', bpm: [58, 78], critere: 'La 7e monte vers l’octave.', erreur: 'Étirer la main entre ♭6 et 7 : change de corde.',
    a: g('A5m A5m A5m A5m', ['1/8 2 b3 4 5 b6 7 8', '8/8 7 b6 5 4/4 b3', '2/8 b3 4 5 b6/4 7', '8/2 1']), b: g('E7 A5m', ['1/8 3 5 b7 8/2', '1/4 b3 5 8']), c: impro('A5m', ['1/8 2 b3 4 5 b6 7 8', '8/8 7 b6 5 4/4 b3'], 'Am Am E Am') },
  { nom: 'Arpège m7♭5', degres: '1 ♭3 ♭5 ♭7', doigts: 'Depuis Si (case 7, corde de Mi) : 1-4 · 2 · 1-3', usage: 'Le deuxième accord des grilles de jazz en mineur.', bpm: [58, 78], critere: 'La grille Si – Mi – La mineur de mémoire.', erreur: 'Jouer la quinte juste, une case trop haut.',
    a: g('B7m E7 A5m A5m', ['1/4 3 b5 b7', '1/4 3 5 b7', '1/4 3 5 b7', '1/1']), b: g('B7m E7 A5m A5m', ['b7/8 b5 3 1 b5/2', 'b7/8 5 3 1 3/2', '8/8 5 3 5 1/2', '1/2 r']), c: { accords: '', basse: `${grid('B7m E7', ['1/4 3 b5 b7', '1/4 3 5 b7'])} | r.1 | r.1` } },
  { nom: 'Pentatonique mineure sur 2 octaves', degres: '1 ♭3 4 5 ♭7, deux fois', doigts: 'L’index glisse de la case 5 à la case 7 pour monter d’une position', usage: 'Longs riffs, fills et solos.', bpm: [58, 78], critere: 'Le changement de position ne s’entend pas.', erreur: 'Se précipiter au moment du déplacement.',
    a: '5.4.8 8.4.8 5.3.8 7.3.8 5.2.8 7.2.8 10.2.8 7.1.8 | 9.1.8 12.1.8 14.1.4 12.1.8 9.1.8 r.4', b: '5.4.4 7.3.8 5.3.8 8.4.4 r.4 | 7.2.4 10.2.8 7.1.8 9.1.4 r.4', c: { accords: 'Am Am Am Am', basse: '5.4.4 7.3.8 5.3.8 8.4.4 r.4 | 7.2.4 10.2.8 7.1.8 9.1.4 r.4 | r.1 | r.1' } },
  { nom: 'Gamme majeure sur 2 octaves', degres: '1 2 3 4 5 6 7, deux fois', doigts: 'Regarde la case d’arrivée avant de déplacer la main', usage: 'Mélodies et lignes chantantes.', bpm: [58, 78], critere: 'Quinze notes égales, sans trou aux déplacements.', erreur: 'Garder le pouce accroché au même endroit.',
    a: '3.4.8 5.4.8 2.3.8 3.3.8 5.3.8 2.2.8 4.2.8 5.2.8 | 7.2.8 9.2.8 10.2.8 7.1.8 9.1.8 11.1.8 12.1.4', b: '3.4.8 2.3.8 5.3.4 5.2.2 | 5.2.8 9.2.8 7.1.4 12.1.2', c: { accords: 'G G G G', basse: '3.4.8 2.3.8 5.3.4 5.2.2 | 5.2.8 9.2.8 7.1.4 12.1.2 | r.1 | r.1' } },
  { nom: 'Tout le manche', degres: 'La même phrase à quatre endroits', doigts: 'Repère d’abord chaque La : corde de La à vide, Mi case 5, Ré case 7, La case 12', usage: 'Improviser n’importe où, sans chercher.', bpm: [68, 96], critere: 'Les quatre endroits sans regarder l’écran.', erreur: 'Compter les cases au lieu de repérer la fondamentale.',
    a: '0.3.8 3.3.8 0.2.4 2.2.4 r.4 | 5.4.8 8.4.8 5.3.4 7.3.4 r.4 | 7.2.8 10.2.8 7.1.4 9.1.4 r.4 | 12.3.8 15.3.8 12.2.4 14.2.4 r.4', b: '8.4.4 5.3.8 7.3.8 5.2.4 7.2.4 | 7.2.8 5.2.8 7.3.4 8.4.2 | 8.4.4 5.3.8 7.3.8 5.2.4 7.2.4 | 5.2.8 7.3.8 8.4.4 5.4.2', c: { accords: 'Am Am Am Am', basse: '0.3.8 3.3.8 0.2.4 2.2.4 r.4 | 5.4.8 8.4.8 5.3.4 7.3.4 r.4 | r.1 | r.1' } },
];
const NIVEAUX_GAMMES: [string, number][] = [['Les trois bases', 3], ['Majeur, mineur, chromatique', 6], ['Blues et funk', 9], ['Couleurs', 13], ['Tout le manche', 16]];

const ORDRE_GAMMES = [1, 3, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 13, 14, 16];

function etapeGamme(x: Gamme, i: number): PathStep {
  // Identifiants fixes : changer l'ordre des étapes ne mélange pas les réussites déjà enregistrées.
  const id = `g${String(ORDRE_GAMMES[i]).padStart(2, '0')}`;
  const v = paliers(x.bpm);
  const exo = (k: number, nom: string, description: string, tex: string) => ({ id: `${id}-${k}`, nom, description, alphaTex: tex, paliers: v });
  return {
    id, nom: x.nom, erreur: x.erreur, critere: x.critere,
    infos: [{ label: 'Degrés', texte: x.degres }, { label: 'Doigts', texte: x.doigts }, { label: 'Pour jouer', texte: x.usage }, ...(i < 3 ? [{ label: 'Lire', texte: 'Degrés : 1 est la note de départ ; ♭ veut dire un demi-ton plus bas. Doigts : 1 index, 2 majeur, 3 annulaire, 4 auriculaire.' }] : [])],
    exercices: [
      exo(1, 'Première phrase', 'Nomme les degrés pendant que tu joues.', alphaTex(x.nom, v[0], x.a)),
      exo(2, 'Deuxième phrase', 'Même gamme, autre musique. Cherche à la faire chanter.', alphaTex(x.nom, v[0], x.b)),
      exo(3, 'À toi d’inventer', 'Deux mesures écrites, deux mesures vides : réponds avec les notes de la gamme, et finis sur la fondamentale.', groupe(x.nom, v[0], x.c.basse, 'calme', '', x.c.accords ? x.c.accords.split(' ') : undefined)),
    ],
    valide: [`${id}-1`, `${id}-2`],
  };
}

// ───────────── Technique ─────────────
const NOMS_TECHNIQUE = ['Les deux mains se posent', 'Se déplacer sans forcer', 'Son et propreté', 'Accents et positions', 'Notes liées et étouffées', 'Endurance et phrases'];

function etapeTechnique(x: (typeof TECHNIQUE)[number]): PathStep {
  return {
    id: x.id, nom: x.nom, erreur: `${x.erreur[0]} : ${x.erreur[1].charAt(0).toLowerCase()}${x.erreur[1].slice(1)}`, critere: x.critere,
    infos: [{ label: 'But', texte: x.but }, { label: 'Doigts', texte: x.doigte }, { label: 'Repère', texte: x.repere }],
    exercices: [{ id: `${x.id}-1`, nom: 'L’exercice', description: x.consigne, alphaTex: alphaTex(x.nom, x.bpm[0], x.tex), paliers: paliers(x.bpm) }],
    valide: [`${x.id}-1`],
  };
}

const decoupe = (etapes: PathStep[], niveaux: [string, number][]) => niveaux.map(([nom, fin], i) => ({ nom, etapes: etapes.slice(i ? niveaux[i - 1][1] : 0, fin) }));

export const PARCOURS_LIBRES: PracticePath[] = [
  { id: 'rythme', nom: 'Rythme', texte: 'Des noires jusqu’aux mesures à 5 et 7 temps. Une seule corde suffit presque partout.', niveaux: decoupe(RYTHMES.map(etapeRythme), NIVEAUX_RYTHME) },
  { id: 'gammes', nom: 'Gammes', texte: 'Gammes et arpèges (les notes d’un accord, jouées une par une), avec de vraies phrases et des moments pour improviser.', niveaux: decoupe(GAMMES.map(etapeGamme), NIVEAUX_GAMMES) },
  { id: 'technique', nom: 'Technique', texte: 'De courts exercices pour les deux mains : trois minutes suffisent.', niveaux: NOMS_TECHNIQUE.map((nom, i) => ({ nom, etapes: TECHNIQUE.filter((x) => x.niveau === i + 1).map(etapeTechnique) })) },
];
