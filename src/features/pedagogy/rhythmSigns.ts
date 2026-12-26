import type { CourseDataset } from './courseModel';

/** Signes que l'on peut croiser dans la tablature du programme, dans l'ordre où on les apprend. */
export const SIGNS = {
  ronde: { nom: 'Ronde', texte: '4 temps, sans trait' },
  blanche: { nom: 'Blanche', texte: '2 temps, trait creux' },
  noire: { nom: 'Noire', texte: '1 temps, trait plein' },
  croche: { nom: 'Croches', texte: '½ temps : une barre, ou un crochet si elle est seule' },
  double: { nom: 'Doubles croches', texte: '¼ de temps chacune, deux barres' },
  point: { nom: 'Note pointée', texte: 'le point ajoute la moitié de la durée' },
  triolet: { nom: 'Triolet', texte: '3 parts égales dans un temps' },
  pause: { nom: 'Pause', texte: 'silence de 4 temps' },
  demiPause: { nom: 'Demi-pause', texte: 'silence de 2 temps' },
  soupir: { nom: 'Soupir', texte: 'silence d’un temps' },
  demiSoupir: { nom: 'Demi-soupir', texte: 'silence d’un demi-temps' },
  tenue: { nom: 'Note tenue', texte: 'un arc entre deux notes pareilles : ne rejoue pas la deuxième' },
  etouffee: { nom: 'Note fantôme', texte: 'une croix : un « toc » étouffé, sans hauteur' },
  liee: { nom: 'Notes liées', texte: 'un arc, H ou P : attaque seulement la première' },
  glisse: { nom: 'Glissé', texte: 'un trait et « sl. » : le doigt reste appuyé' },
} as const;
export type Sign = keyof typeof SIGNS;

const NOTES: Record<string, Sign> = { 1: 'ronde', 2: 'blanche', 4: 'noire', 8: 'croche', 16: 'double' };
const RESTS: Record<string, Sign> = { 1: 'pause', 2: 'demiPause', 4: 'soupir', 8: 'demiSoupir' };

/** La ligne de basse seule : la batterie et les accords n'ont rien à expliquer. */
export const bassOnly = (alphaTex: string): string => alphaTex.split(/\n\\track "(?:Accords|Batterie)"/)[0];

/** La même ligne sans les doigts, pour les outils qui ne lisent que les notes. */
export const withoutFingers = (alphaTex: string): string => alphaTex.replace(/\{lf \d\}/g, '').replace(/ lf \d/g, '');

/** Signes présents dans un exercice à une seule piste. */
export function signsOf(alphaTex: string): Sign[] {
  const found = new Set<Sign>();
  // Un morceau fourni contient aussi des noms de sections et d'accords : seules les notes comptent.
  const body = bassOnly(alphaTex).split('\n.\n').at(-1)!.replace(/\\section "[^"]*"/g, '').replace(/\{([^}]*)\}/g, (m) => m.replace(/ /g, '_'));
  for (const token of body.split(/[\s|]+/)) {
    const m = /^(r|x|-|\d+)(?:\.\d)?(\{[^}]*\})?\.(\d+)(\{[^}]*\})?$/.exec(token);
    if (!m) continue;
    const [, head, note = '', duration, beat = ''] = m;
    const sign = (head === 'r' ? RESTS : NOTES)[duration];
    if (sign) found.add(sign);
    if (/[{_]d[_}]/.test(beat)) found.add('point');
    if (beat.includes('tu_3')) found.add('triolet');
    if (head === '-') found.add('tenue');
    if (head === 'x') found.add('etouffee');
    if (/[{_]h[_}]/.test(note)) found.add('liee');
    if (/[{_]sl[_}]/.test(note)) found.add('glisse');
  }
  return (Object.keys(SIGNS) as Sign[]).filter((s) => found.has(s));
}

/** Premier exercice du programme où chaque signe apparaît. */
export function firstSeen(dataset: CourseDataset): Map<Sign, string> {
  const first = new Map<Sign, string>();
  for (const week of dataset.weeks) for (const session of week.seances) for (const ex of session.exercices) {
    if (ex.alphaTex) for (const sign of signsOf(ex.alphaTex)) if (!first.has(sign)) first.set(sign, ex.id);
  }
  return first;
}
