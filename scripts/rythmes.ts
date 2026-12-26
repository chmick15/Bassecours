/**
 * Les rythmes du parcours libre. Même chemin pour chacun : écouter et frapper, jouer sur une corde, suivre des accords,
 * jouer une vraie ligne, puis inventer. `bref`, le piège et le but parlent sans vocabulaire : le nom savant est dans le titre.
 */
import type { PathStep, RhythmBar, RhythmFigure, ScoreNote } from '../src/features/pedagogy/courseModel.ts';
import { grid } from './bassNotation.ts';
import { avecDoigts, parMesure } from './doigts.ts';

interface Rythme { n: number; nom: string; bref: string; motif: string; erreur: string; critere: string; bpm: [number, number]; mesure: string; batterie: string; morceau?: number }
const r = (n: number, nom: string, motif: string, bpm: [number, number], bref: string, erreur: string, critere: string, batterie = 'rock', mesure = '', morceau?: number): Rythme => ({ n, nom, motif, bpm, bref, erreur, critere, batterie, mesure, morceau });

export const RYTHMES: Rythme[] = [
  r(1, 'Noires, blanches, ronde', '1/4 1 1 1 | 1/2 1 | 1/1 | 1/2 1/4 1', [50, 80], 'Des notes courtes, moyennes et longues. La noire dure 1 temps, la blanche 2 temps, la ronde 4 temps.', 'Couper la note longue trop tôt : continue à compter pendant qu’elle sonne.', 'Chaque note dure jusqu’à la suivante.', 'rock', '', 1),
  r(2, 'Le soupir : un temps de silence', '1/4 r 1 r | r 1 r 1', [50, 80], 'Tu joues un temps, tu te tais un temps. Le silence se compte comme une note.', 'Laisser sonner la corde pendant le silence : pose la main dessus.', 'Pendant les silences, on n’entend plus aucune corde.', 'rock', '', 2),
  r(3, 'Les croches', '1/8 1 1 1 1 1 1 1', [46, 72], 'Deux notes par temps, bien égales. Dis « 1 et 2 et 3 et 4 et » : tu joues sur chaque mot.', 'Jouer le « et » trop tôt : il tombe juste au milieu, entre deux temps.', 'Toutes les notes ont la même longueur.', 'rock', '', 3),
  r(4, 'Noire et deux croches', '1/4 1/8 1 1/4 1/8 1', [46, 72], 'Une note, puis deux plus rapides. Le temps ne change pas de vitesse, il se remplit.', 'Accélérer quand les notes rapides arrivent.', 'Ton pied tape toujours à la même vitesse.'),
  r(5, 'La mesure à trois temps', '1/2. | 1/4 1/8 1 1/4', [60, 96], 'On compte jusqu’à 3 au lieu de 4 : c’est la valse. « 1, 2, 3 », et on recommence.', 'Ajouter un quatrième temps par habitude.', 'Le « 1 » revient toujours au bon moment.', 'valse', '3 4', 10),
  r(6, 'Le contretemps', 'r/8 1 r 1 r 1 r 1 | 1/4 r/2.', [54, 84], 'Ton pied tape les temps, et toi tu joues entre deux coups de pied, sur les « et ».', 'Revenir sur les temps sans s’en rendre compte.', 'La dernière note, sur le « 1 », tombe avec la grosse caisse.'),
  r(7, 'Noire pointée et croche', '1/4. 1/8 1/4. 1/8', [56, 90], 'Une note longue, puis une courte. Dis « loooong – court » : la courte arrive sur le « et ».', 'Jouer la note courte sur le temps 2, alors qu’elle arrive juste après.', 'La note courte tombe entre deux coups de pied.', 'rock', '', 7),
  r(8, 'La syncope', '1/8 1/4 1/4 1/4 1/8', [50, 84], 'Tu pars sur le « 1 », puis tu joues seulement entre les temps, en laissant durer chaque note.', 'Rejouer une note quand ton pied tape : elle doit seulement continuer à sonner.', 'Ton pied tape 2, 3 et 4 sans que tu joues.'),
  r(9, 'La note tenue par-dessus la barre', '1/4 1 1 1/8 1 | ~/8 1/8 1/4 1 1', [50, 80], 'La dernière note de la mesure continue à sonner dans la mesure suivante. Tu ne la rejoues pas.', 'Rejouer la note sur le « 1 » suivant.', 'Aucune nouvelle note sur le « 1 » de la deuxième mesure.'),
  r(10, 'Trois, trois, deux', '1/4. 1/4. 1/4', [60, 96], 'Trois notes par mesure : deux longues et une plus courte. On l’entend partout dans la pop et les musiques latines.', 'Faire trois notes de même longueur : la dernière est plus courte.', 'La troisième note tombe pile sur le temps 4.'),
  r(11, 'Style rock', '1/8 1 r 1 1 1 r 1', [56, 84], 'Des notes rapides avec deux trous. Ce sont les trous qui donnent envie de bouger la tête.', 'Remplir les trous des temps 2 et 4 : la caisse claire, le tambour sec, y joue déjà.', 'Tes deux silences laissent entendre la caisse claire.'),
  r(12, 'Style reggae', 'r/4 1/8 1 1/4 r', [60, 80], 'Le premier temps reste vide : tu entres juste après. C’est ce vide qui fait le reggae.', 'Jouer sur le « 1 » par habitude : compte-le dans ta tête.', 'Rien sur le « 1 », et une note bien posée sur le « 3 ».', 'onedrop', '', 17),
  r(13, 'Style disco', '1/8 8 1 8 1 8 1 8', [56, 84], 'Une note grave, puis la même en plus aigu, sans arrêt. C’est le moteur des musiques de danse.', 'Jouer la note aiguë plus fort que la grave.', 'Toutes les notes ont la même longueur et la même force.', 'disco', '', 18),
  r(14, 'Style bossa', '1/4. 5/8 5/4. 1/8 | 1/4 r/8 5 5/4. 1/8', [60, 110], 'Une note longue, une note courte, très souple. Elle vient du Brésil et se joue doucement.', 'Jouer trop fort : la petite note doit rester légère.', 'La ligne reste souple et ne s’accélère pas.', 'calme'),
  r(15, 'Quatre doubles croches', '1/16 1 1 1 1/4 1/16 1 1 1 1/4', [44, 70], 'Quatre notes rapides dans un temps, puis une note pour te reposer. Dis « 1 e et a ».', 'Serrer la main et accélérer : ralentis dès que ça durcit.', 'Les quatre notes sont égales et ta main reste souple.'),
  r(16, 'Deux doubles et une croche', '1/16 1 1/8 1/4 1/16 1 1/8 1/4', [44, 72], 'Court, court, long. Dis « 1 e et » : les deux premières sont rapides, la troisième se pose.', 'Faire trois notes égales : la dernière est deux fois plus longue.', 'La troisième note tombe juste au milieu du temps.', 'rock', '', 14),
  r(17, 'Une croche et deux doubles (galop)', '1/8 1/16 1 1/4 1/8 1/16 1 1/4', [44, 76], 'Long, court, court : le bruit d’un cheval au galop. Dis « 1 et a ».', 'Coller les deux notes rapides au temps suivant.', 'On entend le galop, puis une vraie pause.', 'rock', '', 16),
  r(18, 'Le triolet', '1/8t 1 1 1/4 1/8t 1 1 1/4', [44, 72], 'Trois notes égales dans un seul temps. Dis « tri-o-let », une note par syllabe ; sur le dessin, « tri » est le numéro du temps.', 'Jouer deux notes rapides et une longue : les trois sont pareilles.', 'Les trois notes durent exactement autant.'),
  r(19, 'Le shuffle (blues)', '1/4t 1/8t 1/4t 1/8t 1/4t 1/8t 1/4t 1/8t', [56, 100], 'Ça balance : long, court, long, court, comme quelqu’un qui boite. C’est le rythme du blues.', 'Revenir à des notes égales quand tu te fatigues.', 'Le balancement tient jusqu’à la dernière mesure.', 'shuffle', '', 13),
  r(20, 'Le swing', '1/4 1/4t 1/8t 1/4 1/4t 1/8t', [70, 120], 'Une note tranquille, puis un petit balancement. C’est la marche du jazz.', 'Jouer la petite note trop fort : on doit presque la deviner.', 'Les quatre temps restent réguliers comme des pas.', 'shuffle'),
  r(21, 'Le 6/8', '1/4. 1/8 1 1 | 1/4 1/8 1/4 1/8', [60, 99], 'Six petites notes par mesure, en deux paquets de trois. On se balance comme dans une berceuse.', 'Taper du pied sur chaque note : il tape seulement sur 1 et 4.', 'Ton pied tape deux fois par mesure, sans se presser.', 'sixhuit', '6 8', 20),
  r(22, 'Le 12/8 (blues lent)', '1/4. 1/4 1/8 1/4. 1/4 1/8', [60, 99], 'Quatre temps très larges, coupés chacun en trois. C’est le blues lent, celui qui prend son temps.', 'Se presser parce que c’est lent.', 'Les quatre temps sont larges et réguliers.', 'douze', '12 8'),
  r(23, 'Croche pointée et double', '1/8. 1/16 1/4 1/8. 1/16 1/4', [46, 72], 'Une note, puis une toute petite juste avant le temps suivant. Elle tombe au dernier moment.', 'La jouer trop tôt : elle se colle presque à la note suivante.', 'La petite note arrive juste avant le temps suivant.', 'rock', '', 19),
  r(24, 'Double et croche pointée', '1/16 1/8. 1/4 1/16 1/8. 1/4', [44, 68], 'Une toute petite note sur le temps, puis une longue juste derrière. Cela claque comme un fouet.', 'Appuyer la deuxième note : c’est la première qui tombe sur le temps.', 'La première note tombe avec la batterie.'),
  r(25, 'Double, croche, double', '1/16 1/8 1/16 1/4 1/16 1/8 1/16 1/4', [42, 66], 'Court, long, court. La note longue commence juste après le temps, et passe par-dessus son milieu.', 'Rejouer une note au milieu du temps.', 'Tes notes des temps 2 et 4 restent bien en place.'),
  r(26, 'Les quatre places du temps', '1/16 r/8. r/16 1 r/8 r/8 1/16 r r/8. 1/16', [40, 60], 'Un temps a quatre places. Tu joues une seule note par temps, et elle change de place à chaque fois.', 'Attendre d’entendre la batterie pour jouer : tu seras toujours en retard.', 'Chaque note tombe à sa place, sans hésiter.'),
  r(27, 'Style funk', '1/8. 1/16 r/8 1 r/16 1 1/8 1/4', [50, 84], 'Des petites notes séparées par des silences. Tu joues peu, mais au bon endroit.', 'Jouer plus fort pour tenir : reste léger.', 'Tes silences sont vraiment muets.', 'funk'),
  r(28, 'Le 5/4', '1/4 1 1 1 1 | 1/4. 1/8 1/4 1 1', [60, 100], 'On compte jusqu’à 5. Pense-le en deux morceaux : « 1, 2, 3 », puis « 1, 2 ».', 'Ajouter un sixième temps.', 'Tu retombes sur le « 1 » avec la batterie.', 'cinq', '5 4'),
  r(29, 'Le 7/8', '1/4 1 1/4 1/8 | 1/8 1 1 1 1 1 1', [40, 66], 'Sept petites notes par mesure : deux, deux, puis trois. Il manque un petit bout, et c’est voulu.', 'Arrondir à huit : la mesure suivante arrive plus tôt que tu ne crois.', 'Tu retombes sur le « 1 » avec la batterie.', 'sept', '7 8'),
  r(30, 'Trois contre deux', '1/4t 1 1 1/2 | 1/4t 1 1 1/4 1', [50, 76], 'Trois notes égales, étalées sur deux temps. Ton pied en tape deux pendant que tu en joues trois.', 'Suivre le pied : les trois notes doivent rester égales.', 'Ton pied ne bouge pas de vitesse pendant les trois notes.'),
  // Ajoutés pour couvrir toutes les façons de remplir un temps coupé en quatre ou en trois, les mesures courantes et les danses.
  r(31, 'Blanche pointée et noire', '1/2. 1/4', [54, 84], 'Une note qui dure trois temps, puis une d’un temps. Beaucoup de ballades respirent comme ça.', 'Couper la longue après deux temps : compte « 1, 2, 3 » pendant qu’elle sonne.', 'La note du temps 4 arrive pile à l’heure.', 'calme'),
  r(40, 'La mesure à deux temps', '1/4 1/8 1 | 1/2', [60, 96], 'On compte « 1, 2 », comme deux pieds qui marchent. C’est la mesure des marches et des polkas.', 'Continuer jusqu’à 3 ou 4 par habitude.', 'Tu sens un pas fort et un pas léger.', 'deux', '2 4'),
  r(45, 'Croche, noire, croche', '1/8 1/4 1/8 1/4 1', [52, 84], 'Court, long, court, puis deux notes sur les temps. La note longue commence entre deux coups de pied.', 'Rejouer sur le temps 2 : la longue y sonne encore.', 'Ton pied tape le 2 sans que tu joues.'),
  r(46, 'Croche et noire pointée', '1/8 1/4. 1/8 1/4.', [54, 86], 'Le contraire de « long, court » : ici, la courte est devant. Dis « court – loooong ».', 'Faire deux notes égales : la deuxième dure trois fois plus.', 'La note courte tombe avec le pied, la longue juste après.'),
  r(41, 'La clave (musique cubaine)', '1/4. 1/4. 1/4 | r/4 1/4 1 r', [60, 96], 'Cinq notes sur deux mesures : trois, puis deux. À Cuba, tout le groupe s’appuie dessus.', 'Jouer le « 1 » de la deuxième mesure : il est vide.', 'Tu peux la frapper en boucle sans te demander où tu en es.', 'calme'),
  r(42, 'Style salsa', 'r/4. 5/4. 8/4', [60, 100], 'La basse évite le « 1 » : elle joue entre le 2 et le 3, puis sur le 4. C’est ce qui pousse les danseurs.', 'Retomber sur le « 1 » par habitude : laisse-le au reste du groupe.', 'Le « 1 » reste vide du début à la fin.', 'calme'),
  r(33, 'Deux doubles en fin de temps', 'r/8 1/16 1 1/4 r/8 1/16 1 1/4', [44, 70], 'Un petit silence, puis deux notes rapides qui te poussent vers le temps suivant.', 'Partir trop tôt : attends le milieu du temps.', 'Les deux petites notes mènent droit à la suivante.'),
  r(32, 'Trois doubles après un silence', 'r/16 1 1 1 1/4 r/16 1 1 1 1/4', [42, 64], 'Le temps commence par un tout petit vide, puis trois notes rapides. Comme si tu avais oublié la première.', 'Jouer sur le temps : ton pied y tape tout seul.', 'Ton pied tape d’abord, tes doigts partent juste après.'),
  r(36, 'Triolet : court, long', '1/8t 1/4t 1/4 1/8t 1/4t 1/4', [48, 76], 'Le balancement à l’envers : court, long. La longue remplit les deux derniers tiers du temps.', 'Jouer deux notes égales.', 'On entend bien court, puis long.', 'shuffle'),
  r(35, 'Triolet sans la première note', 'r/8t 1 1 1/4 r/8t 1 1 1/4', [46, 72], 'Dis « tri-o-let », mais ne joue que « o » et « let ».', 'Attendre trop longtemps : le vide ne dure qu’un tiers du temps.', 'Tes deux notes tombent dans le balancement de la batterie.', 'shuffle'),
  r(37, 'La petite note avant le temps', 'r/4t 1/8t 1/4 r/4t 1/8t 1/4', [56, 96], 'Une seule petite note, juste avant le temps suivant. Dans le blues, c’est elle qui lance la phrase.', 'La jouer trop fort : elle annonce la suivante.', 'La petite note semble tirer la grande.', 'shuffle'),
  r(39, 'Le 9/8', '1/4. 1/8 1 1 1/4 1/8 | 1/4. 1/4. 1/8 1 1', [60, 90], 'Trois temps larges, coupés chacun en trois. C’est une valse qui se balance.', 'Taper du pied neuf fois : il tape seulement sur 1, 4 et 7.', 'Ton pied tape trois fois par mesure, sans se presser.', 'neuf', '9 8'),
  r(34, 'Entre les places', 'r/16 1 r 1 1/4 r/16 1 r 1 1/4', [40, 58], 'Deux petites notes, et aucune ne tombe avec ton pied ni au milieu du temps. C’est un vrai casse-tête : va doucement.', 'Jouer sur le temps et sur le « et » : tu serais un peu trop tôt.', 'Tu dis « 1 e et a », et tu joues seulement sur « e » et « a ».'),
  r(43, 'Style reggaeton', '1/8. 1/8. 1/8 1/8. 1/8. 1/8', [60, 92], 'Long, long, court, deux fois par mesure. C’est le rythme qu’on entend dans presque tout le reggaeton.', 'Faire trois notes égales : la dernière est plus courte.', 'La batterie et toi jouez le même dessin.', 'dembow'),
  r(44, 'Style samba', '1/8. 1/16 1/8. 1/16 1/8. 1/16 1/8. 1/16', [52, 84], 'Une note sur chaque temps, et une petite juste avant la suivante. Ça roule sans s’arrêter.', 'Appuyer les petites notes : elles doivent rester légères.', 'La ligne avance toute seule, sans lourdeur.', 'samba'),
  r(47, 'Trois contre quatre', '1/8. 1/8. 1/8. 1/8. 1/4', [44, 70], 'Tu joues des notes un peu plus courtes qu’un temps : elles se décalent peu à peu, puis retombent sur le 4.', 'Suivre ton pied : tes notes doivent rester égales entre elles.', 'Après quatre notes, tu retombes pile sur le temps 4.'),
  r(48, 'La cloche africaine', '1/4 1/4 1/8 1/4 1/4 1/4 1/8', [60, 96], 'Sept notes sur quatre temps larges. On joue ce dessin sur une cloche dans beaucoup de musiques d’Afrique de l’Ouest et de Cuba.', 'Vouloir tomber sur chaque temps : une partie des notes passe à côté.', 'Tu gardes le dessin pendant que ton pied tape quatre temps égaux.', 'douze', '12 8'),
  r(38, 'Le sextolet', '1/16t 1 1 1 1 1 1/4 1/16t 1 1 1 1 1 1/4', [34, 48], 'Six notes égales dans un temps, puis une pour te reposer. Dis « un-ta-ka-ta-ka-ta ».', 'Serrer la main : si ça durcit, arrête-toi.', 'Les six notes sont égales et légères.'),
];

