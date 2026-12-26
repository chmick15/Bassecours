/**
 * Le défi du jour 6 : une ligne nouvelle qui réunit la semaine, avec uniquement des notions déjà vues.
 * Il est annoncé dès le jour 1 ; le jour 5 en prépare la première partie.
 */
import { grid, read, suite } from './bassNotation.ts';
import type { Exo } from './parcoursContent.ts';

/** Ce qu'on prépare le jour 5. Les textes décrivent ces mesures-là, pas le défi entier ; absents, ceux du défi conviennent. */
interface Partie { mesures: number; consigne?: string; repere?: string }
export interface Defi extends Exo { partie: Partie }

const d = (nom: string, consigne: string, repere: string, critere: string, bpm: [number, number], tex: string, partie: Partie = { mesures: 4 }): Defi => ({ nom, consigne, repere, critere, bpm, tex, partie });

export const DEFIS: Defi[] = [
  // ───────────── MOIS 1 ─────────────
  d('Les 4 cordes sans arrêt', 'Rondes, blanches et noires se mélangent, et tu passes par les 4 cordes. Compte à voix haute jusqu’au bout.', 'Mi, La, Ré, Sol à vide', 'Tu joues les 8 mesures sans t’arrêter.', [52, 66],
    read('E1/4 E1 A1/2 | D2/4 D2 G2/2 | G2/4 D2 A1 E1 | E1/2 A1/4 A1 | D2/2 G2/4 D2 | A1/4 A1 D2 D2 | G2/4 D2 A1/2 | E1/1'),
    { mesures: 4, consigne: 'Blanches et noires se mélangent, et tu passes par les 4 cordes. Compte à voix haute. La ronde arrive demain, à la fin.' }),
  d('Huit mesures de notes et de silences', 'Les notes naturelles des cases 0 à 3, avec des silences bien muets. Nomme les notes dans ta tête.', 'Cases 0 à 3 · un doigt par case', 'Les notes sont nettes et les silences vraiment muets.', [48, 60],
    read('E1/4 F1 G1 r | A1 B1 C2 r | D2/2 C2/4 B1 | A1/2 r | C2/4 r G1 r | E2 D2 C2 B1 | A1 G1 F1/2 | E1/1')),
  d('Noires et croches mélangées', 'Le rythme change à chaque mesure et l’accord aussi. Le tempo, lui, ne bouge pas.', 'Ré – La – Sim – Sol', 'Chaque accord arrive sur le temps 1, quel que soit le rythme.', [48, 60],
    grid('D A Bm G D A Bm G', ['1/4 1 1/8 1 1 1', '1/8 1 1 1 1/4 1', '1/4 1/8 1 1/4 1/8 1', '1/8 1 1 1 1 1 1 1', '1/8 1 1/4 1/8 1 1/4', '1/4 1 1 1', '1/8 1 1 1 1 1 1 1', '1/8 1 1 1 1/2'])),
  d('Quatre accords, une seule forme', 'La même forme fondamentale, quinte, octave, mais un rythme différent à chaque accord.', 'Lam – Fa – Do – Sol', 'Aucun trou entre deux accords, même quand le rythme change.', [50, 64],
    grid('Am F C G Am F C G', ['1/4 5 8 5', '1/8 1 5 5 8/4 5', '1/2 5/4 8', '1/8 1 1 1 5/4 8', '1/4 1 5 8', '1/8 1 5 5 8 8 5 5', '1/4 5 8/2', '1/1'])),
  // ───────────── MOIS 2 ─────────────
  d('Ton premier solo', 'Une phrase en La mineur pentatonique. La mesure 6 est vide : invente ta réponse avec les notes de la gamme.', 'Mesure 6 : à toi', 'Ta réponse contient un silence, et tu retombes sur le temps 1 de la mesure 7.', [48, 62],
    grid('A5m A5m A5m A5m A5m A5m A5m A5m', ['1/8 b3 4 5 b7/4 r', '8/8 b7 5 4 b3/4 r', '1/4 1/8 b3 4/4 5', 'b7/8 5 4 b3 1/2', '1/8 b3 4 5 b7 8 b7 5', 'r/1', '8/4 b7 5 4', 'b3/8 4 b3 1 1/2']),
    { mesures: 4, consigne: 'Une phrase en La mineur pentatonique, entièrement écrite. Demain, une mesure vide t’attendra pour inventer.', repere: 'La mineur pentatonique, cases 5 à 8' }),
  d('La gamme majeure en voyage', 'Noires, croches et tierces, en Sol, en Do et en La. La forme des doigts reste la même.', 'Sol (case 3) · Do (case 8) · Sol · La (case 5) · Sol', 'Aucune hésitation quand la main change de case.', [44, 56],
    grid('G G C8 C8 G G A5 G', ['1/4 2 3 4', '5/8 6 7 8 8/2', '8/4 7 6 5', '4/8 3 2 1 1/2', '1/8 3 2 4 3 5 4 6', '5/8 7 6 8 8/2', '1/8 2 3 4 5 6 7 8', '8/8 5 3 2 1/2']),
    { mesures: 4, consigne: 'Noires et croches, en Sol, puis en Do. La forme des doigts reste la même. Les tierces et le La arrivent demain.', repere: 'Sol (case 3), puis Do (case 8)' }),
  d('Le groove à trous', 'Noires pointées, silences et contretemps dans la même ligne. Le pied marque tous les temps, même vides.', 'Mim – Sol – La', 'Les silences durent exactement ce qui est écrit.', [52, 68],
    grid('Em Em G A5 Em G A5 Em', ['1/4. 1/8 5/4 r', 'r/8 1 r 1 5/4 r', '1/4. 1/8 5/4 r', 'r/8 1 r 1 5/4 r', '1/4. 1/8 5/4 r', '1/4. 5/8 8/4 5', 'r/8 1 r 1 5/4 r', '1/4 r 1/2'])),
  d('Un blues complet', 'Les 12 mesures en mélangeant fondamentales, walking et motif en croches. Annonce chaque changement d’accord.', 'Mi ×4, La ×2, Mi ×2, Si, La, Mi ×2', 'Tu sais où tu es du début à la fin de la grille.', [52, 66],
    grid('E E E E A A E E B A E E', ['1/4 1 5 1', '1/4 3 5 6', '1/8 1 5 5 b7 b7 8 b7', '1/4 3 5 <', '1/4 1 5 1', '1/4 3 5 >', '1/8 1 5 5 b7 b7 8 b7', '1/4 3 5 <', '1/4 3 5 >', '1/4 3 5 >', '1/4 3 5 6', '1/4 5 1/2']),
    { mesures: 6, consigne: 'Les 6 premières mesures du blues : fondamentales, walking et motif en croches. Annonce le passage au La.', repere: 'Mi ×4, La ×2' }),
  d('Mineur, majeur, mineur', 'Une mélodie en mineur, avec une seule mesure en majeur au milieu. Écoute la lumière changer.', 'Lam – Rém – La majeur (mesure 5) – Lam – Rém – Lam', 'Tu dis « majeur » juste avant la mesure 5, sans t’arrêter.', [48, 62],
    grid('A5m A5m Dm Dm A5 A5m Dm A5m', ['1/8 2 b3 4 5/4 r', '5/8 b6 b7 8 8/2', '8/4 b7 b6 5', '4/8 b3 2 1 1/4 r', '1/8 2 3 5 3 2 1/4', '1/8 2 b3 5 b3 2 1/4', '1/4. b3/8 5/4 b6', '5/8 4 b3 2 1/2']),
    { mesures: 4, consigne: 'Une mélodie en mineur, en La, puis en Ré. La mesure en majeur arrive demain.', repere: 'Lam ×2 – Rém ×2' }),
  // ───────────── MOIS 3 ─────────────
  d('Une histoire en nuances', 'La ligne naît tout doucement, monte jusqu’au refrain, puis redescend. Seul le volume raconte l’histoire.', 'p · p · mp · mf · f · f · mp · p', 'Le volume monte puis redescend, et le tempo ne bouge pas.', [52, 68],
    grid('A5m C G A5m F C G A5m', ['1/4 r 5 r', '1/4 r 5 r', '1/4 1 5 5', '1/8 1 1 1 5 5 5 5', '1/8 1 1 1 1 1 1 1', '1/8 1 5 5 8 8 5 5', '1/4. 1/8 5/4 5', '1/1'], ['p', 'p', 'mp', 'mf', 'f', 'f', 'mp', 'p']),
    { mesures: 4, consigne: 'La ligne naît tout doucement, puis monte à chaque mesure ou presque. Demain, elle ira jusqu’au refrain.', repere: 'p · p · mp · mf' }),
  d('Les triades sous toutes les formes', 'Montées, descentes et rythmes différents. Pense « majeur » ou « mineur » avant chaque mesure.', 'Do – Lam – Fa – Sol, et Do pour finir', 'Toutes les tierces sont justes du premier coup.', [50, 64],
    grid('C Am F G C Am F C', ['1/4 3 5 3', '1/8 3 5 8 5/4 3', '1/4 3 5/2', '5/4 3 1/2', '1/8 3 5 3 8/4 5', '1/4. 3/8 5/4 3', '8/8 5 3 5 3/4 1', '1/2 r']),
    { mesures: 4, repere: 'Do – Lam – Fa – Sol' }),
  d('Deux tonalités sans pause', 'I – IV – V en Sol, puis la même chose en La, avec des notes d’approche. Le changement arrive à la mesure 5.', 'Sol – Do – Ré – Sol, puis La – Ré – Mi – La', 'On n’entend aucune hésitation à la mesure 5.', [54, 70],
    grid('G C D G A5 D E7 A5', ['1/4 5 1 <', '1/8 1 5 5 1 1 1 <', '1/4 3 5 <', '1/8 5 8 5 1/4 <', '1/4 5 1 <', '1/8 1 3 3 5 5 1 <', '1/4 5 3 <', '1/2 r']),
    { mesures: 4, consigne: 'I – IV – V en Sol, avec des notes d’approche. Demain, tu enchaîneras la même chose en La.', repere: 'Sol – Do – Ré – Sol' }),
  d('Le shuffle et ses triolets', 'Le balancement « long – court », coupé par des triolets. À la mesure 4, deux notes courtes, chacune juste avant le temps suivant, puis une noire sur le temps 3.', 'La – Ré – Mi – Ré – La', 'Le balancement revient tout seul après chaque triolet.', [50, 64],
    grid('A5 A5 D D E7 D A5 A5', ['1/4t 1/8t 3/4t 3/8t 5/4t 5/8t 6/4t 5/8t', '1/8t 1 1 1/4 1/8t 1 1 1/4', '1/4t 1/8t 1/4t 1/8t 5/4t 5/8t 5/4t 5/8t', 'r/4t 1/8t r/4t 1/8t 5/4 r', '1/8t 1 1 1 1 1 5/2', '1/4t 1/8t 3/4t 3/8t 5/4 3', '1/8t 3 5 8/4 1/8t 3 5 8/4', '1/4 5 1/2']),
    { mesures: 4, repere: 'La ×2 – Ré ×2' }),
  // ───────────── MOIS 4 ─────────────
  d('Funk au ralenti', 'Un motif court revient, coupé par des doubles croches et des notes fantômes. Compte « 1 e et a » sans jamais t’arrêter.', 'Mim – Lam – Sim · x = note fantôme', 'Les doubles croches restent égales et la main reste souple.', [42, 54],
    grid('Em Em A5m B7m Em A5m B7m Em', ['1/16 1 1/8 1 x 5/4 r', '1/4 1/8 x 5/4 r', '1/16 1 1/8 1 x 5/4 r', '1/16 1 1 1 1/4 5 8', '1/16 1 1/8 1 x 5/4 r', '1/4 1/8 x 5/4 r', '1/16 1 1 1 1/4 5 8', '1/1'])),
  d('Une ligne qui coule', 'Hammer-on, pull-off et glissés dans la même phrase. La main droite n’attaque que la première note de chaque arc.', 'Lam – Rém – Lam – Rém – Lam', 'Les notes liées sonnent aussi fort que les notes attaquées.', [48, 62],
    grid('A5m A5m Dm Dm A5m A5m Dm A5m', ['1/8 1 4h 5 b7h 8 5/4', '8h/8 b7 5h 4 1/2', '1/8 1 4h 5 b7h 8 5/4', '4s/4 5 1/2', '1/8 1 4h 5 b7h 8 5/4', '5h/8 4 1/4 b7s 8', '1/8 1 4h 5 b7h 8 5/4', '1/1']),
    { mesures: 4, repere: 'Lam ×2 – Rém ×2' }),
  d('La chevauchée', 'Galop et galop inversé, avec des noires pour relâcher la main. Relâche vraiment quand la ligne se calme.', 'Lam – Do – Ré – Lam', 'La main reste souple jusqu’à la dernière mesure.', [44, 56],
    grid('A5m A5m C D A5m C D A5m', ['1/8 1/16 1 1/8 1/16 1 1/4 5', '1/8 1/16 1 1/8 1/16 1 1/4 5', '1/8 1/16 1 1/8 1/16 1 1/4 5', '1/16 1 1/8 1/16 1 1/8 5/4 8', '1/8 1/16 1 1/8 1/16 1 1/4 5', '1/8 1/16 1 1/8 1/16 1 1/8 1/16 1 5/4', '1/16 1 1/8 1/16 1 1/8 5/4 8', '1/4 r 1/2']),
    { mesures: 4, repere: 'Lam ×2 – Do – Ré' }),
  d('Du reggae au disco', 'Quatre mesures de reggae avec le temps 1 vide, puis quatre mesures de disco en octaves, sans pause entre les deux.', 'Mesures 1-4 : reggae · mesures 5-8 : disco', 'Le style change d’un coup, pas le tempo.', [54, 70],
    grid('A5m A5m Dm A5m A5m Dm E7m A5m', ['r/4 1/8 3 5/4 r', 'r/4 1 3/8 4 5/4', 'r/4 5/8 3 1/4 r', 'r/4 1/8 1 5/4 r', '1/8 8 1 8 1 8 1 8', '1/8 8 1 8 1/4 5', '1/8 8 1 8 1 8 5 8', '1/4 8 1/2']),
    { mesures: 4, consigne: 'Quatre mesures de reggae, avec le temps 1 vide. Demain, le disco s’enchaînera sans pause.', repere: 'Lam ×2 – Rém – Lam' }),
  d('Couplet et refrain par cœur', 'Couplet, puis refrain. Le couplet commence par une note tenue par-dessus la barre. Joue deux tours avec la tablature, puis un tour les yeux fermés.', 'A : Mim – Mim – Do – Ré · B : Sol – Ré – Lam – Do', 'Un tour complet de mémoire.', [56, 72],
    grid('Em Em C D G D Am C', ['1/4. 1/8 5/4 1/8 1', '~/8 1 1/4 5 r', '1/4. 1/8 5/4 r', '1/4 5 1/8 1 5 5', '1/8 1 1 1 5 5 8 5', '1/8 1 5 5 8 8 5 5', '1/4 3 5 3', '1/4. 1/8 1/2']),
    { mesures: 4, consigne: 'Le couplet seul : la dernière note de la mesure 1 se tient par-dessus la barre, sans la rejouer. Joue deux tours avec la tablature, puis un tour les yeux fermés. Le refrain arrive demain.', repere: 'Mim – Mim – Do – Ré' }),
  // ───────────── MOIS 5 ─────────────
  d('Les quatre places du temps', 'Doubles croches égales, croche pointée et syncope se suivent. Pense « 1 e et a » du début à la fin.', 'Rém – Fa – Sol – Rém', 'Chaque temps 1 tombe exactement avec la grosse caisse.', [42, 54],
    grid('Dm Dm F G Dm F G Dm', ['1/8. 1/16 5/4 1/16 1/8 1/16 5/4', '1/16 1 1 1 5/4 1/8. 1/16 5/4', '1/8. 1/16 5/4 1/16 1/8 1/16 5/4', '1/16 1 1 1 5/4 1/8. 1/16 5/4', '1/8. 1/16 5/4 1/16 1/8 1/16 5/4', '1/16 1 1 1 5 5 5 5 1/4 8', '1/16 1 1 1 5/4 1/8. 1/16 5/4', '1/1']),
    { mesures: 4, repere: 'Rém ×2 – Fa – Sol' }),
  d('Quatre phrases à l’oreille', 'Ne regarde pas l’écran. Écoute une mesure, rejoue-la dans la mesure vide. Les phrases sont plus longues que dans la semaine.', 'Mesures impaires : écouter · mesures paires : rejouer', 'Au moins 3 phrases justes sur 4.', [56, 70],
    grid('A5m A5m A5m A5m A5m A5m A5m A5m', ['1/4 b3 4 5', 'r/1', '8/8 b7 5/4 4/2', 'r/1', 'b3/8 4 5/4 1/2', 'r/1', 'b7/4 5 4/8 b3 1/4', 'r/1'])),
  d('Un riff, cinq tonalités', 'Un riff et sa réponse changent de tonalité à chaque mesure. Pense en degrés, pas en noms de notes.', 'Mi – Sol – La – Do – Ré, puis retour par Do et La', 'Les doigts gardent la même forme partout, sauf en Mi, qui utilise la corde à vide.', [52, 66],
    grid('Em Gm A5m C8m Dm C8m A5m Em', ['1/8 b3 4 5 4 b3 1/4', '5/8 4 b3 4 1/4 r', '1/8 b3 4 5 4 b3 1/4', '5/8 4 b3 4 1/4 r', '1/8 b3 4 5 4 b3 1/4', '5/8 4 b3 4 1/4 r', '1/8 b3 4 5 4 b3 1/4', '1/8 b3 4 b3 1/2']),
    { mesures: 4, consigne: 'Un riff et sa réponse changent de tonalité à chaque mesure : quatre tonalités aujourd’hui, la cinquième demain. Pense en degrés, pas en noms de notes.', repere: 'Mi – Sol – La – Do' }),
  d('Une ligne qui raconte la grille', 'Notes d’accord, notes de passage, approches et deux fills. Tu dois pouvoir expliquer le rôle de chaque note.', 'I – vi – IV – V – I – vi – V – I en Sol', 'Le temps 1 qui suit chaque fill est en place.', [54, 72],
    grid('G Em C D G Em D G', ['1/4 3 5 3', '1/8 2 b3 4 5/4 <', '1/4. 1/8 5/4 >', '1/4 1 5/8 3 1 <', '1/8 2 3 4 5/4 3', '1/4. 1/8 5/4 <', '1/4 1 5/8 3 1 <', '1/1']),
    { mesures: 4, consigne: 'Notes d’accord, notes de passage, approches et un premier fill. Tu dois pouvoir expliquer le rôle de chaque note.', repere: 'I – vi – IV – V en Sol' }),
  // ───────────── MOIS 6 ─────────────
  d('La ligne inconnue', 'Une ligne que tu prépares seul : fondamentales, puis rythme, puis toutes les notes. Une mesure résiste plus que les autres : trouve-la et isole-la.', 'Lam – Fa – Do – Sol – Rém – Fa – Sol – Lam', 'La mesure difficile passe aussi bien que les autres.', [50, 66],
    grid('A5m F C G Dm F G A5m', ['1/4. 1/8 5/4 3', 'r/8 1 3 5 8/4 5', '1/4. 5/8 r/4 5', '1/8 3 5 3 1/4 r', '1/16 b3 4 5 b7/8 8 1/4 5', '1/4. 5/8 8/4 5', '1/4 3 5/8 3 1 <', '1/1']),
    { mesures: 4, consigne: 'Une ligne que tu prépares seul : fondamentales, puis rythme, puis toutes les notes. La mesure la plus difficile arrive demain.', repere: 'Lam – Fa – Do – Sol' }),
  d('Trois styles à la suite', 'Quatre mesures de rock, quatre de soul, quatre de disco. Change de son en même temps que de style.', 'Rock · soul · disco, 4 mesures chacun', 'Aucun arrêt aux mesures 5 et 9, quand le style change.', [58, 74],
    suite(grid('Em C G D', '1/4 1/8 1 1 5 8 5'), grid('G C D G', '1/4. 1/8 3/4 6/8 5'), grid('A5m Dm E7m A5m', ['1/8 8 1 8 5 8 1 8', '1/8 8 1 8 5 8 1 8', '1/8 8 1 8 5 8 1 8', '1/8 8 1 8 1/2'])),
    { mesures: 8, consigne: 'Quatre mesures de rock, puis quatre de soul. Change de son en même temps que de style. Le disco s’ajoute demain.', repere: 'Rock · soul, 4 mesures chacun' }),
  d('Compose la moitié', 'Quatre mesures sont vides : complète-les avec tes propres idées. Garde quelque chose de la ligne écrite pour que l’ensemble se tienne.', 'Mesures 3, 4, 6 et 7 : Do – Sol, puis Fa – Do, à toi', 'Tes mesures suivent les bons accords et contiennent un silence.', [58, 74],
    grid('A5m F C G A5m F C G', ['1/4. 1/8 3/4 5', '1/4. 5/8 r/4 <', 'r/1', 'r/1', '1/8 1 3 3 5/4 r', 'r/1', 'r/1', '1/1']),
    { mesures: 4, consigne: 'Deux mesures écrites, puis deux mesures vides : complète-les avec tes propres idées, sur les bons accords.', repere: 'Mesures 3 et 4 : Do – Sol, à toi' }),
  d('Le grand défi', 'Quatre idées de quatre mesures, avec presque tout ce que tu as appris en six mois. Souris : au jour 1, tu jouais des cordes à vide.', 'Notes d’accord, approches, octaves, galop, liaisons, triolets', 'Tu vas au bout des 16 mesures, même avec des erreurs.', [50, 64],
    grid('G Em C D G Em C D A5m F C G D D G G', ['1/4. 1/8 5/4 3', '1/4. 1/8 5/4 <', '1/4. 1/8 5/4 >', '1/4 r 5/8 3 1 <', '1/8 8 1 8 1 8 5 8', '1/8 8 1 8 1 8 5 8', '1/8 1/16 1 1/8 1/16 1 5/4 3', '1/8 1/16 1 1/8 1/16 1 5/4 <', '1/8 1 4h 5 b7h 8 5/4', 'r/8 1 r 1 5/4 3', 'r/8 1 r 1 5/4 3', '1/8 x 1 x 5/4 r', '1/8t 1 1 5/4 1/8t 1 1 5/4', '1/8t 1 1 5/4 1/8 3 1 <', '1/4 5 8 5', '1/1']),
    { mesures: 8, consigne: 'Les 8 premières mesures : notes d’accord, approches, octaves et galop. Les liaisons et les triolets arrivent demain.', repere: 'Sol – Mim – Do – Ré, deux fois' }),
];

