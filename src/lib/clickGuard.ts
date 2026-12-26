const PAUSE_MS = 600;
let until = 0;

/**
 * Vrai si le clic compte. Après un changement d'étape, les boutons restent au même endroit :
 * le second clic d'un double clic noterait l'exercice suivant sans qu'il ait été joué.
 */
export function clickCounts(now: number = performance.now()): boolean {
  if (now < until) return false;
  until = now + PAUSE_MS;
  return true;
}
