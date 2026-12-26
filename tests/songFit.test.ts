import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { CourseDataset } from '../src/features/pedagogy/courseModel';
import { createEmptyCourseProgress, setExerciseOutcome, updateSessionDeclared } from '../src/features/pedagogy/courseProgressStore';
import { NOTIONS, seenAfter, seenIn, songFit } from '../src/features/pedagogy/songFit';
import type { LibrarySong } from '../src/lib/libraryStore';

const dataset = JSON.parse(readFileSync(new URL('../public/data/parcours-basse-v1.json', import.meta.url), 'utf8')) as CourseDataset;
type B = { n?: [string: number, fret: number]; d: [number, number]; tuplet?: number; dots?: number; tie?: boolean };
const n = (string: number, fret: number, d: [number, number] = [1, 4], extra: Partial<B> = {}): B => ({ n: [string, fret], d, ...extra });
const rest = (d: [number, number] = [1, 4]): B => ({ d });
let id = 0;
const song = (bars: B[][], extra: { bpm?: number; tuning?: number[]; repeat?: Record<number, number>; markers?: Record<number, string> } = {}) => ({
  id: `chanson-${++id}`, title: 'Essai', artist: 'Test', payload: '',
  songsterrJsonPayload: JSON.stringify({
    format: 'local-music-player.songsterr-import', song: { title: 'Essai', artist: 'Test', tempoBpm: extra.bpm ?? 80, timeSignature: [4, 4] },
    tracks: [{ name: 'Bass', instrument: 'Electric Bass (finger)', instrumentId: 33, tuning: extra.tuning ?? [43, 38, 33, 28], measures: bars.map((beats, i) => ({
      ...(extra.repeat?.[i] ? { repeat: extra.repeat[i] } : {}), ...(extra.markers?.[i] ? { marker: { text: extra.markers[i] } } : {}),
      voices: [{ beats: beats.map((b) => ({ duration: b.d, tuplet: b.tuplet, dots: b.dots, rest: !b.n, notes: b.n ? [{ string: b.n[0], fret: b.n[1], tie: b.tie }] : [{ rest: true }] })) }],
    })) }],
  }),
}) as unknown as LibrarySong;
const fit = (s: LibrarySong, week: number) => songFit(dataset, s, seenAfter(dataset, week))!;

const quarters = [n(3, 0), n(2, 0), n(3, 0), n(2, 0)];
const triplets = Array.from({ length: 12 }, () => n(3, 0, [1, 12], { tuplet: 3 }));

test('moitié noires, moitié triolets : 50 %, puis 100 %', () => {
  const s = song([quarters, triplets, quarters, triplets]);
  assert.equal(fit(s, 1).percent, 50);
  assert.equal(fit(s, 12).percent, 50);
  assert.equal(fit(s, 13).percent, 100);
  assert.deepEqual(fit(s, 1).next, { nom: NOTIONS.triolet.nom, semaine: 13, percent: 100 });
  // Le partage se fait sur la durée, pas sur le nombre de notes.
  assert.equal(fit(song([[n(3, 0), n(3, 0), ...triplets.slice(0, 6)]]), 1).percent, 50);
});

test('le pourcentage compte les reprises, et ne dépasse jamais 100', () => {
  assert.equal(fit(song([quarters, triplets], { repeat: { 1: 2 } }), 1).percent, 50);
  const last = fit(song([quarters, quarters, quarters, quarters]), 1);
  assert.deepEqual([last.percent, last.group], [100, 'prete']);
});

test('chaque notion est rattachée à une séance et à des exercices qui existent', () => {
  const ids = new Set(dataset.weeks.flatMap((w) => w.seances.flatMap((s) => s.exercices.map((e) => e.id))));
  const steps = new Set(dataset.parcoursLibres!.flatMap((p) => p.niveaux.flatMap((x) => x.etapes.map((s) => s.id))));
  for (const [key, x] of Object.entries(NOTIONS) as [string, { semaine: number; jour: number; exercice?: string; libres?: string[] }][]) {
    if (x.semaine) assert.ok(dataset.weeks[x.semaine - 1].seances.some((s) => s.id === `S${String(x.semaine).padStart(2, '0')}-J${x.jour}`), key);
    if (x.exercice) assert.ok(ids.has(x.exercice), `${key} : ${x.exercice}`);
    for (const l of x.libres ?? []) assert.ok(steps.has(l), `${key} : ${l}`);
  }
});

test('vu : une séance terminée ou l’exercice noté, même trop dur ; reprendre un jour n’efface rien', () => {
  let p = createEmptyCourseProgress();
  assert.equal(seenIn(dataset, p).notions.size, 0);
  p = setExerciseOutcome(p, 'S01-J1', 's01-j1-a', 'difficile');
  assert.ok(seenIn(dataset, p).notions.has('temps'));
  assert.ok(!seenIn(dataset, p).notions.has('soupir'));
  p = updateSessionDeclared(p, 'S01-J3', { completed: true });
  assert.ok(seenIn(dataset, p).notions.has('soupir'));
  p = setExerciseOutcome(p, 'S02-J1', 's02-j1-a', 'reussi');
  p = updateSessionDeclared(p, 'S02-J1', { completed: true });
  const before = seenIn(dataset, p);
  const after = seenIn(dataset, updateSessionDeclared(p, 'S02-J1', { completed: false }));
  assert.deepEqual([[...after.notions], [...after.cases], after.week], [[...before.notions], [...before.cases], 2]);
});

