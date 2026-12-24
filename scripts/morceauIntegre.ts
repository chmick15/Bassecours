/**
 * 26 morceaux originaux complets, un par semaine, avec batterie et accords.
 * Chaque morceau se joue en entier dès le premier jour (version simple), puis avec la ligne de la semaine.
 * Aucune technique n'apparaît avant la semaine qui l'enseigne.
 */
import type { CourseMiniSong } from '../src/features/pedagogy/courseModel.ts';
import { grid } from './bassNotation.ts';

type Drum = 'rock' | 'pop' | 'syncope' | 'calme' | 'funk' | 'funk16' | 'disco' | 'galop' | 'shuffle' | 'onedrop' | 'valse' | 'sixhuit';
type Clav = 'ronde' | 'blanches' | 'noires' | 'contretemps';
/** r = accords ; s = basse simple ; l = basse de la semaine (motifs lus en boucle) ; n = nuance. */
interface Sec { nom: string; r: string; s: string; l: string[]; d: Drum; c: Clav; n?: 'p' | 'f' }
interface Song { w: number; titre: string; style: string; bpm: [number, number]; forme: string; sec: Record<string, Sec>; fin: string; sept?: boolean; intro?: string }
const S = (nom: string, r: string, s: string, l: string | string[], d: Drum, c: Clav, n?: 'p' | 'f'): Sec => ({ nom, r, s, l: [l].flat(), d, c, n });
const COU = 'Couplet'; const REF = 'Refrain'; const PON = 'Pont';

