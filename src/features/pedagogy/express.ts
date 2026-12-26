/**
 * L'express : une seule petite chose à apprendre pour ouvrir un passage d'une chanson importée.
 * Pour l'instant, une nouvelle place de la main. Tout vient des vraies notes de la chanson.
 */
import type { LibrarySong } from '../../lib/libraryStore';
import { pitchName } from '../../lib/songCoach';
import type { CourseDataset, PathStep } from './courseModel';
import { handKey, handOf, lacks, longestRun, playable, seenAfter, SIZE, songOf, windowsOf, type FitEvent, type Seen } from './songFit';

export interface Express {
  /** Clé de progression, dans les parcours libres. */
  key: string;
  low: number;
  songId: string;
  /** « ta main sur les cases 4 à 7 » */
  but: string;
  /** Les deux mesures qui contiennent la nouveauté, puis tout ce qui s'ouvre. */
  pair: { startBar: number; endBar: number };
  passage: { startBar: number; endBar: number };
  /** Les deux mesures ont des silences à compter. */
  rests: boolean;
  section: string;
  /** « La La La, silence » : à dire en écoutant. */
  chant: string[];
  gestes: NonNullable<PathStep['gestes']>;
  suite: NonNullable<PathStep['suite']>;
  exercice: { alphaTex: string; paliers: number[] };
  /** Vraie vitesse de la chanson. */
  bpm: number;
}

const STRINGS = ['Sol', 'Ré', 'La', 'Mi'];
const NAMES = ['Do', 'Do#', 'Ré', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'Sib', 'Si'];
const FINGERS = ['L’index', 'Le majeur', 'L’annulaire', 'L’auriculaire'];
const nameOf = (pitch: number) => NAMES[((pitch % 12) + 12) % 12];

/** null : cette chanson ne s'ouvre pas avec une simple place de main. */
export function expressFor(dataset: CourseDataset, song: LibrarySong, seen: Seen): Express | null {
  const data = songOf(song);
  if (!data || data.tuning.length !== 4) return null;
  // Avant la main gauche, on montre l'express tel qu'il sera juste après la semaine 2.
  const base = seen.notions.has('gauche') ? seen : seenAfter(dataset, 2, seen);
  const byHand = new Map<number, ReturnType<typeof windowsOf>>();
  for (const w of windowsOf(data)) {
    const low = handOf(w);
    const l = lacks(w, base, false);
    if (low === null || l.notions.length > 0 || l.cases.length === 0 || !playable(w, base.week)) continue;
    byHand.set(low, [...(byHand.get(low) ?? []), w]);
  }
  const best = [...byHand].map(([low, list]) => ({ low, run: longestRun(list)!, list })).sort((a, b) => (b.run.endBar - b.run.startBar) - (a.run.endBar - a.run.startBar))[0];
  if (!best) return null;
  const { low } = best;
  // Une phrase entière : un nombre pair de mesures, sinon les quatre premières. Couper au milieu d'une phrase sonne faux.
  const size = best.run.endBar - best.run.startBar + 1;
  const run = { startBar: best.run.startBar, endBar: best.run.startBar - 1 + (size % 2 === 0 ? size : Math.max(SIZE, size - (size % SIZE))) };
  const bars = data.bars.slice(run.startBar - 1, run.endBar);
  // Deux mesures suffisent pour apprendre : les premières où la case nouvelle est jouée.
  const at = Math.max(0, bars.findIndex((_, i) => i % 2 === 0 && bars.slice(i, i + 2).some((b) => b.attacks.some((a) => a.fret > 0 && !base.cases.has(a.fret)))));
  const two = bars.slice(at, at + 2);
  const start = run.startBar + at;
  const finger = (fret: number) => (fret > 0 ? fret - low + 1 : 0);

  // Toutes les notes du passage, pas seulement celles des deux premières mesures : aucune ne doit surprendre.
  const notes = [...new Map(bars.flatMap((b) => b.attacks).filter((a) => !a.dead).map((a) => [`${a.string}:${a.fret}`, { corde: a.string + 1, case: a.fret, doigt: finger(a.fret), pitch: a.pitch }])).values()];
  const drawn = notes.map(({ corde, case: c, doigt }) => ({ corde, case: c, doigt }));
  const draw = (montre: number[]) => ({ type: 'manche' as const, notes: drawn, montre });
  const rests = two.some((b) => b.events.some((e) => !e.note));
  const gestes: Express['gestes'] = [
    { titre: 'Pose ta main', texte: `L’index se place sur la case ${low}, puis un doigt par case, jusqu’à la case ${low + 3}. Ta main reste là du début à la fin.`, dessin: draw(notes.map((_, i) => i)) },
    ...notes.map((n, i) => n.doigt > 0
      ? { titre: `${nameOf(n.pitch)} : corde de ${STRINGS[n.corde - 1]}, case ${n.case}`, texte: `${FINGERS[n.doigt - 1]} appuie juste avant la frette. Écoute la note, puis joue-la trois fois.`, dessin: draw([i]) }
      : { titre: `${nameOf(n.pitch)} : corde de ${STRINGS[n.corde - 1]}, à vide`, texte: 'Aucun doigt n’appuie. Garde ta main en place, prête pour la suite.', dessin: draw([i]) }),
    { titre: 'Enchaîne', texte: `Les deux vraies mesures${rests ? ', avec leurs silences' : ''}. Suis le doigt à utiliser.`, dessin: { type: 'suite' } },
  ];
  const write = (e: FitEvent): Express['suite']['mesures'][number][number] => {
    const { note } = e;
    return note
      ? { mot: note.tied ? null : note.dead ? null : note.fret > 0 ? String(finger(note.fret)) : '0', nom: nameOf(note.pitch), duree: e.dur, valeur: e.valeur, point: e.point || undefined, tenue: note.tied || undefined, midi: note.dead ? null : note.pitch, corde: note.string + 1, case: note.fret }
      : { mot: null, duree: e.dur, valeur: e.valeur, point: e.point || undefined, silence: true, midi: null };
  };
  // Les notes seules, une par temps, jusqu'à remplir des mesures entières.
  const line = two.flatMap((b) => b.attacks).filter((a) => !a.dead);
  const beats = Array.from({ length: line.length * (4 / gcd(line.length, 4)) }, (_, i) => line[i % line.length]);
  const tex = Array.from({ length: beats.length / 4 }, (_, i) => beats.slice(i * 4, i * 4 + 4).map((a) => `${a.fret}.${a.string + 1}${a.fret > 0 ? `{lf ${finger(a.fret) + 1}}` : ''}.4`).join(' ')).join(' | ');
  return {
    key: handKey(low, song.id), low, songId: song.id,
    but: `ta main sur les cases ${low} à ${low + 3}`,
    pair: { startBar: start, endBar: start + 1 },
    passage: run, rests,
    section: bars[0].section, bpm: Math.round(two[0].bpm),
    chant: two.map((b) => b.events.map((e) => (e.note ? (e.note.tied ? '–' : nameOf(e.note.pitch)) : 'chut')).join(' ')),
    gestes,
    suite: { noire: 1, mesures: two.map((b) => b.events.map(write)) },
    exercice: {
      paliers: [50, 60, 72, 84],
      alphaTex: ['\\title "Les notes seules"', '\\tempo 50', '.', '\\track "Basse"', '\\staff {tabs score}', `\\tuning ${data.tuning.map(pitchName).join(' ')}`, '\\instrument 33', tex].join('\n'),
    },
  };
}

function gcd(a: number, b: number): number { return b ? gcd(b, a % b) : a; }
