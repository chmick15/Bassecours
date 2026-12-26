/**
 * Ce que Gallu entend. Le lecteur écrit ici à chaque position ; l'avatar lit à chaque image.
 * Un simple objet partagé : passer par l'état de React redessinerait toute l'application 60 fois par seconde.
 */
export type GalluEvent = 'bravo' | 'courage' | 'coucou' | 'pirouette' | 'rock' | 'joue' | 'final';

export const galluBus = {
  playing: false,
  bpm: 80,
  /** Position musicale en temps (noires), relevée à l'instant `beatAt`. */
  beat: 0,
  beatAt: 0,
  /** Dernière note de basse : la main droite pince, la gauche va vers la case. */
  pluckAt: -1e9,
  /** Corde jouée : 0 = Mi grave, 3 = Sol. */
  string: 0,
  fret: 0,
  /** Dernier clic du décompte. */
  countAt: -1e9,
  /** Notes jouées d'affilée en cliquant sur lui : plus il y en a, plus il s'anime. */
  combo: 0,
  event: null as GalluEvent | null,
  eventAt: -1e9,
};

export function galluReact(event: GalluEvent): void {
  galluBus.event = event;
  galluBus.eventAt = performance.now();
}
