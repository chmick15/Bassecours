/**
 * Une corde de basse slappée, calculée et non échantillonnée.
 *
 * Modèle publié : E. Rank et G. Kubin, « A waveguide model for slapbass synthesis », ICASSP 1997.
 * Deux ondes parcourent la corde en sens inverse. Quand leur somme dépasse l'espace libre au-dessus d'une barre du manche,
 * l'onde est renvoyée : c'est le claquement du slap. Le pouce donne une impulsion de vitesse à l'endroit frappé ;
 * l'index, lui, part d'une corde tirée en triangle, puis lâchée.
 */
export type SlapKind = 'slap' | 'pop' | 'toc';

/** Cordes de la basse : on joue chaque note sur la corde la plus grave possible au pouce, la plus aiguë au pop. */
const OPEN = [28, 33, 38, 43];

export function slapString(midi: number, kind: SlapKind, rate = 44100, seconds = 1.6): Float32Array {
  const hz = 440 * 2 ** ((midi - 69) / 12);
  // Le filtre de l'extrémité retarde un peu l'onde : on raccourcit la corde d'autant pour rester juste.
  const pole = kind === 'pop' ? 0.12 : 0.18;
  const delay = pole / (1 - pole);
  const loop = rate / hz - delay;
  const n = Math.floor(loop / 2);
  // Ce qui dépasse, entre 0 et 2 échantillons : un retard entier, puis une fraction.
  const whole = Math.floor(loop - 2 * n);
  const frac = loop - 2 * n - whole;
  // Deux lignes : vers le chevalet (right), vers la tête (left). Indice 0 : le doigt ou le sillet ; n - 1 : le chevalet.
  let right = new Float64Array(n);
  let left = new Float64Array(n);
  const open = kind === 'pop' ? [...OPEN].reverse().find((o) => o <= midi) ?? 28 : OPEN.filter((o) => o <= midi && midi - o <= 9).at(0) ?? 28;
  const stopped = 2 ** ((open - midi) / 12);
  /** Place d'un point donné depuis le chevalet, en fraction de la corde entière, ramenée à la corde raccourcie. */
  const from = (bridge: number) => Math.max(1, Math.min(n - 2, Math.round(n * (1 - bridge / stopped))));
  const lastFret = from(0.3);
  const strike = from(0.29);
  const pickup = from(0.12);
  const noise = (() => { let s = midi * 7919 + 17; return () => { s = (s * 16807) % 2147483647; return s / 1073741823.5 - 1; }; })();

  if (kind === 'pop') {
    // Corde tirée, puis lâchée : un triangle au sommet arrondi.
    const at = from(0.2);
    for (let i = 0; i < n; i++) right[i] = left[i] = (0.5 * (i < at ? i / at : (n - 1 - i) / (n - 1 - at))) * 1.15;
  } else {
    // Coup de pouce : déplacement nul, vitesse vers le manche sur la largeur du pouce.
    const width = Math.max(3, n * 0.02);
    const pulse = new Float64Array(n);
    let sum = 0;
    for (let i = 0; i < n; i++) { const d = (i - strike) / width; pulse[i] = Math.exp(-d * d); sum += pulse[i]; }
    let run = 0;
    const gain = (kind === 'toc' ? 1.1 : 1.7) / sum;
    for (let i = 0; i < n; i++) { run += pulse[i] * gain; const v = run - gain * sum * (i / (n - 1)); right[i] = -v / 2; left[i] = v / 2; }
  }

  /** Espace libre sous la corde : grand au bout du manche, plus petit vers la tête, jamais nul. */
  const room = new Float64Array(n);
  for (let i = 0; i < n; i++) room[i] = i <= lastFret ? -(0.1 + 0.16 * (i / lastFret)) : -Infinity;
  // Une barre par demi-ton entre le doigt et la fin du manche : c'est là que la corde cogne.
  const bars: number[] = [];
  for (let f = 1; f < 24; f++) { const at = Math.round(n * (1 - 2 ** (-f / 12))); if (at > 1 && at <= lastFret && at !== bars.at(-1)) bars.push(at); }
  if (bars.at(-1) !== lastFret) bars.push(lastFret);

  const loss = kind === 'toc' ? 0.55 : 0.5 ** (1 / (hz * (kind === 'pop' ? 0.34 : 0.5)));
  const spread = Math.max(2, n * 0.01);
  const taps: [number, number][] = [];
  let weight = 0;
  for (let i = Math.max(0, Math.round(pickup - 2 * spread)); i <= Math.min(n - 1, pickup + 2 * spread); i++) { const w = Math.exp(-(((i - pickup) / spread) ** 2)); taps.push([i, w]); weight += w; }

  /** Part de l'énergie rendue par une barre : choisie pour garder le claquement sans qu'il s'entretienne. */
  const bounce = 0.6;
  const touch = Math.max(2, Math.round(n * 0.012));
  const total = Math.ceil(rate * (kind === 'toc' ? 0.12 : seconds));
  const out = new Float32Array(total);
  let low = 0; let late1 = 0; let late2 = 0; let before = 0; let first = true; let peak = 0;
  for (let t = 0; t < total; t++) {
    // Chocs contre les barres : la partie qui dépasse repart en sens inverse.
    // Un choc perd de l'énergie, et la barre touche la corde sur une petite largeur. Au bout de 0,15 s, la corde passe au-dessus.
    if (t < rate * 0.15) for (const i of bars) {
      const over = room[i] - right[i] - left[i];
      if (over <= 0) continue;
      const push = Math.min(0.4, over * (1 + bounce)) / 2;
      for (let k = -touch; k <= touch; k++) {
        const at = i + k;
        if (at < 0 || at >= n) continue;
        const part = push * (0.5 + 0.5 * Math.cos((Math.PI * k) / (touch + 1)));
        right[at] += part; left[at] += part;
      }
    }
    let y = 0;
    for (const [i, w] of taps) y += (right[i] + left[i]) * w;
    y /= weight;
    // Le micro entend la vitesse, pas la position.
    out[t] = first ? 0 : y - before;
    before = y; first = false;
    // Un pas de propagation.
    const bridge = right[n - 1];
    const nut = left[0];
    right.copyWithin(1, 0, n - 1);
    left.copyWithin(0, 1, n);
    right[0] = -nut * (kind === 'toc' ? 0.6 : 1);
    // Extrémité : filtre passe-bas à un pôle, puis retard d'une fraction d'échantillon.
    low = (1 - pole) * bridge + pole * low;
    const near = whole ? late1 : low;
    const moved = near + ((whole ? late2 : late1) - near) * frac;
    late2 = late1;
    late1 = low;
    left[n - 1] = -moved * loss;
  }
  // Le pouce ou la corde qui claque ajoute un bref souffle.
  const burst = Math.round(rate * 0.006);
  for (const x of out) peak = Math.max(peak, Math.abs(x));
  for (let t = 0; t < burst; t++) out[t] += noise() * peak * (kind === 'toc' ? 0.35 : 0.12) * (1 - t / burst);
  peak = 0;
  for (const x of out) peak = Math.max(peak, Math.abs(x));
  const fade = Math.round(rate * 0.03);
  for (let t = 0; t < total; t++) out[t] = (out[t] / peak) * 0.92 * Math.min(1, (total - t) / fade);
  return out;
}
