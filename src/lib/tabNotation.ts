import * as alphaTab from '@coderline/alphatab';

/**
 * Ce qu'alphaTab dessine mal sous une tablature. Le dessin se fait dans un worker : on ne peut que marquer une forme
 * d'une couleur convenue, et la feuille de style (voir `.demi-trait` dans index.css) la transforme.
 */
const { BeatStyle, BeatSubElement, Color, Duration, GraceType } = alphaTab.model;
type Beat = alphaTab.model.Beat;

/** Blanches : le même trait qu'une noire ; la feuille de style le rend creux. */
const HALF_STEM = new Color(127, 127, 129, 255);

/** Rang de la dernière composante de couleur → hauteur du point, choisie dans index.css. */
export const DOT_LEVEL = { trait: 0x90, une: 0x91, deux: 0x92, uneBas: 0x93, deuxBas: 0x94, trois: 0x95 } as const;
/** 126 : un chiffre au-dessus du trait ; 127 : deux chiffres, le point part de plus loin. */
const dotColor = (wide: boolean, level: number) => new Color(wide ? 127 : 126, 127, level, 255);

const beamsOf = (beat: Beat) => (beat.duration >= Duration.ThirtySecond ? 3 : beat.duration >= Duration.Sixteenth ? 2 : beat.duration >= Duration.Eighth ? 1 : 0);

/** Les notes reliées à celle-ci : c'est la plus rapide qui décide de la longueur des traits. */
function groupOf(beats: Beat[], at: number): Beat[] {
  const joined = (a?: Beat, b?: Beat) => {
    if (!a || !b || beamsOf(a) === 0 || beamsOf(b) === 0) return false;
    if (a.beamingMode === alphaTab.model.BeatBeamingMode.ForceMergeWithNext) return true;
    if (a.beamingMode === alphaTab.model.BeatBeamingMode.ForceSplitToNext) return false;
    return Math.floor(a.displayStart / 960) === Math.floor(b.displayStart / 960);
  };
  let from = at;
  let to = at;
  while (joined(beats[from - 1], beats[from])) from--;
  while (joined(beats[to], beats[to + 1])) to++;
  return beats.slice(from, to + 1).filter((b) => !b.isRest);
}

export function dotLevel(beats: Beat[], at: number): number {
  const beams = beamsOf(beats[at]);
  if (beams === 0) return DOT_LEVEL.trait;
  // Dès une triple croche dans le groupe, alphaTab descend les barres d'un cran.
  const low = groupOf(beats, at).some((b) => beamsOf(b) >= 3);
  if (beams === 1) return low ? DOT_LEVEL.uneBas : DOT_LEVEL.une;
  if (beams === 2) return low ? DOT_LEVEL.deuxBas : DOT_LEVEL.deux;
  return DOT_LEVEL.trois;
}

export const STACCATO = '•';
const LONG_TEXT = 32;

/** Marque blanches et points, et montre les notes piquées au-dessus de la tablature quand la portée est cachée. */
export function markTabNotation(score: alphaTab.model.Score, tabOnly: boolean): void {
  for (const track of score.tracks) for (const staff of track.staves) {
    if (staff.isPercussion) continue;
    for (const bar of staff.bars) for (const voice of bar.voices) voice.beats.forEach((beat, i) => {
      if (beat.text === STACCATO) beat.text = null;
      // Un commentaire de l'auteur (« The original song used… ») élargit sa mesure et écrase les suivantes.
      if (beat.text && beat.text.length > LONG_TEXT) beat.text = null;
      if (beat.isRest) return;
      if (tabOnly && staff.showTablature && !beat.text && beat.notes.length > 0 && beat.notes.every((n) => n.isStaccato)) beat.text = STACCATO;
      if (beat.duration === Duration.Half) {
        beat.style ??= new BeatStyle();
        beat.style.colors.set(BeatSubElement.GuitarTabStem, HALF_STEM);
      }
      // Un balayé partage la couleur du point : on ne le déplace pas.
      if (beat.dots > 0 && beat.graceType === GraceType.None && beat.brushType === alphaTab.model.BrushType.None) {
        beat.style ??= new BeatStyle();
        const wide = beat.notes.some((n) => n.fret > 9 || n.isGhost);
        beat.style.colors.set(BeatSubElement.GuitarTabEffects, dotColor(wide, dotLevel(voice.beats, i)));
      }
    });
  }
}

/**
 * Un silence qui remplit la mesure est dessiné au milieu, et alphaTab y fait démarrer le curseur : la mesure semble durer
 * deux temps. Le curseur part du début de la mesure, comme pour une note.
 */
export function startFullRestsAtBarStart(lookup: alphaTab.rendering.BoundsLookup | null | undefined): number {
  let moved = 0;
  for (const system of lookup?.staffSystems ?? []) for (const master of system.bars) for (const bar of master.bars) for (const bounds of bar.beats) {
    const { beat } = bounds;
    if (!beat.isRest || beat.voice.beats.length !== 1 || bounds.onNotesX <= bounds.realBounds.x) continue;
    bounds.onNotesX = bounds.realBounds.x;
    moved++;
  }
  return moved;
}

/** Lettres et espaces de paroles qui tiennent sous une ligne de téléphone. */
const MAX_LETTERS = 40;
const mostBeats = (bar: alphaTab.model.Bar) => Math.max(0, ...bar.voices.filter((v) => !v.isEmpty).map((v) => v.beats.length));

/**
 * Sur téléphone, les mesures vont deux par deux ; une mesure de plus de `max` notes prend toute la ligne, sinon ses
 * chiffres se touchent. Deux mesures dont les paroles (`words` : lettres par mesure) ne tiennent pas ensemble se séparent aussi. Rend la dernière ligne de la piste montrée, pleine ou non, ou null si aucune mesure n'est chargée.
 */
export function roomyRows(score: alphaTab.model.Score, max: number, shown = 0, words: number[] = []): { full: boolean } | null {
  const wordy = (i: number) => (words[i] ?? 0) + (words[i + 1] ?? 0) > MAX_LETTERS;
  const rowsOf = (counts: number[]) => {
    const rows: number[] = [];
    for (let i = 0; i < counts.length; i += rows[rows.length - 1]) rows.push(counts[i] > max || (counts[i + 1] ?? 0) > max || wordy(i) ? 1 : 2);
    return rows;
  };
  const all = score.masterBars.map(() => 0);
  const byTrack = score.tracks.map((track) => {
    const counts = score.masterBars.map((_, i) => Math.max(0, ...track.staves.map((staff) => mostBeats(staff.bars[i]))));
    counts.forEach((n, i) => { all[i] = Math.max(all[i], n); });
    // Deux mesures sur une ligne se partagent la place selon leur nombre de notes.
    track.staves.forEach((staff) => staff.bars.forEach((bar, i) => { bar.displayScale = Math.max(4, counts[i]); }));
    track.systemsLayout = rowsOf(counts);
    return counts;
  });
  if (!all.some((n, i) => n > max || wordy(i))) return null;
  score.systemsLayout = rowsOf(all);
  score.masterBars.forEach((bar, i) => { bar.displayScale = Math.max(4, all[i]); });
  const counts = byTrack[shown] ?? all;
  const used = rowsOf(counts).reduce((sum, n) => sum + n, 0);
  return { full: used === counts.length && (rowsOf(counts).at(-1) === 2 || counts[counts.length - 1] > max || (words[counts.length - 1] ?? 0) > MAX_LETTERS) };
}