/** L'ordre de travail, du plus simple au plus rare. Les identifiants ne changent pas : les réussites déjà notées restent. */
export const NIVEAUX: { nom: string; rythmes: number[]; conseils: [string, string, string] }[] = [
  { nom: 'Noires et croches', rythmes: [1, 2, 31, 3, 4, 5, 40], conseils: ['Rejoue le rythme écrit, mais change seulement la dernière note.', 'Enlève une note et laisse un silence à sa place.', 'Répète ton idée au moins deux fois : c’est ce qui en fait de la musique.'] },
  { nom: 'Jouer entre les temps', rythmes: [6, 7, 46, 45, 8, 9, 10], conseils: ['Commence par reprendre le rythme écrit tel quel.', 'Laisse un temps vide de plus : écoute ce que la batterie fait à ta place.', 'Garde ton « 1 » net, puis amuse-toi sur la fin de la mesure.'] },
  { nom: 'Premiers styles', rythmes: [11, 12, 13, 14, 41, 42], conseils: ['Garde le dessin du style et change seulement la note.', 'Laisse un vide de plus : c’est souvent là que ça danse.', 'Répète ton idée au moins deux fois avant d’en changer.'] },
  { nom: 'Doubles croches', rythmes: [15, 16, 17, 33, 32], conseils: ['Place les notes rapides sur un seul temps, et repose-toi sur les autres.', 'Déplace ce temps rapide : au début de la mesure, puis à la fin.', 'Si ta main durcit, joue deux fois moins de notes.'] },
  { nom: 'Triolets, shuffle et balancements', rythmes: [18, 19, 37, 36, 35, 20, 21, 22, 39], conseils: ['Garde le balancement, même avec une seule note par temps.', 'Alterne une mesure bien remplie et une mesure presque vide.', 'Écoute la batterie : elle te rappelle le balancement quand tu le perds.'] },
  { nom: 'Placements précis', rythmes: [23, 24, 25, 26, 34, 27, 43, 44], conseils: ['Choisis une seule petite note et place-la toujours au même endroit.', 'Ajoute un silence juste après elle.', 'Répète ta mesure quatre fois avant d’en changer.'] },
  { nom: 'Rythmes rares', rythmes: [28, 29, 30, 47, 48, 38], conseils: ['Joue d’abord seulement le « 1 » de chaque mesure.', 'Ajoute une deuxième note, toujours au même endroit.', 'Compte à voix haute : ici, c’est ta voix qui te sauve.'] },
];

