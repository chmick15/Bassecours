/** Semaine 24 : 3 ou 4 morceaux que l'élève garde. « m08 » : morceau de la semaine 8 ; « s:… » : une chanson importée. */
const KEY = 'basscours_repertoire_v1';
export const REPERTOIRE_MAX = 4;

export function readRepertoire(): string[] {
  try {
    const list: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').slice(0, REPERTOIRE_MAX) : [];
  } catch {
    return [];
  }
}

export function saveRepertoire(list: string[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Stockage plein ou bloqué : le choix reste valable pour cette visite.
  }
}

/** Les morceaux du jour : un différent chaque jour, tous le jour 5, les deux premiers enchaînés le jour 6. */
export function songsOfDay(list: string[], day: string): string[] {
  const n = Number(day.slice(1));
  if (n === 5) return list;
  if (n === 6) return list.slice(0, 2);
  return list.length ? [list[(n - 1) % list.length]] : [];
}
