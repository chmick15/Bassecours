import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shouldRealign, smoothDrift } from '../src/lib/videoSync';

/** Deux minutes de vidéo : une vraie chanson ne garde jamais exactement son tempo, et YouTube donne l'heure par paliers. */
function play(tempo: (sec: number) => number, startErr = 0) {
  const step = 0.06;
  const tabAt: number[] = [0];
  for (let i = 1; i < 2200; i++) tabAt.push(tabAt[i - 1] + tempo(i * step) * step);
  let tab = -startErr; let speed = 1; let last = -10_000; let smoothed = 0;
  const cuts: number[] = []; let worst = 0;
  for (let i = 0; i < 2000; i++) {
    const now = i * step * 1000;
    const err = tabAt[i] + (i % 4) * 0.012 - 0.018 - tab;
    smoothed = smoothDrift(smoothed, err);
    const wantedSpeed = (tabAt[i + 100] - tabAt[i]) / (100 * step);
    if (shouldRealign({ smoothedErr: smoothed, sinceLastMs: now - last, speed, wantedSpeed })) { cuts.push(now); last = now; speed = wantedSpeed; tab = tabAt[i]; smoothed = 0; }
    if (i > 100) worst = Math.max(worst, Math.abs(tabAt[i] - tab));
    tab += speed * step;
  }
  return { cuts, worst };
}

test('vidéo et tablature ensemble : presque aucune coupure, et jamais de décalage gênant', () => {
  const steady = play(() => 1);
  assert.equal(steady.cuts.length, 0, 'un tempo stable ne demande aucune correction');
  const human = play((s) => 1 + 0.02 * Math.sin(s / 5) + 0.01 * Math.sin(s * 1.7));
  assert.ok(human.cuts.length <= 14, `${human.cuts.length} corrections en deux minutes`);
  assert.ok(human.worst < 0.2, `décalage de ${human.worst.toFixed(2)} s`);
  human.cuts.forEach((x, i) => i && assert.ok(x - human.cuts[i - 1] > 3000));
});

test('un grand écart est rattrapé tout de suite', () => {
  const late = play(() => 1, 3);
  assert.equal(late.cuts.length, 1);
  assert.ok(late.cuts[0] < 1000);
  assert.ok(shouldRealign({ smoothedErr: 0, sinceLastMs: 900, speed: 1, wantedSpeed: 0.75 }), 'la vitesse choisie est suivie');
});
