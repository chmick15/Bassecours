import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as alphaTab from '@coderline/alphatab';
import type { LibrarySong } from '../src/lib/libraryStore';
import { wholeRhythmTex } from '../src/lib/songCoach';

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

test('le rythme seul garde les durées, les liaisons et les silences du morceau, sur une corde', () => {
  const tricky = [{ n: [[3, 0]], d: [3, 8], dots: 1 } as B, e(3, 3), e(2, 0), rest([1, 8]), e(2, 2), e(2, 2, { dead: true })];
  const tied = [e(2, 2, { tie: true }), ...Array(3).fill(e(3, 0, { d: [1, 12], tuplet: 3 })), e(3, 3), rest([1, 4]), { n: [[1, 2]], d: [1, 4] } as B];
  const bars = read(wholeRhythmTex(song('Pièges', [tricky, tied, tricky, tied]))!);
  assert.deepEqual(bars.map((b) => b.length), [4, 5, 4, 5]);
  assert.ok(bars.flat().every((n) => n === 28));
  read(wholeRhythmTex(song('Valse', Array(6).fill([q(3, 0), q(2, 2), q(1, 2)]), { sig: [3, 4], tuning: [41, 36, 31, 26] }))!);
});

test('un fichier abîmé ou une mesure fausse ne donnent pas de rythme', () => {
  assert.equal(wholeRhythmTex({ id: 'x', title: 'x', payload: '', songsterrJsonPayload: '{oops' } as unknown as LibrarySong), null);
  assert.equal(wholeRhythmTex(song('Trop courte', [plain, plain, plain, [q(3, 0)]])), null);
});