test('un passage : quatre mesures de suite, au début d’une phrase, avec des cases déjà jouées', () => {
  const riff = [n(3, 3), n(3, 3), n(2, 3), n(3, 3)];
  const answer = [rest(), n(2, 3), n(2, 5), n(2, 3)];
  const s = song([answer, riff, answer, riff, answer, riff, answer], { markers: { 1: 'Refrain' } });
  const f = fit(s, 2);
  assert.equal(f.group, 'prete');
  assert.deepEqual([f.passages[0].startBar, f.passages[0].endBar, f.passages[0].section], [2, 5, 'Refrain']);
  assert.deepEqual(f.run, { startBar: 1, endBar: 7 });
  // Il ne chevauche pas deux parties, même si l'autre début revient plus souvent.
  const [first] = fit(song([riff, answer, riff, answer, riff, answer, riff, answer], { markers: { 0: 'Couplet', 4: 'Refrain' } }), 2).passages;
  assert.ok([1, 5].includes(first.startBar));
  assert.equal(fit(s, 1).group, 'tard', 'sans la main gauche');
  assert.equal(fit(s, 1).opensAt, 2);
  // Une seule note répétée, ou une mesure vide au milieu : ce n'est pas un passage.
  assert.equal(fit(song(Array(6).fill([n(3, 0), n(3, 0), n(3, 0), n(3, 0)])), 1).group, 'tard');
  assert.equal(fit(song([quarters, quarters, [rest([1, 1])], quarters, quarters]), 1).group, 'tard');
});

test('une petite chose près : la main sur quatre cases, ou un silence', () => {
  const four = fit(song(Array(6).fill([n(3, 5), rest(), n(2, 7), n(2, 4)])), 3);
  assert.deepEqual([four.group, four.missing?.nom, four.missing?.mesures], ['proche', 'placer ta main sur les cases 4 à 7', 6]);
  const short = fit(song(Array(5).fill([rest([1, 8]), n(3, 3, [1, 8]), n(2, 3), n(3, 3), n(2, 3)])), 3);
  assert.deepEqual([short.group, short.missing?.semaine], ['proche', 7]);
  // Les doubles croches ne s'apprennent pas en une fois.
  const fast = fit(song(Array(5).fill(Array.from({ length: 16 }, (_, i) => n(i % 2 ? 3 : 2, 0, [1, 16]))), { bpm: 50 }), 3);
  assert.deepEqual([fast.group, fast.missing], ['tard', null]);
});

test('trop vite pour la période : pas de passage, et la vitesse conseillée reste jouable', () => {
  assert.equal(fit(song(Array(6).fill(quarters), { bpm: 200 }), 1).group, 'tard');
  const [p] = fit(song(Array(6).fill(quarters), { bpm: 110 }), 1).passages;
  assert.ok(p.percent >= 0.5 && p.percent <= 0.75);
});

test('l’accordage est signalé', () => {
  assert.equal(fit(song(Array(4).fill(quarters), { tuning: [42, 37, 32, 27] }), 1).tuning, 'un demi-ton plus bas');
  assert.equal(fit(song(Array(4).fill(quarters)), 1).tuning, null);
});

test('airs connus : chaque mesure est pleine, et la basse reste sur des cordes à vide, sans rien d’inconnu', async () => {
  const at = await import('@coderline/alphatab');
  assert.equal(dataset.airs?.length, 3);
  for (const air of dataset.airs!) for (const v of air.versions) {
    const importer = new at.importer.AlphaTexImporter();
    importer.initFromString(v.alphaTex, new at.Settings());
    const score = importer.readScore();
    for (const t of score.tracks) for (const [i, b] of t.staves[0].bars.entries()) assert.equal(b.voices[0].beats.reduce((x, y) => x + y.playbackDuration, 0), score.masterBars[i].calculateDuration(), `${air.nom}, ${t.name}, mesure ${i + 1}`);
    const beats = score.tracks[0].staves[0].bars.flatMap((b) => b.voices[0].beats);
    assert.ok(beats.every((b) => b.notes.every((x) => x.fret === 0) && [1, 2, 4].includes(b.duration) && b.dots === 0), air.nom);
    assert.ok(air.versions.every((x) => x.paliers.length >= 3));
  }
});

test('un exercice essayé au loin ne change pas la semaine où l’on en est', () => {
  let p = createEmptyCourseProgress();
  for (let w = 1; w <= 2; w++) for (let j = 1; j <= 6; j++) p = updateSessionDeclared(p, `S0${w}-J${j}`, { completed: true });
  assert.equal(seenIn(dataset, p).week, 2);
  const far = setExerciseOutcome(p, 'S20-J1', 's20-j1-a', 'difficile');
  assert.deepEqual([seenIn(dataset, far).week, [...seenIn(dataset, far).cases]], [2, [...seenIn(dataset, p).cases]]);
  // Qui commence plus loin, et travaille vraiment cette semaine, y est bien.
  let later = createEmptyCourseProgress();
  for (let j = 1; j <= 3; j++) later = updateSessionDeclared(later, `S08-J${j}`, { completed: true });
  assert.equal(seenIn(dataset, later).week, 8);
});

test('un passage ouvert ne se referme pas les semaines suivantes', () => {
  const riff = [n(3, 3), n(3, 4), n(2, 3), n(2, 5)];
  for (const bpm of [100, 150, 160, 170]) {
    const s = song(Array(6).fill(riff), { bpm });
    const open = Array.from({ length: 26 }, (_, i) => songFit(dataset, s, { ...seenAfter(dataset, i + 1), hands: [3] })!.group === 'prete');
    assert.ok(open.every((v, i) => i === 0 || v || !open[i - 1]), `${bpm} : ${open.map(Number).join('')}`);
  }
});