// ───────────── Le rythme, temps par temps ─────────────
const valeur = (d: string) => { const m = /^(\d+)(\.?)(t?)$/.exec(d)!; return (4 / Number(m[1])) * (m[2] ? 1.5 : 1) * (m[3] ? 2 / 3 : 1); };
/** Attaques, tenues et silences, en noires depuis le début de la mesure. */
function evenements(mesure: string) {
  let duree = '4'; let t = 0;
  return mesure.trim().split(/\s+/).map((tok) => {
    const [nom, d] = tok.split('/');
    if (d) duree = d;
    const e = { nom, debut: t, fin: t + valeur(duree) };
    t = e.fin;
    return e;
  });
}
const proche = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const SYLLABES: Record<number, string[]> = { 1: [''], 2: ['', 'et'], 3: ['', 'o', 'let'], 4: ['', 'e', 'et', 'a'], 6: ['', 'ta', 'ka', 'ta', 'ka', 'ta'] };

export function decoupeRythme(motif: string, mesure: string): RhythmBar[] {
  const mesures = motif.split(' | ').map(evenements);
  // Finesse du découpage : la plus petite qui place toutes les attaques.
  const place = (parts: number, unite: number) => mesures.flat().filter((e) => e.nom !== 'r').every((e) => proche((e.debut / unite) * parts, Math.round((e.debut / unite) * parts)));
  let temps: { duree: number; dit: string[] }[];
  if (mesure === '6 8') temps = [{ duree: 1.5, dit: ['1', '2', '3'] }, { duree: 1.5, dit: ['4', '5', '6'] }];
  else if (mesure === '9 8') temps = [1, 4, 7].map((n) => ({ duree: 1.5, dit: [n, n + 1, n + 2].map(String) }));
  else if (mesure === '12 8') temps = [1, 2, 3, 4].map((n) => ({ duree: 1.5, dit: [String(n), 'o', 'let'] }));
  else if (mesure === '7 8') temps = [{ duree: 1, dit: ['1', '2'] }, { duree: 1, dit: ['3', '4'] }, { duree: 1.5, dit: ['5', '6', '7'] }];
  else {
    const parts = [1, 2, 4, 3, 6].find((p) => place(p, 1))!;
    const n = mesure ? Number(mesure.split(' ')[0]) : 4;
    temps = Array.from({ length: n }, (_, i) => ({ duree: 1, dit: SYLLABES[parts].map((s) => s || String(i + 1)) }));
  }
  return mesures.map((evts) => {
    let debut = 0;
    return temps.map(({ duree, dit }) => {
      const pas = duree / dit.length;
      const cases = dit.map((mot, k) => {
        const t = debut + k * pas;
        const e = evts.find((x) => t > x.debut - 1e-6 && t < x.fin - 1e-6)!;
        return { mot, etat: e.nom === 'r' ? 'silence' as const : e.nom !== '~' && proche(e.debut, t) ? 'note' as const : 'tenue' as const, ...(e.nom === 'x' ? { toc: true } : {}) };
      });
      debut += duree;
      return { duree, cases };
    });
  });
}

