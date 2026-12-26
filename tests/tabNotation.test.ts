import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as alphaTab from '@coderline/alphatab';
import { applySongEffects } from '../src/lib/songEffects';
import { songsterrJsonToMusicXml, type SongsterrExportFile } from '../src/lib/songsterrJson';
import { DOT_LEVEL, dotLevel, markTabNotation, roomyRows, startFullRestsAtBarStart } from '../src/lib/tabNotation';

const { ForceMergeWithNext: RELIE, ForceSplitToNext: SEPARE } = alphaTab.model.BeatBeamingMode;
type B = Record<string, unknown>;
const note = (type: number, duration: number[], fret: number, extra: B = {}): B => ({ type, duration, notes: [{ string: 2, fret, ...(extra.staccato ? { staccato: true } : {}) }], ...extra });
const rest = (type: number, duration: number[], extra: B = {}): B => ({ type, duration, rest: true, notes: [{ rest: true }], ...extra });

function load(bars: B[][]): alphaTab.model.Score {
  const data = {
    format: 'local-music-player.songsterr-import', song: { title: 'Test', artist: 'Test', timeSignature: [4, 4], tempoBpm: 100 },
    tracks: [{ name: 'Basse', instrument: 'Electric Bass (finger)', instrumentId: 33, tuning: [43, 38, 33, 28], measures: bars.map((beats) => ({ signature: [4, 4], voices: [{ beats }] })) }],
  } as unknown as SongsterrExportFile;
  const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(songsterrJsonToMusicXml(data)), new alphaTab.Settings());
  applySongEffects(score, data);
  return score;
}
const beatsOf = (score: alphaTab.model.Score, bar = 0) => score.tracks[0].staves[0].bars[bar].voices[0].beats;

test('deux croches pointées et une croche restent reliées, leurs points au-dessus de la barre', () => {
  const beats = beatsOf(load([[note(4, [3, 8], 7, { dots: 1 }), note(8, [1, 8], 7), note(8, [3, 16], 10, { dots: 1, beamStart: true }), note(8, [3, 16], 7, { dots: 1 }), note(8, [1, 8], 5, { beamStop: true })]]));
  assert.deepEqual(beats.map((b) => b.beamingMode), [SEPARE, SEPARE, RELIE, RELIE, SEPARE]);
  assert.deepEqual([0, 2, 3].map((i) => dotLevel(beats, i)), [DOT_LEVEL.trait, DOT_LEVEL.une, DOT_LEVEL.une]);
});

test('un groupe qui finit par un silence ne se colle pas au suivant', () => {
  const group = [note(16, [3, 32], 3, { dots: 1, beamStart: true }), rest(32, [1, 32]), note(32, [1, 32], 0), rest(16, [3, 32], { dots: 1, beamStop: true })];
  const beats = beatsOf(load([[...group, ...group, rest(2, [1, 2])]]));
  assert.equal(beats[0].beamingMode, RELIE);
  assert.equal(beats[2].beamingMode, SEPARE);
  assert.equal(beats[4].beamingMode, RELIE);
  assert.equal(dotLevel(beats, 0), DOT_LEVEL.deuxBas);
});

test('les notes piquées et les longs commentaires', () => {
  const score = load([[note(4, [1, 4], 3, { staccato: true }), note(4, [1, 4], 5), note(2, [1, 2], 5)]]);
  const beats = beatsOf(score);
  beats[1].text = 'Un très long commentaire de la personne qui a écrit la tablature';
  markTabNotation(score, true);
  assert.deepEqual(beats.map((b) => b.text), ['•', null, null]);
  markTabNotation(score, false);
  assert.equal(beats[0].text, null);
});

test('le curseur part du début d’une mesure de silence, et ne bouge pas ailleurs', () => {
  const score = load([[rest(1, [1, 1])], [note(1, [1, 1], 3)]]);
  const bounds = [0, 1].map((bar) => ({ beat: beatsOf(score, bar)[0], onNotesX: 150, realBounds: { x: 100, w: 100 } }));
  const lookup = { staffSystems: [{ bars: [{ bars: [{ beats: bounds }] }] }] } as unknown as alphaTab.rendering.BoundsLookup;
  assert.equal(startFullRestsAtBarStart(lookup), 1);
  assert.deepEqual(bounds.map((b) => b.onNotesX), [100, 150]);
});

test('sur téléphone, une mesure de doubles croches prend toute la ligne, les autres vont deux par deux', () => {
  const noires = Array.from({ length: 4 }, () => note(4, [1, 4], 5));
  const doubles = Array.from({ length: 16 }, () => note(16, [1, 16], 5));
  const score = load([noires, noires, noires, doubles, noires, noires, noires]);
  assert.deepEqual(roomyRows(score, 8), { full: false });
  assert.deepEqual(score.tracks[0].systemsLayout, [2, 1, 1, 2, 2]);
  assert.deepEqual(roomyRows(load([noires, doubles]), 8), { full: true });
  assert.equal(roomyRows(load([noires, noires]), 8), null);
  // Trop de paroles pour deux mesures côte à côte : elles se séparent.
  const bavarde = load([noires, noires, noires, noires]);
  assert.deepEqual(roomyRows(bavarde, 8, 0, [30, 30, 20, 5]), { full: true });
  assert.deepEqual(bavarde.tracks[0].systemsLayout, [1, 1, 2]);
});
