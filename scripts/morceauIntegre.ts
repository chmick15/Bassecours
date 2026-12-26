/**
 * 26 morceaux originaux complets, un par semaine, avec batterie et accords.
 * Chaque morceau se joue en entier dès le premier jour (version simple), puis avec la ligne de la semaine.
 * Aucune technique n'apparaît avant la semaine qui l'enseigne.
 */
import type { CourseMiniSong, PathStep } from '../src/features/pedagogy/courseModel.ts';
import { doigtsDuCours } from './doigts.ts';
import { grid, nomAccord } from './bassNotation.ts';
import { GUIDES_MORCEAUX } from './morceauxGuides.ts';
import { lireSuite } from './techniqueGuidee.ts';

type Drum = 'demi' | 'rock' | 'pop' | 'syncope' | 'calme' | 'funk' | 'funk16' | 'disco' | 'galop' | 'shuffle' | 'onedrop' | 'reggae' | 'valse' | 'sixhuit' | 'country';
type Clav = 'ronde' | 'blanches' | 'noires' | 'contretemps';
/** r = accords ; s = basse simple ; l = basse de la semaine (motifs lus en boucle) ; n = nuance. */
/** `seul` : le clavier se tait, il ne reste que la basse et la batterie. */
interface Sec { nom: string; r: string; s: string; l: string[]; d: Drum; c: Clav; n?: 'p' | 'f'; seul?: boolean }
interface Song { w: number; titre: string; style: string; bpm: [number, number]; forme: string; sec: Record<string, Sec>; fin: string; sept?: boolean; /** Accords mineurs avec leur septième, comme en funk et en soul. */ m7?: boolean; /** Sol maj7, Do maj7 et Ré7 : les accords à quatre notes de la semaine 22. */ maj7?: boolean; intro?: string; /** Vitesse d'une vraie chanson de ce style, facultative, à partir du mois 4. */ vrai?: number }
const S = (nom: string, r: string, s: string, l: string | string[], d: Drum, c: Clav, n?: 'p' | 'f', seul?: boolean): Sec => ({ nom, r, s, l: [l].flat(), d, c, n, seul });
/** Trois mesures semblables, puis une qui conclut : c'est ainsi que respire une vraie ligne de basse. */
const phrase = (ligne: string, fin: string) => [ligne, ligne, ligne, fin];
const COU = 'Couplet'; const REF = 'Refrain'; const PON = 'Pont';

