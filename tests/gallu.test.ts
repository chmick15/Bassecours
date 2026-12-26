import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createJukebox, GALLU_TUNES, galluPlace, PAUSE_MS } from '../src/features/gallu/galluTunes';

test('Gallu : chaque clic joue la note suivante, une pause change d’air, et aucun air ne revient trop tôt', () => {
  const click = createJukebox();
  let now = 0;
  const first = click(now);
  const tune = GALLU_TUNES.find((t) => t.titre === first.titre)!;
  const heard = [first.midi];
  while (heard.length < tune.notes.length) heard.push(click((now += PAUSE_MS - 1)).midi);
  assert.deepEqual(heard, tune.notes);
  // L'air est fini : le clic suivant en commence un autre, même sans pause.
  assert.notEqual(click((now += 200)).titre, first.titre);

  const titles: string[] = [];
  const other = createJukebox();
  for (let i = 0; i < GALLU_TUNES.length * 3; i++) {
    const n = other((now += PAUSE_MS + 1));
    assert.equal(n.rang, 1);
    titles.push(n.titre);
  }
  assert.equal(new Set(titles.slice(0, GALLU_TUNES.length)).size, GALLU_TUNES.length);
  titles.forEach((t, i) => assert.notEqual(t, titles[i - 1]));
});

test('Gallu : toutes ses notes se jouent sur une basse, et la corde montrée est la bonne', () => {
  for (const { titre, notes } of GALLU_TUNES) for (const midi of notes) {
    const { string, fret } = galluPlace(midi);
    assert.equal([28, 33, 38, 43][string] + fret, midi, titre);
    assert.ok(fret >= 0 && fret <= 14, `${titre} : case ${fret}`);
  }
});
