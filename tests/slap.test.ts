import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as alphaTab from '@coderline/alphatab';
import type { CourseDataset } from '../src/features/pedagogy/courseModel';
import { practicePaths, stepsOf } from '../src/features/pedagogy/practicePaths';
import { SLAP_LEVELS, SLAP_SONGS } from '../src/features/pedagogy/slapSongs';
import type { LibrarySong } from '../src/lib/libraryStore';
import { applySongEffects } from '../src/lib/songEffects';
import { applySlapSounds, SLAP_POP, SLAP_THUMB, SLAP_TOC } from '../src/lib/slapSounds';
import { slapString } from '../src/lib/slapString';
import { riffWorkshop } from '../src/lib/riffWorkshop';
import { mainRiff } from '../src/lib/songCoach';
import { songsterrJsonToMusicXml, type SongsterrExportFile } from '../src/lib/songsterrJson';

const dataset = JSON.parse(readFileSync(new URL('../public/data/parcours-basse-v1.json', import.meta.url), 'utf8')) as CourseDataset;
const { AutomationType } = alphaTab.model;
/** Le son entendu pour chaque note attaquée. */
function programs(score: alphaTab.model.Score) {
  let now = score.tracks[0].playbackInfo.program;
  return score.tracks[0].staves[0].bars.flatMap((b) => b.voices[0].beats).flatMap((x) => {
    now = x.automations.find((a) => a.type === AutomationType.Instrument)?.value ?? now;
    return x.notes.length ? [now] : [];
  });
}

test('la corde slappée est juste, claque au début et s’éteint', () => {
  const rate = 44100;
  const power = (x: Float32Array, f: number, a: number, n: number) => { let re = 0; let im = 0; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); re += x[a + i] * w * Math.cos((2 * Math.PI * f * i) / rate); im += x[a + i] * w * Math.sin((2 * Math.PI * f * i) / rate); } return Math.hypot(re, im); };
  const loud = (x: Float32Array, a: number, b: number) => Math.sqrt(x.slice(a * rate, b * rate).reduce((s, v) => s + v * v, 0) / ((b - a) * rate));
  for (const kind of ['slap', 'pop'] as const) for (const midi of [28, 33, 36, 40, 46, 50]) {
    const x = slapString(midi, kind);
    assert.ok(x.every(Number.isFinite), `${kind} ${midi}`);
    const f = 440 * 2 ** ((midi - 69) / 12);
    const at = (cents: number) => [1, 2, 3].reduce((s, h) => s + power(x, f * h * 2 ** (cents / 1200), 8000, 20000) ** 2, 0);
    assert.ok(at(0) > at(-25) && at(0) > at(25), `${kind} ${midi} : faux`);
    assert.ok(loud(x, 0, 0.03) > 2 * loud(x, 0.1, 0.15) && loud(x, 0.1, 0.15) > 2 * loud(x, 1, 1.05), `${kind} ${midi} : l’attaque ne ressort pas`);
  }
  assert.ok(slapString(28, 'toc').length < rate * 0.2);
});

test('exercices : pouce, pop et toc ont chacun leur son', () => {
  const step = stepsOf(practicePaths(dataset).find((p) => p.id === 'slap')!).find((s) => s.id === 'l09')!;
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(step.exercices[1].alphaTex, new alphaTab.Settings());
  const score = importer.readScore();
  assert.ok(applySlapSounds(score) > 20);
  // Frappe, toc, pop, frappe, pop.
  assert.deepEqual(programs(score).slice(0, 5), [SLAP_THUMB, SLAP_TOC, SLAP_POP, SLAP_THUMB, SLAP_POP]);
  const bank = readFileSync(new URL('../public/soundfont/slapbass.sf2', import.meta.url));
  assert.equal(bank.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bank.readUInt32LE(4) + 8, bank.length);
});

