import type { ScoreNote } from './courseModel';

/** Semaine 25 : une idée d'une mesure, jouée sur quatre accords. Quatre notes à choisir, un rythme à garder. */
export type Choix = '1' | '3' | '5' | '8' | 'silence' | 'approche';
export interface MaLigne { rythme: number; notes: Choix[] }

const KEY = 'basscours_ma_ligne_v1';
const VIDE: Record<number, number> = { 1: 43, 2: 38, 3: 33, 4: 28 };
/** Durées en noires ; « null » : un silence écrit dans le rythme. */
export const RYTHMES: { nom: string; durees: [duree: number, note: boolean][] }[] = [
  { nom: 'Quatre noires', durees: [[1, true], [1, true], [1, true], [1, true]] },
  { nom: 'Longue, courte', durees: [[1.5, true], [0.5, true], [1, true], [1, true]] },
  { nom: 'Avec un trou', durees: [[1.5, true], [0.5, true], [1, false], [0.5, true], [0.5, true]] },
];
/** [corde, case] de chaque numéro, et de la note qui annonce l'accord suivant. */
export const ACCORDS: { nom: string; places: Record<Exclude<Choix, 'silence'>, [corde: number, frette: number]> }[] = [
  { nom: 'Lam', places: { 1: [3, 0], 3: [3, 3], 5: [2, 2], 8: [1, 2], approche: [4, 2] } },
  { nom: 'Fa', places: { 1: [4, 1], 3: [3, 0], 5: [3, 3], 8: [2, 3], approche: [3, 2] } },
  { nom: 'Do', places: { 1: [3, 3], 3: [2, 2], 5: [2, 5], 8: [1, 5], approche: [4, 2] } },
  { nom: 'Sol', places: { 1: [4, 3], 3: [3, 2], 5: [3, 5], 8: [2, 5], approche: [4, 4] } },
];
export const DEPART: MaLigne = { rythme: 0, notes: ['1', '1', '1', '1'] };

const CHOIX = ['1', '3', '5', '8', 'silence', 'approche'];
export function lireMaLigne(): MaLigne {
  try {
    const x = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as MaLigne | null;
    return x && RYTHMES[x.rythme] && Array.isArray(x.notes) && x.notes.length === 4 && x.notes.every((n) => CHOIX.includes(n)) ? x : DEPART;
  } catch {
    return DEPART;
  }
}
export function garderMaLigne(l: MaLigne): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(l));
  } catch {
    // Stockage plein ou bloqué : la ligne reste à l'écran pour cette visite.
  }
}

/** La même idée, écrite sur chacun des quatre accords. */
export function ecrire({ rythme, notes }: MaLigne): ScoreNote[][] {
  return ACCORDS.map(({ places }) => {
    let k = 0;
    return RYTHMES[rythme].durees.map(([duree, joue]): ScoreNote => {
      const forme = duree === 1.5 ? { valeur: 1, point: true } : { valeur: duree };
      const choix = joue ? notes[k++] : 'silence';
      if (choix === 'silence') return { ...forme, silence: true, midi: null };
      const [corde, frette] = places[choix];
      return { ...forme, midi: VIDE[corde] + frette, corde, case: frette };
    });
  });
}

/** Un seul conseil à la fois, le plus utile. */
export function conseil({ rythme, notes }: MaLigne): string {
  if (notes.every((n) => n === 'silence')) return 'Il ne reste que du silence. Pose au moins un 1, au début.';
  if (notes[0] !== '1') return 'Essaie de commencer par 1 : on entend tout de suite quel accord arrive.';
  if (notes.every((n) => n === '1')) return 'Très solide. Maintenant, change une seule note : essaie un 5.';
  if (rythme !== 2 && !notes.includes('silence')) return 'Tu as une idée. Essaie de remplacer une note par un silence : est-ce que ça respire mieux ?';
  if (notes[3] !== 'approche') return 'Ta ligne tient debout. Pour finir, essaie une approche à la dernière place : elle annonce l’accord suivant.';
  return 'Fondamentale, notes d’accord, silence, approche : c’est une vraie ligne de basse. Joue-la !';
}
