/**
 * Garder la tablature calée sur la vidéo quand on entend les deux.
 *
 * Changer la vitesse ou la position d'alphaTab vide le son déjà préparé : chaque correction s'entend comme une coupure.
 * On corrige donc rarement, d'un seul coup, et seulement quand le décalage commence à s'entendre.
 */
const AUDIBLE_SEC = 0.09;
const LOST_SEC = 1.15;
const MIN_GAP_MS = 3000;
const RETRY_GAP_MS = 650;

export interface DriftState {
  /** Décalage lissé, en secondes : positif, la tablature est en retard sur la vidéo. */
  smoothedErr: number;
  sinceLastMs: number;
  /** Vitesse en cours, et vitesse qui suivra la vidéo pendant les prochaines secondes. */
  speed: number;
  wantedSpeed: number;
}

export function shouldRealign({ smoothedErr, sinceLastMs, speed, wantedSpeed }: DriftState): boolean {
  const err = Math.abs(smoothedErr);
  // L'élève a changé la vitesse, ou la position : on suit tout de suite.
  if (err > LOST_SEC || Math.abs(speed - wantedSpeed) > 0.08) return sinceLastMs > RETRY_GAP_MS;
  return err > AUDIBLE_SEC && sinceLastMs > MIN_GAP_MS;
}

/** YouTube donne une position en escalier : on lisse avant de juger. */
export const smoothDrift = (previous: number, err: number) => previous * 0.85 + err * 0.15;

export type SoundSource = 'video' | 'both' | 'tab';
const KEY = 'basscours_son_morceau_v1';

/** Ce que l'élève veut entendre quand une chanson a une vidéo. Son dernier choix est gardé. */
export function readSoundSource(): SoundSource {
  try {
    const saved = window.localStorage.getItem(KEY);
    return saved === 'both' || saved === 'tab' ? saved : 'video';
  } catch {
    return 'video';
  }
}

export function saveSoundSource(source: SoundSource): void {
  try {
    window.localStorage.setItem(KEY, source);
  } catch {
    // Stockage bloqué : le choix vaut pour cette visite.
  }
}
