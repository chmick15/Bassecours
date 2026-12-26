/**
 * Les airs que Gallu connaît : un clic, une note. Tous sont traditionnels, ou d'un auteur mort depuis plus de cent ans.
 * Les hauteurs sont en MIDI, dans le registre aigu de la basse pour qu'un petit haut-parleur les fasse entendre.
 */
export interface GalluTune { titre: string; notes: number[] }

export const GALLU_TUNES: GalluTune[] = [
  { titre: 'Hymne à la joie', notes: [52, 52, 53, 55, 55, 53, 52, 50, 48, 48, 50, 52, 52, 50, 50, 52, 52, 53, 55, 55, 53, 52, 50, 48, 48, 50, 52, 50, 48, 48] },
  { titre: 'Frère Jacques', notes: [48, 50, 52, 48, 48, 50, 52, 48, 52, 53, 55, 52, 53, 55, 55, 57, 55, 53, 52, 48, 55, 57, 55, 53, 52, 48, 48, 43, 48, 48, 43, 48] },
  { titre: 'Au clair de la lune', notes: [48, 48, 48, 50, 52, 50, 48, 52, 50, 50, 48] },
  { titre: 'Ah ! vous dirai-je, maman', notes: [48, 48, 55, 55, 57, 57, 55, 53, 53, 52, 52, 50, 50, 48] },
  { titre: 'La Lettre à Élise', notes: [52, 51, 52, 51, 52, 47, 50, 48, 45, 36, 40, 45, 47, 40, 44, 47, 48] },
  { titre: 'Dans l’antre du roi de la montagne', notes: [35, 37, 38, 40, 42, 38, 42, 41, 37, 41, 40, 36, 40, 35, 37, 38, 40, 42, 38, 42, 47, 45, 42, 38, 42, 45] },
  { titre: 'La Cinquième de Beethoven', notes: [43, 43, 43, 39, 41, 41, 41, 38] },
  { titre: 'When the Saints', notes: [48, 52, 53, 55, 48, 52, 53, 55, 48, 52, 53, 55, 52, 48, 52, 50, 52, 52, 50, 48, 48, 52, 55, 55, 53, 52, 53, 55, 52, 48, 50, 48] },
  { titre: 'Jingle Bells (Vive le vent)', notes: [52, 52, 52, 52, 52, 52, 52, 55, 48, 50, 52, 53, 53, 53, 53, 53, 52, 52, 52, 52, 50, 50, 52, 50, 55] },
  { titre: 'La Cucaracha', notes: [43, 43, 43, 48, 52, 43, 43, 43, 48, 52, 48, 48, 47, 47, 45, 45, 43] },
];

/** Au-delà de cette pause, le clic suivant commence un autre air. */
export const PAUSE_MS = 2500;

export interface GalluNote { midi: number; titre: string; /** Rang dans l'air, à partir de 1. */ rang: number; fin: boolean }

/** Un clic donne la note suivante. Tous les airs passent avant qu'un seul revienne, et jamais deux fois de suite le même. */
export function createJukebox(random: () => number = Math.random) {
  let bag: GalluTune[] = [];
  let tune: GalluTune | null = null;
  let rang = 0;
  let last = -Infinity;
  return (now: number): GalluNote => {
    if (!tune || rang >= tune.notes.length || now - last > PAUSE_MS) {
      const before = tune;
      if (bag.length === 0) {
        bag = [...GALLU_TUNES];
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        if (bag[bag.length - 1] === before) bag.reverse();
      }
      tune = bag.pop()!;
      rang = 0;
    }
    last = now;
    rang++;
    return { midi: tune.notes[rang - 1], titre: tune.titre, rang, fin: rang === tune.notes.length };
  };
}

/** La corde (0 = Mi, 3 = Sol) et la case où Gallu joue la note : le plus près possible de la tête du manche. */
export function galluPlace(midi: number): { string: number; fret: number } {
  const open = [28, 33, 38, 43];
  const string = open.findIndex((o) => midi >= o && midi - o <= 5);
  return string >= 0 ? { string, fret: midi - open[string] } : { string: 3, fret: midi - 43 };
}