const beat = (string: number, fret: number, extra = {}) => ({ duration: [1, 8], notes: [{ string, fret }], ...extra });
const thumb = (fret: number) => beat(3, fret, { slapping: true });
const pop = (fret: number) => beat(1, fret, { popping: true });
const riff = [[2, 4], [5, 7], [3, 5], [0, 2]].map(([low, high]) => ({ signature: [4, 4], voices: [{ beats: [thumb(low), pop(high), thumb(low), thumb(low), pop(high), thumb(low), thumb(low), pop(high)] }] }));
const other = { voices: [{ beats: Array.from({ length: 8 }, (_, i) => thumb(i)) }] };
const data = { format: 'local-music-player.songsterr-import', song: { title: 'Essai', artist: 'Essai', timeSignature: [4, 4], tempoBpm: 108 }, tracks: [{ name: 'Bass', instrument: 'Electric Bass (finger)', instrumentId: 33, tuning: [43, 38, 33, 28], measures: [other, other, ...riff, other, ...riff, ...riff] }] } as unknown as SongsterrExportFile;

test('chanson importée : ses S et ses P donnent le son slap, et le riff est retrouvé', () => {
  const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(songsterrJsonToMusicXml(data)), new alphaTab.Settings());
  applySongEffects(score, data);
  const line = score.tracks[0].staves[0].bars[2].voices[0].beats;
  assert.deepEqual(line.slice(0, 3).map((b) => [b.slap, b.pop]), [[true, false], [false, true], [true, false]]);
  applySlapSounds(score);
  assert.deepEqual(programs(score).slice(16, 19), [SLAP_THUMB, SLAP_POP, SLAP_THUMB]);
  assert.deepEqual(mainRiff({ id: 'x', title: 'Essai', songsterrJsonPayload: JSON.stringify(data) } as unknown as LibrarySong), { startBar: 3, endBar: 6, times: 3 });
});

test('morceaux de slap : du plus simple au plus difficile', () => {
  const levels = SLAP_SONGS.map((s) => s.niveau);
  assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
  assert.equal(SLAP_LEVELS.length, practicePaths(dataset).find((p) => p.id === 'slap')!.niveaux.length);
  assert.ok(SLAP_SONGS.every((s) => s.mot.test(s.titre)));
  assert.equal(SLAP_SONGS.filter((s) => s.but).length, 1);
});

test('atelier : le vrai riff devient des exercices de notes, de rythme, de gestes et de vitesse', () => {
  // Un riff inventé : [case, corde, durée en doubles croches], r pour un silence.
  const n = (fret: number, string: number, len: number, more = {}) => ({ duration: [len, 16], notes: [{ fret, string: string - 1, ...more }] });
  const r = (len: number) => ({ duration: [len, 16], rest: true, notes: [{ rest: true }] });
  const riff = [
    [n(3, 4, 2), n(5, 2, 2), r(4), n(3, 4, 4), n(5, 2, 4)],
    [n(1, 3, 4), n(1, 3, 2, { tie: true }), n(3, 3, 2), n(3, 2, 7), n(3, 4, 1)],
    [n(3, 4, 2), n(5, 2, 2), r(4), n(3, 4, 4), n(3, 2, 4)],
    [n(0, 4, 1), n(0, 4, 1), n(0, 4, 1), n(0, 4, 1), n(2, 2, 4), r(8)],
  ];
  const song = (beats: object[][], tempo = 100) => ({
    id: 'x', title: 'Essai', songsterrSongId: 7,
    songsterrJsonPayload: JSON.stringify({ song: { title: 'Essai', artist: 'Test', tempoBpm: tempo, timeSignature: [4, 4] }, tracks: [{ name: 'Basse', instrument: 'Electric Bass (finger)', instrumentId: 33, tuning: [43, 38, 33, 28], automations: { tempo: [{ measure: 0, position: 0, bpm: tempo, type: 4 }] }, measures: [...beats, ...beats, ...beats].map((b, i) => ({ ...(i ? {} : { signature: [4, 4] }), voices: [{ beats: b }] })) }] }),
  }) as unknown as LibrarySong;
  const w = riffWorkshop(song(riff))!;
  assert.deepEqual([w.startBar, w.times, w.bpm, w.written, w.mesures.length, w.ensemble.length, w.vitesse.length], [1, 3, 100, false, 4, 3, 2]);
  const read = (i: number) => {
    const importer = new alphaTab.importer.AlphaTexImporter();
    importer.initFromString(w.exercices[i].alphaTex, new alphaTab.Settings());
    return importer.readScore().tracks[0].staves[0].bars;
  };
  w.exercices.forEach((e, i) => {
    assert.match(e.id, /^riff-7-/);
    assert.ok(e.paliers.every((v, k) => k === 0 || v > e.paliers[k - 1]), e.nom);
    for (const b of read(i)) assert.equal(b.voices[0].beats.reduce((t, x) => t + x.playbackDuration, 0), 3840, `${e.nom}, mesure ${b.index + 1}`);
  });
  const attacks = (i: number, bar = 0) => read(i)[bar].voices[0].beats.filter((b) => b.notes.length > 0 && !b.notes[0].isTieDestination);
  // Le rythme garde les places du riff, sur la corde la plus grave.
  assert.deepEqual(attacks(w.mesures[1].rythme).map((b) => [b.text, b.notes[0].realValue, b.displayStart / 240]), [['1', 28, 0], ['et', 28, 6], ['3', 28, 8], ['a', 28, 15]]);
  // Les gestes : la règle du cours, et le pouce pour la série rapide.
  assert.deepEqual(attacks(w.mesures[0].slap).map((b) => [b.text, b.notes[0].realValue]), [['S', 31], ['P', 43], ['S', 31], ['P', 43]]);
  assert.deepEqual(attacks(w.mesures[3].slap).map((b) => b.text), ['S', 'S', 'S', 'S', 'P']);
  assert.match(w.exercices[w.mesures[2].notes].description, /presque la mesure 1 : seule la fin change/);
  assert.equal(w.exercices[w.vitesse.at(-1)!].paliers.at(-1), 100);
  const triplets = [[{ duration: [1, 12], tuplet: 3, notes: [{ fret: 3, string: 3 }] }, { duration: [1, 6], tuplet: 3, notes: [{ fret: 5, string: 3 }] }, n(3, 4, 12)], ...riff.slice(1)];
  assert.equal(riffWorkshop(song(triplets)), null, 'un rythme en triolets n’est pas déformé : il reste au lecteur');
});