const SONGS: Song[] = [
  { w: 1, titre: 'Le réveil du coq', style:'rock doux', bpm:[60,72], forme:'A B A B', fin:'Em', sec:{
   A:S(COU,'Em Em A A D0 D0 G0 G0','1/1','1/2 1','rock','ronde'),
   B:S(REF,'G0 D0 A D0 G0 D0 A A','1/2 1','1/4 1 1 1','rock','blanches') } },
  { w: 2, titre: 'La ronde des poules', style:'pop', bpm:[60,76], forme:'A B A B', fin:'G', intro:'G D0', sec:{
   A:S(COU,'G D0 Em C G D0 Em C','1/1','1/4 r 1 r','calme','ronde'),
   B:S(REF,'C D0 G Em C D0 G G','1/2 1','1/2 1/4 r','rock','blanches') } },
  { w: 3, titre: 'La route du village', style:'rock', bpm:[50,62], forme:'A B A B', fin:'D', intro:'D A', sec:{
   A:S(COU,'D A Bm G D A Bm G','1/2 1','1/4 1 1 1','rock','ronde'),
   B:S(REF,'G A D D G A Bm A','1/4 1 1 1','1/8 1 1 1 1 1 1/4','rock','blanches') } },
  { w: 4, titre: 'Place du marché', style:'pop-rock', bpm:[60,80], forme:'A B A B', fin:'G', intro:'G C', sec:{
   A:S(COU,'G C D G G C D D','1/2 1',phrase('1/2 5/4 8','1/2 5'),'pop','ronde'),
   B:S(REF,'C G D G C G D D','1/4 1 1 1',phrase('1/4 5 8 5','1/4 5 8/2'),'rock','blanches') } },
  { w: 5, titre: 'Renard en vue', style:'rock à riff', bpm:[60,76], forme:'A B A B', fin:'A5m', intro:'A5m A5m', sec:{
   A:S('Riff','A5m A5m Dm A5m A5m A5m Dm A5m','1/2 1',['1/4 1/8 b3 4/4 r','1/4 1/8 b3 1/4 r'],'rock','ronde'),
   B:S(REF,'C G Dm A5m C G Dm A5m','1/4 1 1 1',phrase('1/4 1 5 5','1/4 5 1/2'),'pop','blanches') } },
  { w: 6, titre: 'Soleil sur la mare', style:'pop', bpm:[60,76], forme:'A A B A', fin:'G', intro:'G D', sec:{
   A:S(COU,'G C G D G C G D','1/2 1',phrase('1/4 1 2 3','1/2 2/4 3'),'calme','ronde'),
   B:S(PON,'C D G G C D G G','1/4 1 1 1',phrase('1/4 2 3 5','1/8 3 2 3 1/2'),'rock','blanches') } },
  { w: 7, titre: 'Pas de velours', style:'pop syncopée', bpm:[60,80], forme:'A B A B', fin:'Em', intro:'Em C', sec:{
   A:S(COU,'Em C G D Em C G D','1/2 1',phrase('1/4. 1/8 r/4 5','1/4. 1/8 5/2'),'syncope','ronde'),
   B:S(REF,'C G D Em C G D D','1/4 1 1 1',phrase('1/4. 1/8 1/4. 5/8','1/4. 1/8 5/4 r'),'pop','blanches') } },
  { w: 8, titre: 'Blues de la basse-cour', style:'blues', bpm:[56,68], forme:'A B A', fin:'E', sept:true, sec:{
   A:S('Grille 1','E E E E A A E E B A E B','1/4 1 1 1',['1/4 3 5 3','1/4 3 5 3','1/4 3 5 3','1/4 3 5 <','1/4 3 5 3','1/4 3 5 >','1/4 3 5 3','1/4 3 5 <','1/4 3 5 <','1/4 3 5 >','1/4 3 5 <','1/4 3 5 >'],'rock','noires'),
   B:S('Grille 2','E E E E A A E E B A E B','1/4 1 1 1','1/8 1 5 5 b7 b7 8 b7','rock','noires') } },
  { w: 9, titre: 'Plumes au vent', style:'ballade rock en mineur', bpm:[60,80], forme:'A B A C B', fin:'A5m', intro:'A5m A5m', sec:{
   A:S(COU,'A5m A5m Dm A5m A5m A5m E7m A5m','1/2 1',['1/4 2 b3 5','1/4 b6 5 r','1/4 2 b3 5','1/4 b6 5 r','1/4 2 b3 5','1/4 b6 5 r','1/4 b3 4 5','1/4 b6 5 r'],'calme','ronde'),
   B:S(REF,'C G Dm A5m C G E7m E7m','1/4 1 1 1',phrase('1/4. 1/8 1/4 5','1/4. 1/8 1/2'),'pop','blanches'),
   C:S(PON,'Dm Dm A5m A5m Dm Dm E7m E7m','1/1','1/2 5','calme','ronde','p') } },
  { w: 10, titre: 'La valse des canards', style:'valse à 3 temps', bpm:[72,92], forme:'A B A B', fin:'G', intro:'G D', sec:{
   A:S(COU,'G Em C D G Em C D','1/2.',phrase('1/4 5 5','1/4 5 1'),'valse','ronde','p'),
   B:S(REF,'C G D G C G D D','1/2.',phrase('1/4 5 8','1/2 5/4'),'valse','ronde','f') } },
  { w: 11, titre: 'Trois grains de maïs', style:'folk-pop', bpm:[60,84], forme:'A B C A B', fin:'C', intro:'C G', sec:{
   A:S(COU,'C Am F G C Am F G','1/2 1',phrase('1/4 3 5 3','1/4 3 5/2'),'calme','blanches','p'),
   B:S(REF,'F G C Am F G C C','1/4 1 1 1',phrase('1/2 3/4 5','1/2 5'),'rock','noires','f'),
   C:S('Pause','Am Am F F Dm Dm G G','1/1','1/2 3','calme','ronde','p') } },
  { w: 12, titre: 'Le vieux tracteur', style:'country', bpm:[64,88], forme:'A A B A B', fin:'G', intro:'G D', sec:{
   A:S(COU,'G G C C D D G G','1/2 5',['1/4 5 1 5','1/8 1 5/4 1 <'],'country','contretemps'),
   B:S(REF,'C D G G C D G D','1/2 5',['1/4 3 5 <','1/4 5 1 <','1/4 3 5 3','1/4 3 5 <','1/4 3 5 <','1/4 5 1 <','1/4 3 5 <','1/4 1 5/8 3 1 <'],'country','contretemps') } },
  { w: 13, titre: 'Minuit à la ferme', style:'blues shuffle', bpm:[60,80], forme:'A B A', fin:'A5', sept:true, sec:{
   A:S('Grille 1','A5 A5 A5 A5 D D A5 A5 E7 D A5 E7','1/4 1 1 1',['1/4t 1/8t 3/4t 3/8t 5/4t 5/8t 6/4t 5/8t','1/4t 1/8t b7/4t b7/8t 6/4t 6/8t 5/4t 3/8t'],'shuffle','noires'),
   B:S('Grille 2','A5 A5 A5 A5 D D A5 A5 E7 D A5 E7','1/4 1 1 1',['1/4 3 5 6','1/4 b7 6 5','1/4 3 5 6','1/4 b7 5 <','1/4 3 5 6','1/4 b7 5 <','1/4 3 5 6','1/4 b7 5 <','1/4 3 5 >','1/4 3 5 <','1/4 3 5 6','1/4 3 5 <'],'shuffle','noires') } },
  { w: 14, titre: 'Funk à plumes', style:'funk', m7:true, bpm:[46,56], vrai:72, forme:'A B C A B', fin:'Em', intro:'Em Em', sec:{
   A:S(COU,'Em Em G A5 Em Em G A5','1/4 r 1 r',phrase('1/16 1 1/8 r/4 5/8 8 r/4','1/16 1 1/8 r/4 1/4 5'),'funk','contretemps'),
   B:S(REF,'C D Em Em C D Em Em','1/4 1 1 1',phrase('1/8 1 r x 1 1 5/4','1/4 1 5 r'),'funk','blanches'),
   C:S('Basse et batterie','Em Em Em Em','1/4 r 1 r',['1/16 1 1/8 r/4 1/8 x r/4','1/16 1 1/8 r/4 5/8 8 r/4'],'funk','ronde',undefined,true) } },
  { w: 15, titre: 'Le chat du toit', style:'soul-rock en mineur', bpm:[52,68], vrai:84, forme:'A B C A B', fin:'A5m', intro:'A5m Dm', sec:{
   A:S('Riff','A5m A5m Dm Dm A5m A5m Em Em','1/4 1 r 1',phrase('1/8 1 4h 5 r b7h 8 5','1/8 1 4h 5 1/4 r'),'syncope','blanches'),
   B:S(REF,'C G Dm A5m C G Dm E7m','1/4. 1/8 1/4 5',['1/4. 1/8 1/4 4h/8 5','1/4. 1/8 1/4 4s/8 5'],'pop','blanches'),
   C:S(PON,'Dm Dm A5m A5m Dm Dm Em Em','1/1','1/2 5','calme','ronde','p') } },
  { w: 16, titre: 'La charge du bélier', style:'rock au galop', bpm:[50,62], vrai:80, forme:'A B A C B', fin:'Em', intro:'Em Em', sec:{
   A:S('Riff','Em Em C D Em Em C D','1/4 1 1 5',phrase('1/8 1/16 1 1/8 1/16 1 1/4 5','1/4 1 5 r'),'galop','ronde'),
   B:S(REF,'G D Em C G D C D','1/4 1 1 1',phrase('1/8 1 1 1 1 1 5 8','1/8 1 1 1 5/4 8'),'rock','blanches'),
   C:S('Demi-tempo','C C D D Em Em D D','1/1','1/2 1/4 5','demi','ronde','p') } },
  { w: 17, titre: 'Sieste au poulailler', style:'reggae', bpm:[60,76], vrai:80, forme:'A B A C B', fin:'A5m', intro:'A5m Dm', sec:{
   A:S(COU,'A5m A5m Dm A5m A5m A5m E7m A5m','r/2 1/4 r',phrase('r/4 1/8 b3 5/4 r','r/4 1 r 5'),'reggae','contretemps'),
   B:S(REF,'Dm Dm A5m A5m Dm E7m A5m A5m','r/2 1/4 5',phrase('r/4 1 b3/8 4 5/4','r/4 1/8 b3 1/4 r'),'reggae','contretemps'),
   C:S('Basse et batterie','A5m A5m A5m A5m Dm Dm A5m A5m','r/2 1/4 r','r/4 1 r 5/8 b3','reggae','ronde',undefined,true) } },
  { w: 18, titre: 'Bal sous la halle', style:'disco', bpm:[58,74], vrai:108, forme:'A B A B C B', fin:'A5m', intro:'A5m Dm', sec:{
   A:S(COU,'A5m A5m Dm Dm A5m A5m E7m E7m','1/2 1',phrase('1/4. 1/8 1/4 5/8 1','1/4. 1/8 5/4 r'),'pop','ronde'),
   B:S(REF,'A5m A5m Dm Dm E7m E7m A5m A5m','1/4 1 1 1',phrase('1/8 8 1 8 1 8 1 8','1/8 8 1 8 1/4 5'),'disco','contretemps'),
   C:S(PON,'C G Dm A5m C G E7 E7','1/2 1','1/2 5','calme','ronde') } },
  { w: 19, titre: 'Nuit au perchoir', style:'R&B, doubles croches', m7:true, bpm:[46,60], vrai:76, forme:'A A B C B', fin:'Em', intro:'Em Em', sec:{
   A:S(COU,'Em Em C D Em Em C D','1/2 5',phrase('1/8. 1/16 1/4 5/8. 5/16 1/4','1/8. 1/16 1/4 5/2'),'funk16','ronde'),
   B:S(REF,'G D Em C G D C D','1/4 1 1 5',phrase('1/4 5 1/8. 1/16 5/4','1/4 5 1/2'),'funk16','blanches'),
   C:S(PON,'Am Am Em Em C C D D','1/1','1/4. 5/8 1/2','calme','ronde','p') } },
  { w: 20, titre: 'Berceuse du hérisson', style:'ballade à 6/8', bpm:[66,84], vrai:92, forme:'A A B A', fin:'Am', intro:'Am F', sec:{
   A:S(COU,'Am F C G Am F C G','1/2.',phrase('1/4. 5','1/2.'),'sixhuit','ronde','p'),
   B:S(REF,'F G C Am F G C G','1/4. 1',phrase('1/8 3 5 8 5 3','1/4. 5'),'sixhuit','ronde','f') } },
  { w: 21, titre: 'Une marche plus haut', style:'pop, change de ton', bpm:[60,84], vrai:108, forme:'A B A2 B2', fin:'A5', intro:'G D', sec:{
   A:S('Couplet en Sol','G Em C D G Em C D','1/2 1',phrase('1/4. 5/8 1/4 1','1/4. 5/8 8/4 5'),'pop','ronde'),
   B:S('Refrain en Sol','C D G G C D E7 E7','1/4 1 1 1',phrase('1/4 3 5 3','1/4 3 5/2'),'rock','blanches'),
   A2:S('Couplet en La','A5 F#m D E7 A5 F#m D E7','1/2 1',phrase('1/4. 5/8 1/4 1','1/4. 5/8 8/4 5'),'pop','ronde'),
   B2:S('Refrain en La','D E7 A5 A5 D E7 A5 E7','1/4 1 1 1',phrase('1/4 3 5 3','1/4 3 5/2'),'rock','blanches') } },
  { w: 22, titre: 'Samedi au marché', style:'soul', m7:true, maj7:true, bpm:[60,84], vrai:104, forme:'A B C B', fin:'G', intro:'G C', sec:{
   A:S(COU,'G Em C D G Em C D','1/2 1',['1/4. 1/8 1/4 5','1/4. 1/8 1/4 5','1/4. 1/8 1/4 5','1/4 1 5/8 3 1 <'],'pop','blanches'),
   B:S(REF,'C D G Em C D G G','1/4 1 5 5',['1/4 3 5 <','1/4 5 1 <','1/4 3 5 >','1/4 3 5 >','1/4 3 5 <','1/4 5 1 <','1/4 3 5 3','1/4. 1/8 5/8 6 5 <'],'rock','noires'),
   C:S(PON,'A5m A5m D D A5m A5m D D','1/2 1','1/4 3 4s 5','calme','blanches','p') } },
  { w: 23, titre: 'Le dernier tramway', style:'rock indépendant', bpm:[60,84], vrai:112, forme:'A C B A C B', fin:'Em', intro:'Em G', sec:{
   A:S(COU,'Em G C D Em G C D','1/2 1',phrase('1/8 r 1 3 5/4 3','1/4 3 5 r'),'rock','ronde','p'),
   B:S(REF,'C D G G C D Em Em','1/4. 1/8 1/4 1',phrase('1/4. 5/8 8/4 5','1/4. 5/8 1/2'),'pop','blanches','f'),
   C:S('Montée','Am Am D D','1/4 1 1 1',phrase('1/8 1 1 1 1 1 1 1','1/8 1 1 1 5 5 5 5'),'rock','blanches') } },
  { w: 24, titre: 'Dimanche en fête', style:'funk-soul', sept:true, bpm:[62,82], vrai:104, forme:'A B C A B', fin:'A5', intro:'A5 A5', sec:{
   // La note tenue passe par-dessus la barre : c'est la liaison de la semaine 18, dans un vrai morceau.
   A:S(COU,'A5 A5 D D A5 A5 E7 E7','1/4. 1/8 1/4 1',['1/4. 1/8 3/4 5/8 1','~/8 1 3 5 6/4 5','1/4. 1/8 3/4 5/8 1','~/8 1 3 5 1/4 r'],'syncope','contretemps'),
   B:S(REF,'D E7 A5 F#m D E7 A5 A5','1/4 1 5 5',phrase('1/8 1 r 8 1 5 8/4','1/8t 3 5 8/4 5 r'),'disco','blanches'),
   C:S('Basse et batterie','A5 A5 A12 A12','1/4 r 1 r',['1/4 1/8 x 1 8 r/4','1/8 1 r 8 5/4 r'],'funk','ronde',undefined,true) } },
  { w: 25, titre: 'À toi de jouer', style:'pop calme, ligne à inventer', bpm:[66,88], vrai:100, forme:'A A B A B', fin:'Am', intro:'Am F', sec:{
   A:S(COU,'Am F C G Am F C G','1/2 1',phrase('1/4. 5/8 r/4 3/8 5','1/4. 5/8 8/2'),'calme','ronde','p'),
   B:S(REF,'F G Am Am F G C C','1/4 1 5 5',['1/4 3 5 <','1/4 3 5 <','1/4 3 5 3','1/4 3 5 <'],'rock','blanches','f') } },
  { w: 26, titre: 'Le dernier bal', style:'concert : pop, disco, pont doux', bpm:[62,82], vrai:110, forme:'A B A B C B', fin:'D', intro:'D A5', sec:{
   A:S(COU,'D Bm G A5 D Bm G A5','1/2 1',['1/4. 1/8 5/4 <','1/4. 1/8 5/4 <','1/4. 1/8 5/4 <','1/8 1 r 8 b7 5 4 3'],'pop','ronde'),
   B:S(REF,'G A5 D Bm G A5 D D','1/4 1 1 1',['1/8 8 1 8 5 8 1 8', '1/8 8 1 8 5 8 5 3'],'disco','contretemps','f'),
   C:S(PON,'Em Em G G Bm Bm A5 A5','1/1','1/2 5','calme','ronde','p') } },
];