const SONGS: Song[] = [
  { w: 1, titre: 'Le réveil du coq', style:'rock doux', bpm:[60,72], forme:'A B A B', fin:'Em', sec:{
   A:S(COU,'Em Em A A D0 D0 G0 G0','1/1','1/2 1','rock','ronde'),
   B:S(REF,'G0 D0 A D0 G0 D0 A A','1/2 1','1/4 1 1 1','rock','blanches') } },
  { w: 2, titre: 'La ronde des poules', style:'pop', bpm:[60,76], forme:'A B A B', fin:'G', intro:'G D0', sec:{
   A:S(COU,'G D0 Em C G D0 Em C','1/1','1/4 r 1 r','rock','ronde'),
   B:S(REF,'C D0 G Em C D0 G G','1/2 1','1/2 1/4 r','rock','blanches') } },
  { w: 3, titre: 'La route du village', style:'rock', bpm:[50,62], forme:'A B A B', fin:'D', intro:'D A', sec:{
   A:S(COU,'D A Bm G D A Bm G','1/2 1','1/4 1 1 1','rock','ronde'),
   B:S(REF,'G A D D G A Bm A','1/4 1 1 1','1/8 1 1 1 1 1 1/4','rock','blanches') } },
  { w: 4, titre: 'Place du marché', style:'pop-rock', bpm:[60,80], forme:'A B A B', fin:'G', intro:'G C', sec:{
   A:S(COU,'G C D G G C D D','1/2 1','1/2 5/4 8','rock','ronde'),
   B:S(REF,'C G D G C G D D','1/4 1 1 1','1/4 5 8 5','rock','blanches') } },
  { w: 5, titre: 'Renard en vue', style:'rock à riff', bpm:[60,76], forme:'A B A B', fin:'A5m', intro:'A5m A5m', sec:{
   A:S('Riff','A5m A5m Dm A5m A5m A5m Dm A5m','1/2 1',['1/4 1/8 b3 4/4 r','1/4 1/8 b3 1/4 r'],'rock','ronde'),
   B:S(REF,'C G Dm A5m C G Dm A5m','1/4 1 1 1','1/4 1 5 5','rock','blanches') } },
  { w: 6, titre: 'Soleil sur la mare', style:'pop', bpm:[60,76], forme:'A B A B', fin:'G', intro:'G D', sec:{
   A:S(COU,'G C G D G C G D','1/2 1','1/4 1 2 3','rock','ronde'),
   B:S(REF,'C D G G C D G G','1/4 1 1 1','1/4 2 3 5','rock','blanches') } },
  { w: 7, titre: 'Pas de velours', style:'pop syncopée', bpm:[60,80], forme:'A B A B', fin:'Em', intro:'Em C', sec:{
   A:S(COU,'Em C G D Em C G D','1/2 1','1/4. 1/8 r/4 5','syncope','ronde'),
   B:S(REF,'C G D Em C G D D','1/4 1 1 1','1/4. 1/8 1/4. 5/8','pop','blanches') } },
  { w: 8, titre: 'Blues de la basse-cour', style:'blues', bpm:[56,68], forme:'A B A', fin:'E', sept:true, sec:{
   A:S('Grille 1','E E E E A A E E B A E B','1/4 1 1 1',['1/4 3 5 3','1/4 3 5 3','1/4 3 5 3','1/4 3 5 <','1/4 3 5 3','1/4 3 5 >','1/4 3 5 3','1/4 3 5 <','1/4 3 5 <','1/4 3 5 >','1/4 3 5 <','1/4 3 5 >'],'rock','noires'),
   B:S('Grille 2','E E E E A A E E B A E B','1/4 1 1 1','1/8 1 5 5 b7 b7 8 b7','rock','noires') } },
  { w: 9, titre: 'Plumes au vent', style:'ballade rock en mineur', bpm:[60,80], forme:'A B A B', fin:'A5m', intro:'A5m A5m', sec:{
   A:S(COU,'A5m A5m Dm A5m A5m A5m E7m A5m','1/2 1',['1/4 2 b3 5','1/4 b6 5 r','1/4 2 b3 5','1/4 b6 5 r','1/4 2 b3 5','1/4 b6 5 r','1/4 b3 4 5','1/4 b6 5 r'],'calme','ronde'),
   B:S(REF,'C G Dm A5m C G E7m E7m','1/4 1 1 1','1/4. 1/8 1/4 5','pop','blanches') } },
  { w: 10, titre: 'La valse des canards', style:'valse à 3 temps', bpm:[72,92], forme:'A B A B', fin:'G', intro:'G D', sec:{
   A:S(COU,'G Em C D G Em C D','1/2.','1/4 5 5','valse','ronde','p'),
   B:S(REF,'C G D G C G D D','1/2.','1/4 5 8','valse','ronde','f') } },
  { w: 11, titre: 'Trois grains de maïs', style:'folk-pop', bpm:[60,84], forme:'A B A B', fin:'C', intro:'C G', sec:{
   A:S(COU,'C Am F G C Am F G','1/2 1','1/4 3 5 3','calme','blanches','p'),
   B:S(REF,'F G C Am F G C C','1/4 1 1 1','1/2 3/4 5','rock','noires','f') } },
  { w: 12, titre: 'Le vieux tracteur', style:'country', bpm:[64,88], forme:'A B A B', fin:'G', intro:'G D', sec:{
   A:S(COU,'G G C C D D G G','1/2 5',['1/4 5 1 5','1/4 5 1 <'],'rock','contretemps'),
   B:S(REF,'C D G G C D G D','1/2 5',['1/4 3 5 <','1/4 5 1 <','1/4 3 5 3','1/4 3 5 <','1/4 3 5 <','1/4 5 1 <','1/4 3 5 <','1/4 5 1 <'],'rock','contretemps') } },
  { w: 13, titre: 'Minuit à la ferme', style:'blues shuffle', bpm:[60,80], forme:'A B A', fin:'A5', sept:true, sec:{
   A:S('Grille 1','A5 A5 A5 A5 D D A5 A5 E7 D A5 E7','1/4 1 1 1','1/4t 1/8t 3/4t 3/8t 5/4t 5/8t 6/4t 5/8t','shuffle','noires'),
   B:S('Grille 2','A5 A5 A5 A5 D D A5 A5 E7 D A5 E7','1/4 1 1 1','1/4 3 5 6','shuffle','noires') } },
  { w: 14, titre: 'Funk à plumes', style:'funk', bpm:[46,56], forme:'A B A B', fin:'Em', intro:'Em Em', sec:{
   A:S(COU,'Em Em G A5 Em Em G A5','1/4 r 1 r','1/16 1 1/8 r/4 5/8 8 r/4','funk','contretemps'),
   B:S(REF,'C D Em Em C D Em Em','1/4 1 1 1','1/8 1 r x 1 1 5/4','funk','blanches') } },
  { w: 15, titre: 'Le chat du toit', style:'soul-rock en mineur', bpm:[52,68], forme:'A B A B', fin:'A5m', intro:'A5m Dm', sec:{
   A:S('Riff','A5m A5m Dm Dm A5m A5m Em Em','1/4 1 r 1','1/8 1 4h 5 r b7h 8 5','syncope','blanches'),
   B:S(REF,'C G Dm A5m C G Dm E7m','1/4. 1/8 1/4 5',['1/4. 1/8 1/4 4h/8 5','1/4. 1/8 1/4 4s/8 5'],'pop','blanches') } },
  { w: 16, titre: 'La charge du bélier', style:'rock au galop', bpm:[50,62], forme:'A B A B', fin:'Em', intro:'Em Em', sec:{
   A:S('Riff','Em Em C D Em Em C D','1/4 1 1 5','1/8 1/16 1 1/8 1/16 1 1/4 5','galop','ronde'),
   B:S(REF,'G D Em C G D C D','1/4 1 1 1','1/8 1 1 1 1 1 5 8','rock','blanches') } },
  { w: 17, titre: 'Sieste au poulailler', style:'reggae', bpm:[60,76], forme:'A B A B', fin:'A5m', intro:'A5m Dm', sec:{
   A:S(COU,'A5m A5m Dm A5m A5m A5m E7m A5m','r/2 1/4 r','r/4 1/8 b3 5/4 r','onedrop','contretemps'),
   B:S(REF,'Dm Dm A5m A5m Dm E7m A5m A5m','r/2 1/4 5','r/4 1 b3/8 4 5/4','onedrop','contretemps') } },
  { w: 18, titre: 'Bal sous la halle', style:'disco', bpm:[58,74], forme:'A B A B C B', fin:'A5m', intro:'A5m Dm', sec:{
   A:S(COU,'A5m A5m Dm Dm A5m A5m E7m E7m','1/2 1','1/4. 1/8 1/4 5/8 1','pop','ronde'),
   B:S(REF,'A5m A5m Dm Dm E7m E7m A5m A5m','1/4 1 1 1','1/8 8 1 8 1 8 1 8','disco','contretemps'),
   C:S(PON,'C G Dm A5m C G E7 E7','1/2 1','1/2 5','calme','ronde') } },
  { w: 19, titre: 'Nuit au perchoir', style:'R&B, doubles croches', bpm:[46,60], forme:'A B A B', fin:'Em', intro:'Em Em', sec:{
   A:S(COU,'Em Em C D Em Em C D','1/2 5','1/8. 1/16 1/4 5/8. 5/16 1/4','funk16','ronde'),
   B:S(REF,'G D Em C G D C D','1/4 1 1 5','1/4 5 1/8. 1/16 5/4','rock','blanches') } },
  { w: 20, titre: 'Berceuse du hérisson', style:'ballade à 6/8', bpm:[52,72], forme:'A B A B', fin:'Am', intro:'Am F', sec:{
   A:S(COU,'Am F C G Am F C G','1/2.','1/4. 5','sixhuit','ronde','p'),
   B:S(REF,'F G C Am F G C G','1/4. 1','1/8 3 5 8 5 3','sixhuit','ronde','f') } },
  { w: 21, titre: 'Une marche plus haut', style:'pop, change de ton', bpm:[60,84], forme:'A B A2 B2', fin:'A5', intro:'G D', sec:{
   A:S('Couplet en Sol','G Em C D G Em C D','1/2 1','1/4. 5/8 1/4 1','pop','ronde'),
   B:S('Refrain en Sol','C D G G C D E7 E7','1/4 1 1 1','1/4 3 5 3','rock','blanches'),
   A2:S('Couplet en La','A5 F#m D E7 A5 F#m D E7','1/2 1','1/4. 5/8 1/4 1','pop','ronde'),
   B2:S('Refrain en La','D E7 A5 A5 D E7 A5 E7','1/4 1 1 1','1/4 3 5 3','rock','blanches') } },
  { w: 22, titre: 'Samedi au marché', style:'soul', bpm:[60,84], forme:'A B A B', fin:'G', intro:'G C', sec:{
   A:S(COU,'G Em C D G Em C D','1/2 1',['1/4. 1/8 1/4 5','1/4. 1/8 1/4 5','1/4. 1/8 1/4 5','1/4 1 5/8 3 1 <'],'pop','blanches'),
   B:S(REF,'C D G Em C D G G','1/4 1 5 5',['1/4 3 5 <','1/4 5 1 <','1/4 3 5 >','1/4 3 5 <','1/4 3 5 <','1/4 5 1 <','1/4 3 5 3','1/4 1 5/8 3 1 <'],'rock','noires') } },
  { w: 23, titre: 'Le dernier tramway', style:'rock indépendant', bpm:[60,84], forme:'A B A B', fin:'Em', intro:'Em G', sec:{
   A:S(COU,'Em G C D Em G C D','1/2 1','1/8 r 1 3 5/4 3','rock','ronde','p'),
   B:S(REF,'C D G G C D Em Em','1/4. 1/8 1/4 1','1/4. 5/8 8/4 5','pop','blanches','f') } },
  { w: 24, titre: 'Dimanche en fête', style:'funk-soul rapide', bpm:[62,82], forme:'A B A B', fin:'G', intro:'G G', sec:{
   A:S(COU,'G G C C G G D D','1/4. 1/8 1/4 1','1/4. 1/8 3 5 6 5','syncope','contretemps'),
   B:S(REF,'C D G Em C D G G','1/4 1 5 5','1/8 1 r 8 1 5 8/4','disco','blanches') } },
  { w: 25, titre: 'À toi de jouer', style:'ballade, ligne à inventer', bpm:[60,88], forme:'A B A B', fin:'Am', intro:'Am F', sec:{
   A:S(COU,'Am F C G Am F C G','1/2 1','1/4. 5/8 r/4 3/8 5','calme','ronde','p'),
   B:S(REF,'F G Am Am F G C C','1/4 1 5 5',['1/4 3 5 <','1/4 3 5 <','1/4 3 5 3','1/4 3 5 <'],'rock','blanches','f') } },
  { w: 26, titre: 'Le dernier bal', style:'concert : pop, disco, pont doux', bpm:[62,82], forme:'A B A B C B', fin:'G', intro:'G D', sec:{
   A:S(COU,'G Em C D G Em C D','1/2 1',['1/4. 1/8 5/4 >','1/4. 1/8 5/4 <','1/4. 1/8 5/4 <','1/4 1 5/8 3 1 <'],'pop','ronde'),
   B:S(REF,'C D G Em C D G G','1/4 1 1 1',['1/8 8 1 8 5 8 1 8', '1/8 8 1 8 5 8 5 3'],'disco','contretemps','f'),
   C:S(PON,'Em Em C C Am Am D D','1/1','1/2 5','calme','ronde','p') } },
];

