import type { LibrarySong } from '../../lib/libraryStore';
import { findPassage, type SongPassage } from '../../lib/songCoach';
import { sameSong } from '../../lib/songMatch';
import type { CourseDataset, CourseWeek } from './courseModel';
import { SLAP_SONGS, type SlapSong } from './slapSongs';

/** La chanson que les six séances de la semaine conseillent. */
export const adviceOf = (week: CourseWeek) => week.seances[0]?.guidee?.chanson;

/** Les semaines du programme qui conseillent cette chanson. */
export const advisedWeeks = (dataset: CourseDataset, song: { title: string; artist: string }): number[] =>
  dataset.weeks.filter((w) => { const a = adviceOf(w); return a && sameSong(song, { title: a.titre, artist: a.artiste }); }).map((w) => w.semaine);

export interface SongPlaces {
  advised: number[];
  /** Les 4 mesures pour la première semaine, à partir d'aujourd'hui, dont la notion est dans la chanson. */
  passage: { week: number; found: SongPassage } | null;
  slap: SlapSong | null;
  /** Faux : pas de basse lisible, la chanson se joue sans donner d'exercices. */
  readable: boolean;
}

/** Laisse l'écran se dessiner et les clics passer entre deux morceaux de calcul. */
const breathe = () => new Promise<void>((done) => { setTimeout(done, 0); });

/** Où cette chanson sert dans le cours. Le calcul avance une semaine à la fois ; `signal` l'arrête. */
export async function songPlaces(dataset: CourseDataset, song: LibrarySong, week: number, signal?: AbortSignal): Promise<SongPlaces | null> {
  const places: SongPlaces = { advised: advisedWeeks(dataset, song), passage: null, slap: SLAP_SONGS.find((s) => s.mot.test(song.title)) ?? null, readable: false };
  // L'atelier « Travailler une de tes chansons » s'ouvre en semaine 2.
  for (let w = Math.max(2, week); w <= dataset.weeks.length; w++) {
    await breathe();
    if (signal?.aborted) return null;
    const found = findPassage(song, w);
    if (!found) break;
    places.readable = true;
    if (found.exact) { places.passage = { week: w, found }; break; }
  }
  if (!places.readable) places.slap = null;
  return places;
}

const list = (weeks: number[]) => (weeks.length === 1 ? `de la semaine ${weeks[0]}` : `des semaines ${weeks.slice(0, -1).join(', ')} et ${weeks.at(-1)}`);

/** Une phrase par endroit, du plus important au moins important. */
export function placesText({ advised, passage, slap, readable }: SongPlaces, week: number): string[] {
  return [
    advised.length > 0 && `C’est la chanson conseillée ${list(advised)}. La séance te propose de la jouer${readable ? ', ou d’en travailler 4 mesures' : ''}, à l’étape « Morceau ».`,
    // Une chanson conseillée a déjà sa place : inutile d'annoncer une semaine plus lointaine.
    passage && (passage.week === week || advised.length === 0) && `${passage.week === week ? 'Dès cette semaine' : `En semaine ${passage.week}`}, la séance peut t’en faire travailler 4 mesures : ${passage.found.startBar} à ${passage.found.endBar}.`,
    slap && 'Dans le parcours Slap, son riff devient un entraînement.',
    !readable && 'Tu peux la jouer, mais ce fichier ne permet pas d’en tirer des exercices. Il faut le fichier Songsterr, avec la basse.',
  ].filter((x): x is string => Boolean(x)).map((x) => x.replace(/« | »| :/g, (m) => m.replace(' ', '\u00a0')));
}