/** Quand le couplet revient, sa quatrième et sa huitième mesure changent : une vraie basse ne joue presque jamais deux couplets identiques. */
const RETOUR: Record<number, [section: string, mesure: string]> = {
  2: ['A', '1/2 1/4 r'], 3: ['A', '1/4 1 1/8 1 1 1'], 4: ['A', '1/4 5 8 5'], 5: ['A', '1/4 1/8 b3 4 b3 1/4'], 6: ['A', '1/4 3 5 3'], 7: ['A', '1/4. 1/8 5/4 8'],
  9: ['A', '1/4 b6 5/8 4 b3 2'], 10: ['A', '1/4 5 8'], 11: ['A', '1/4 3 5 8'], 12: ['A', '1/4 5 8 <'], 14: ['A', '1/16 1 1/8 r/4 5/8 x 8/4'],
  15: ['A', '1/8 1 4h 5 b7/4 5'], 16: ['A', '1/8 1/16 1 1/8 1/16 1 5/4 8'], 17: ['A', 'r/4 1 5/8 3 1/4'], 18: ['A', '1/4. 1/8 5 8 5/4'], 19: ['A', '1/8. 1/16 1/4 5/8 8 5/4'],
  20: ['A', '1/4. 5/8 3 5'], 22: ['B', '1/8 3 5 3 1/4 <'], 23: ['A', '1/8 r 1 3 5 3 5/4'], 24: ['A', '~/8 1 3 5 8/4 5'], 25: ['A', '1/4. 5/8 3 5 8/4'], 26: ['A', '1/8t 3 5 8/4 5 <'],
};
const retourDe = (song: Song): string => {
  const r = RETOUR[song.w];
  if (!r) return '';
  const nom = song.sec[r[0]].nom.toLowerCase();
  return ` Quand le ${nom} revient, ses mesures 4 et 8 changent un peu.`;
};

