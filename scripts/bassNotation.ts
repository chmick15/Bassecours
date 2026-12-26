/**
 * Écriture d'exercices de basse par degrés (1, 3, 5, b7…) et non par numéros de case.
 * Les cases sont calculées : une tierce annoncée est donc forcément la bonne tierce.
 *
 * Cordes alphaTex : 4 = Mi grave, 3 = La, 2 = Ré, 1 = Sol.
 */
const OPEN_MIDI: Record<number, number> = { 4: 28, 3: 33, 2: 38, 1: 43 };

/** Fondamentales : [corde, case]. Le chiffre final distingue deux positions de la même note. */
const ROOTS: Record<string, [number, number]> = {
  E: [4, 0], F: [4, 1], 'F#': [4, 2], G: [4, 3], A: [3, 0], A5: [4, 5], B: [3, 2], B7: [4, 7],
  // Le haut du manche.
  G10: [3, 10], A12: [3, 12], D10: [4, 10],
  C: [3, 3], C8: [4, 8], D: [3, 5], D0: [2, 0], G0: [1, 0], E7: [3, 7],
};

const DEGREES: Record<string, number> = {
  '-5': -5, '-b7': -2, '1': 0, b2: 1, '2': 2, b3: 3, '4': 5, b5: 6, '#4': 6, '5': 7, b6: 8, '6': 9,
  b7: 10, '7': 11, '8': 12, b10: 15, '11': 17,
};

/** Notes de première position, pour les exercices de lecture. */
const NATURALS: Record<string, string> = {
  E1: '0.4', F1: '1.4', 'F#1': '2.4', G1: '3.4', A1: '0.3', B1: '2.3', C2: '3.3', D2: '0.2',
  // Un bémol s'écrit bémol : sans « acc b », la portée afficherait le dièse.
  Bb1: '1.3{acc b}',
  E2: '2.2', F2: '3.2', 'F#2': '4.2', G2: '0.1', A2: '2.1', B2: '4.1', C3: '5.1',
};

const parseRoot = (name: string) => {
  const minor = /m$/.test(name);
  const pos = ROOTS[minor ? name.slice(0, -1) : name];
  if (!pos) throw new Error(`Fondamentale inconnue : ${name}`);
  return { minor, string: pos[0], fret: pos[1], midi: OPEN_MIDI[pos[0]] + pos[1] };
};

/** Une fenêtre de 5 cases couvre chaque hauteur une seule fois : la position est unique. */
function place(midi: number, rootFret: number): string {
  const low = Math.max(0, rootFret - 1);
  for (const s of [4, 3, 2, 1]) {
    const fret = midi - OPEN_MIDI[s];
    if (fret >= low && fret <= low + 4) return `${fret}.${s}`;
  }
  throw new Error(`Note ${midi} hors de la position (case ${rootFret})`);
}

/** Écrit Mib et non Ré# : seule la notation change, pas le son. */
const flat = (core: string) => {
  const [fret, string] = core.split('.').map(Number);
  return [1, 3, 6, 8, 10].includes((OPEN_MIDI[string] + fret) % 12) ? `${core}{acc b}` : core;
};

/** Note à un demi-ton sous (<) ou au-dessus (>) de la fondamentale suivante. */
function approach(next: string, dir: '<' | '>'): string {
  const r = parseRoot(next);
  const fret = r.fret + (dir === '<' ? -1 : 1);
  if (fret >= 0) return `${fret}.${r.string}`;
  if (r.string === 4) throw new Error('Aucune note sous le Mi grave à vide');
  return `4.${r.string + 1}`;
}

/** Une forme sur le manche, pour les dessins des leçons : « 1 5 8 » à partir de « C ». */
export const forme = (racine: string, degres: string) => {
  const r = parseRoot(racine);
  return degres.split(' ').map((d) => {
    const [fret, corde] = place(r.midi + (d === '3' ? 4 : DEGREES[d]), r.fret).split('.').map(Number);
    return { corde, case: fret, degre: d.replace('b', '♭') };
  });
};

const DURATION = /^(\d+)(\.?)(t?)$/;

function durationSuffix(raw: string, dyn?: string): string {
  const m = DURATION.exec(raw);
  if (!m) throw new Error(`Durée invalide : ${raw}`);
  const props = [m[2] && 'd', m[3] && 'tu 3', dyn && `dy ${dyn}`].filter(Boolean).join(' ');
  return `.${m[1]}${props ? `{${props}}` : ''}`;
}

/**
 * Une mesure. Exemple : bar('Am', '1/4 3 5 <', 'F').
 * La durée (/4, /8, /16, /4. pointée, /8t triolet) reste valable jusqu'à la suivante.
 * « ~ » prolonge la note précédente sans la rejouer (liaison).
 * « 4h » lie la note à la suivante sans nouvelle attaque (hammer-on, pull-off) ; « 4s » glisse.
 * '3' suit la nature de l'accord : mineure pour « Am », majeure pour « A ».
 */
