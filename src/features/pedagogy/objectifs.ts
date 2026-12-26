/** Fin des six mois : trois objectifs écrits par l'élève, retrouvés sur l'accueil une fois le programme terminé. */
const KEY = 'basscours_objectifs_v1';

export function readObjectifs(): string[] {
  try {
    const list: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return [0, 1, 2].map((i) => (Array.isArray(list) && typeof list[i] === 'string' ? list[i] : ''));
  } catch {
    return ['', '', ''];
  }
}

export function saveObjectifs(list: string[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Stockage plein ou bloqué : les objectifs restent à l'écran pour cette visite.
  }
}