const CONSIGNES = [
  'Tout se joue sur les cordes à vide : Mi, La, Ré, Sol. Écoute la batterie, et joue avec elle. Au-dessus de la tablature, les lettres nomment les accords, ces groupes de notes que joue le clavier : C = Do, D = Ré, E = Mi, F = Fa, G = Sol, A = La, B = Si ; un petit m veut dire « mineur ». Pendant les premières mesures d’un morceau, il arrive que tu attendes : le clavier et la batterie commencent sans toi.',
  'Tes premières notes à la main gauche : Sol (case 3, corde de Mi) et Do (case 3, corde de La). Coupe bien chaque silence.',
  'Couplet en noires, refrain en croches. Le tempo ne bouge pas quand le refrain arrive.',
  'La forme fondamentale – quinte – octave, sur tout le morceau.',
  'Un vrai riff, c’est-à-dire un court motif qui se répète : fondamentale, ♭3 et 4, puis un silence. En Ré, garde la même forme.',
  'Ta ligne marche dans la gamme de Sol majeur. Une forme très ancienne : deux couplets, un pont, puis le couplet revient.',
  'Le groove vient du trou sur le temps 3. Suis la grosse caisse, le gros tambour grave : tu tombes avec elle.',
  'Deux grilles de blues : la première en noires, la deuxième avec le motif 1 – 5 – ♭7 – 8.',
  'La gamme mineure naturelle devient une ballade. Laisse chanter le ♭6. Avant le dernier refrain, un pont très calme.',
  'Une valse, à trois temps : trois noires par mesure. Compte « 1, 2, 3 », et recommence. Le couplet est doux, le refrain est fort.',
  'Le couplet joue les triades. Dis « majeur » ou « mineur » avant chaque mesure. Au milieu, tout se pose : laisse sonner.',
  'Une marche country : fondamentale, quinte, et une approche avant chaque changement.',
  'Tout balance en « long – court ». Dans la deuxième grille, tes noires se posent sur le shuffle.',
  'Un seul temps de doubles croches par mesure, puis de l’espace. Au milieu, 4 mesures où il ne reste que toi et la batterie.',
  'Le riff chante grâce aux notes liées. Joue-le d’abord sans liaison. Le pont est calme : il fait revenir le riff plus fort.',
  'Le galop dure deux temps, puis deux noires te laissent respirer. Avant la fin, tout ralentit : le tempo, lui, ne bouge pas.',
  'Le temps 1 reste vide : la grosse caisse aussi l’évite. Compte-le dans ta tête. Au milieu, l’orgue se tait : la basse mène.',
  'Couplet souple, refrain disco en octaves, pont calme. Fais le plan sur une feuille avant de jouer.',
  'Croche pointée et double : la petite note arrive juste avant le temps suivant, avec la grosse caisse. Le pont te laisse souffler.',
  'Une mesure à 6/8 : six croches, et ton pied tape sur 1 et 4 (« 1-2-3, 4-5-6 »). Essaie ensuite de trouver la basse à l’oreille.',
  'Le morceau monte d’un ton au milieu : même ligne, deux cases plus haut. Seules les deux dernières mesures du refrain changent : la première fois, le Mi prépare l’arrivée en La.',
  'Un fill au milieu et à la fin du couplet, un autre à la fin du refrain. Le temps 1 qui suit est prioritaire.',
  'Applique la méthode de la semaine : d’abord la version simple en entier, puis section par section. La montée de 4 mesures prépare chaque refrain.',
  'Un morceau à garder dans ton répertoire. Au milieu, 4 mesures de basse et batterie : c’est ton moment. Les deux dernières montent à la case 12.',
  'Joue d’abord la ligne proposée, puis coupe-la et invente la tienne.',
  'Ton concert final : couplet, refrain disco et pont doux. Joue la ligne du cours, ou mieux : la tienne.',
];

