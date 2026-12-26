/**
 * Quel doigt de la main gauche pour chaque note. Une seule règle partout : un doigt par case, la main bouge le moins possible.
 * Les leçons qui demandent autre chose sont écrites plus bas, semaine par semaine.
 */
import { grilleDe } from './bassNotation.ts';

/** `mesure` : [corde, case] de chaque note appuyée ; `racine` : fondamentale de la mesure, si elle est connue. */
export type Doigte = (corde: number, frette: number, mesure: [number, number][], racine?: string) => number;
const VIDE: Record<number, number> = { 4: 28, 3: 33, 2: 38, 1: 43 };

/** Un doigt par case à partir de la plus basse. Une approche hors de la position ne déplace pas les autres doigts. */
export const parMesure: Doigte = (corde, f, mesure) => {
  const cases = [...new Set(mesure.map(([, x]) => x))].sort((a, b) => a - b);
  // Fondamentale, quinte, octave : index, annulaire, auriculaire. La main ne fait que rouler d'une corde à l'autre.
  // Si l'index joue aussi la corde de l'octave, on est dans une forme de gamme : l'annulaire suffit.
  const [c0, f0] = mesure.reduce((bas, n) => (VIDE[n[0]] + n[1] < VIDE[bas[0]] + bas[1] ? n : bas));
  if (cases.length === 2 && cases[1] - cases[0] === 2 && f0 === cases[0] && corde === c0 - 2 && f === f0 + 2 && !mesure.some(([c, x]) => c === corde && x === f0)) return 4;
  const base = cases.at(-1)! - cases[0] > 4 && cases.length > 2 ? cases[1] : cases[0];
  return Math.max(1, Math.min(4, f - base + 1));
};

/** Écrit le doigt sur chaque note jouée : 1 index, 2 majeur, 3 annulaire, 4 auriculaire. Rien sur une corde à vide. */
export function avecDoigts(basse: string, doigt: Doigte): string {
  const racines = grilleDe(basse)?.split(' ');
  // Un glissé se fait avec le même doigt, du départ à l'arrivée.
  let glisse: number | null = null;
  /** Où un glissé vient d'arriver : si la note suivante est au même endroit, le doigt y est déjà. */
  let arrivee = '';
  let dernier = 1;
  return basse.split(' | ').map((m, i) => {
    const notes = [...m.matchAll(/(?:^| )(\d+)\.([1-4])/g)].map((x): [number, number] => [Number(x[2]), Number(x[1])]).filter(([, f]) => f > 0);
    // Avec une corde à vide, la main reste en bas du manche, index case 1 : la case 2 revient au majeur, comme en semaine 4.
    if (/(^| )0\.[1-4]/.test(m) && doigt === parMesure && notes.length && Math.max(...notes.map(([, f]) => f)) <= 4) notes.push([4, 1]);
    return m.replace(/(^| )(\d+)\.([1-4])(\{([^}]*)\})?(?=\.)/g, (tout, avant, f, c, _, props) => {
      if (Number(f) === 0) { glisse = null; arrivee = ''; return tout; }
      const d: number = glisse ?? (arrivee === `${f}.${c}` ? dernier : null) ?? doigt(Number(c), Number(f), notes, racines?.[i]);
      arrivee = glisse === null ? '' : `${f}.${c}`;
      dernier = d;
      glisse = /\bsl\b/.test(props ?? '') ? d : null;
      // alphaTex compte à partir du pouce : l'index porte le numéro 2.
      return `${avant}${f}.${c}{${props ? `${props} ` : ''}lf ${d + 1}}`;
    });
  }).join(' | ');
}

/** Toutes les cases appuyées d'une ligne. */
const casesDe = (basse: string) => [...basse.matchAll(/(?:^| )(\d+)\.[1-4]/g)].map((x) => Number(x[1]));

/** Semaine 3 : « index case 2, majeur case 3. Pour la case 5, déplace toute la main et pose l'annulaire. » */
const SEMAINE_3: Doigte = (_, f) => ({ 2: 1, 3: 2, 5: 3 })[f] ?? 1;

/** Exercices, défis et morceaux du programme. `reference` : la ligne entière, quand on n'en joue qu'une partie. */
export function doigtsDuCours(basse: string, semaine: number, cle: string, reference = basse): string {
  if (semaine === 3) return avecDoigts(basse, SEMAINE_3);
  const cases = casesDe(reference);
  const appuyees = cases.filter((f) => f > 0);
  if (!appuyees.length) return basse;
  const [bas, haut] = [Math.min(...appuyees), Math.max(...appuyees)];
  // Tout tient sous quatre doigts : la main ne bouge pas de la ligne entière. Avec des cordes à vide, elle reste case 1.
  const place = cases.includes(0) && haut <= 4 ? 1 : haut - bas <= 3 && new Set(appuyees).size >= 3 ? bas : null;
  return avecDoigts(basse, place === null || (semaine === 2 && cle === 'c') ? parMesure : (_, f) => f - place + 1);
}