const CONSIGNES = [
  'Tout se joue sur les cordes à vide : Mi, La, Ré, Sol. Écoute la batterie, et joue avec elle. Au-dessus de la tablature, les lettres nomment les accords, ces groupes de notes que joue le clavier : C = Do, D = Ré, E = Mi, F = Fa, G = Sol, A = La, B = Si ; un petit m veut dire « mineur ».',
  'Tes premières notes à la main gauche : Sol (case 3, corde de Mi) et Do (case 3, corde de La). Coupe bien chaque silence.',
  'Couplet en noires, refrain en croches. Le tempo ne bouge pas quand le refrain arrive.',
  'La forme fondamentale – quinte – octave, sur tout le morceau.',
  'Un vrai riff, c’est-à-dire un court motif qui se répète : fondamentale, ♭3 et 4, puis un silence. En Ré, garde la même forme.',
  'Ta ligne marche dans la gamme de Sol majeur. En Do et en Ré, elle repart de la nouvelle fondamentale.',
  'Le groove vient du trou sur le temps 3. Suis la grosse caisse : tu tombes avec elle.',
  'Deux grilles de blues : la première en noires, la deuxième avec le motif 1 – 5 – ♭7 – 8.',
  'La gamme mineure naturelle devient une ballade. Laisse chanter le ♭6.',
  'Une valse, à trois temps : trois noires par mesure. Compte « 1, 2, 3 », et recommence. Le couplet est doux, le refrain est fort.',
  'Le couplet joue les triades. Dis « majeur » ou « mineur » avant chaque mesure.',
  'Une marche country : fondamentale, quinte, et une approche avant chaque changement.',
  'Tout balance en « long – court ». Dans la deuxième grille, tes noires se posent sur le shuffle.',
  'Un seul temps de doubles croches par mesure, puis de l’espace. La légèreté compte plus que la vitesse.',
  'Le riff chante grâce aux notes liées. Joue-le d’abord sans liaison.',
  'Le galop dure trois temps, puis la quinte te laisse respirer.',
  'Le temps 1 reste vide : la batterie aussi l’évite. Compte-le dans ta tête.',
  'Couplet souple, refrain disco en octaves, pont calme. Fais le plan sur une feuille avant de jouer.',
  'Croche pointée et double : la petite note arrive juste avant le temps suivant, avec la grosse caisse.',
  'Une mesure à 6/8 : six croches, et ton pied tape sur 1 et 4 (« 1-2-3, 4-5-6 »). Essaie ensuite de trouver la basse à l’oreille.',
  'Le morceau entier monte d’un ton au milieu : même ligne, deux cases plus haut.',
  'Un fill à la fin de chaque groupe de 4 mesures. Le temps 1 qui suit est prioritaire.',
  'Applique la méthode de la semaine : d’abord la version simple en entier, puis section par section.',
  'Un morceau rapide à garder dans ton répertoire. Vise une version de mémoire.',
  'Joue d’abord la ligne proposée, puis coupe-la et invente la tienne.',
  'Ton concert final : couplet, refrain disco et pont doux. Joue la ligne du cours, ou mieux : la tienne.',
];