/** Accords du clavier, dans un registre médium qui laisse la place à la basse. */
export const PIANO: Record<string,string> = { Eb:'Eb3 G3 Bb3', Em:'E3 G3 B3', G:'D3 G3 B3', D:'D3 F#3 A3', A:'E3 A3 C#4', Am:'E3 A3 C4', C:'E3 G3 C4', F:'F3 A3 C4', Dm:'D3 F3 A3', E:'E3 G#3 B3', 'F#m':'F#3 A3 C#4', Bm:'D3 F#3 B3', Gm:'D3 G3 Bb3', Cm:'Eb3 G3 C4', Em7:'E3 G3 B3 D4', Am7:'E3 G3 A3 C4', B:'D#3 F#3 B3',
  'Gmaj7':'F#3 G3 B3 D4', 'Cmaj7':'E3 G3 B3 C4', 'Fmaj7':'E3 A3 C4 F4', G7:'F3 G3 B3 D4', C7:'E3 G3 Bb3 C4', Dm7:'D3 F3 A3 C4', Bm7b5:'D3 F3 A3 B3',
  A7:'E3 G3 C#4', D7:'F#3 A3 C4', E7:'E3 G#3 D4', B7:'D#3 A3 B3' };
/** Lettre d'accord avec sa septième, quand le style la demande. */
export const avecSeptieme = (accord: string) => (/^[A-G]$/.test(accord) ? `${accord}7` : accord);
const K='(KickHit HiHatClosed)', N='(SnareHit HiHatClosed)', H='HiHatClosed', T='(SnareSideStick HiHatClosed)';
export const DRUM: Record<Drum,string> = {
  rock:`${K}.8 ${H}.8 ${N}.8 ${H}.8 ${K}.8 ${H}.8 ${N}.8 ${H}.8`,
  pop:`${K}.8 ${H}.8 ${N}.8 ${K}.8 ${K}.8 ${H}.8 ${N}.8 ${H}.8`,
  syncope:`${K}.8 ${H}.8 ${N}.8 ${K}.8 ${H}.8 ${H}.8 ${N}.8 ${H}.8`,
  calme:`${K}.8 ${H}.8 ${T}.8 ${H}.8 ${K}.8 ${H}.8 ${T}.8 ${H}.8`,
  // La cymbale marque les doubles croches que la semaine 14 apprend à compter.
  funk:`${K}.16 ${H}.16 ${K}.16 ${H}.16 ${N}.16 ${H}.16 ${H}.16 ${H}.16 ${K}.16 ${H}.16 ${K}.16 ${H}.16 ${N}.8 ${H}.8`,
  funk16:`${K}.8{d} KickHit.16 ${N}.8 ${H}.8 ${K}.8{d} KickHit.16 ${N}.8 ${H}.8`,
  // La caisse claire ne tombe plus que sur le temps 3 : la musique semble deux fois plus lente.
  demi:`${K}.8 ${H}.8 ${H}.8 ${H}.8 ${N}.8 ${H}.8 ${H}.8 ${H}.8`,
  disco:`${K}.8 HiHatOpen.8 (KickHit SnareHit).8 HiHatOpen.8 ${K}.8 HiHatOpen.8 (KickHit SnareHit).8 HiHatOpen.8`,
  galop:`${K}.8 KickHit.16 KickHit.16 ${N}.8 KickHit.16 KickHit.16 ${K}.8 ${H}.8 ${N}.8 ${H}.8`,
  shuffle:Array(2).fill(`${K}.4{tu 3} ${H}.8{tu 3} ${N}.4{tu 3} ${H}.8{tu 3}`).join(' '),
  onedrop:`${H}.8 ${H}.8 ${H}.8 ${H}.8 (KickHit SnareSideStick HiHatClosed).8 ${H}.8 ${H}.8 ${H}.8`,
  // Reggae compté lentement : la « chute » tombe sur les temps 2 et 4.
  reggae:`${H}.8 ${H}.8 (KickHit SnareSideStick HiHatClosed).8 ${H}.8 ${H}.8 ${H}.8 (KickHit SnareSideStick HiHatClosed).8 ${H}.8`,
  // La grosse caisse sur le temps, la baguette sur le « et » : le pas du country.
  country:Array(4).fill(`${K}.8 ${T}.8`).join(' '),
  valse:`${K}.4 ${T}.4 ${T}.4`,
  sixhuit:`${K}.8 ${H}.8 ${H}.8 ${N}.8 ${H}.8 ${H}.8`,
};
/** Dernière mesure de section : même début, petit roulement sur le dernier temps. */
const FILL: Partial<Record<Drum,string>> = { valse:`${K}.4 ${T}.4 SnareHit.8 SnareHit.8`, sixhuit:`${K}.8 ${H}.8 ${H}.8 SnareHit.8 SnareHit.8 SnareHit.8`, shuffle:`${K}.4{tu 3} ${H}.8{tu 3} ${N}.4{tu 3} ${H}.8{tu 3} ${K}.4{tu 3} ${H}.8{tu 3} SnareHit.8{tu 3} SnareHit.8{tu 3} SnareHit.8{tu 3}` };
const fill = (d: Drum) => FILL[d] ?? DRUM[d].replace(/(\([^)]*\)|\w+)\.8 (\([^)]*\)|\w+)\.8$/, 'SnareHit.8 SnareHit.8');
/** Première mesure de section : cymbale crash sur le temps 1. */
const crash = (m: string) => m.replace(/HiHatClosed/, 'CrashHighHit');
const CLAV: Record<Clav, string[]> = { ronde: ['1'], blanches: ['2', '2'], noires: ['4', '4', '4', '4'], contretemps: ['r8', '8', 'r8', '8', 'r8', '8', 'r8', '8'] };
const CLAV3: Partial<Record<Drum, string[]>> = { valse: ['r4', '4', '4'], sixhuit: ['4{d}', '4{d}'] };
/** Sépare les notes d'une mesure sans couper les accolades, qui contiennent des espaces. */
const decoupe = (m: string) => m.match(/(?:\{[^}]*\}|[^\s{])+/g) ?? [];