// ───────────── À quoi ça ressemble ─────────────
const NOMS: Record<number, [un: string, plusieurs: string]> = { 4: ['ronde', 'rondes'], 2: ['blanche', 'blanches'], 1: ['noire', 'noires'], 0.5: ['croche', 'croches'], 0.25: ['double croche', 'doubles croches'] };
const SILENCES: Record<number, [un: string, plusieurs: string]> = { 4: ['pause', 'pauses'], 2: ['demi-pause', 'demi-pauses'], 1: ['soupir', 'soupirs'], 0.5: ['demi-soupir', 'demi-soupirs'], 0.25: ['quart de soupir', 'quarts de soupir'] };

/**
 * Le motif coupé aux endroits où un groupe de notes finit en même temps qu'un temps : « 1 croche + 2 doubles croches = 1 temps ».
 * Un même groupe n'est montré qu'une fois.
 */
export function figuresDe(motif: string, mesure: string): RhythmFigure[] {
  const bords = decoupeRythme(motif, mesure)[0].reduce<number[]>((t, b) => [...t, t.at(-1)! + b.duree], [0]);
  const vues = new Map<string, RhythmFigure>();
  for (const m of motif.split(' | ')) {
    let duree = '4'; let t = 0; let debut = 0;
    let notes: RhythmFigure['notes'] = [];
    for (const tok of m.trim().split(/\s+/)) {
      const [nom, d] = tok.split('/');
      if (d) duree = d;
      const [, base, point, tri] = /^(\d+)(\.?)(t?)$/.exec(duree)!;
      notes.push({ valeur: 4 / Number(base), ...(point ? { point: true } : {}), ...(tri ? { triolet: true } : {}), ...(nom === 'r' ? { silence: true } : {}), ...(nom === '~' ? { tenue: true } : {}) });
      t += valeur(duree);
      if (!bords.some((b) => proche(b, t))) continue;
      const temps = bords.findIndex((b) => proche(b, t)) - bords.findIndex((b) => proche(b, debut));
      const cle = JSON.stringify(notes);
      if (!vues.has(cle)) vues.set(cle, { temps, notes, texte: nommer(notes) });
      notes = []; debut = t;
    }
  }
  return [...vues.values()];
}

