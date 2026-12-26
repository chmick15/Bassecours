/** Une couleur par doigt de la main gauche, la même partout : sur la partition, sur le manche et dans la légende. */
export const FINGERS: { n: 1 | 2 | 3 | 4; nom: string; avec: string; sombre: string; clair: string }[] = [
  { n: 1, nom: 'index', avec: 'l’index', sombre: '#4FB3FF', clair: '#0B63BD' },
  { n: 2, nom: 'majeur', avec: 'le majeur', sombre: '#FFE05C', clair: '#8A6A00' },
  { n: 3, nom: 'annulaire', avec: 'l’annulaire', sombre: '#FF6FAE', clair: '#B8145F' },
  { n: 4, nom: 'auriculaire', avec: 'l’auriculaire', sombre: '#F75C2B', clair: '#7A1C00' },
];
/** Couleur sur fond sombre ; gris clair pour une corde à vide. */
export const fingerColor = (n?: number): string => FINGERS.find((f) => f.n === n)?.sombre ?? '#D4D4DC';

const RIGHT = /txt "(index|majeur)"/;
/** Les doigts de la main droite s'écrivent en entier s'il y a la place : sinon « i » et « m », avec une légende. */
export function rightHandLabels(alphaTex: string): 'aucun' | 'entier' | 'initiale' {
  if (!RIGHT.test(alphaTex)) return 'aucun';
  const crowded = alphaTex.split(' | ').some((bar) => (bar.match(/txt "(index|majeur)"/g) ?? []).length > 6);
  return crowded || window.innerWidth < 640 ? 'initiale' : 'entier';
}
