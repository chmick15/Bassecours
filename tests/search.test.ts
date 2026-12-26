import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { CourseDataset } from '../src/features/pedagogy/courseModel';
import { practicePaths, stepsOf } from '../src/features/pedagogy/practicePaths';
import { buildSessionSteps, findSession } from '../src/features/pedagogy/sessionSteps';
import { TOOLS } from '../src/features/pedagogy/tools';
import { buildIndex, fold, near, search } from '../src/features/search/search';

const dataset = JSON.parse(readFileSync(new URL('../public/data/parcours-basse-v1.json', import.meta.url), 'utf8')) as CourseDataset;
const mine = [{ id: 'a', title: 'Été indien', artist: 'Joe Dassin' }, { id: 'b', title: 'Jetée', artist: 'X', deletedAt: 1 }];
const index = buildIndex(dataset, mine);
const first = (q: string) => search(index, q)[0]?.items[0];
const titles = (q: string) => search(index, q).flatMap((g) => g.items.map((e) => e.title));

test('chaque résultat s’ouvre : la séance, l’étape, l’outil ou la chanson existe', () => {
  assert.equal(new Set(index.map((e) => e.id)).size, index.length, 'identifiants uniques');
  const steps = new Set(practicePaths(dataset).flatMap((p) => stepsOf(p).map((s) => `${p.id}/${s.id}`)));
  const tools = new Set(TOOLS.flatMap((g) => g.items.map((t) => t.id)));
  for (const { target: t, id, title } of index) {
    if (t.type === 'path') assert.ok(steps.has(`${t.id}/${t.step}`), id);
    if (t.type === 'tool') assert.ok(tools.has(t.id), id);
    if (t.type === 'session') {
      const found = findSession(dataset, t.id)!;
      assert.ok(found, id);
      const step = t.step === undefined ? undefined : buildSessionSteps(found.week, found.session)[t.step];
      if (t.step !== undefined) assert.ok(step, id);
      if (id.startsWith('exo-')) assert.equal(step!.title.replace(/ \(variante\)$/, ''), title, 'la bonne étape de la séance');
      if (id.startsWith('lecon-')) assert.equal(step!.kind, 'learn');
      if (id.startsWith('chanson-')) assert.equal(step!.kind, 'song');
    }
  }
  assert.equal(index.filter((e) => e.target.type === 'path').length, steps.size, 'aucune étape oubliée');
  assert.equal(index.filter((e) => e.group === 'Leçons').length, 26);
});

test('ce qu’on tape trouve ce qu’on cherche', () => {
  const want: [string, string][] = [
    ['slide', 'Glisser pour changer de position'], ['slap', 'Où frappe le pouce'], ['croches', 'Les croches'], ['croche', 'Les croches'], ['syncope', 'La syncope'], ['accorder', 'Accordeur'], ['tempo', 'Métronome'], ['métronome', 'Métronome'],
    ['stand by me', 'Stand by Me, Ben E. King'], ['QUEEN', 'Another One Bites the Dust, Queen'],
    ['ete indien', 'Été indien'], ['6/8', 'Le 6/8'], ['sauvegarde', 'Ta sauvegarde'], ['recommencer', 'Ta sauvegarde'], ['renard', 'Renard en vue'], ['lire les notes', 'Lire les notes'],
  ];
  for (const [q, title] of want) assert.equal(first(q)?.title, title, q);
  for (const q of ['Fa#', 'fa dièse']) assert.ok(titles(q).slice(0, 2).includes('Lire en Sol majeur (Fa#)'), q);
  assert.ok(titles('hammer-on').includes('Le doigt qui tombe') && titles('notes fantômes').includes('Note, toc, note, toc'), 'les noms savants aussi');
  assert.ok(titles('pentatoniqe').includes('Pentatonique mineure') && titles('metronnome').includes('Métronome'), 'une faute de frappe');
  assert.deepEqual(titles('jetée'), [], 'pas de chanson de la corbeille');
  for (const q of ['', ' ', 'e', 'xyzzy']) assert.deepEqual(search(index, q), [], q);
});

test('une idée de chanson mène au bon mois, et disparaît une fois importée', () => {
  const zombie = index.find((e) => e.title.startsWith('Zombie'))!;
  assert.deepEqual(zombie.target, { type: 'ideas', month: 3, week: 10 });
  const after = buildIndex(dataset, [{ id: 'z', title: 'Zombie', artist: 'The Cranberries' }]);
  assert.deepEqual(after.filter((e) => /^Zombie/.test(e.title)).map((e) => e.group), ['Tes chansons']);
});

test('une semaine se cherche par son numéro', () => {
  assert.deepEqual(titles('semaine 5').slice(0, 6), [1, 2, 3, 4, 5, 6].map((j) => `Semaine 5, jour ${j}`));
  assert.deepEqual(titles('Semaine 12 jour 3'), ['Semaine 12, jour 3']);
  assert.deepEqual(titles('semaine 40'), []);
});

test('accents, pluriels et fautes', () => {
  assert.equal(fold('Déjà ♭3, Fa♯, si bémol'), 'deja b3, fa#, sib');
  assert.ok(near('acord', 'accord', 1) && near('octvae', 'octave', 1) && !near('slap', 'solo', 1));
});
