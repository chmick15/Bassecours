import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as alphaTab from '@coderline/alphatab';
import type { CourseDataset } from '../src/features/pedagogy/courseModel';
import { createEmptyCourseProgress, setExerciseOutcome } from '../src/features/pedagogy/courseProgressStore';
import { expressFor } from '../src/features/pedagogy/express';
import { fragileItems } from '../src/features/pedagogy/replay';
import { seenAfter, seenIn, songFit, songFits } from '../src/features/pedagogy/songFit';
import { fitText, lessonPicks } from '../src/features/pedagogy/songPlaces';
import type { LibrarySong } from '../src/lib/libraryStore';

const dataset = JSON.parse(readFileSync(new URL('../public/data/parcours-basse-v1.json', import.meta.url), 'utf8')) as CourseDataset;
type B = [string: number, fret: number] | null;
/** Ligne inventée : trois notes puis un silence, un silence puis trois notes. */
let count = 0;
const song = (bars: B[][], bpm = 140): LibrarySong => ({
  id: `essai-${++count}`, title: 'Essai', artist: 'Test', payload: '', createdAt: 0,
  songsterrJsonPayload: JSON.stringify({
    format: 'local-music-player.songsterr-import', song: { title: 'Essai', artist: 'Test', tempoBpm: bpm, timeSignature: [4, 4] },
    tracks: [{ name: 'Bass', instrument: 'Electric Bass (finger)', instrumentId: 33, tuning: [43, 38, 33, 28], measures: bars.map((beats) => ({ voices: [{ beats: beats.map((b) => ({ duration: [1, 4], rest: !b, notes: b ? [{ string: b[0], fret: b[1] }] : [{ rest: true }] })) }] })) }],
  }),
}) as unknown as LibrarySong;
const call: B[] = [[3, 5], [3, 5], [3, 5], null];
const answer: B[] = [null, [2, 7], [2, 4], [2, 7]];
const mine = song([call, answer, call, answer, call, answer]);

test('l’express vient des vraies notes, avec un doigt par case', () => {
  const x = expressFor(dataset, mine, seenAfter(dataset, 3))!;
  assert.deepEqual([x.low, x.pair, x.passage], [4, { startBar: 1, endBar: 2 }, { startBar: 1, endBar: 6 }]);
  assert.deepEqual(x.chant, ['La La La chut', 'chut Mi Do# Mi']);
  assert.deepEqual(x.suite.mesures.map((m) => m.map((n) => n.mot)), [['2', '2', '2', null], [null, '4', '1', '4']]);
  for (const g of x.gestes) assert.ok(g.titre.length <= 45 && g.texte.length <= 230);
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(x.exercice.alphaTex, new alphaTab.Settings());
  const played = importer.readScore().tracks[0].staves[0].bars.flatMap((b) => b.voices[0].beats.map((y) => y.notes[0].realValue));
  assert.deepEqual(played, [33, 33, 33, 40, 37, 40, 33, 33, 33, 40, 37, 40]);
});

test('l’express montre toutes les notes de son passage, et ne coupe pas une phrase', () => {
  const extra: B[] = [[3, 4], [3, 5], [2, 4], [2, 5]];
  const x = expressFor(dataset, song([call, answer, call, answer, extra, call, answer]), seenAfter(dataset, 3))!;
  assert.deepEqual(x.passage, { startBar: 1, endBar: 4 }, 'sept mesures : une phrase de quatre');
  const all = expressFor(dataset, song([call, answer, extra, answer, call, answer]), seenAfter(dataset, 3))!;
  assert.deepEqual(all.passage, { startBar: 1, endBar: 6 });
  assert.ok(all.gestes.some((g) => /corde de Ré, case 5|corde de Mi, case 4|corde de La, case 5/.test(g.titre)), 'une note de la mesure 3');
});

test('réussi avant la main gauche : la date annoncée ne recule pas', () => {
  const seen = seenAfter(dataset, 1);
  assert.equal(songFit(dataset, mine, seen)!.expressAt, 2);
  assert.equal(songFit(dataset, mine, { ...seen, hands: [4] })!.opensAt, 2);
});

test('avant : une petite chose ; après l’express : le passage est ouvert, et le reste', () => {
  const seen = seenAfter(dataset, 2);
  const before = songFit(dataset, mine, seen)!;
  assert.deepEqual([before.group, before.missing?.main, before.missing?.mesures], ['proche', 4, 6]);
  const after = songFit(dataset, mine, { ...seen, hands: [4] })!;
  assert.deepEqual([after.group, after.run], ['prete', { startBar: 1, endBar: 6 }]);
  // On peut le refaire.
  assert.ok(expressFor(dataset, mine, { ...seen, hands: [4] }));
});

test('dès la semaine 1, la fiche annonce l’express, sans prétendre que la chanson est prête', () => {
  const now = songFit(dataset, mine, seenAfter(dataset, 1))!;
  assert.deepEqual([now.group, now.expressAt], ['tard', 2]);
  assert.match(fitText(now), /dès la semaine 2/);
  assert.ok(expressFor(dataset, mine, seenAfter(dataset, 1)));
  assert.equal(songFit(dataset, mine, { ...seenAfter(dataset, 1), hands: [4] })!.group, 'tard');
});

test('pas d’express quand la main doit voyager, ou quand il manque aussi un rythme', () => {
  const far: B[] = [[3, 2], [2, 4], [2, 9], null];
  assert.equal(expressFor(dataset, song(Array(6).fill(far)), seenAfter(dataset, 3)), null);
  assert.equal(expressFor(dataset, song(Array(6).fill(call)), seenAfter(dataset, 3)), null);
});

test('un express réussi reste acquis, ne coche aucune semaine et n’encombre pas les révisions', async () => {
  const at = Date.parse('2026-01-10T18:00:00Z');
  const key = expressFor(dataset, mine, seenAfter(dataset, 3))!.key;
  let p = setExerciseOutcome(createEmptyCourseProgress(), 'LIBRE', key, 'a_retravailler', 'Express', 60, at);
  assert.deepEqual(seenIn(dataset, p).hands, []);
  p = setExerciseOutcome(p, 'LIBRE', key, 'reussi', 'Express', 80, at);
  assert.deepEqual(seenIn(dataset, p).hands, [4]);
  assert.equal(seenIn(dataset, p).notions.size, 0);
  assert.deepEqual(fragileItems(dataset, p).all, []);
  // Le lendemain, le passage revient en premier à la fin de la leçon ; une fois rejoué, il reprend son tour.
  const fits = await songFits(dataset, [mine], { ...seenAfter(dataset, 3), hands: [4] });
  const detail = (song: LibrarySong, now: number) => lessonPicks(dataset, p, 'S03-J2', [song], fits, now).map((x) => x.detail).join();
  assert.doesNotMatch(detail(mine, at + 3_600_000), /retenir/);
  assert.match(detail(mine, at + 86_400_000), /retenir/);
  assert.doesNotMatch(detail({ ...mine, lastPlayedAt: at + 80_000_000 }, at + 86_400_000), /retenir/);
});
