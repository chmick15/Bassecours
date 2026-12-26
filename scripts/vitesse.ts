/**
 * Lignes rapides, semaines 17 à 26 : des notes très simples, pour amener la main droite vers 110 BPM,
 * la vitesse de beaucoup de chansons pop, soul et disco. La vitesse et la longueur montent un peu chaque semaine.
 */
import { grid } from './bassNotation.ts';
import type { Exo } from './parcoursContent.ts';

const PLEINE = '1/8 1 1 1 1 1 1 1';
const DOUX = 'Garde les épaules basses et joue doucement. Si l’avant-bras durcit, arrête-toi et reprends une vitesse plus lente.';
const v = (nom: string, consigne: string, repere: string, bpm: [number, number], tex: string): Exo => ({
  nom: `Vitesse · ${nom}`, consigne: `${consigne} ${DOUX}`, repere, critere: 'Les notes restent égales et la main reste souple jusqu’à la dernière mesure.', bpm, tex,
});

export const PREMIERE_VITESSE = 17;
export const VITESSE: Exo[] = [
  v('un temps sur deux', 'Deux croches, une noire : la main se repose un temps sur deux.', 'Lam – Rém – Mim – Lam', [62, 78], grid('A5m A5m Dm Dm E7m E7m A5m A5m', '1/8 1 1/4 1/8 1 1/4')),
  v('une demi-mesure', 'Quatre croches, puis deux noires pour relâcher.', 'Sol – Do – Ré – Sol', [66, 82], grid('G G C C D D G G', '1/8 1 1 1 1/4 1')),
  v('trois temps', 'Six croches, puis une noire. Le repos raccourcit.', 'Do – Lam – Fa – Sol', [70, 86], grid('C Am F G C Am F G', '1/8 1 1 1 1 1 1/4')),
  v('une mesure sur deux', 'Une mesure de croches, une mesure presque vide pour relâcher la main.', 'Mim – Sol – La – Mim', [72, 88], grid('Em Em G G A5m A5m Em Em', [PLEINE, '1/4 r 1 r'])),
  v('deux mesures d’affilée', 'Deux mesures de croches, puis deux mesures calmes.', 'Ré – La – Sim – Sol', [76, 92], grid('D A Bm G D A Bm G', [PLEINE, PLEINE, '1/4 1 1 1', '1/4 1 r 1'])),
  v('trois sur quatre', 'Trois mesures de croches, une mesure pour respirer. La main gauche change d’accord sans prévenir la droite.', 'Do – Sol – Lam – Fa', [80, 96], grid('C G Am F C G Am F', [PLEINE, PLEINE, PLEINE, '1/4 1 1/2'])),
  v('huit mesures', 'Des croches du début à la fin, avec un seul repos tout au bout.', 'Mim – Do – Sol – Ré', [84, 100], grid('Em C G D Em C G D', [PLEINE, PLEINE, PLEINE, PLEINE, PLEINE, PLEINE, PLEINE, '1/8 1 1 1 1/2'])),
  v('avec la quinte', 'La deuxième moitié de chaque mesure passe sur la quinte : la main droite change de corde à pleine vitesse.', 'Sol – Ré – Mim – Do', [88, 104], grid('G D Em C G D Em C', ['1/8 1 1 1 5 5 5 5'])),
  v('avec l’octave', 'Une octave, puis la quinte, sur le temps 4. Prépare-les pendant les croches.', 'Lam – Fa – Do – Sol', [92, 108], grid('Am F C G Am F C G', ['1/8 1 1 1 1 1 8 5'])),
  v('comme une vraie chanson', 'Une grille entière, à la vitesse de beaucoup de chansons. Pense à la ligne, pas à chaque note.', 'Ré – La – Sim – Sol, puis Sol – La – Ré', [96, 112], grid('D A Bm G G A D D', [PLEINE, PLEINE, PLEINE, '1/8 1 1 1 5 5 5 5', PLEINE, PLEINE, PLEINE, '1/1'])),
];
