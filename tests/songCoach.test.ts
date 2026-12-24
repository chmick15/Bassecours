import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as alphaTab from '@coderline/alphatab';
import type { LibrarySong } from '../src/lib/libraryStore';
import { buildVersions, findPassage, findPassagesForWeek, songPlan, wholeSong } from '../src/lib/songCoach';

// Morceaux inventés : aucun contenu réel n'est stocké dans le projet.
type B = { n?: [string: number, fret: number][]; d: [number, number]; tie?: boolean; dead?: boolean; dots?: number; tuplet?: number };
const q = (string: number, fret: number): B => ({ n: [[string, fret]], d: [1, 4] });
const e = (string: number, fret: number, extra: Partial<B> = {}): B => ({ n: [[string, fret]], d: [1, 8], ...extra });
const rest = (d: [number, number]): B => ({ d });
const song = (id: string, bars: B[][], extra: { tuning?: number[]; sig?: [number, number]; markers?: Record<number, string>; bpm?: number } = {}) => {
  const sig = extra.sig ?? [4, 4];
  return {
    id, title: id, artist: 'Test', payload: '',
    songsterrJsonPayload: JSON.stringify({
      format: 'local-music-player.songsterr-import',
      song: { title: id, artist: 'Test', tempoBpm: extra.bpm ?? 80, timeSignature: sig },
      tracks: [{
        name: 'Bass', instrument: 'Electric Bass (finger)', instrumentId: 33, tuning: extra.tuning ?? [43, 38, 33, 28],
        measures: bars.map((beats, i) => ({
          ...(extra.markers?.[i] ? { marker: { text: extra.markers[i] } } : {}),
          voices: [{ beats: beats.map((b) => ({
            duration: b.d, dots: b.dots, tuplet: b.tuplet, rest: !b.n,
            notes: b.n?.map(([string, fret]) => ({ string, fret, tie: b.tie, dead: b.dead })) ?? [{ rest: true }],
          })) }],
        })),
      }],
    }),
  } as unknown as LibrarySong;
};
const read = (tex: string) => {
  const i = new alphaTab.importer.AlphaTexImporter();
  i.initFromString(tex, new alphaTab.Settings());
  const score = i.readScore();
  return score.tracks[0].staves[0].bars.map((b, k) => {
    assert.equal(b.voices[0].beats.reduce((t, x) => t + x.playbackDuration, 0), score.masterBars[k].calculateDuration(), 'durée');
    return b.voices[0].beats.flatMap((x) => x.notes.filter((n) => !n.isDead && !n.isTieDestination).map((n) => n.realValue));
  });
};

const plain = [q(3, 0), q(3, 0), q(3, 0), q(3, 0)];
const octaves = [e(3, 5), e(1, 7), e(3, 5), e(1, 7), e(3, 5), e(1, 7), e(3, 5), e(1, 7)];

test('le passage choisi contient vraiment la notion de la semaine', () => {
  const s = song('Octaves au milieu', [plain, plain, plain, plain, octaves, octaves, octaves, octaves, plain, plain], { markers: { 0: 'Intro', 4: 'Refrain' } });
  const p = findPassage(s, 17)!;
  assert.deepEqual([p.startBar, p.endBar, p.section, p.exact, p.matches], [5, 8, 'Refrain', true, 4]);
  assert.equal(findPassage(s, 1)!.startBar, 1);
});

test('une notion absente est annoncée comme révision, pas inventée', () => {
  const p = findPassage(song('Sans triolet', Array(8).fill([e(3, 0), e(3, 3), e(2, 0), e(3, 3), e(3, 0), e(3, 3), e(2, 0), e(3, 3)])), 16);
  assert.equal(p?.exact, false);
});

test('les versions gardent les notes, les liaisons et les silences du morceau', () => {
  const tricky = [
    { n: [[3, 0]], d: [3, 8], dots: 1 } as B, e(3, 3), e(2, 0, { tie: false }), rest([1, 8]), e(2, 2), e(2, 2, { dead: true }),
  ];
  const tied = [e(2, 2, { tie: true }), ...Array(3).fill(e(3, 0, { d: [1, 12], tuplet: 3 })), e(3, 3), rest([1, 4]), { n: [[1, 2]], d: [1, 4] } as B];
  const p = findPassage(song('Pièges', [tricky, tied, tricky, tied, tricky, tied]), 7)!;
  const [simple, rythme, complet] = buildVersions(p);
  const full = read(complet.alphaTex);
  const a = [28, 31, 33, 35];
  const b = [28, 28, 28, 31, 40];
  assert.deepEqual(full.slice(1), (p.startBar % 2 ? [b, a, b] : [a, b, a]));
  assert.ok(read(rythme.alphaTex).flat().every((n) => n === 28));
  assert.ok(read(simple.alphaTex).every((bar) => bar.length <= 4));
});

test('mesures impaires, accordage grave et fausse basse à 6 cordes', () => {
  const three = song('Valse', Array(6).fill([q(3, 0), q(2, 2), q(1, 2)]), { sig: [3, 4], tuning: [41, 36, 31, 26] });
  for (const v of buildVersions(findPassage(three, 4)!)) read(v.alphaTex);
  const six = song('Six cordes', Array(6).fill([q(5, 0), q(4, 2), q(3, 2), q(5, 0)]), { tuning: [52, 47, 43, 38, 33, 28] });
  const full = buildVersions(findPassage(six, 4)!)[2];
  assert.match(full.alphaTex, /\\tuning G2 D2 A1 E1/);
  assert.deepEqual(read(full.alphaTex)[0], [28, 35, 40, 28]);
});

test('fichier abîmé ignoré, morceaux faciles d’abord', () => {
  const broken = { id: 'x', title: 'x', payload: '', songsterrJsonPayload: '{oops' } as unknown as LibrarySong;
  const fast = song('Rapide', Array(6).fill(octaves), { bpm: 200 });
  const slow = song('Lent', Array(6).fill(octaves), { bpm: 70 });
  assert.deepEqual(findPassagesForWeek([broken, fast, slow], 16).map((p) => p.song.title), ['Lent', 'Rapide']);
});

test('chanson du mois : les passages les plus fréquents d’abord, puis le morceau entier', () => {
  const riff = [e(3, 0), e(3, 0), e(3, 3), e(3, 3), e(3, 5), e(3, 5), e(3, 3), e(3, 3)];
  const chorus = [e(2, 0), e(2, 0), e(2, 2), e(2, 2), e(2, 3), e(2, 3), e(2, 2), e(2, 2)];
  const bridge = [e(1, 0), e(1, 0), e(1, 2), e(1, 2), e(1, 3), e(1, 3), e(1, 2), e(1, 2)];
  const s = song('Plan', [...Array(4).fill(bridge), ...Array(12).fill(riff), ...Array(8).fill(chorus)]);
  const plan = songPlan(s, 4, 8);
  assert.deepEqual(plan.map((p) => p.percent), [83, 100], 'un passage à cheval sur deux sections en apprend plus');
  assert.ok(plan.every((p) => p.passage.endBar - p.passage.startBar === 3));
  const whole = wholeSong(s, 8)!;
  assert.deepEqual([whole.startBar, whole.endBar], [1, 24]);
  read(buildVersions(whole, 8)[0].alphaTex);
});