/** L'orchestre de chaque défi : batterie (par groupes de mesures égaux) et accords, une mesure chacun. Sans accords quand il faut chercher à l'oreille ou nommer les notes. */
export const ORCHESTRE: { batterie: string; accords?: string }[] = [
  { batterie: 'rock' }, { batterie: 'rock' },
  { batterie: 'rock', accords: 'D A Bm G D A Bm G' },
  { batterie: 'pop', accords: 'Am F C G Am F C G' },
  { batterie: 'pop', accords: 'Am Am Am Am Am Am Am Am' },
  { batterie: 'calme', accords: 'G G C C G G A G' },
  { batterie: 'syncope', accords: 'Em Em G A Em G A Em' },
  { batterie: 'rock', accords: 'E7 E7 E7 E7 A7 A7 E7 E7 B7 A7 E7 E7' },
  { batterie: 'calme', accords: 'Am Am Dm Dm A Am Dm Am' },
  { batterie: 'calme', accords: 'Am C G Am F C G Am' },
  { batterie: 'calme', accords: 'C Am F G C Am F C' },
  { batterie: 'country', accords: 'G C D G A D E A' },
  { batterie: 'shuffle', accords: 'A7 A7 D7 D7 E7 D7 A7 A7' },
  { batterie: 'funk', accords: 'Em Em Am Bm Em Am Bm Em' },
  { batterie: 'syncope', accords: 'Am Am Dm Dm Am Am Dm Am' },
  { batterie: 'galop', accords: 'Am Am C D Am C D Am' },
  { batterie: 'reggae disco', accords: 'Am Am Dm Am Am Dm Em Am' },
  { batterie: 'pop', accords: 'Em Em C D G D Am C' },
  { batterie: 'funk16', accords: 'Dm Dm F G Dm F G Dm' },
  { batterie: 'calme' },
  { batterie: 'rock', accords: 'Em Gm Am Cm Dm Cm Am Em' },
  { batterie: 'pop', accords: 'G Em C D G Em D G' },
  { batterie: 'rock', accords: 'Am F C G Dm F G Am' },
  { batterie: 'rock pop disco', accords: 'Em C G D G C D G Am Dm Em Am' },
  { batterie: 'pop', accords: 'Am F C G Am F C G' },
  { batterie: 'pop disco syncope rock', accords: 'G Em C D G Em C D Am F C G D D G G' },
];

export const premieresMesures = (e: Defi): string => e.tex.split(' | ').slice(0, e.partie.mesures).join(' | ');
