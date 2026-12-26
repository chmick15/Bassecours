import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as alphaTab from '@coderline/alphatab';
import type { CourseDataset, PathStep } from '../src/features/pedagogy/courseModel';
import { stepsOf, practicePaths } from '../src/features/pedagogy/practicePaths';
import { applySongEffects } from '../src/lib/songEffects';
import { computePlayedBarStartSeconds, songsterrJsonToMusicXml, type SongsterrExportFile } from '../src/lib/songsterrJson';
import { compareSong, playerBarStarts } from '../scripts/verifier-har';

const dataset = JSON.parse(readFileSync(new URL('../public/data/parcours-basse-v1.json', import.meta.url), 'utf8')) as CourseDataset;
const { SlideInType, SlideOutType } = alphaTab.model;

/** Les notes attaquées et les changements de hauteur de la première piste, comme le synthétiseur les reçoit. */
function midi(score: alphaTab.model.Score) {
  const file = new alphaTab.midi.MidiFile();
  new alphaTab.midi.MidiFileGenerator(score, new alphaTab.Settings(), new alphaTab.midi.AlphaSynthMidiFileHandler(file)).generate();
  const events = file.tracks.flatMap((t) => t.events).filter((e) => e.track === 0);
  return { attacks: events.filter((e) => e.type === alphaTab.midi.MidiEventType.NoteOn).length, bends: events.filter((e) => e.type === alphaTab.midi.MidiEventType.PerNotePitchBend || e.type === alphaTab.midi.MidiEventType.PitchBend).length };
}

test('exercices : une note glissée n’est pas rejouée, et la hauteur glisse', () => {
  const step = stepsOf(practicePaths(dataset).find((p) => p.id === 'technique')!).find((s) => s.id === 't24')!;
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(step.exercices[1].alphaTex, new alphaTab.Settings());
  const score = importer.readScore();
  const notes = score.tracks[0].staves[0].bars.flatMap((b) => b.voices[0].beats.flatMap((x) => x.notes));
  const slid = notes.filter((n) => n.slideOrigin).length;
  assert.ok(slid >= 4);
  const { attacks, bends } = midi(score);
  assert.equal(attacks, notes.length - slid);
  assert.ok(bends > slid * 4, `${bends} changements de hauteur`);
});

test('chansons : chaque sorte de glissé garde son trajet, la corde tirée et le vibrato reviennent', () => {
  const n = (fret: number, extra = {}) => ({ duration: [1, 4], notes: [{ string: 2, fret, ...extra }] });
  const data = {
    format: 'local-music-player.songsterr-import', song: { title: 'Test', artist: 'Test', timeSignature: [4, 4], tempoBpm: 100 },
    tracks: [{ name: 'Basse', instrument: 'Electric Bass (finger)', instrumentId: 33, tuning: [43, 38, 33, 28], measures: [
      { signature: [4, 4], voices: [{ beats: [n(3, { slide: 'legato' }), n(5), n(7, { slide: 'shift' }), n(5)] }] },
      { voices: [{ beats: [n(5, { slide: 'below' }), n(5, { slide: 'downwards' }), n(7, { slide: 'upwards' }), { duration: [1, 4], rest: true, notes: [{ rest: true }] }] }] },
      { voices: [{ beats: [n(5, { bend: { points: [{ position: 0, tone: 0 }, { position: 30, tone: 100 }] } }), n(7, { leftHandVibrato: 'slight' }), n(5), n(3)] }] },
    ] }],
  } as unknown as SongsterrExportFile;
  const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(songsterrJsonToMusicXml(data)), new alphaTab.Settings());
  assert.equal(applySongEffects(score, data), 7);
  const notes = score.tracks[0].staves[0].bars.flatMap((b) => b.voices[0].beats.flatMap((x) => x.notes));
  assert.deepEqual(notes.slice(0, 7).map((x) => [x.slideInType, x.slideOutType]), [[0, SlideOutType.Legato], [0, 0], [0, SlideOutType.Shift], [0, 0], [SlideInType.IntoFromBelow, 0], [0, SlideOutType.OutDown], [0, SlideOutType.OutUp]]);
  assert.equal(notes[7].maxBendPoint!.value, 4, 'un ton vaut quatre quarts de ton');
  assert.ok(notes[8].vibrato !== alphaTab.model.VibratoType.None);
  assert.equal(midi(score).attacks, notes.length - 1, 'seule la note rejointe en legato n’est pas rejouée');
});