type Niveau = 'simple' | 'ligne' | 'vide';
/** `boucle` : une seule section, sans introduction ni note finale. */
function partition(song: Song, niveau: Niveau, boucle?: string): string {
  const roots: string[] = []; const pats: string[] = []; const dyns: (string | undefined)[] = []; const drums: string[] = []; const keys: string[] = [];
  const marks: Record<number, string> = {};
  const style = song.sec.A.d;
  const mesure = style === 'valse' ? '\\ts (3 4) ' : style === 'sixhuit' ? '\\ts (6 8) ' : '';
  const plein = mesure ? '2.' : '1';
  const voix = (r: string, c: string[]) => {
    const n = nomAccord(r);
    const quatre: Record<string, string> = { G: 'Gmaj7', C: 'Cmaj7', D: 'D7' };
    const v = PIANO[song.maj7 && quatre[n] ? quatre[n] : (song.sept && !n.endsWith('m')) || (song.m7 && /^(Em|Am)$/.test(n)) ? `${n}7` : n];
    if (!v) throw new Error(`Accord inconnu : ${n}`);
    return c.map((d) => (d[0] === 'r' ? `r.${d.slice(1)}` : `(${v}).${d}`)).join(' ');
  };
  if (song.intro && !boucle) {
    marks[0] = 'Intro';
    const rs = song.intro.split(' ');
    rs.forEach((r, i) => {
      roots.push(r); pats.push(`r/${plein}`); dyns.push(undefined);
      drums.push(i === rs.length - 1 ? fill(style) : DRUM[style]);
      keys.push(voix(r, CLAV3[style] ?? CLAV.ronde));
    });
  }
  const jouees = new Set<string>();
  for (const k of boucle ? [boucle] : song.forme.split(' ')) {
    const s = song.sec[k];
    const retour = jouees.has(k) && RETOUR[song.w]?.[0] === k ? RETOUR[song.w][1] : undefined;
    jouees.add(k);
    marks[roots.length] = s.nom;
    const rs = s.r.split(' ');
    rs.forEach((r, i) => {
      roots.push(r);
      pats.push(niveau === 'vide' ? `r/${plein}` : niveau === 'simple' ? s.s : retour && i % 4 === 3 ? retour : s.l[i % s.l.length]);
      dyns.push(niveau === 'ligne' ? s.n : undefined);
      drums.push(i === 0 ? crash(DRUM[s.d]) : i === rs.length - 1 ? fill(s.d) : DRUM[s.d]);
      keys.push(s.seul ? 'r.1' : voix(r, CLAV3[s.d] ?? CLAV[s.c]));
    });
  }
  if (!boucle) {
    const d = mesure ? '2{d}' : '1';
    marks[roots.length] = 'Fin';
    roots.push(song.fin); pats.push(`1/${plein}`); dyns.push(undefined); drums.push(`(KickHit CrashHighHit).${d}`); keys.push(voix(song.fin, [d]));
  }
  // Un seul appel à grid pour tout le morceau : « < » et « > » visent la vraie mesure suivante, même entre deux sections.
  const bass = doigtsDuCours(grid(roots.join(' '), pats, dyns as string[]), song.w, 'morceau').split(' | ').map((m, i) => {
    const [a = '', ...reste] = decoupe(m);
    // Semaine 20 : la basse se cherche à l'oreille, le nom de l'accord donnerait la réponse.
    const t = `txt "${niveau === 'vide' && song.w === 20 ? '?' : nomAccord(roots[i])}"`;
    const note = /\.\d+\{[^}]*\}$/.test(a) ? a.replace(/\}$/, ` ${t}}`) : `${a}{${t}}`;
    return `${marks[i] ? `\\section "${marks[i]}" ` : ''}${[note, ...reste].join(' ')}`;
  });
  return [
    `\\title "${song.titre}"`, `\\tempo ${song.bpm[0]}`, '.',
    '\\track "Basse"', '\\staff {tabs score}', '\\tuning G2 D2 A1 E1', '\\instrument 33', mesure + bass.join(' | '),
    '\\track "Accords"', '\\staff {score}', '\\tuning piano', `\\instrument ${ACCORDS[song.w - 1][0]}`, mesure + keys.join(' | '),
    '\\track "Batterie"', '\\staff {score}', '\\instrument percussion', '\\articulation defaults', mesure + drums.join(' | '),
  ].join('\n');
}