function bar(root: string, pattern: string, next = root, dyn?: string): string {
  const r = parseRoot(root);
  let dur = '4';
  let ghostString = r.string;
  return pattern.trim().split(/\s+/).map((tok) => {
    const [raw, d] = tok.split('/');
    const [, deg, lie] = /^(.*?)([hs]?)$/.exec(raw)!;
    if (d) dur = d;
    const suffix = durationSuffix(dur, dyn);
    if (deg === 'r') return `r${suffix}`;
    if (deg === '~') return `-.${ghostString}${suffix}`;
    if (deg === 'x') return `x.${ghostString}${suffix}`;
    let core: string;
    if (deg === '<') core = approach(next, deg);
    else if (deg === '>') core = /^[CDGA]/.test(next) ? flat(approach(next, deg)) : approach(next, deg);
    else {
      const semis = deg === '3' ? (r.minor ? 3 : 4) : DEGREES[deg];
      if (semis === undefined) throw new Error(`Degré inconnu : ${deg}`);
      // Les notes sous la fondamentale restent en première position (La à vide plutôt que case 5).
      core = place(r.midi + semis, deg.startsWith('-') && r.fret <= 4 ? 0 : r.fret);
      if (deg.includes('b') || (deg === '3' && r.minor) || (deg === '4' && root.startsWith('F') && !root.startsWith('F#'))) core = flat(core);
    }
    ghostString = Number.parseInt(core.split('.')[1], 10);
    if (lie) core = core.replace(/\{(.*)\}$|$/, (_, p) => `{${p ? `${p} ` : ''}${lie === 'h' ? 'h' : 'sl'}}`);
    return `${core}${suffix}`;
  }).join(' ');
}

/** Grille d'accords de chaque ligne écrite : elle sert à faire jouer le clavier, sans la recopier. */
const GRILLES = new Map<string, string>();
export const grilleDe = (tex: string): string | undefined => GRILLES.get(tex);
/** Met plusieurs lignes bout à bout, avec leurs accords. */
export function suite(...lignes: string[]): string {
  const tex = lignes.join(' | ');
  if (lignes.every((l) => GRILLES.has(l))) GRILLES.set(tex, lignes.map((l) => GRILLES.get(l)).join(' '));
  return tex;
}

/** Applique un motif (ou une suite de motifs) à une grille d'accords. */
export function grid(roots: string, patterns: string | string[], dyns?: string[]): string {
  const chords = roots.trim().split(/\s+/);
  const list = Array.isArray(patterns) ? patterns : [patterns];
  const tex = chords
    .map((c, i) => bar(c, list[i % list.length], chords[(i + 1) % chords.length], dyns?.[i % dyns.length]))
    .join(' | ');
  GRILLES.set(tex, chords.join(' '));
  return tex;
}

/** Ligne à lire, en noms de notes : 'E1/4 G1 A1/2 | …'. La durée se prolonge d'une mesure à l'autre. */
export function read(line: string): string {
  let dur = '4';
  let corde = '4';
  return line.split('|').map((b) => {
    return b.trim().split(/\s+/).map((tok) => {
      const [n, d] = tok.split('/');
      if (d) dur = d;
      if (n === 'r') return `r${durationSuffix(dur)}`;
      if (n === '~') return `-.${corde}${durationSuffix(dur)}`;
      if (!NATURALS[n]) throw new Error(`Note inconnue : ${n}`);
      corde = NATURALS[n].split('.')[1][0];
      return `${NATURALS[n]}${durationSuffix(dur)}`;
    }).join(' ');
  }).join(' | ');
}

/** `mesure` : '3 4', '6 8'… ; à 4 temps par défaut. */
export const alphaTex = (title: string, bpm: number, body: string, mesure = '', armure = '') =>
  [`\\title "${title.replace(/"/g, "'")}"`, `\\tempo ${bpm}`, '\\instrument 33', '\\tuning G2 D2 A1 E1', '.', `${armure ? `\\ks ${armure} ` : ''}${mesure ? `\\ts (${mesure}) ` : ''}${body}`].join('\n');

export const GRID_12_BARS_E = 'E E E E A A E E B A E B';
export const GRID_12_BARS_A = 'A5 A5 A5 A5 D D A5 A5 E7 D A5 E7';

/** « A5m » (une position sur le manche) → « Am » (le nom de l'accord). */
export const nomAccord = (r: string) => r.replace(/^(E7|A5|A12|B7|C8|D0|D10|G0|G10)/, (p) => p[0]);
