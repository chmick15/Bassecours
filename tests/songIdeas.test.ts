import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { REAL_SONG_ROADMAP, type CourseDataset } from '../src/features/pedagogy/courseModel';
import { SONG_IDEAS, songsterrSearch } from '../src/features/pedagogy/songIdeas';
import { sameSong } from '../src/lib/songMatch';

const dataset = JSON.parse(readFileSync(new URL('../public/data/parcours-basse-v1.json', import.meta.url), 'utf8')) as CourseDataset;
const doc = readFileSync(new URL('../docs/idees-de-chansons.md', import.meta.url), 'utf8');
const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, '');

test('chaque semaine a trois idées de styles différents, sans doublon dans le programme', () => {
  assert.equal(SONG_IDEAS.length, dataset.weeks.length);
  const all = SONG_IDEAS.flat();
  assert.equal(new Set(all.map((s) => plain(s.title))).size, all.length, 'chanson en double');
  const course = REAL_SONG_ROADMAP.flatMap((p) => p.songs);
  for (const s of all) assert.ok(!course.some((c) => sameSong(c, s)), `${s.title} est déjà dans le programme`);
  SONG_IDEAS.forEach((list, i) => {
    const main = list.filter((s) => !s.french);
    assert.equal(main.length, 3, `semaine ${i + 1}`);
    assert.equal(new Set(main.map((s) => s.style)).size, 3, `semaine ${i + 1} : deux fois le même style`);
    assert.ok(list.length <= 4);
  });
});

test('chaque idée vient de la recherche, à sa semaine, et tient en peu de mots', () => {
  const weeks = doc.split(/^## /m).filter((x) => x.startsWith('Semaine ')).map(plain);
  SONG_IDEAS.forEach((list, i) => {
    for (const s of list) {
      assert.ok(weeks[i].includes(plain(s.title)), `${s.title} absente de la semaine ${i + 1} dans docs/idees-de-chansons.md`);
      assert.ok(s.work.length <= 75 && !/[.!]$/.test(s.work), `${s.title} : ${s.work}`);
      assert.ok(!s.care || (s.care.length <= 75 && s.care.endsWith('.')), `${s.title} : ${s.care}`);
    }
  });
  assert.equal(songsterrSearch({ title: '(Sittin’ On) The Dock of the Bay', artist: 'Otis Redding' }), 'https://www.songsterr.com/?pattern=The%20Dock%20of%20the%20Bay%20Otis%20Redding');
});