/** Le motif écrit sur la portée, sur Mi à vide (et ses notes voisines pour les styles qui en utilisent). */
export function notesDe(motif: string): ScoreNote[][] {
  const HAUTEUR: Record<string, number> = { '1': 28, '5': 35, '8': 40 };
  return motif.split(' | ').map((m) => {
    let duree = '4'; let haut = 28;
    return m.trim().split(/\s+/).map((tok): ScoreNote => {
      const [nom, d] = tok.split('/');
      if (d) duree = d;
      const [, base, point, tri] = /^(\d+)(\.?)(t?)$/.exec(duree)!;
      if (HAUTEUR[nom]) haut = HAUTEUR[nom];
      return { valeur: 4 / Number(base), midi: nom === 'r' || nom === 'x' ? null : haut, ...(point ? { point: true } : {}), ...(tri ? { triolet: true } : {}), ...(nom === 'r' ? { silence: true } : {}), ...(nom === '~' ? { tenue: true } : {}) };
    });
  });
}
/** Tout ce qu'il faut pour montrer un rythme : les groupes de notes, la portée et le découpage. */
export const rythmeDe = (motif: string, mesure: string, noire: number): NonNullable<PathStep['rythme']> => ({
  noire, figures: figuresDe(motif, mesure), mesures: decoupeRythme(motif, mesure), notes: notesDe(motif), signature: (mesure || '4 4').split(' ').map(Number) as [number, number],
});

