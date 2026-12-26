import { playBassReferenceMidi, playSlapToc, playToc, type Timbre, type ToneMove } from './bassTonePlayer';
import { DEFAULT_METRONOME_CONFIG, playMetronomeClick } from './customMetronome';

/** `clic` : le métronome, et non une note. */
export interface TimedSound { midis: number[]; at: number; seconds: number; clic?: boolean; /** Volume : 1 par défaut. */ force?: number; /** Les notes rejointes sans rejouer ; `seconds` couvre alors toute la phrase. */ suite?: ToneMove[]; timbre?: Timbre; /** Note étouffée : un choc, sans hauteur. */ toc?: boolean }

/** Un « toc », plus doux qu'une vraie note. */
export const toc = (at: number): TimedSound => ({ midis: [], at, seconds: 0.09, toc: true });

/**
 * Joue une suite de sons et rend la fonction qui l'arrête.
 * Le minuteur du navigateur tremble : il réveille chaque son un peu en avance, et l'horloge audio le place juste.
 */
export function playSounds(sounds: TimedSound[], onSound?: (index: number) => void): () => void {
  const start = performance.now() + 120;
  const timers = sounds.map((s, i) => window.setTimeout(() => {
    const wait = Math.max(0, (start + s.at * 1000 - performance.now()) / 1000);
    if (s.clic) playMetronomeClick(DEFAULT_METRONOME_CONFIG, 'beat', wait);
    if (s.toc && s.timbre) playSlapToc(0.45 * (s.force ?? 1), wait);
    else if (s.toc) playToc(0.3 * (s.force ?? 1), wait);
    for (const midi of s.midis) playBassReferenceMidi(midi, s.seconds, Math.min(1, (0.6 * (s.force ?? 1)) / Math.max(1, s.midis.length * 0.7)), wait, s.suite, s.timbre);
    if (onSound) window.setTimeout(() => onSound(i), wait * 1000);
  }, s.at * 1000));
  return () => timers.forEach((t) => window.clearTimeout(t));
}
