import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { CourseDataset } from '../src/features/pedagogy/courseModel';
import { adviceOf, advisedWeeks, lessonPicks, placesText } from '../src/features/pedagogy/songPlaces';
import type { CourseProgressState } from '../src/features/pedagogy/courseProgressStore';
import { seenAfter, songFit, songFits } from '../src/features/pedagogy/songFit';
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

test('une chanson conseillée retrouve ses semaines', () => {
  const mine = song('Seven Nation Army (With Bass)', 'The White Stripes');
  assert.deepEqual(advisedWeeks(dataset, mine), [5, 21]);
  const [first, second] = placesText(dataset, mine, songFit(dataset, mine, seenAfter(dataset, 2)));
  assert.match(first, /en semaines 5 et 21/);
  assert.match(second, /toutes ses notions/);
});

test('sans fichier Songsterr : on peut jouer, et c’est dit', () => {
  const mine = song('Essai', 'Test', false);
  assert.equal(songFit(dataset, mine, seenAfter(dataset, 3)), null);
  assert.match(placesText(dataset, mine, null)[0], /il faut le fichier Songsterr/);
});

test('le bilan s’arrête quand on ferme, et laisse la main entre deux chansons', async () => {
  const stop = new AbortController();
  let ticks = 0;
  const clock = setInterval(() => { ticks++; }, 0);
  const seen = seenAfter(dataset, 2);
  const work = songFits(dataset, [song('Arrêt', 'Test')], seen, stop.signal);
  stop.abort();
  assert.equal((await work).size, 0);
  assert.equal((await songFits(dataset, Array.from({ length: 5 }, (_, i) => song(`Essai ${i}`, 'Test')), seen)).size, 5);
  clearInterval(clock);
  assert.ok(ticks > 0);
});

test('chaque leçon propose deux autres morceaux, jouables et différents', async () => {
  const empty = { sessions: {} } as unknown as CourseProgressState;
  let before = '';
  for (const w of dataset.weeks) for (const s of w.seances) {
    const picks = lessonPicks(dataset, empty, s.id, [], new Map());
    assert.equal(picks.length, 2, s.id);
    assert.notEqual(picks[0].key, picks[1].key);
    for (const p of picks) {
      if (p.kind === 'old') assert.ok(p.week.semaine < w.semaine, s.id);
      if (p.kind === 'tune') assert.ok(p.tune.depuis <= s.id, s.id);
    }
    const now = picks.map((p) => p.key).join();
    // En semaine 1, il n'y a que trois airs. Ensuite, rien ne revient deux jours de suite dans la même semaine.
    if (w.semaine > 1 && !s.id.endsWith('J1')) assert.ok(!picks.some((p) => before.split(',').includes(p.key)), `${s.id} : déjà proposé la veille`);
    before = now;
  }
  // Une chanson prête passe en premier ; une chanson trop dure n'est pas proposée.
  const mine = [song('Prête', 'Test'), song('Illisible', 'Test', false)];
  const fits = await songFits(dataset, mine, seenAfter(dataset, 2));
  const picks = lessonPicks(dataset, empty, 'S03-J1', mine, fits);
  assert.equal(picks[1].kind, 'tune');
  const week = [1, 2, 3, 4, 5, 6].map((j) => lessonPicks(dataset, empty, `S03-J${j}`, mine, fits));
  assert.equal(week.filter((p) => p.some((x) => x.title === 'Prête')).length, 3, 'un jour sur deux');
  assert.ok(week.flat().every((x) => x.title !== 'Illisible'));
});

test('Gallu annonce la chanson de la semaine le jour 1 ou juste après l’import', () => {
  const base = { progress: { days: {}, sessions: {} } as never, step: 0, beginner: false, daysThisWeek: 0, nowMs: 10 * 86_400_000 };
  const old = { title: 'Zombie', createdAt: 0 };
  assert.match(galluGreeting({ ...base, day: 'J1', weekSong: old }), /Zombie/);
  assert.doesNotMatch(galluGreeting({ ...base, day: 'J3', weekSong: old }), /Zombie/);
  assert.match(galluGreeting({ ...base, day: 'J3', weekSong: { ...old, createdAt: base.nowMs - 1000 } }), /Zombie/);
});