test('atelier : chaque attaque tombe à la place exacte de la tablature', () => {
  // Une note tenue par-dessus le 3, une autre une triple croche après, et des notes courtes.
  const n = (fret: number, string: number, len: number, more = {}) => ({ duration: [len, 32], notes: [{ fret, string: string - 1, ...more }] });
  const r = (len: number) => ({ duration: [len, 32], rest: true, notes: [{ rest: true }] });
  const bar = [n(3, 4, 3), r(1), n(5, 2, 1), r(3), n(3, 4, 4), n(5, 2, 4), n(5, 2, 1, { tie: true }), n(5, 2, 1), r(2), n(5, 2, 4), n(3, 4, 6), n(3, 4, 2)];
  const other = [n(1, 3, 8), n(3, 3, 8), n(1, 3, 8), n(3, 2, 8)];
  const beats = [bar, other, bar, other, bar, other, bar, other];
  const w = riffWorkshop({ id: 'x', title: 'Essai', songsterrJsonPayload: JSON.stringify({ song: { title: 'E', artist: 'T', tempoBpm: 100, timeSignature: [4, 4] }, tracks: [{ name: 'Basse', instrument: 'Electric Bass (finger)', instrumentId: 33, tuning: [43, 38, 33, 28], measures: beats.map((b, i) => ({ ...(i ? {} : { signature: [4, 4] }), voices: [{ beats: b }] })) }] }) } as unknown as LibrarySong)!;
  for (const part of ['rythme', 'slap'] as const) {
    const importer = new alphaTab.importer.AlphaTexImporter();
    importer.initFromString(w.exercices[w.mesures[0][part]].alphaTex, new alphaTab.Settings());
    const played = importer.readScore().tracks[0].staves[0].bars[0].voices[0].beats.filter((b) => b.notes.length > 0 && !b.notes[0].isTieDestination);
    assert.deepEqual(played.map((b) => b.displayStart / 120), [0, 4, 8, 12, 17, 20, 24, 30], part);
    assert.deepEqual(played.map((b) => b.notes[0].isStaccato), [false, true, false, false, false, false, false, false]);
  }
});