function nommer(notes: RhythmFigure['notes']): string {
  const groupes: { cle: string; n: number; note: RhythmFigure['notes'][number] }[] = [];
  for (const note of notes) {
    const cle = JSON.stringify(note);
    if (groupes.at(-1)?.cle === cle && !note.tenue) groupes.at(-1)!.n++;
    else groupes.push({ cle, n: 1, note });
  }
  const texte = groupes.map(({ n, note }) => {
    const mot = (note.silence ? SILENCES : NOMS)[note.valeur][n > 1 ? 1 : 0];
    const pointe = !note.point ? '' : note.silence ? ' pointé' + (/pause$/.test(mot) ? 'e' : '') : ' pointée';
    return `${n} ${mot}${pointe}${pointe && n > 1 ? 's' : ''}${note.tenue ? ' déjà en train de sonner' : ''}`;
  }).join(' + ');
  const tri = notes.every((x) => x.triolet);
  return tri ? `${texte}, ${notes.length === 6 ? 'en sextolet' : 'en triolet'}` : texte;
}

// ───────────── Exercices ─────────────
type Groupe = (titre: string, bpm: number, basse: string, batterie: string, mesure: string, accords: string[], instrument: number) => string;
const VIDE: Record<string, string> = { '': 'r.1', '3 4': 'r.2{d}', '6 8': 'r.2{d}', '12 8': 'r.1{d}', '5 4': 'r.1 r.4', '2 4': 'r.2', '9 8': 'r.2{d} r.4{d}', '7 8': 'r.2 r.4 r.8' };
const INSTRUMENT: Record<string, [number, string]> = { rock: [27, 'une guitare électrique'], onedrop: [16, 'un orgue'], disco: [4, 'un piano électrique'], funk: [4, 'un piano électrique'], calme: [24, 'une guitare classique'], shuffle: [16, 'un orgue'], douze: [16, 'un orgue'], valse: [21, 'un accordéon'], sixhuit: [24, 'une guitare classique'], cinq: [0, 'un piano'], sept: [0, 'un piano'], deux: [21, 'un accordéon'], neuf: [24, 'une guitare classique'], dembow: [4, 'un piano électrique'], samba: [24, 'une guitare classique'] };

