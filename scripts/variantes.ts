/**
 * Variantes de milieu de semaine, mois 2 à 6 : mêmes doigts et même notion, autres mesures.
 * (Celles du premier mois sont écrites à côté de leur exercice, dans parcoursContent.ts.)
 */
import { grid, GRID_12_BARS_A, GRID_12_BARS_E } from './bassNotation.ts';

/** `nom` et `critere` remplacent ceux de l'exercice quand la variante travaille autre chose. */
interface Variante { consigne: string; repere: string; tex: string; nom?: string; critere?: string }
const v = (consigne: string, repere: string, tex: string, nom?: string, critere?: string): Variante => ({ consigne, repere, tex, ...(nom ? { nom } : {}), ...(critere ? { critere } : {}) });

export const VARIANTES: Record<number, { a?: Variante; b?: Variante; c?: Variante }> = {
  5: {
    a: v('Commence par le haut : descends d’abord, puis remonte. La dernière note est toujours La.', '8 ♭7 5 4 ♭3 1, puis retour', grid('A5m A5m A5m A5m', ['8/8 b7 5 4 b3 1 b3 4', '5/8 b7 8 b7 5 4 b3 1', '1/8 b3 4 5 b7 8 b7 5', '4/8 b3 1 b3 1/2'])),
    b: v('Monte par groupes de 3 notes, puis redescends de la même façon. L’accent se déplace : compte les temps.', '1-♭3-4, ♭3-4-5, 4-5-♭7…', grid('A5m A5m A5m A5m', ['1/8 b3 4 b3 4 5 4 5', 'b7/8 5 b7 8 b7 8 b10 11', '8/8 b7 5 b7 5 4 5 4', 'b3/8 4 b3 1 1/2']), 'Par groupes de 3 notes', 'Le pied reste sur les temps malgré les groupes de 3.'),
    c: v('D’autres questions. Réponds avec 3 notes au maximum, puis laisse un silence.', 'Mesures impaires : écrites · mesures paires : à toi', grid('A5m A5m A5m A5m A5m A5m A5m A5m', ['1/4 1/8 b3 1/4 r', 'r/1', '5/4 5/8 4 b3/4 r', 'r/1', '8/8 b7 5/4 4 r', 'r/1', 'b3/8 4 b3/4 1 r', 'r/1'])),
  },
  6: {
    a: v('Par groupes de 4 notes, en montant, puis en descendant.', '1234 | 2345 | 3456 | 5678, puis retour', grid('G G G G G G G G', ['1/4 2 3 4', '2/4 3 4 5', '3/4 4 5 6', '5/4 6 7 8', '8/4 7 6 5', '6/4 5 4 3', '4/4 3 2 1', '1/1'])),
    b: v('La même forme, en petits bonds. Commence en Do, puis descends en La et en Sol.', '1 2 3 1 · 4 5 6 4 · 5 6 7 5 · 8', grid('C8 C8 A5 A5 G G A5 A5', ['1/8 2 3 1 4 5 6 4', '5/8 6 7 5 8/2'])),
    c: v('Une petite mélodie en Sol majeur. Chante-la avant de la jouer.', '3 2 1 · 5 4 3 · 6 5 4…', grid('G G G G', ['3/8 2 1/4 5/8 4 3/4', '6/8 5 4/4 5/8 4 3/4', '4/8 3 2/4 7/8 6 5/4', '8/8 7 6 5 1/2']), 'Petite mélodie en Sol'),
  },
  7: {
    a: v('Le contraire : la croche d’abord, la noire pointée ensuite.', '1 ET · 3 ET', grid('Am F C G Am F C G', '1/8 1/4. 1/8 5/4.'), 'Croche + noire pointée', 'La noire pointée part exactement sur le « et ».'),
    b: v('Tu changes de côté au milieu de la mesure : deux temps sur le clic, deux temps sur les « et ».', '1 · 2 · et · et', grid('Em Em G G A5 A5 Em Em', ['1/8 r 1 r r 1 r 1', 'r/8 1 r 1 1 r 1 r'])),
    c: v('Un trou sur le temps 3 : tu te tais, puis tu repars.', '1 1 5 8 · · 5 1', grid('Em Em G A5 Em Em G A5', '1/8 1 5 8 r r 5 1')),
  },
  8: {
    a: v('Deux blanches par mesure : fondamentale, puis quinte. Tu as plus de temps pour penser à l’accord suivant.', 'Fondamentale · quinte', grid(GRID_12_BARS_E, '1/2 5')),
    b: v('L’arpège de septième complet, sans approche. Il contient toutes les notes de l’accord.', '1 · 3 · 5 · ♭7', grid(GRID_12_BARS_E, '1/4 3 5 b7'), 'Arpège 1 – 3 – 5 – ♭7', 'Les 4 notes de chaque accord sont justes.'),
    c: v('Le motif 1 – 5 – ♭7 – 8, avec un silence sur le temps 3 : écoute comme il respire.', '1 1 5 5 · silence · 8 ♭7', grid(GRID_12_BARS_E, '1/8 1 5 5 r/4 8/8 b7')),
  },
  9: {
    a: v('Par groupes de 4 notes, en La, puis en Ré.', '1 2 ♭3 4 | 2 ♭3 4 5…', grid('A5m A5m A5m A5m Dm Dm Dm Dm', ['1/4 2 b3 4', '2/4 b3 4 5', '8/4 b7 b6 5', '4/4 b3 2 1'])),
    b: v('Cinq notes seulement : une mesure majeure, une mesure mineure, sur la même fondamentale.', '1 2 3 5 3 2 1 · 1 2 ♭3 5 ♭3 2 1', grid('A5 A5m D Dm A5 A5m D Dm', '1/8 2 3 5 3 2 1/4')),
    c: v('Tous les rythmes du mois : noires, croches, noires pointées, contretemps. Une mesure chacun, deux fois.', 'Un rythme par mesure, sans pause', grid('G G G G C C C C', ['1/4 1 1 1', '1/8 1 1 1 1 1 1 1', '1/4. 1/8 1/4. 1/8', 'r/8 1 r 1 r 1 1/4']), 'Les rythmes du mois', 'Le tempo ne bouge pas d’un rythme à l’autre.'),
  },
  10: {
    a: v('Une mesure forte, trois mesures douces. Le tempo ne bouge pas.', 'f | p p p', grid('A5m A5m A5m A5m Em Em Em Em', '1/8 1 1 1 1 1 1 1', ['f', 'p', 'p', 'p']), 'Une mesure forte, trois mesures douces'),
    b: v('Le chemin inverse : commence fort et joue un peu moins fort à chaque mesure.', 'f · mf · mp · p', grid('G C D G G C D G', '1/4 1 5 5', ['f', 'mf', 'mp', 'p']), 'Decrescendo sur 4 mesures'),
    c: v('Couplet plein mais très doux, refrain fort avec des trous.', '4 mesures p · 4 mesures f', grid('A5m F C G A5m F C G', ['1/8 1 1 1 1 1 1 1', '1/8 1 1 1 1 1 1 1', '1/8 1 1 1 1 1 1 1', '1/8 1 1 1 1 1 1 1', '1/4 r 1 r', '1/4 r 1 r', '1/4 r 1 r', '1/4 r 1 r'], ['p', 'p', 'p', 'p', 'f', 'f', 'f', 'f'])),
  },
  11: {
    a: v('Commence par la quinte et redescends. Pense quand même au nom de l’accord.', '5 · 3 · 1 · 1', grid('C Am F G C Am F G', '5/4 3 1 1')),
    b: v('Commence par la quinte et descends. Seule la note du milieu change entre majeur et mineur.', 'C / Cm · G / Gm · D / Dm · A / Am', grid('C Cm G Gm D Dm A5 A5m', '5/4 3 1/2')),
    c: v('L’accord se termine par une blanche : écoute sa couleur, majeure ou mineure.', '1 3 5 8 · 3 (2 temps)', grid('C Am F G C Am F G', '1/8 3 5 8 3/2')),
  },
  12: {
    a: v('L’approche vient cette fois du dessus : un demi-ton au-dessus de la fondamentale suivante.', '1 · 5 · 1 · approche', grid('G C D G G C D G', '1/4 5 1 >')),
    b: v('Deux mesures par accord : la première tourne sur la quinte, la deuxième prépare l’accord suivant.', 'La La · Ré Ré · Mi Mi · La La', grid('A5 A5 D D E7 E7 A5 A5', ['1/4 5 1 5', '1/4 5 1 <'])),
    c: v('Ajoute la tierce sur le temps 2.', '1 1 3 3 5 5 1 approche', grid('G C D G G C D G', '1/8 1 3 3 5 5 1 <')),
  },
  13: {
    a: v('Deux croches pour partir, puis seulement les « et ». Une mesure sur deux finit sur le temps 4.', '1 et · (2) et · (3) et · (4) et', grid('A5m A5m Dm Dm A5m A5m E7m A5m', ['1/8 1 r 1 r 1 r 1', '1/8 1 r 1 r 1 1/4'])),
    b: v('Un triolet, une noire ; puis deux triolets de suite et une note tenue.', 'tri-o-let ta · tri-o-let tri-o-let ta', grid('A5 A5 D D E7 E7 A5 A5', ['1/8t 1 1 1/4 1/8t 1 1 1/4', '1/8t 1 1 1 1 1 1/2'])),
    c: v('Le shuffle sur la fondamentale et la quinte seulement.', '1 1 · 1 1 · 5 5 · 5 5', grid(GRID_12_BARS_A, '1/4t 1/8t 1/4t 1/8t 5/4t 5/8t 5/4t 5/8t')),
  },
  14: {
    a: v('Trois noires entre chaque effort. Écoute si les 4 notes sont égales.', '1 e et a · 2 · 3 · 4', grid('E E A A D D E E', '1/16 1 1 1 1/4 1 1')),
    b: v('Un temps rapide, un temps calme. La noire du temps 4 est la quinte.', '1 e ET · 2 · 3 e ET · 4', grid('Em Em G A5 Em Em G A5', '1/16 1 1/8 1/4 1/16 1 1/8 5/4')),
    c: v('Les notes étouffées tombent sur les « et », toujours plus doux que les vraies notes.', 'x = note étouffée', grid('A5 A5 G G A5 A5 G G', '1/8 x 1 x 8/4 r')),
  },
  15: {
    a: v('L’aller-retour : une attaque, trois notes.', '4-5-4 · ♭7-8-♭7', grid('A5m A5m Dm Dm A5m A5m Dm A5m', ['4h/8 5h 4/4 4h/8 5h 4/4', 'b7h/8 8h b7/4 b7h/8 8h b7/4'])),
    b: v('Les glissés partent maintenant de l’aigu : le doigt recule de deux cases.', '5 → 4 → 5, puis 8 → ♭7', grid('A5m A5m Dm Dm A5m A5m Dm A5m', ['5s/4 4 4s 5', '8s/4 b7 1/2'])),
    c: v('Les liaisons au début de la mesure, la fondamentale à la fin.', '4-5 · ♭7-8 · 5 · 1', grid('A5m A5m Dm A5m A5m A5m Dm A5m', '4h/8 5 b7h 8 5/4 1')),
  },
  16: {
    a: v('Un temps de galop, un temps de repos.', '1 · et a · 2 (noire)', grid('E E A A E E A E', '1/8 1/16 1 1/4 1/8 1/16 1 1/4')),
    b: v('Un galop, une noire ; puis un galop inversé, une noire. La noire te laisse le temps de changer.', 'long-court-court · ta · court-court-long · ta', grid('Em Em G A5 Em Em G A5', '1/8 1/16 1 1/4 1/16 1 1/8 1/4')),
    c: v('Deux temps de galop, puis deux noires pour respirer.', 'Mim – Sol – La – Mim', grid('Em G A5 Em Em G A5 Em', '1/8 1/16 1 1/8 1/16 1 5/4 8')),
  },
  17: {
    a: v('Le temps 1 reste vide, mais la phrase dure plus longtemps.', '(1) · 2 · 3 et · 4', grid('A5m A5m Dm A5m A5m A5m Dm A5m', 'r/4 1 5/8 3 1/4')),
    b: v('Deux temps d’octaves, deux noires.', '1 8 1 8 · 1 · 5', grid('A5m A5m Dm Dm E7m E7m A5m A5m', '1/8 8 1 8 1/4 5')),
    c: v('Une phrase plus courte, répétée. Le silence dure deux temps.', '(1) · 2 et · 3 · (4)', grid('A5m A5m Dm Dm A5m A5m Dm A5m', ['r/4 1/8 1 3/4 r', 'r/4 5/8 3 1/4 r'])),
  },
  18: {
    a: v('La section A avec un trou sur le temps 4.', 'Mim – Mim – Do – Ré', grid('Em Em C D Em Em C D', '1/4. 1/8 5/4 r')),
    b: v('Le refrain sur les mêmes accords, avec un autre dessin.', 'Sol – Ré – Lam – Do', grid('G D Am C G D Am C', '1/8 1 5 5 8 8 5 5')),
    c: v('Refrain d’abord, couplet ensuite : l’ordre change, tes doigts aussi.', 'B A B A', [grid('G D Am C', '1/8 1 1 1 5 5 8 5'), grid('Em Em C D', '1/4. 1/8 1/4 5/8 1'), grid('G D Am C', '1/8 1 1 1 5 5 8 5'), grid('Em Em C D', '1/4. 1/8 1/4 5/8 1')].join(' | ')),
  },
  19: {
    a: v('Les doubles croches passent sur les temps 3 et 4, et changent de corde au milieu.', '1 · 5 · 3 e et a (sur 1) · 4 e et a (sur 5)', grid('Em Em G A5 Em Em G A5', '1/4 5 1/16 1 1 1 5 5 5 5')),
    b: v('La croche pointée et la double arrivent sur les temps 2 et 4.', '1 · 2 (e et) a · 3 · 4 (e et) a', grid('A5m A5m Dm E7m A5m A5m Dm E7m', '1/4 1/8. 1/16 5/4 8/8. 8/16')),
    c: v('La syncope au temps 3 seulement.', '1 · 2 · 3 E (et) a · 4', grid('Em Em G A5 Em Em G A5', '1/4 1 1/16 5/8 5/16 1/4')),
  },
  20: {
    a: v('D’autres phrases à retrouver. Écoute avant de chercher.', 'Mesures impaires : écouter · mesures paires : rejouer', grid('A5m A5m A5m A5m A5m A5m A5m A5m', ['1/4 1 5/2', 'r/1', '8/4 5 1/2', 'r/1', 'b3/4 1 4/2', 'r/1', 'b7/4 8 5/2', 'r/1'])),
    b: v('Une autre suite de notes tenues. Écoute sans regarder et nomme-les.', '8 notes, une par mesure. La première est un Fa.', grid('F A5 D G C A5 E7 A5', '1/1')),
    c: v('Le même motif, commencé par la fin.', 'Gamme de Fa# mineur, fondamentale case 2', grid('F#m F#m F#m F#m', ['5/8 4 b3 1 1/2', '1/8 1 b3 4 5/4 4', '5/8 4 b3 1 1/2', '1/8 1 b3 4 5/2'])),
  },
  21: {
    a: v('Le riff en La, Do, Ré et Sol : l’ordre change.', 'La · Do · Ré · Sol', grid('A5m A5m C8m C8m Dm Dm Gm Gm', ['1/8 1 b3 1 4 b3 1 r', '1/8 b3 4 b3 1/4 r'])),
    b: v('Le motif en noires, dans un autre ordre : Do, La, Sol, Ré.', '1 · 3 · 5 · 6', grid('C8 A5 G D C8 A5 G C8', '1/4 3 5 6')),
    c: v('La même grille, d’abord en La, puis en Sol : tu descends d’un ton.', 'La–Fa#m–Ré–Mi, puis Sol–Mim–Do–Ré', grid('A5 F#m D E7 G Em C D', '1/8 1 3/4 5 3'), 'I – vi – IV – V en La, puis en Sol'),
  },
  22: {
    a: v('Fondamentale deux fois, puis quinte et approche.', '1 · 1 · 5 · approche', grid('G Em C D G Em C D', ['1/4 1 5 >', '1/4 1 5 <', '1/4 1 5 >', '1/4 1 5 <']), 'Fondamentale, quinte, approche'),
    b: v('La même idée en descendant : 5, puis passage, 3, passage, et la fondamentale.', '5 (4) 3 (2) 1', grid('G C D G G C D G', ['5/8 4 3 2 1/4 r', '5/8 #4 3 2 1/4 r', '5/8 4 3 2 1/4 r', '5/8 4 3 2 1/4 r'])),
    c: v('Un fill plus court, sur le temps 4 seulement.', 'Fill aux mesures 4 et 8', grid('G Em C D G Em C D', ['1/4. 1/8 1/4 5', '1/4. 1/8 1/4 5', '1/4. 1/8 1/4 5', '1/4. 1/8 1/4 3/8 <'])),
  },
  23: {
    a: v('Les 3 versions, sur une grille en Sol.', 'Mesures 1-4 · 5-8 · 9-12', [grid('G D Am C', '1/2 1'), grid('G D Am C', '1/4. 1/8 1/4 1'), grid('G D Am C', '1/4. 5/8 8/4 5/8 3')].join(' | ')),
    b: v('Un autre passage à isoler : celui-ci descend.', 'Mesures 1-4 : isolé · mesures 5-8 : en contexte', grid('Em Em Em Em Em G Em G', ['8/16 b7 5 4 b3/8 1 r/2', '8/16 b7 5 4 b3/8 1 r/2', '8/16 b7 5 4 b3/8 1 r/2', '8/16 b7 5 4 b3/8 1 r/2', '8/16 b7 5 4 b3/8 1 1/4 5', '1/4. 1/8 1/4 5', '8/16 b7 5 4 b3/8 1 1/4 5', '1/4. 1/8 1/2'])),
    c: v('8 autres mesures inconnues. Même méthode, dans le même ordre.', 'Mim – Do – Sol – Ré', grid('Em C G D Em C G D', ['1/4. 1/8 r/8 3 5/4', '1/4. 1/8 r/8 3 5/4', '1/4 3 5 3', '1/8 5 8 5 1/2'])),
  },
  24: {
    a: v('Le même style, avec un silence net au temps 4.', 'Mim – Do – Sol – Ré', grid('Em C G D Em C G D', '1/8 1 1 1 1 1 r/4')),
    b: v('La phrase redescend vers la tierce : fais-la chanter.', 'Sol – Do – Ré – Sol', grid('G C D G G C D G', '1/4. 1/8 5/8 6 5 3')),
    c: v('Octaves sur deux temps, puis une petite phrase.', 'Lam – Rém – Mim – Lam', grid('A5m Dm E7m A5m A5m Dm E7m A5m', '1/8 8 1 8 5 b7 8/4')),
  },
  25: {
    a: v('Le même squelette, en commençant par la quinte une mesure sur deux.', 'Am – F – C – G', grid('A5m F C G A5m F C G', ['1/4 3 5 3', '5/4 3 1 3'])),
    b: v('Une note tenue, un silence, puis une note liée qui mène à la quinte. Invente ensuite ta variante.', '1 (tenu) · 5 · silence · 4-5', grid('A5m A5m Dm A5m A5m A5m Dm A5m', '1/4. 5/8 r/4 4h/8 5')),
    c: v('La ligne écrite est plus vide : à toi de décider quoi ajouter.', 'Mesures 5 à 8 : Am – F – C – G, à toi', grid('A5m F C G A5m F C G', ['1/2 r', '1/2 r', '1/2 r', '1/2 r', 'r/1', 'r/1', 'r/1', 'r/1'])),
  },
  26: {
    a: v('Contretemps, triolets, doubles : deux mesures chacun. Puis noires et ronde.', 'Contretemps ×2 · triolets ×2 · doubles ×2 · noires · ronde', grid('Em Em G G A5 A5 Em Em', ['r/8 1 r 1 r 1 1/4', 'r/8 1 r 1 r 1 1/4', '1/8t 1 1 1/4 1/8t 1 1 1/4', '1/8t 1 1 1/4 1/8t 1 1 1/4', '1/16 1 1 1 1/4 1/16 1 1 1 1/4', '1/16 1 1 1 1/4 1/16 1 1 1 1/4', '1/4 5 8 5', '1/1'])),
    b: v('La marche la plus simple : fondamentale, tierce, quinte, tierce. Change ensuite le temps 3 à ton goût.', '1 · 3 · 5 · 3', grid(GRID_12_BARS_E, '1/4 3 5 3')),
    c: v('La ligne finale, plus simple : garde seulement l’essentiel.', 'G – Em – C – D', grid('G Em C D G Em C D', ['1/4. 1/8 5/4 r', '1/4. 1/8 3/4 r', '1/4. 1/8 5/4 r', '1/4 r 5/8 3 1/4'])),
  },
};