/** Accords du clavier, dans un registre médium qui laisse la place à la basse. */
export const PIANO: Record<string,string> = { Em:'E3 G3 B3', G:'D3 G3 B3', D:'D3 F#3 A3', A:'E3 A3 C#4', Am:'E3 A3 C4', C:'E3 G3 C4', F:'F3 A3 C4', Dm:'D3 F3 A3', E:'E3 G#3 B3', 'F#m':'F#3 A3 C#4', Bm:'D3 F#3 B3', B:'D#3 F#3 B3',
  A7:'E3 G3 C#4', D7:'F#3 A3 C4', E7:'E3 G#3 D4', B7:'D#3 A3 B3' };
/** « A5m » (une position sur le manche) → « Am » (le nom de l'accord). */
const nomAccord = (r: string) => r.replace(/^(E7|A5|B7|C8|D0|G0)/, (p) => p[0]);
const K='(KickHit HiHatClosed)', N='(SnareHit HiHatClosed)', H='HiHatClosed', T='(SnareSideStick HiHatClosed)';
export const DRUM: Record<Drum,string> = {
  rock:`${K}.8 ${H}.8 ${N}.8 ${H}.8 ${K}.8 ${H}.8 ${N}.8 ${H}.8`,
  pop:`${K}.8 ${H}.8 ${N}.8 ${K}.8 ${K}.8 ${H}.8 ${N}.8 ${H}.8`,
  syncope:`${K}.8 ${H}.8 ${N}.8 ${K}.8 ${H}.8 ${H}.8 ${N}.8 ${H}.8`,
  calme:`${K}.8 ${H}.8 ${T}.8 ${H}.8 ${K}.8 ${H}.8 ${T}.8 ${H}.8`,
  funk:`${K}.8 ${K}.8 ${N}.8 ${H}.8 ${K}.8 ${K}.8 ${N}.8 ${H}.8`,
  funk16:`${K}.8{d} KickHit.16 ${N}.8 ${H}.8 ${K}.8{d} KickHit.16 ${N}.8 ${H}.8`,
  disco:`${K}.8 HiHatOpen.8 (KickHit SnareHit).8 HiHatOpen.8 ${K}.8 HiHatOpen.8 (KickHit SnareHit).8 HiHatOpen.8`,
  galop:`${K}.8 KickHit.16 KickHit.16 ${N}.8 KickHit.16 KickHit.16 ${K}.8 ${H}.8 ${N}.8 ${H}.8`,
  shuffle:Array(2).fill(`${K}.4{tu 3} ${H}.8{tu 3} ${N}.4{tu 3} ${H}.8{tu 3}`).join(' '),
  onedrop:`${H}.8 ${H}.8 ${H}.8 ${H}.8 (KickHit SnareSideStick HiHatClosed).8 ${H}.8 ${H}.8 ${H}.8`,
  valse:`${K}.4 ${T}.4 ${T}.4`,
  sixhuit:`${K}.8 ${H}.8 ${H}.8 ${N}.8 ${H}.8 ${H}.8`,
};
/** Dernière mesure de section : même début, petit roulement sur le dernier temps. */
const FILL: Partial<Record<Drum,string>> = { valse:`${K}.4 ${T}.4 SnareHit.8 SnareHit.8`, sixhuit:`${K}.8 ${H}.8 ${H}.8 SnareHit.8 SnareHit.8 SnareHit.8`, shuffle:`${K}.4{tu 3} ${H}.8{tu 3} ${N}.4{tu 3} ${H}.8{tu 3} ${K}.4{tu 3} ${H}.8{tu 3} SnareHit.8{tu 3} SnareHit.8{tu 3} SnareHit.8{tu 3}` };
const fill = (d: Drum) => FILL[d] ?? DRUM[d].replace(/(\([^)]*\)|\w+)\.8 (\([^)]*\)|\w+)\.8$/, 'SnareHit.8 SnareHit.8');
/** Première mesure de section : cymbale crash sur le temps 1. */
const crash = (m: string) => m.replace(/HiHatClosed/, 'CrashHighHit');
const CLAV: Record<Clav, string[]> = { ronde: ['1'], blanches: ['2', '2'], noires: ['4', '4', '4', '4'], contretemps: ['r8', '8', 'r8', '8', 'r8', '8', 'r8', '8'] };
const CLAV3: Partial<Record<Drum, string[]>> = { valse: ['2{d}'], sixhuit: ['4{d}', '4{d}'] };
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
    const v = PIANO[song.sept && !n.endsWith('m') ? `${n}7` : n];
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
  for (const k of boucle ? [boucle] : song.forme.split(' ')) {
    const s = song.sec[k];
    marks[roots.length] = s.nom;
    const rs = s.r.split(' ');
    rs.forEach((r, i) => {
      roots.push(r);
      pats.push(niveau === 'vide' ? `r/${plein}` : niveau === 'simple' ? s.s : s.l[i % s.l.length]);
      dyns.push(niveau === 'ligne' ? s.n : undefined);
      drums.push(i === 0 ? crash(DRUM[s.d]) : i === rs.length - 1 ? fill(s.d) : DRUM[s.d]);
      keys.push(voix(r, CLAV3[s.d] ?? CLAV[s.c]));
    });
  }
  if (!boucle) {
    const d = mesure ? '2{d}' : '1';
    marks[roots.length] = 'Fin';
    roots.push(song.fin); pats.push(`1/${plein}`); dyns.push(undefined); drums.push(`(KickHit CrashHighHit).${d}`); keys.push(voix(song.fin, [d]));
  }
  // Un seul appel à grid pour tout le morceau : « < » et « > » visent la vraie mesure suivante, même entre deux sections.
  const bass = grid(roots.join(' '), pats, dyns as string[]).split(' | ').map((m, i) => {
    const [a = '', ...reste] = decoupe(m);
    // Semaine 20 : la basse se cherche à l'oreille, le nom de l'accord donnerait la réponse.
    const t = `txt "${niveau === 'vide' && song.w === 20 ? '?' : nomAccord(roots[i])}"`;
    const note = /\.\d+\{[^}]*\}$/.test(a) ? a.replace(/\}$/, ` ${t}}`) : `${a}{${t}}`;
    return `${marks[i] ? `\\section "${marks[i]}" ` : ''}${[note, ...reste].join(' ')}`;
  });
  return [
    `\\title "${song.titre}"`, `\\tempo ${song.bpm[0]}`, '.',
    '\\track "Basse"', '\\staff {tabs score}', '\\tuning G2 D2 A1 E1', '\\instrument 33', mesure + bass.join(' | '),
    '\\track "Accords"', '\\staff {score}', '\\tuning piano', '\\instrument 4', mesure + keys.join(' | '),
    '\\track "Batterie"', '\\staff {score}', '\\instrument percussion', '\\articulation defaults', mesure + drums.join(' | '),
  ].join('\n');
}