/** Le même rythme avec des notes différentes : fondamentale, quinte et octave, réparties selon le nombre de notes. */
const LIGNES: Record<number, string[]> = { 1: ['1'], 2: ['1', '5'], 3: ['1', '5', '8'], 4: ['1', '1', '5', '8'], 5: ['1', '1', '5', '8', '5'], 6: ['1', '1', '5', '5', '8', '5'], 7: ['1', '1', '5', '5', '8', '8', '5'], 8: ['1', '1', '5', '5', '8', '8', '5', '5'] };
function enLigne(mesure: string): string {
  const jetons = mesure.trim().split(/\s+/);
  const total = jetons.filter((t) => /^\d/.test(t)).length;
  const notes = LIGNES[total] ?? Array.from({ length: total }, (_, i) => (i < total / 2 ? '1' : i === total - 1 ? '8' : '5'));
  let k = 0;
  return jetons.map((t) => (/^\d/.test(t) ? t.replace(/^\d+/, notes[k++]) : t)).join(' ');
}

export function etapeRythme(x: Rythme, paliers: (b: [number, number]) => number[], groupe: Groupe): PathStep {
  const id = `r${String(x.n).padStart(2, '0')}`;
  const motif = x.motif.split(' | ');
  const v = paliers(x.bpm);
  const [numero, instrument] = INSTRUMENT[x.batterie];
  // Une unité fait au moins deux mesures : assez pour entendre le rythme se répéter.
  const unite = motif.length === 1 ? [motif[0], motif[0]] : motif;
  const repete = (n: number) => Array.from({ length: n }, (_, i) => motif[i % motif.length]);
  const vide = Array(unite.length).fill(VIDE[x.mesure]);
  const surMi = (mesures: string[]) => grid(mesures.map(() => 'E').join(' '), mesures);
  const morceaux = (...parts: string[][]) => parts.flat().join(' | ');
  const exo = (k: number, nom: string, description: string, basse: string, accords: string[], plus: Partial<PathStep['exercices'][number]> = {}) => ({
    id: `${id}-${k}`, nom, description, paliers: v, ...plus,
    alphaTex: groupe(x.nom, v[0], k >= 3 ? avecDoigts(basse, parMesure) : basse, x.batterie, x.mesure, accords, numero),
  });
  const ecrit = surMi(unite).split(' | ');
  const echo = morceaux(...Array(8 / (2 * unite.length)).fill([ecrit, vide]).flat());
  const libre = morceaux(ecrit, vide, ecrit, vide, Array(16 - 4 * unite.length).fill(VIDE[x.mesure]));
  // Chaque accord dure le motif entier, et au moins deux mesures : une note tenue ne change donc jamais d'accord.
  const suite = (accords: string[]) => Array.from({ length: 16 }, (_, i) => accords[Math.floor(i / unite.length) % accords.length]);
  const simple = suite(['G', 'C', 'D', 'G']);
  const ligne = suite(['Am', 'F', 'C', 'G']);
  const dejaLigne = [13, 14, 42].includes(x.n);
  const deux = x.n === 42 ? 'Deux notes : Si, case 2 de la corde de La, puis Mi, case 2 de la corde de Ré.' : x.n === 13 ? 'Deux cordes : Mi à vide, et la même note plus haut, case 2 de la corde de Ré.' : 'Deux cordes : Mi à vide, et Si, case 2 de la corde de La.';
  return {
    id, nom: x.nom, bref: x.bref, erreur: x.erreur, critere: x.critere, morceau: x.morceau, infos: [],
    conseils: NIVEAUX.find((n) => n.rythmes.includes(x.n))!.conseils,
    rythme: rythmeDe(x.motif, x.mesure, 60 / v[0]),
    exercices: [
      exo(1, 'Écoute, puis frappe', `Pose la basse. Écoute ${unite.length} mesures, puis frappe le même rythme dans tes mains pendant les ${unite.length} mesures vides. La batterie continue avec toi.`, echo, Array(8).fill('Em'), { critere: 'Tu frappes le bon rythme dans les mesures vides, sans te perdre.' }),
      exo(2, dejaLigne ? 'Joue sur deux cordes' : 'Joue sur une seule corde', `Huit mesures avec batterie et ${instrument}. ${dejaLigne ? deux : 'Une seule note, Mi à vide : ta main gauche se repose, tu ne penses qu’au rythme.'}`, surMi(repete(8)), Array(8).fill('Em')),
      exo(3, 'Suis les accords', `Seize mesures. Le rythme ne change pas, l’accord si : Sol (corde de Mi, case 3), Do (corde de La, case 3), Ré (corde de La, case 5), puis Sol. ${unite.length} mesures chacune.`, grid(simple.join(' '), repete(16)), simple),
      exo(4, 'Une vraie ligne', `Seize mesures sur Lam – Fa – Do – Sol. ${dejaLigne ? 'Le même dessin, sur des accords de chanson.' : 'Le même rythme, avec d’autres notes de l’accord : la ligne devient une mélodie.'}`, grid(ligne.join(' '), repete(16).map((m) => (dejaLigne ? m : enLigne(m)))), ligne),
      exo(5, 'À toi d’inventer', `Seize mesures avec le groupe. Joue les ${unite.length} mesures écrites, réponds avec ton propre rythme, et recommence.${unite.length === 4 ? '' : ' Les huit dernières mesures sont à toi.'} La corde de Mi à vide suffit.`, libre, Array(16).fill('Em'), { libre: true, critere: 'Tu gardes le tempo du groupe, et ton idée revient au moins deux fois.' }),
    ],
    valide: [`${id}-2`],
  };
}
