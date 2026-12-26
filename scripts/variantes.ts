/**
 * Variantes de milieu de semaine, mois 2 à 6 : mêmes doigts et même notion, autres mesures.
 * (Celles du premier mois sont écrites à côté de leur exercice, dans parcoursContent.ts.)
 */
import { grid, GRID_12_BARS_A, GRID_12_BARS_E, suite } from './bassNotation.ts';

/** `nom` et `critere` remplacent ceux de l'exercice quand la variante travaille autre chose. */
interface Variante { consigne: string; repere: string; tex: string; nom?: string; critere?: string; mesure?: string; accords?: string }
const v = (consigne: string, repere: string, tex: string, nom?: string, critere?: string): Variante => ({ consigne, repere, tex, ...(nom ? { nom } : {}), ...(critere ? { critere } : {}) });

export const VARIANTES: Record<number, { a?: Variante; b?: Variante; c?: Variante }> = {
  5: {
    a: v('Commence par le haut : descends d’abord, puis remonte. La dernière note est toujours La.', '8 ♭7 5 4 ♭3 1, puis retour', grid('A5m A5m A5m A5m A5m A5m A5m A5m', ['8/4 b7 5 4', 'b3/4 1 b3 4', '5/4 b7 8 b7', '5/4 4 b3 1', '1/4 b3 4 5', 'b7/4 8 b7 5', '4/4 b3 1 b3', '1/1'])),
    b: v('Monte par groupes de 3 notes, puis redescends de la même façon. La première note de chaque groupe change de place : compte les temps.', '1-♭3-4, ♭3-4-5, 4-5-♭7…', grid('A5m A5m A5m A5m', ['1/8 b3 4 b3 4 5 4 5', 'b7/8 5 b7 8 b7 8 b10 11', '8/8 b7 5 b7 5 4 5 4', 'b3/8 4 b3 1 1/2']), 'Par groupes de 3 notes', 'Le pied reste sur les temps malgré les groupes de 3.'),
    c: v('D’autres questions. Réponds avec 3 notes au maximum, puis laisse un silence.', 'Mesures impaires : écrites · mesures paires : à toi', grid('A5m A5m A5m A5m A5m A5m A5m A5m', ['1/4 1/8 b3 1/4 r', 'r/1', '5/4 5/8 4 b3/4 r', 'r/1', '8/8 b7 5/4 4 r', 'r/1', 'b3/8 4 b3/4 1 r', 'r/1'])),
  },
  6: {
    a: v('Par groupes de 4 notes, en montant, puis en descendant.', '1234 | 2345 | 3456 | 5678, puis retour', grid('G G G G G G G G', ['1/4 2 3 4', '2/4 3 4 5', '3/4 4 5 6', '5/4 6 7 8', '8/4 7 6 5', '6/4 5 4 3', '4/4 3 2 1', '1/1'])),
    b: v('En croches, deux mesures par note de départ, puis retour en Sol. Les doigts ne changent pas.', 'Cases 3, 5 et 8 de la corde de Mi', grid('G G A5 A5 C8 C8 G G', ['1/8 2 3 4 5 6 7 8', '8/8 7 6 5 4 3 2 1']), 'Même forme en Sol, La, Do', 'Les trois gammes ont exactement la même forme.'),
    c: v('Une petite mélodie en Sol majeur. Chante-la avant de la jouer.', '3 2 1 · 5 4 3 · 6 5 4…', grid('G G G G', ['3/8 2 1/4 5/8 4 3/4', '6/8 5 4/4 5/8 4 3/4', '4/8 3 2/4 7/8 6 5/4', '8/8 7 6 5 1/2']), 'Petite mélodie en Sol'),
  },
  7: {
    a: v('Le contraire : la croche d’abord, la noire pointée ensuite.', '1 ET · 3 ET', grid('Am F C G Am F C G', '1/8 1/4. 1/8 5/4.'), 'Croche + noire pointée', 'La noire pointée part exactement sur le « et ».'),
    b: v('Tu changes de côté au milieu de la mesure : deux temps sur le clic, deux temps sur les « et ».', 'Mesures impaires : 1 · 2 · et · et — mesures paires : et · et · 3 · 4', grid('Em Em G G A5 A5 Em Em', ['1/8 r 1 r r 1 r 1', 'r/8 1 r 1 1 r 1 r'])),
    c: v('Un trou sur le temps 3 : tu te tais, puis tu repars.', '1 1 5 8 · · 5 1', grid('Em Em G A5 Em Em G A5', '1/8 1 5 8 r r 5 1')),
  },
  8: {
    a: v('Deux blanches par mesure : fondamentale, puis quinte. Tu as plus de temps pour penser à l’accord suivant.', 'Fondamentale · quinte', grid(GRID_12_BARS_E, '1/2 5')),
    b: v('La basse « marche », une note par temps. Le 3, la tierce, est deux tons au-dessus de la fondamentale. Quand l’accord ne change pas, joue le 6. La dernière mesure descend : Si, La, Fa#, Fa.', 'Temps 1 : fondamentale · temps 4 : approche', grid(GRID_12_BARS_E, ['1/4 3 5 6', '1/4 3 5 6', '1/4 3 5 6', '1/4 3 5 <', '1/4 3 5 6', '1/4 3 5 >', '1/4 3 5 6', '1/4 3 5 <', '1/4 3 5 >', '1/4 3 5 >', '1/4 3 5 <', '1/4 -b7 -5 >']), 'Walking 1 – 3 – 5 – approche', 'Au temps 4, avant un changement, tu es à une case de la fondamentale suivante.'),
    c: v('Le motif 1 – 5 – ♭7 – 8, avec un silence sur le temps 3 : écoute comme il respire.', '1 1 5 5 · silence · 8 ♭7', grid(GRID_12_BARS_E, '1/8 1 5 5 r/4 8/8 b7')),
  },
  9: {
    a: v('Par groupes de 4 notes, en La, puis en Ré.', '1 2 ♭3 4 | 2 ♭3 4 5…', grid('A5m A5m A5m A5m Dm Dm Dm Dm', ['1/4 2 b3 4', '2/4 b3 4 5', '8/4 b7 b6 5', '4/4 b3 2 1'])),
    b: v('Quatre notes seulement, 1, 2, 3 et 5 : une mesure majeure, une mesure mineure, sur la même fondamentale.', '1 2 3 5 3 2 1 · 1 2 ♭3 5 ♭3 2 1', grid('A5 A5m D Dm A5 A5m D Dm', '1/8 2 3 5 3 2 1/4')),
    c: v('Tous les rythmes du mois : noires, croches, noires pointées, contretemps. Une mesure chacun, deux fois.', 'Un rythme par mesure, sans pause', grid('G G G G C C C C', ['1/4 1 1 1', '1/8 1 1 1 1 1 1 1', '1/4. 1/8 1/4. 1/8', 'r/8 1 r 1 r 1 1/4']), 'Les rythmes du mois', 'Le tempo ne bouge pas d’un rythme à l’autre.'),
  },
  10: {
    a: v('Une mesure forte, trois mesures douces. Le tempo ne bouge pas.', 'f | p p p', grid('A5m A5m A5m A5m Em Em Em Em', '1/8 1 1 1 1 1 1 1', ['f', 'p', 'p', 'p']), 'Une mesure forte, trois mesures douces'),
    b: v('Toujours trois temps, mais le chemin inverse : commence fort et joue un peu moins fort à chaque mesure.', 'f · mf · mp · p', grid('G C D G G C D G', '1/4 1 5', ['f', 'mf', 'mp', 'p']), 'Decrescendo à trois temps', 'La mesure 1 couvre le clic, la mesure 4 le laisse passer.'),
    c: v('Couplet plein mais très doux, refrain fort avec des trous.', '4 mesures p · 4 mesures f', grid('A5m F C G A5m F C G', ['1/8 1 1 1 1 1 1 1', '1/8 1 1 1 1 1 1 1', '1/8 1 1 1 1 1 1 1', '1/8 1 1 1 1 1 1 1', '1/4 r 1 r', '1/4 r 1 r', '1/4 r 1 r', '1/4 r 1 r'], ['p', 'p', 'p', 'p', 'f', 'f', 'f', 'f'])),
  },
  11: {
    a: v('Commence par la quinte et redescends. Pense quand même au nom de l’accord.', '5 · 3 · 1 · 1', grid('C Am F G C Am F G', '5/4 3 1 1')),
    b: v('Commence par la quinte et descends. Seule la note du milieu change entre majeur et mineur.', 'Do, Dom · Sol, Solm · Ré, Rém · La, Lam', grid('C Cm G Gm D Dm A5 A5m', '5/4 3 1/2')),
    c: v('Joue la mesure écrite, puis réponds pendant la mesure vide avec les notes 1, 3 et 5 du même accord.', 'Sol – Lam – Do – Ré · mesures paires : à toi', grid('G G A5m A5m C C D D', ['1/4. 1/8 3/4 5', 'r/1']), 'Réponds avec l’accord', 'Ta réponse n’utilise que des notes de l’accord et contient un silence.'),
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
    c: v('Les notes fantômes tombent sur les « et », toujours plus douces que les vraies notes.', 'x = note fantôme', grid('A5 A5 G G A5 A5 G G', '1/8 x 1 x 8/4 r')),
  },
  15: {
    a: v('L’aller-retour : une attaque, trois notes.', '4-5-4 · ♭7-8-♭7', grid('A5m A5m Dm Dm A5m A5m Dm A5m', ['4h/8 5h 4/4 4h/8 5h 4/4', 'b7h/8 8h b7/4 b7h/8 8h b7/4'])),
    b: v('Les glissés partent maintenant de l’aigu : le doigt recule de deux cases.', '5 → 4 → 5, puis 8 → ♭7', grid('A5m A5m Dm Dm A5m A5m Dm A5m', ['5s/4 4 4s 5', '8s/4 b7 1/2'])),
    c: v('Joue la question, puis invente la réponse pendant la mesure vide, avec les notes de la pentatonique.', 'Mesures impaires : écrites · mesures paires : à toi', grid('A5m A5m Dm Dm A5m A5m Dm A5m', ['1/8 1 4h 5 r b7h 8 5', 'r/1']), 'Question liée, réponse libre', 'Chaque réponse contient une seule liaison et un silence.'),
  },
  16: {
    a: v('Un temps de galop, un temps de repos.', '1 · et a · 2 (noire)', grid('E E A A E E A E', '1/8 1/16 1 1/4 1/8 1/16 1 1/4')),
    b: v('Un galop, une noire ; puis un galop inversé, une noire. La noire te laisse le temps de changer.', 'long-court-court · ta · court-court-long · ta', grid('Em Em G A5 Em Em G A5', '1/8 1/16 1 1/4 1/16 1 1/8 1/4')),
    c: v('Deux temps de galop, puis deux noires pour respirer.', 'Mim – Sol – La – Mim', grid('Em G A5 Em Em G A5 Em', '1/8 1/16 1 1/8 1/16 1 5/4 8')),
  },
  17: {
    a: v('Le temps 1 reste vide, mais la phrase dure plus longtemps.', '(1) · 2 · 3 et · 4', grid('A5m A5m Dm A5m A5m A5m Dm A5m', 'r/4 1 5/8 3 1/4')),
    b: v('Deux temps d’octaves, deux noires.', '1 8 1 8 · 1 · 5', grid('A5m A5m Dm Dm E7m E7m A5m A5m', '1/8 8 1 8 1/4 5'), undefined, 'Les croches ont toutes la même longueur, et les deux noires durent un temps entier.'),
    c: v('Une phrase plus courte, répétée. Le silence dure deux temps.', '(1) · 2 et · 3 · (4)', grid('A5m A5m Dm Dm A5m A5m Dm A5m', ['r/4 1/8 1 3/4 r', 'r/4 5/8 3 1/4 r'])),
  },
  18: {
    a: v('La section A avec un trou sur le temps 4.', 'Mim – Mim – Do – Ré', grid('Em Em C D Em Em C D', '1/4. 1/8 5/4 r')),
    b: v('L’arc par-dessus la barre prolonge la note : ne la rejoue pas sur le 1.', 'Mim ×2 – Do ×2 – Ré ×2 – Mim ×2', grid('Em Em C C D D Em Em', ['1/4 1 5 1/8 1', '~/8 1 5/4 1 r']), 'La note tenue par-dessus la barre', 'Sur le temps 1 des mesures paires, la main droite ne bouge pas.'),
    c: v('Refrain d’abord, couplet ensuite : l’ordre change, tes doigts aussi.', 'B A B A', suite(grid('G D Am C', '1/8 1 1 1 5 5 8 5'), grid('Em Em C D', '1/4. 1/8 1/4 5/8 1'), grid('G D Am C', '1/8 1 1 1 5 5 8 5'), grid('Em Em C D', '1/4. 1/8 1/4 5/8 1'))),
  },
  19: {
    a: v('Les doubles croches passent sur les temps 3 et 4, et changent de corde au milieu.', '1 · 5 · 3 e et a (sur 1) · 4 e et a (sur 5)', grid('Em Em G A5 Em Em G A5', '1/4 5 1/16 1 1 1 5 5 5 5')),
    b: v('La croche pointée et la double arrivent sur les temps 2 et 4.', '1 · 2 (e et) a · 3 · 4 (e et) a', grid('A5m A5m Dm E7m A5m A5m Dm E7m', '1/4 1/8. 1/16 5/4 8/8. 8/16')),
    c: v('La syncope au temps 3 seulement.', '1 · 2 · 3 E (et) a · 4', grid('Em Em G A5 Em Em G A5', '1/4 1 1/16 5/8 5/16 1/4'), undefined, 'Le temps 4 retombe toujours juste.'),
  },
  20: {
    a: v('D’autres phrases à retrouver. Écoute avant de chercher.', 'Mesures impaires : écouter · mesures paires : rejouer', grid('A5m A5m A5m A5m A5m A5m A5m A5m', ['1/4 1 5/2', 'r/1', '8/4 5 1/2', 'r/1', 'b3/4 1 4/2', 'r/1', 'b7/4 8 5/2', 'r/1'])),
    b: v('Une autre suite de notes tenues. Écoute sans regarder et nomme-les.', '8 notes, une par mesure. La première est un Fa.', grid('F A5 D G C A5 E7 A5', '1/1')),
    c: { ...v('Une mesure à 6/8 : six croches, en deux groupes de trois. Ton pied tape sur 1 et 4. Écoute le motif deux fois, puis retrouve-le.', 'Gamme de Fa# mineur, fondamentale case 2', grid('F#m F#m F#m F#m F#m F#m F#m F#m', ['1/4. b3/8 4 5', '4/4. 1', '1/4. b3/8 4 5', '8/4. 5', '8/8 b7 5 4/4.', '5/8 4 b3 1/4.', '1/4. b3/8 4 5', '1/2.']), 'Un motif à 6/8'), mesure: '6 8' },
  },
  21: {
    a: { ...v('Les quatre mêmes notes, La, Do, Ré et Mi, à quatre endroits du manche. À la case 12, tout recommence une octave plus haut. Pendant le silence, regarde la case d’arrivée, puis déplace toute la main.', 'La à vide · La case 5 (corde de Mi) · La case 7 (corde de Ré) · La case 12 (corde de La)', '0.3.8 3.3.8 0.2.4 2.2.4 r.4 | 5.4.8 8.4.8 5.3.4 7.3.4 r.4 | 7.2.8 10.2.8 7.1.4 9.1.4 r.4 | 12.3.8 15.3.8 12.2.4 14.2.4 r.4', 'Le même riff à quatre endroits', 'Tu arrives à chaque nouvel endroit sans retard.'), accords: 'Am Am Am Am' },
    b: v('Joue les deux mesures écrites sur Sol, puis invente pendant les deux mesures vides, sur Do, avec les notes 1, 2, 3, 5 et 6.', 'Mesures 1-2 et 5-6 : écrites · 3-4 et 7-8 : à toi, à partir de Do, case 8', grid('G G C8 C8 G G C8 C8', ['1/8 1 3 3 5 5 6 5', '1/4 3 5/2', 'r/1', 'r/1']), 'Deux mesures à toi', 'Ta phrase dure deux mesures, contient un silence et finit sur Do.'),
    c: v('La même grille, d’abord en La, puis en Sol : tu descends d’un ton.', 'La – Fa#m – Ré – Mi, puis Sol – Mim – Do – Ré', grid('A5 F#m D E7 G Em C D', '1/8 1 3/4 5 3'), 'I – vi – IV – V en La, puis en Sol'),
  },
  22: {
    a: { ...v('Une quatrième note s’ajoute à l’accord : la septième. Sur Sol et Do, elle est une case sous l’octave : on écrit Sol maj7 et Do maj7. Sur Mim et Ré, elle est deux cases sous l’octave : Mim7 et Ré7.', 'Sol maj7 – Mim7 – Do maj7 – Ré7', grid('G Em C D G Em C D', ['1/4 3 5 7', '1/4 3 5 b7', '1/4 3 5 7', '1/4 3 5 b7']), 'Les accords à quatre notes', 'La septième est juste sur les 4 accords.'), accords: 'Gmaj7 Em7 Cmaj7 D7 Gmaj7 Em7 Cmaj7 D7' },
    b: v('La même idée en descendant : 5, puis passage, 3, passage, et la fondamentale.', '5 (4) 3 (2) 1', grid('G C D G G C D G', ['5/8 4 3 2 1/4 r', '5/8 #4 3 2 1/4 r', '5/8 4 3 2 1/4 r', '5/8 4 3 2 1/4 r'])),
    c: v('Aux mesures 4 et 8, les temps 3 et 4 sont vides : invente ton fill avec 1, 3 et 5.', 'Groove ×3 · mesures 4 et 8 : ton fill', grid('G Em C D G Em C D', ['1/4. 1/8 1/4 5', '1/4. 1/8 1/4 5', '1/4. 1/8 1/4 5', '1/4 1 r/2']), 'Invente ton fill', 'Ton fill a 4 notes au maximum, et le temps 1 suivant est juste.'),
  },
  23: {
    a: v('Les 3 versions, sur une grille en Sol.', 'Mesures 1-4 · 5-8 · 9-12', suite(grid('G D Am C', '1/2 1'), grid('G D Am C', '1/4. 1/8 1/4 1'), grid('G D Am C', '1/4. 5/8 8/4 5/8 3'))),
    b: v('Un autre passage à isoler : celui-ci descend.', 'Mesures 1-4 : isolé · mesures 5-8 : en contexte', grid('Em Em Em Em Em G Em G', ['8/16 b7 5 4 b3/8 1 r/2', '8/16 b7 5 4 b3/8 1 r/2', '8/16 b7 5 4 b3/8 1 r/2', '8/16 b7 5 4 b3/8 1 r/2', '8/16 b7 5 4 b3/8 1 1/4 5', '1/4. 1/8 1/4 5', '8/16 b7 5 4 b3/8 1 1/4 5', '1/4. 1/8 1/2'])),
    c: v('8 autres mesures inconnues. Même méthode, dans le même ordre.', 'Mim – Do – Sol – Ré', grid('Em C G D Em C G D', ['1/4. 1/8 r/8 3 5/4', '1/4. 1/8 r/8 3 5/4', '1/4 3 5 3', '1/8 5 8 5 1/2'])),
  },
  24: {
    a: v('Le même style, avec un silence net au temps 4.', 'Mim – Do – Sol – Ré', grid('Em C G D Em C G D', '1/8 1 1 1 1 1 r/4')),
    b: v('La phrase redescend vers la tierce. Joue-la dans l’aigu : la main se place case 9 pour Sol. Les cases y sont plus serrées, appuie doucement.', 'Sol (case 10, corde de La) – Do (case 8, corde de Mi) – Ré (case 10, corde de Mi) – Sol', grid('G10 C8 D10 G10 G10 C8 D10 G10', '1/4. 1/8 5/8 6 5 3'), 'Style soul, dans l’aigu', 'Les notes aiguës sont aussi rondes que les graves.'),
    c: v('Octaves sur deux temps, puis une petite phrase.', 'Lam – Rém – Mim – Lam', grid('A5m Dm E7m A5m A5m Dm E7m A5m', '1/8 8 1 8 5 b7 8/4')),
  },
  25: {
    a: { ...v('Tu connais les accords à quatre notes depuis la semaine 22. Voici ceux de ta grille : la septième est deux cases sous l’octave sur Lam et Sol, une seule sur Fa et Do. Ensuite, commence une mesure sur deux par la septième.', 'Lam7 – Fa maj7 – Do maj7 – Sol7', grid('A5m F C G A5m F C G', ['1/4 3 5 b7', '1/4 3 5 7', '1/4 3 5 7', '1/4 3 5 b7']), 'Quatre notes par accord, sur ta grille', 'La septième est juste sur les 4 accords.'), accords: 'Am7 Fmaj7 Cmaj7 G7 Am7 Fmaj7 Cmaj7 G7' },
    b: v('Une note tenue, un silence, puis une note liée qui mène à la quinte. Invente ensuite ta variante.', '1 (tenu) · 5 · silence · 4-5', grid('A5m A5m Dm A5m A5m A5m Dm A5m', '1/4. 5/8 r/4 4h/8 5'), 'Note tenue, silence, note liée'),
    c: v('La ligne écrite est plus vide : à toi de décider quoi ajouter.', 'Mesures 5 à 8 : Lam – Fa – Do – Sol, à toi', grid('A5m F C G A5m F C G', ['1/2 r', '1/2 r', '1/2 r', '1/2 r', 'r/1', 'r/1', 'r/1', 'r/1'])),
  },
  26: {
    a: v('Contretemps, triolets, doubles : deux mesures chacun. Puis noires et ronde.', 'Contretemps ×2 · triolets ×2 · doubles ×2 · noires · ronde', grid('Em Em G G A5 A5 Em Em', ['r/8 1 r 1 r 1 1/4', 'r/8 1 r 1 r 1 1/4', '1/8t 1 1 1/4 1/8t 1 1 1/4', '1/8t 1 1 1/4 1/8t 1 1 1/4', '1/16 1 1 1 1/4 1/16 1 1 1 1/4', '1/16 1 1 1 1/4 1/16 1 1 1 1/4', '1/4 5 8 5', '1/1'])),
    b: v('La marche la plus simple : fondamentale, tierce, quinte, tierce. Change ensuite le temps 3 à ton goût.', '1 · 3 · 5 · 3', grid(GRID_12_BARS_E, '1/4 3 5 3')),
    c: v('La ligne finale, plus simple : garde seulement l’essentiel.', 'Sol – Mim – Do – Ré', grid('G Em C D G Em C D', ['1/4. 1/8 5/4 r', '1/4. 1/8 3/4 r', '1/4. 1/8 5/4 r', '1/4 r 5/8 3 1/4'])),
  },
};
