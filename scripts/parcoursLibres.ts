/**
 * Parcours libres : Rythme, Gammes, Technique. On les suit quand on veut, dans l'ordre ou non, à côté du programme.
 *
 * Ordre du rythme : guidé par les épreuves de Trinity (Rock & Pop Bass), RSL et ABRSM ; ordre des gammes : Rockschool et StudyBass.
 * Les exercices sont originaux. Les vitesses et les critères sont des choix de ce parcours, pas des normes.
 */
import type { PathStep, PracticePath } from '../src/features/pedagogy/courseModel.ts';
import { DRUM, PIANO } from './morceauIntegre.ts';
import { etapeGamme, GAMMES } from './gammes.ts';
import { etapeRythme, NIVEAUX, RYTHMES } from './rythmes.ts';
import { parcoursSlap } from './slapGuide.ts';
import { TECHNIQUE } from './technique.ts';
import { etapeTechnique } from './techniqueGuidee.ts';

const paliers = ([a, b]: [number, number]) => [0, 1, 2, 3].map((i) => (i === 3 ? b : Math.round((a + ((b - a) * i) / 3) / 2) * 2)).filter((v, i, t) => t.indexOf(v) === i);

const K = '(KickHit HiHatClosed)'; const S = '(SnareHit HiHatClosed)'; const H = 'HiHatClosed';
const BATTERIE: Record<string, string> = {
  ...DRUM,
  douze: `${K}.8 ${H}.8 ${H}.8 ${S}.8 ${H}.8 ${H}.8 ${K}.8 ${H}.8 ${H}.8 ${S}.8 ${H}.8 ${H}.8`,
  deux: `${K}.8 ${H}.8 ${S}.8 ${H}.8`,
  neuf: `${K}.8 ${H}.8 ${H}.8 ${S}.8 ${H}.8 ${H}.8 ${S}.8 ${H}.8 ${H}.8`,
  // Reggaeton : grosse caisse sur chaque temps, caisse claire sur le « a » puis sur le « et ».
  dembow: Array(2).fill(`${K}.8{d} ${S}.16 ${K}.8 ${S}.8`).join(' '),
  samba: Array(2).fill(`${K}.8{d} KickHit.16 ${S}.8{d} KickHit.16`).join(' '),
  cinq: `${K}.4 ${H}.4 ${H}.4 ${S}.4 ${H}.4`,
  sept: `${K}.8 ${H}.8 ${S}.8 ${H}.8 ${K}.8 ${S}.8 ${H}.8`,
};

/** Durées du clavier : une fois par mesure, ou entre les temps en reggae et en disco, où c'est lui qui fait danser. */
const CLAVIER: Record<string, string[]> = { '': ['1'], '3 4': ['2{d}'], '6 8': ['2{d}'], '12 8': ['1{d}'], '5 4': ['2{d}', '2'], '2 4': ['2'], '9 8': ['2{d}', '4{d}'], '7 8': ['2', '4{d}'] };
const ENTRE_LES_TEMPS = Array(4).fill(['r', '8']).flat() as string[];

/** Basse accompagnée d'une batterie et, si les accords sont donnés, d'un clavier. */
function groupe(titre: string, bpm: number, basse: string, batterie: string, mesure: string, accords?: string[], instrument = 4): string {
  const ts = mesure ? `\\ts (${mesure}) ` : '';
  const n = basse.split(' | ').length;
  return [
    `\\title "${titre}"`, `\\tempo ${bpm}`, '.',
    '\\track "Basse"', '\\staff {tabs score}', '\\tuning G2 D2 A1 E1', '\\instrument 33', ts + basse,
    ...(accords ? ['\\track "Accords"', '\\staff {score}', '\\tuning piano', `\\instrument ${instrument}`, ts + accords.map((c) => {
      if (!PIANO[c]) throw new Error(`Accord inconnu : ${c}`);
      const durees = !mesure && ['onedrop', 'disco'].includes(batterie) ? ENTRE_LES_TEMPS : CLAVIER[mesure];
      return durees.map((d) => (d === 'r' ? 'r.8' : `(${PIANO[c]}).${d}`)).join(' ');
    }).join(' | ')] : []),
    '\\track "Batterie"', '\\staff {score}', '\\instrument percussion', '\\articulation defaults', ts + Array(n).fill(BATTERIE[batterie]).join(' | '),
  ].join('\n');
}

// ───────────── Rythme ─────────────

// ───────────── Gammes ─────────────
const NIVEAUX_GAMMES: [string, number][] = [['Les trois bases', 3], ['Majeur, mineur, chromatique', 6], ['Blues et funk', 9], ['Couleurs', 13], ['Tout le manche', 16]];

// ───────────── Technique ─────────────
const NOMS_TECHNIQUE = ['Les deux mains se posent', 'Se déplacer sans forcer', 'Son et propreté', 'Accents et positions', 'Notes liées et étouffées', 'Endurance et phrases'];

const decoupe = (etapes: PathStep[], niveaux: [string, number][]) => niveaux.map(([nom, fin], i) => ({ nom, etapes: etapes.slice(i ? niveaux[i - 1][1] : 0, fin) }));

export const PARCOURS_LIBRES: PracticePath[] = [
  { id: 'rythme', nom: 'Rythme', texte: 'Des noires jusqu’au sextolet, les danses, et les mesures à 5 et 7 temps. Une seule corde suffit presque partout.', niveaux: NIVEAUX.map((n) => ({ nom: n.nom, etapes: n.rythmes.map((k) => etapeRythme(RYTHMES.find((x) => x.n === k)!, paliers, groupe)) })) },
  { id: 'gammes', nom: 'Gammes', texte: 'Gammes et arpèges (les notes d’un accord, jouées une par une), avec leurs doigts, de vraies phrases, un groupe qui t’accompagne et des conseils pour improviser.', niveaux: decoupe(GAMMES.map((x) => etapeGamme(x, paliers, groupe)), NIVEAUX_GAMMES) },
  { id: 'technique', nom: 'Technique', texte: 'Un geste à la fois, montré étape par étape, puis joué avec un groupe. Cinq minutes suffisent.', niveaux: NOMS_TECHNIQUE.map((nom, i) => ({ nom, etapes: TECHNIQUE.filter((x) => x.niveau === i + 1).map((x) => etapeTechnique(x, paliers, groupe)) })) },
  parcoursSlap(groupe),
];