/** Qui joue les accords, semaine par semaine : numéro General MIDI et nom affiché. */
const PIA: [number, string] = [0, 'piano']; const PIE: [number, string] = [4, 'piano électrique']; const ORG: [number, string] = [16, 'orgue']; const ORR: [number, string] = [18, 'orgue rock'];
const ACC: [number, string] = [21, 'accordéon']; const NYL: [number, string] = [24, 'guitare classique']; const FOL: [number, string] = [25, 'guitare folk']; const ELE: [number, string] = [27, 'guitare électrique']; const COR: [number, string] = [48, 'cordes'];
const ACCORDS = [PIA, ACC, ELE, PIA, ORR, FOL, PIE, PIA, COR, ACC, NYL, FOL, ORG, PIE, ORG, ELE, ORG, COR, PIE, NYL, PIA, ORG, ELE, PIE, PIA, PIE];

const FR: Record<string, string> = { C: 'Do', D: 'Ré', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
/** « 8 mesures en boucle : Mim ×2 – Do – Ré » : les accords en français, au-dessus d'une partition qui les écrit en lettres. */
const enBoucle = (s: Sec): string => {
  const suite: { nom: string; fois: number }[] = [];
  for (const r of s.r.split(' ')) {
    const nom = nomAccord(r).replace(/^[A-G]/, (l) => FR[l]);
    if (suite.at(-1)?.nom === nom) suite.at(-1)!.fois++;
    else suite.push({ nom, fois: 1 });
  }
  return `${s.r.split(' ').length} mesures en boucle : ${suite.map((x) => (x.fois > 1 ? `${x.nom} ×${x.fois}` : x.nom)).join(' – ')}.`;
};

/** Une ligne de cours avec batterie et, si on les donne, accords. `batterie` : un ou plusieurs styles, à parts égales. */
export function avecGroupe(titre: string, bpm: number, basse: string, batterie: string, accords?: string, mesure = ''): string {
  const n = basse.split(' | ').length;
  const styles = batterie.split(' ') as Drum[];
  const parts = accords?.split(' ');
  const total = parts?.length ?? n;
  const tambours = Array.from({ length: n }, (_, i) => DRUM[styles[Math.floor((i * styles.length) / total)]]);
  const styleDe = (i: number) => styles[Math.floor((i * styles.length) / total)];
  const ts = mesure ? `\\ts (${mesure}) ` : '';
  return [
    `\\title "${titre.replace(/"/g, "'")}"`, `\\tempo ${bpm}`, '.',
    '\\track "Basse"', '\\staff {tabs score}', '\\tuning G2 D2 A1 E1', '\\instrument 33', ts + basse,
    ...(parts ? ['\\track "Accords"', '\\staff {score}', '\\tuning piano', '\\instrument 4', ts + parts.slice(0, n).map((c, i) => {
      if (!PIANO[c]) throw new Error(`Accord inconnu : ${c}`);
      const s = styleDe(i);
      // En reggae et en disco, le clavier joue entre les temps : c'est lui qui fait danser.
      return (CLAV3[s] ?? CLAV[s === 'reggae' || s === 'disco' ? 'contretemps' : 'ronde']).map((d) => (d[0] === 'r' ? `r.${d.slice(1)}` : `(${PIANO[c]}).${d}`)).join(' ');
    }).join(' | ')] : []),
    '\\track "Batterie"', '\\staff {score}', '\\instrument percussion', '\\articulation defaults', ts + tambours.join(' | '),
  ].join('\n');
}

/** Une marche de plus quand la vraie vitesse est loin : jamais plus de 16 % d'un coup. */
const marche = (de: number, a: number): number[] => (a / de > 1.16 ? [pair((de + a) / 2)] : []);
const pair = (x: number) => Math.round(x / 2) * 2;
const SANS_ARRET = 'En cas d’erreur, continue : attends le prochain temps 1 et repars.';

const NOTES_FR = ['Do', 'Do#', 'Ré', 'Ré#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'Sib', 'Si'];
/** Les deux mesures qui résument une partie, et pourquoi celles-là. */
const apercu = ({ l }: Sec): [number, string] =>
  l.length === 4 && l[0] === l[1] && l[1] === l[2] ? [3, 'Les mesures 1 et 2 suivent le même modèle que la 3. La 4 termine la phrase.']
  : l.length === 1 ? [1, 'Toutes les autres suivent le même modèle : seul l’accord change.']
  : l.length === 2 ? [1, 'Ces deux modèles se répètent jusqu’au bout : seul l’accord change.']
  : [1, 'C’est le début de la partie.'];

/** « Couplet » → « Le couplet ». */
const avecArticle = (nom: string) => (nom === 'Basse et batterie' ? 'Le passage basse et batterie' : `${/^(Grille|Pause|Montée)/.test(nom) ? 'La' : 'Le'} ${nom.charAt(0).toLowerCase()}${nom.slice(1)}`);

/** La page « Morceaux » : le plan, et dans chaque partie deux mesures à regarder avant de jouer. */
function pageMorceau(song: Song, enVrai: string): NonNullable<CourseMiniSong['page']> {
  const g = GUIDES_MORCEAUX[song.w - 1];
  const forme = song.forme.split(' ');
  const cles = [...new Set(forme)];
  const id = (k: string) => `section-${k.toLowerCase()}`;
  const suiteDe = (k: string, sec: Sec, [debut, pourquoi]: [number, string]): NonNullable<PathStep['suite']> => {
    const s = song.sec[k];
    const ligne = partition({ ...song, sec: { ...song.sec, [k]: sec } }, 'ligne', k).split('\n').find((_, i, t) => t[i - 1] === '\\instrument 33')!;
    // Le nom de l'accord et de la partie est écrit dans la partition : ici, il prendrait la place du doigt.
    const mesures = ligne.replace(/^\\ts \([^)]*\) /, '').replace(/\\section "[^"]*" /g, '').replace(/ ?txt "[^"]*"/g, '').replace(/\{\}/g, '').split(' | ');
    const deux = [debut, debut + 1].flatMap((n) => lireSuite(mesures[n - 1], true, mesures[n - 2]));
    const noms = deux.every((m) => m.length <= 5);
    return {
      noire: 60 / song.bpm[0], compte: true, extrait: { numeros: [debut, debut + 1], total: mesures.length, pourquoi },
      ...(s.d === 'valse' ? { signature: [3, 4] as [number, number] } : s.d === 'sixhuit' ? { signature: [6, 8] as [number, number] } : {}),
      mesures: noms ? deux.map((m) => m.map((n) => (n.midi === null || n.tenue ? n : { ...n, nom: NOTES_FR[n.midi % 12] }))) : deux,
    };
  };
  const parties = cles.map((k) => ({ id: id(k), nom: song.sec[k].nom, texte: g.parties[k], suite: suiteDe(k, song.sec[k], apercu(song.sec[k])) }));
  const attente = song.intro?.split(' ').length;
  const retour = RETOUR[song.w];
  return {
    bref: g.bref, erreur: g.erreur, remede: g.remede,
    depart: attente ? `Avant la première partie, tu attends ${attente} mesures : le groupe commence sans toi.` : 'Tu commences en même temps que le groupe.',
    forme: forme.map(id), parties, 
    ...(retour ? { change: { id: id(retour[0]), suite: suiteDe(retour[0], { ...song.sec[retour[0]], l: Array.from({ length: 8 }, (_, i) => (i % 4 === 3 ? retour[1] : song.sec[retour[0]].l[i % song.sec[retour[0]].l.length])) }, [3, 'La mesure 4 est nouvelle. La 8 change de la même façon.']) } } : {}),
    versions: {
      simple: { nom: 'Tout le morceau, version simple', texte: g.simple },
      ...Object.fromEntries(cles.map((k) => [id(k), { nom: `${avecArticle(song.sec[k].nom)}, en boucle`, texte: enBoucle(song.sec[k]).replace(' en boucle', ''), critere: 'Tu joues cette partie deux fois de suite sans t’arrêter.' }])),
      entier: { nom: 'Tout le morceau, toutes les notes', texte: `${retourDe(song).trim() || 'Les parties que tu viens de travailler, l’une après l’autre.'}${enVrai}` },
      vide: { nom: 'Tout le morceau, sans la basse', texte: g.vide ?? 'Le groupe joue, et la basse manque. C’est toi qui la remplaces, sans tablature.', ...(song.w === 20 ? { critere: 'Tu trouves la note grave de la plupart des mesures.' } : { critere: 'Tu arrives au bout sans te perdre dans le plan.' }) },
    },
  };
}

export function morceauIntegre(semaine: number): CourseMiniSong {
  const song = SONGS[semaine - 1];
  const [a, b] = song.bpm;
  // Avec une vitesse « comme en vrai » : trois paliers de travail, une marche, puis la vraie vitesse, pour le morceau entier seulement.
  const { vrai } = song;
  const travail = vrai ? [a, pair((a + b) / 2), b, Math.min(pair(b * 1.12), pair((b + vrai) / 2))] : [0, 1, 2, 3].map((i) => (i === 3 ? b : pair(a + ((b - a) * i) / 3)));
  const enVrai = !vrai ? '' : semaine === 14
    ? ` ${vrai} BPM est une étape : le vrai funk tourne souvent autour de 100.`
    : semaine === 17
    ? ` Compté ainsi, un vrai reggae va souvent de 60 à ${vrai} BPM : tu y es déjà.`
    : semaine === 20
    ? ` Le compteur suit les noires, ton pied tape moins souvent : à ${vrai} BPM, il tape environ 61 fois par minute.`
    : semaine === 16
    ? ` ${vrai} BPM est un objectif facultatif : les galops de heavy metal vont souvent bien plus vite.`
    : ` ${vrai} BPM, c’est la vitesse de beaucoup de chansons de ce style. Essaie seulement si tu es à l’aise.`;
  const version = (id: string, title: string, description: string, alphaTex: string) => {
    const entier = !id.startsWith('section');
    return { id, title, description: entier ? description + enVrai : description, paliers: entier && vrai ? [...travail, ...marche(travail[3], vrai), vrai] : travail, alphaTex };
  };
  const sections = [...new Set(song.forme.split(' '))];
  return {
    titre: song.titre, style: song.style, accords: ACCORDS[semaine - 1][1], consigne: CONSIGNES[semaine - 1], page: pageMorceau(song, enVrai),
    versions: [
      version('simple', 'Le morceau entier, version simple', `Peu de notes, du début à la fin. ${SANS_ARRET}`, partition(song, 'simple')),
      ...sections.map((k) => version(`section-${k.toLowerCase()}`, `${song.sec[k].nom}, version complète`, enBoucle(song.sec[k]), partition(song, 'ligne', k))),
      version('entier', 'Le morceau entier, version complète', SANS_ARRET + retourDe(song), partition(song, 'ligne')),
      ...(semaine >= 20 ? [version('vide', 'Le morceau entier, sans la basse', semaine === 20 ? 'Trouve la note grave de chaque mesure à l’oreille.' : 'La batterie et les accords jouent. La basse, c’est toi.', partition(song, 'vide'))] : []),
    ],
  };
}