const SANS_ARRET = 'En cas d’erreur, continue : attends le prochain temps 1 et repars.';

export function morceauIntegre(semaine: number): CourseMiniSong {
  const song = SONGS[semaine - 1];
  const [a, b] = song.bpm;
  const paliers = [0, 1, 2, 3].map((i) => (i === 3 ? b : Math.round((a + ((b - a) * i) / 3) / 2) * 2));
  const version = (id: string, title: string, description: string, alphaTex: string) => ({ id, title, description, paliers, alphaTex });
  const sections = [...new Set(song.forme.split(' '))];
  return {
    titre: song.titre, style: song.style, consigne: CONSIGNES[semaine - 1],
    versions: [
      version('simple', 'Le morceau entier, version simple', `Peu de notes, du début à la fin. ${SANS_ARRET}`, partition(song, 'simple')),
      ...sections.map((k) => version(`section-${k.toLowerCase()}`, `${song.sec[k].nom}, version complète`, 'En boucle, pour l’apprendre.', partition(song, 'ligne', k))),
      version('entier', 'Le morceau entier, version complète', SANS_ARRET, partition(song, 'ligne')),
      ...(semaine >= 20 ? [version('vide', 'Le morceau entier, sans la basse', semaine === 20 ? 'Trouve la note grave de chaque mesure à l’oreille.' : 'La batterie et les accords jouent. La basse, c’est toi.', partition(song, 'vide'))] : []),
    ],
  };
}
