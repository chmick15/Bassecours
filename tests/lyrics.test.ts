import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as alphaTab from '@coderline/alphatab';
import { getLyricCues } from '../src/lib/lyricsSync';
import { songsterrJsonToMusicXml, type SongsterrExportFile } from '../src/lib/songsterrJson';

/** Une mélodie inventée : chaque nombre est une mesure de noires, complétée par des silences. */
function sing(notesPerBar: number[], text: string): string[] {
  const beat = (rest: boolean) => ({ type: 4, duration: [1, 4], ...(rest ? { rest: true } : {}), notes: [rest ? { rest: true } : { string: 2, fret: 5 }] });
  const data = {
    format: 'local-music-player.songsterr-import', song: { title: 'Test', artist: 'Test', timeSignature: [4, 4], tempoBpm: 100 },
    tracks: [{ name: 'Voix', instrument: 'Electric Bass (finger)', instrumentId: 33, tuning: [43, 38, 33, 28], newLyrics: [{ line: 1, offset: 1, text }], measures: notesPerBar.map((n) => ({ signature: [4, 4], voices: [{ beats: [0, 1, 2, 3].map((i) => beat(i >= n)) }] })) }],
  } as unknown as SongsterrExportFile;
  const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(songsterrJsonToMusicXml(data)), new alphaTab.Settings());
  return getLyricCues(score, data).map((c) => `${c.barIndex + 1}.${c.tickInBar / 960 + 1} ${c.text}`);
}

/** Chaque phrase dans sa mesure, une syllabe par note : « _ » est une note sans parole. */
const expected = (bars: string[]) => bars.flatMap((bar, b) => bar.split(' ').flatMap((word, n) => (word === '_' ? [] : [`${b + 1}.${n + 1} ${word}`])));

test('un double espace qui ne sépare que des phrases ne décale pas les paroles', () => {
  const bars = ['le coq dort', 'un deux trois', 'la do ré', 'co co co', 'le coq joue', 'un deux trois', 'la do ré', 'co co co'];
  assert.deepEqual(sing(bars.map(() => 3), bars.join('  ')), expected(bars));
});

test('un double espace voulu saute toujours une note', () => {
  assert.deepEqual(sing([3, 3, 3, 3], 'co  co\nle  coq\nla  la\nun  deux'), [
    '1.1 co', '1.3 co', '2.1 le', '2.3 coq', '3.1 la', '3.3 la', '4.1 un', '4.3 deux',
  ]);
});

test('un espace avant la fin de ligne et un « + » isolé valent une note quand la mélodie le confirme', () => {
  const bars = ['le coq _', 'un _ deux', 'la do _', 'co _ co', 'le coq _', 'un _ deux', 'la do _', 'co co co'];
  assert.deepEqual(sing(bars.map(() => 3), 'le coq \nun + deux\nla do \nco + co\nle coq \nun + deux\nla do \nco co co'), expected(bars));
});

test('trop peu de phrases pour trancher : la lecture usuelle reste', () => {
  assert.deepEqual(sing([3, 3], 'le coq  un deux'), ['1.1 le', '1.2 coq', '2.1 un', '2.2 deux']);
});