/** Un morceau inventé, qui réunit ce que les vraies captures contiennent. */
const invented = () => {
  const n = (fret: number | undefined, note = {}, beat = {}) => ({ duration: [1, 4], notes: [{ string: 2, ...(fret === undefined ? {} : { fret }), ...note }], ...beat });
  const rest = { duration: [1, 4], rest: true, notes: [{ rest: true }] };
  const bars = [
    { signature: [4, 4], keySignature: { accidentalCount: 6, mode: 'minor', transposeAs: 'b' }, marker: { text: 'Intro' }, repeatStart: true, voices: [{ beats: [
      n(5, { ghost: true }), n(undefined, { dead: true, ghost: true }), n(7, { accentuated: 2, staccato: true }), n(7, { harmonic: 'natural', harmonicFret: 7 })] }] },
    { repeat: 2, tripletFeel: '8th', voices: [{ beats: [
      n(3, {}, { pickStroke: 'up', velocity: 'f' }), n(3, {}, { brushStroke: { direction: 'down', duration: 30 } }), n(3, {}, { tremolo: [1, 32] }), n(3, {}, { gradualVelocity: 'crescendo' })] }] },
    { doubleBarline: true, voices: [{ beats: [
      n(3, { slide: 'legato' }, { graceNote: 'beforeBeat', duration: [1, 32] }), n(5), n(5, {}, { tapping: true }), n(5, {}, { tremoloBar: { points: [{ position: 0, tone: 0 }, { position: 60, tone: -100 }] } }), n(3, { leftHandVibrato: 'wide' })] }] },
    { keySignature: null, tripletFeel: 'off', signature: [3, 4], voices: [{ beats: [n(3, { hp: true }), n(5), rest] }, { beats: [n(0, {}, { velocity: 'pp' }), n(0), n(0)] }] },
  ];
  const tempo = [{ measure: 0, position: 0, bpm: 200, type: 8 }, { measure: 1, position: 1920, bpm: 60, type: 4 }, { measure: 3, position: 0, bpm: 60, type: 2 }];
  return {
    format: 'local-music-player.songsterr-import', song: { title: 'Test', artist: 'Test', timeSignature: [4, 4], tempoBpm: 100 },
    tracks: [
      { name: 'Guitare', instrument: 'Acoustic Guitar (steel)', instrumentId: 25, capo: 7, tuning: [64, 59, 55, 50, 45, 40], automations: { tempo }, measures: bars },
      { name: 'Bouteille', instrument: 'Blown Bottle', instrumentId: 76, tuning: [64, 59, 55, 50, 45, 40], automations: { tempo }, measures: bars },
    ],
  } as unknown as SongsterrExportFile;
};

test('conversion : chaque note, durée et effet d’origine se retrouve dans le lecteur', () => {
  const data = invented();
  const { score, seen } = compareSong(data, songsterrJsonToMusicXml(data));
  assert.deepEqual(Object.entries(seen).filter(([, [ok, all]]) => ok !== all), []);
  for (const name of ['corde et case', 'hauteur', 'note fantôme', 'harmonique', 'swing', 'balayé', 'trémolo', 'crescendo', 'glissé', 'appoggiature', 'double barre', 'levier de vibrato']) assert.ok(seen[name]?.[1] > 0, name);
  const bars = score.tracks[0].staves[0].bars;
  assert.deepEqual([bars[0].keySignature, bars[2].keySignature, bars[3].keySignature], [-6, -6, 0], 'six bémols, puis plus rien');
  assert.equal(bars[0].voices[0].beats[0].notes[0].realValue, 55 + 7 + 5, 'le capodastre monte la hauteur');
  assert.deepEqual(score.masterBars.map((m) => m.tripletFeel), [0, 2, 2, 0], 'le swing dure jusqu’à « off »');
});

test('horloge : tempo à la croche, à la blanche et en milieu de mesure, reprises comprises, comme le lecteur', () => {
  const data = invented();
  const { score } = compareSong(data, songsterrJsonToMusicXml(data));
  const own = computePlayedBarStartSeconds(data.tracks, 4, [4, 4], 100);
  const player = playerBarStarts(score);
  assert.equal(own.unrolledBarStartSec.length, 6);
  own.unrolledBarStartSec.forEach((s, i) => assert.ok(Math.abs(s - player[i]) < 0.002, `mesure jouée ${i + 1} : ${s} contre ${player[i]}`));
  // 200 à la croche = 100 à la noire : 2,4 s ; puis deux temps à 100 et deux à 60.
  assert.deepEqual(own.unrolledBarStartSec.slice(0, 3).map((s) => Math.round(s * 1000) / 1000), [0, 2.4, 5.6]);
});

test('« Écouter » dit la même chose que le texte : glissé, toc, note coupée', () => {
  const steps = [
    ...stepsOf(practicePaths(dataset).find((p) => p.id === 'technique')!).flatMap((s) => (s.gestes ?? []).map((g) => ({ g, id: s.id }))),
    ...dataset.weeks.flatMap((w) => w.seances.flatMap((x) => [...(x.guidee?.comprendre?.gestes ?? []).map((g) => ({ g, id: x.id })), ...x.exercices.flatMap((e) => ((e.guide?.gestes ?? []) as NonNullable<PathStep['gestes']>).map((g) => ({ g, id: e.id })))])),
  ];
  let slides = 0;
  for (const { g, id } of steps) {
    const d = g.dessin;
    if (/Tu entends « toc »|joue les tocs|donne l’élan/.test(`${g.titre} ${g.texte}`)) assert.equal(d.son, 'toc', `${id} : ${g.titre}`);
    if (/^(Coupe aussi avec la main gauche|Relâche pour couper|Coupe avec la main gauche)/.test(g.titre)) assert.equal(d.son, 'court', `${id} : ${g.titre}`);
    if (d.type !== 'manche' || !d.lien) continue;
    const [a, b] = d.montre.map((i) => d.notes[i]);
    if (d.lien !== 'deplace') assert.equal(a.corde, b.corde, `${id} : une liaison reste sur une corde`);
    if (d.lien === 'glisse') { slides++; assert.equal(a.doigt, b.doigt, `${id} : le même doigt glisse`); assert.ok(!/pendant le silence/i.test(g.titre), `${id} : rien ne sonne pendant un silence`); }
  }
  assert.ok(slides >= 7, `${slides} glissés`);
});
