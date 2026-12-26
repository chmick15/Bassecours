import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { CourseDataset } from '../src/features/pedagogy/courseModel';
import { adviceOf, advisedWeeks, placesText, songPlaces } from '../src/features/pedagogy/songPlaces';
import { galluGreeting } from '../src/features/gallu/galluLines';
import type { LibrarySong } from '../src/lib/libraryStore';

const dataset = JSON.parse(readFileSync(new URL('../public/data/parcours-basse-v1.json', import.meta.url), 'utf8')) as CourseDataset;
/** Ligne inventée : seulement des noires, sur les quatre temps. */
const song = (title: string, artist: string, readable = true) => ({
  id: title, title, artist, payload: '', createdAt: 0,
  songsterrJsonPayload: readable ? JSON.stringify({
    format: 'local-music-player.songsterr-import', song: { title, artist, tempoBpm: 80, timeSignature: [4, 4] },
    tracks: [{ name: 'Bass', instrument: 'Electric Bass (finger)', instrumentId: 33, tuning: [43, 38, 33, 28], measures: Array.from({ length: 8 }, () => ({ voices: [{ beats: [0, 3, 0, 5].map((fret) => ({ duration: [1, 4], notes: [{ string: 3, fret }] })) }] })) }],
  }) : undefined,
}) as unknown as LibrarySong;

test('chaque semaine conseille la même chanson ses six jours', () => {
  for (const w of dataset.weeks) for (const s of w.seances) assert.equal(s.guidee?.chanson.titre, adviceOf(w)?.titre, s.id);
});

test('une chanson conseillée trouve ses semaines, et 4 mesures', async () => {
  const mine = song('Seven Nation Army (With Bass)', 'The White Stripes');
  assert.deepEqual(advisedWeeks(dataset, mine), [5, 21]);
  const places = (await songPlaces(dataset, mine, 1))!;
  assert.ok(places.readable && places.passage && places.passage.week >= 2);
  assert.equal(places.passage.found.endBar - places.passage.found.startBar, 3);
  assert.ok(places.passage.found.exact);
  const [first] = placesText(places, 1);
  assert.match(first, /des semaines 5 et 21\./);
});

test('sans fichier Songsterr : on peut jouer, et c’est dit', async () => {
  const places = (await songPlaces(dataset, song('Men in Black', 'Will Smith', false), 3))!;
  assert.deepEqual([places.readable, places.passage, places.slap], [false, null, null]);
  assert.equal(placesText(places, 3).length, 1);
});

test('le calcul s’arrête quand on ferme, et laisse la main entre deux semaines', async () => {
  const stop = new AbortController();
  let ticks = 0;
  const clock = setInterval(() => { ticks++; }, 0);
  const work = songPlaces(dataset, song('Essai', 'Test'), 1, stop.signal);
  stop.abort();
  assert.equal(await work, null);
  await Promise.all(Array.from({ length: 5 }, (_, i) => songPlaces(dataset, song(`Essai ${i}`, 'Test'), 1)));
  clearInterval(clock);
  assert.ok(ticks > 0);
});

test('Gallu annonce la chanson de la semaine le jour 1 ou juste après l’import', () => {
  const base = { progress: { days: {}, sessions: {} } as never, step: 0, beginner: false, daysThisWeek: 0, nowMs: 10 * 86_400_000 };
  const old = { title: 'Zombie', createdAt: 0 };
  assert.match(galluGreeting({ ...base, day: 'J1', weekSong: old }), /Zombie/);
  assert.doesNotMatch(galluGreeting({ ...base, day: 'J3', weekSong: old }), /Zombie/);
  assert.match(galluGreeting({ ...base, day: 'J3', weekSong: { ...old, createdAt: base.nowMs - 1000 } }), /Zombie/);
});
