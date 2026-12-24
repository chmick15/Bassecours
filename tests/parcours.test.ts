import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as alphaTab from '@coderline/alphatab';
import { buildDataset } from '../scripts/build-parcours';
import { SEMAINES } from '../scripts/parcoursContent';
import {
  BASS_SCALES_CATALOG,
  buildErgonomicScalePositions,
  buildScaleExerciseAlphaTex,
  ROOT_OPTIONS,
} from '../src/features/pedagogy/ScalesDidacticLab';

import { addMeasuredPracticeTime, createEmptyCourseProgress, daysPlayedThisWeek, getDueReviewQueue, parseCourseProgressJson, setExerciseOutcome, sourceKey, updateSessionDeclared } from '../src/features/pedagogy/courseProgressStore';
import { FREE_SESSION, isStepDone, pathStatus, practicePaths, stepsOf } from '../src/features/pedagogy/practicePaths';
import { buildSessionSteps, loadStep, nextSession, saveStep, startingBpm } from '../src/features/pedagogy/sessionSteps';

const dataset = buildDataset();
const sessions = dataset.weeks.flatMap((w) => [...w.seances, w.seanceFacultative!]);

/** Lit la partition avec alphaTab, le moteur de l'application, et rend les hauteurs de chaque mesure. */
function readScore(name: string, tex: string): number[][] {
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(tex, new alphaTab.Settings());
  const score = importer.readScore();
  const staff = score.tracks[0].staves[0];
  assert.equal(staff.tuning.length, 4, `${name} : basse 4 cordes attendue`);
  return staff.bars.map((bar, i) => {
    const mb = score.masterBars[i];
    const beats = bar.voices[0].beats;
    const played = beats.reduce((t, b) => t + b.playbackDuration, 0);
    assert.equal(played, mb.calculateDuration(), `${name} : mesure ${i + 1} de mauvaise durée`);
    return beats.flatMap((b) => b.notes.filter((n) => !n.isDead).map((n) => {
      assert.ok(n.fret >= 0 && n.fret <= 17, `${name} : case ${n.fret}`);
      return n.realValue;
    }));
  });
}
const classes = (bar: number[]) => [...new Set(bar.map((p) => p % 12))].sort((a, b) => a - b);
const pc = (...names: string[]) =>
  names.map((n) => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].indexOf(n)).sort((a, b) => a - b);

test('le fichier du parcours correspond au contenu source', () => {
  const file = readFileSync(new URL('../public/data/parcours-basse-v1.json', import.meta.url), 'utf8');
  assert.deepEqual(JSON.parse(file), JSON.parse(JSON.stringify(dataset)), 'lancer : bun run build:parcours');
});

test('26 semaines : 6 séances de 45 minutes et un jour libre', () => {
  assert.equal(dataset.weeks.length, 26);
  const minutes = (v: string) => Number.parseInt(v, 10);
  for (const w of dataset.weeks) {
    assert.equal(w.seances.length, 6);
    for (const s of w.seances) {
      assert.equal(s.dureeMin, 45, s.id);
      const parts = Object.entries(s.repartition!);
      assert.equal(parts.reduce((t, [, v]) => t + minutes(v), 0), 45, s.id);
      const byExercise = s.exercices.reduce((t, e) => t + minutes(e.repetitions), 0);
      const planned = parts
        .filter(([k]) => k === 'exercices' || k === 'oreille' || (k === 'morceau' && s.id.endsWith('J5')))
        .reduce((t, [, v]) => t + minutes(v), 0);
      assert.equal(byExercise, planned, `${s.id} : minutes des exercices`);
    }
  }
  const ids = [...sessions.map((s) => s.id), ...sessions.flatMap((s) => s.exercices.map((e) => e.id))];
  assert.equal(new Set(ids).size, ids.length, 'identifiants en double');
});

test('toutes les mesures du parcours sont justes', () => {
  const seen = new Set<string>();
  for (const s of sessions) for (const e of s.exercices) {
    if (!e.alphaTex || seen.has(e.alphaTex)) continue;
    seen.add(e.alphaTex);
    readScore(`${s.id} ${e.nom}`, e.alphaTex);
  }
  // 4 exercices par semaine, plus une variante de A, B et C chaque semaine.
  for (const w of dataset.weeks) {
    const noms = w.seances.flatMap((x) => x.exercices).filter((e) => e.nom.endsWith('(variante)')).map((e) => e.id!.at(-1));
    assert.ok(['a', 'b', 'c'].every((x) => noms.includes(x)), `S${w.semaine} : variantes ${noms}`);
  }
  for (const e of dataset.bonus![0].exercices) readScore(e.nom, e.alphaTex!);
});

test('chaque gamme du laboratoire contient exactement ses notes', () => {
  for (const scale of BASS_SCALES_CATALOG) for (const root of ROOT_OPTIONS) {
    const pos = buildErgonomicScalePositions(scale, root);
    const allowed = scale.semitones.map((s) => (root.midi + s) % 12).sort((a, b) => a - b);
    for (const kind of ['updown', 'thirds', 'arpeggio', 'groove'] as const) {
      const bars = readScore(`${scale.id} ${root.label} ${kind}`, buildScaleExerciseAlphaTex(scale, root, pos, kind, 80));
      for (const p of classes(bars.flat())) assert.ok(allowed.includes(p), `${scale.id} ${root.label} ${kind}`);
    }
  }
});

test('les accords et gammes annoncés sont ceux qui sont écrits', () => {
  const triads = [pc('C', 'E', 'G'), pc('A', 'C', 'E'), pc('F', 'A', 'C'), pc('G', 'B', 'D')];
  for (const tex of [SEMAINES[10].a.tex, SEMAINES[10].c.tex]) {
    const bars = readScore('S11', `\\tuning G2 D2 A1 E1\n.\n${tex}`);
    bars.forEach((b, i) => assert.deepEqual(classes(b), triads[i % 4], `S11 mesure ${i + 1}`));
  }
  const penta = pc('A', 'C', 'D', 'E', 'G');
  for (const e of [SEMAINES[4].a, SEMAINES[4].b]) {
    assert.deepEqual(classes(readScore(e.nom, `\\tuning G2 D2 A1 E1\n.\n${e.tex}`).flat()), penta);
  }
  assert.deepEqual(classes(readScore('S06', `\\tuning G2 D2 A1 E1\n.\n${SEMAINES[5].a.tex}`).flat()), pc('G', 'A', 'B', 'C', 'D', 'E', 'F#'));
  // Blues : la fondamentale de chaque mesure suit la grille I I I I IV IV I I V IV I V.
  const roots = pc('E').concat(pc('E'), pc('E'), pc('E'), pc('A'), pc('A'), pc('E'), pc('E'), pc('B'), pc('A'), pc('E'), pc('B'));
  assert.deepEqual(readScore('S08', `\\tuning G2 D2 A1 E1\n.\n${SEMAINES[7].b.tex}`).map((b) => b[0] % 12), roots);
  // Transposition : les 4 versions du riff sont identiques à un décalage près.
  const t = readScore('S21', `\\tuning G2 D2 A1 E1\n.\n${SEMAINES[20].a.tex}`);
  const shape = (b: number[]) => b.map((p) => p - b[0]);
  for (let i = 2; i < 8; i++) assert.deepEqual(shape(t[i]), shape(t[i % 2]));
});

test('aucune phrase abîmée ni référence inventée dans le parcours', () => {
  const texts: string[] = [];
  const walk = (o: unknown, key = ''): void => {
    if (typeof o === 'string') { if (!['alphaTex', 'url', 'referenceUrl', 'id'].includes(key)) texts.push(o); }
    else if (Array.isArray(o)) o.forEach((v) => walk(v, key));
    else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => walk(v, k));
  };
  walk(dataset.weeks);
  for (const t of texts) {
    assert.ok(!/undefined|null|NaN| {2}|\s[.,]|#\d{3,}/.test(t), t);
    assert.ok(!/\b(dans|de|vers|sur|du|pour|avec) (et|en|puis)\b|\b(dans|de|vers|sur|du) ?[.,]/.test(t), t);
    assert.ok(!/Hal Leonard|Friedland|Carol Kaye|BassBuzz|Scott/.test(t), t);
  }
});

test('chaque semaine a sa leçon et trois questions bien formées', () => {
  const places = [0, 0, 0];
  for (const w of dataset.weeks) {
    const l = w.lecon!;
    assert.equal(l.etapes.length, 4);
    assert.ok(l.exemple && l.chanson);
    assert.equal(l.quiz.length, 3);
    for (const q of l.quiz) {
      assert.equal(new Set(q.choix).size, 3, q.question);
      assert.ok(q.bonne >= 0 && q.bonne < 3 && q.pourquoi);
      places[q.bonne]++;
    }
  }
  assert.ok(Math.min(...places) >= 15, `bonnes réponses mal réparties : ${places}`);
});

test('le programme ne demande jamais de s’enregistrer', () => {
  assert.ok(!/enregistr/i.test(JSON.stringify(dataset.weeks)));
});

test('chaque séance devient une suite d’étapes dont le total est exact', () => {
  for (const w of dataset.weeks) {
    for (const s of [...w.seances, w.seanceFacultative!]) {
      const steps = buildSessionSteps(w, s);
      assert.equal(steps.reduce((t, x) => t + x.minutes, 0), s.dureeMin, s.id);
      assert.equal(steps[0].kind, 'warmup', s.id);
      assert.equal(new Set(steps.map((x) => x.id)).size, steps.length, `${s.id} : étapes en double`);
      const playable = s.exercices.filter((e) => e.alphaTex).length;
      assert.equal(steps.filter((x) => x.kind === 'exercise').length, playable, s.id);
      if (!s.id.endsWith('-F')) assert.equal(steps.at(-1)!.kind, 'review', s.id);
    }
  }
});

test('reprise : la vitesse suit la dernière réponse, quel que soit le jour', () => {
  let p = createEmptyCourseProgress();
  assert.equal(nextSession(dataset, p)!.session.id, 'S01-J1');
  p = updateSessionDeclared(p, 'S01-J1', { completed: true });
  assert.equal(nextSession(dataset, p)!.session.id, 'S01-J2');
  const [j1, j2] = dataset.weeks[0].seances;
  const [ex, again] = [j1.exercices[0], j2.exercices[0]];
  const [v1, v2, v3] = ex.paliers;
  const t0 = Date.parse('2026-01-01T10:00:00Z');
  const day = 86_400_000;
  assert.equal(startingBpm(p, j1.id, ex, t0), v1);
  p = setExerciseOutcome(p, j1.id, ex.id!, 'reussi', ex.nom, v2, t0);
  assert.equal(startingBpm(p, j2.id, again, t0 + day), v3, 'réussi : palier suivant');
  assert.equal(startingBpm(p, j2.id, again, t0 + 30 * day), v1, 'longue pause : un palier plus bas');
  assert.equal(startingBpm(setExerciseOutcome(p, j2.id, again.id!, 'a_retravailler', '', v3, t0 + day), j1.id, ex, t0 + 2 * day), v3, 'presque : même vitesse');
  assert.equal(startingBpm(setExerciseOutcome(p, j2.id, again.id!, 'difficile', '', v3, t0 + day), j1.id, ex, t0 + 2 * day), v2, 'trop dur : palier du dessous');
  const low = startingBpm(setExerciseOutcome(p, j2.id, again.id!, 'difficile', '', v1, t0 + day), j1.id, ex, t0 + 2 * day);
  assert.ok(low < v1 && low >= 40, 'trop dur au premier palier : encore plus lent');
});

test('révisions : une seule fiche par exercice, et la file se vide', () => {
  for (const s of sessions) for (const e of s.exercices) if (e.alphaTex) assert.match(sourceKey(s.id, e.id!), /^\d\d-(a|b|c|lecture)$/);
  let p = createEmptyCourseProgress();
  const t0 = Date.parse('2026-01-01T10:00:00Z');
  const day = 86_400_000;
  let most = 0;
  dataset.weeks.forEach((w, wi) => [...w.seances, w.seanceFacultative!].forEach((s, di) => {
    const now = t0 + (wi * 7 + di) * day;
    for (const e of s.exercices) if (e.alphaTex) p = setExerciseOutcome(p, s.id, e.id!, 'reussi', e.nom, e.paliers[0], now);
    for (const r of getDueReviewQueue(dataset, p, now).slice(0, 3)) p = setExerciseOutcome(p, r.sessionId, r.exerciseKey, 'reussi', r.exerciseName, 60, now);
    const queue = getDueReviewQueue(dataset, p, now);
    assert.equal(new Set(queue.map((r) => sourceKey(r.sessionId, r.exerciseKey))).size, queue.length);
    most = Math.max(most, queue.length);
  }));
  assert.ok(most <= 12, `jusqu’à ${most} révisions en retard`);
});

/** Lit une partition à plusieurs pistes et vérifie la durée de chaque mesure. */
function readBand(name: string, tex: string) {
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(tex, new alphaTab.Settings());
  const score = importer.readScore();
  for (const t of score.tracks) {
    assert.equal(t.staves[0].bars.length, score.masterBars.length, `${name} ${t.name}`);
    t.staves[0].bars.forEach((b, i) => {
      const length = b.voices[0].beats.reduce((n, x) => n + x.playbackDuration, 0);
      assert.ok(Math.abs(length - score.masterBars[i].calculateDuration()) <= 2, `${name} ${t.name} mesure ${i + 1}`);
    });
  }
  return score;
}

test('un morceau original complet chaque semaine, jouable en entier dès le premier jour', () => {
  const NOTES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, 'F#': 6, G: 7, A: 9, B: 11 };
  assert.equal(new Set(dataset.weeks.map((w) => w.morceauIntegre!.titre)).size, 26);
  for (const w of dataset.weeks) {
    const { versions } = w.morceauIntegre!;
    assert.equal(versions[0].id, 'simple');
    assert.ok(versions.some((v) => v.id === 'entier'));
    for (const v of versions) {
      const score = readBand(`S${w.semaine} ${v.id}`, v.alphaTex);
      const [bass, keys, drums] = score.tracks.map((t) => t.staves[0]);
      assert.deepEqual([bass, keys, drums].map((x) => x.isPercussion), [false, false, true]);
      if (!v.id.startsWith('section')) assert.ok(score.masterBars.length >= 33, `S${w.semaine} : morceau trop court`);
      bass.bars.forEach((b, i) => {
        const first = b.voices[0].beats[0];
        if (first.text === '?') return assert.equal(first.notes.length, i === bass.bars.length - 1 ? 1 : 0);
        const m = /^([A-G]#?)(m?)$/.exec(first.text!)!;
        const root = NOTES[m[1]];
        const [r, third, fifth, seventh] = [0, m[2] ? 3 : 4, 7, 10].map((x) => (root + x) % 12);
        const heard = new Set(keys.bars[i].voices[0].beats.flatMap((x) => x.notes.map((n) => n.realValue % 12)));
        for (const p of heard) assert.ok([r, third, fifth, seventh].includes(p), `S${w.semaine} ${v.id} mesure ${i + 1} : accord ${first.text}`);
        assert.ok(heard.has(third), `S${w.semaine} ${v.id} mesure ${i + 1} : tierce absente`);
        const played = b.voices[0].beats.find((x) => x.notes.length);
        if (played) assert.equal(played.notes[0].realValue % 12, r, `S${w.semaine} ${v.id} mesure ${i + 1} : la basse commence par la fondamentale`);
        if (w.semaine === 1) for (const x of b.voices[0].beats) for (const n of x.notes) assert.equal(n.fret, 0);
      });
    }
  }
  for (const s of dataset.weeks[0].seances) for (const e of s.exercices) if (e.alphaTex) {
    assert.ok(!/(^|[ |])[1-9]\d*\.[1-4]/m.test(e.alphaTex.split('\n').at(-1)!), `${s.id} ${e.nom} : une case est demandée avant la main gauche`);
  }
});

test('bases ajoutées : mineure naturelle, notes liées et glissés ; slap hors programme', () => {
  const tex = (e: { tex: string }) => `\\tuning G2 D2 A1 E1\n.\n${e.tex}`;
  const minor = readScore('S09', tex(SEMAINES[8].a));
  assert.deepEqual(classes(minor.slice(0, 4).flat()), pc('A', 'B', 'C', 'D', 'E', 'F', 'G'));
  assert.deepEqual(classes(minor.slice(4).flat()), pc('D', 'E', 'F', 'G', 'A', 'A#', 'C'));
  let hammers = 0; let slides = 0;
  for (const e of [SEMAINES[14].a, SEMAINES[14].b, SEMAINES[14].c]) {
    const importer = new alphaTab.importer.AlphaTexImporter();
    importer.initFromString(tex(e), new alphaTab.Settings());
    for (const b of importer.readScore().tracks[0].staves[0].bars) for (const x of b.voices[0].beats) for (const n of x.notes) {
      const next = x.nextBeat?.notes[0];
      if (n.isHammerPullOrigin) { hammers++; assert.equal(n.hammerPullDestination?.string, n.string, e.nom); }
      if (n.slideOutType !== alphaTab.model.SlideOutType.None) { slides++; assert.equal(next?.string, n.string, e.nom); assert.equal(Math.abs(next!.fret - n.fret), 2); }
    }
  }
  assert.ok(hammers >= 16 && slides >= 8, `${hammers} liaisons, ${slides} glissés`);
  for (const w of dataset.weeks) for (const x of w.seances) assert.ok(!/slap/i.test(JSON.stringify(x)), x.id);
});

test('la difficulté monte sans saut brutal', () => {
  // Notes par seconde à la vitesse visée, en moyenne sur A, B et C.
  const load = SEMAINES.map((w) => [w.a, w.b, w.c].reduce((t, e) => {
    const bars = readScore(e.nom, `\\tuning G2 D2 A1 E1\n.\n${e.tex}`);
    return t + (bars.flat().length / (bars.length * 4)) * (e.bpm[1] / 60);
  }, 0) / 3);
  load.forEach((x, i) => {
    assert.ok(x <= 2.7, `S${i + 1} : ${x.toFixed(2)} notes par seconde`);
    const before = Math.max(...load.slice(Math.max(0, i - 3), i), 1.2);
    assert.ok(x <= before * 1.6, `S${i + 1} : ${x.toFixed(2)} après ${before.toFixed(2)}`);
  });
});

test('parcours libres : chaque exercice est juste, et la progression se suit', () => {
  const paths = practicePaths(dataset);
  assert.deepEqual(paths.map((p) => [p.id, stepsOf(p).length]), [['rythme', 30], ['gammes', 16], ['technique', 30], ['morceaux', 26]]);
  const ids = paths.flatMap((p) => stepsOf(p).flatMap((s) => [s.id, ...s.exercices.map((e) => e.id)]));
  assert.equal(new Set(ids).size, ids.length);
  for (const p of paths) for (const s of stepsOf(p)) {
    assert.ok(s.infos.length && s.erreur && s.critere && s.valide.every((id) => s.exercices.some((e) => e.id === id)), s.id);
    for (const e of s.exercices) {
      assert.ok(e.paliers.length >= 3 && e.paliers.every((v, i) => i === 0 || v > e.paliers[i - 1]), e.id);
      if (p.id !== 'morceaux') readBand(e.id, e.alphaTex);
    }
  }
  // Rythme : les attaques écrites sont celles qu'on entend, y compris les liaisons (rythme 9 : rien sur le 1 de la deuxième mesure).
  const tie = readBand('r09', stepsOf(paths[0])[8].exercices[1].alphaTex).tracks[0].staves[0].bars[1].voices[0].beats[0];
  assert.ok(tie.notes[0].isTieDestination);
  const signatures = new Set(stepsOf(paths[0]).map((s) => { const b = readBand(s.id, s.exercices[1].alphaTex).masterBars[0]; return `${b.timeSignatureNumerator}/${b.timeSignatureDenominator}`; }));
  assert.deepEqual([...signatures].sort(), ['12/8', '3/4', '4/4', '5/4', '6/8', '7/8']);

  let progress = createEmptyCourseProgress();
  const [first, second] = stepsOf(paths[0]);
  assert.equal(pathStatus(paths[0], progress).next.id, first.id);
  progress = setExerciseOutcome(progress, FREE_SESSION, first.exercices[0].id, 'reussi', '', 60);
  assert.ok(!isStepDone(first, progress), 'écouter ne suffit pas');
  progress = setExerciseOutcome(progress, FREE_SESSION, first.valide[0], 'reussi', '', 60);
  assert.ok(isStepDone(first, progress));
  assert.equal(pathStatus(paths[0], progress).next.id, second.id);
  assert.equal(pathStatus(paths[0], progress, 'r15').next.id, 'r15', 'qui saute des étapes n’est pas renvoyé en arrière');
  assert.equal(pathStatus(paths[0], progress, 'r29').level, 1, 'ouvrir une étape difficile ne fait pas monter de niveau');
  for (const s of paths[0].niveaux[0].etapes) progress = setExerciseOutcome(progress, FREE_SESSION, s.valide[0], 'reussi', '', 60);
  assert.equal(pathStatus(paths[0], progress).level, 2);
  assert.equal(startingBpm(progress, FREE_SESSION, first.exercices[1]), first.exercices[1].paliers.find((v) => v > 60));
  assert.equal(getDueReviewQueue(dataset, progress, Date.now() + 99 * 86_400_000).length, 0, 'jamais mélangé aux révisions du programme');
  assert.equal(nextSession(dataset, progress)!.session.id, 'S01-J1', 'le programme attend');
});

test('gammes du parcours : chaque exercice reste dans ses notes', () => {
  const degrees: Record<string, number> = { '1': 0, '2': 2, '♭3': 3, '3': 4, '4': 5, '♭5': 6, '5': 7, '♭6': 8, '6': 9, '♭7': 10, '7': 11 };
  const roots: Record<string, number> = { g01: 9, g03: 7, g04: 7, g05: 9, g07: 9, g09: 7, g11: 9, g12: 9 };
  const steps = stepsOf(practicePaths(dataset)[1]);
  assert.deepEqual(steps.slice(0, 3).map((s) => s.nom), ['Pentatonique mineure', 'Gamme majeure', 'Accords majeurs et mineurs']);
  for (const [id, root] of Object.entries(roots)) {
    const s = steps.find((x) => x.id === id)!;
    const allowed = s.infos[0].texte.split(' ').map((d) => (degrees[d] + root) % 12);
    const heard = classes(readScore(s.nom, s.exercices[0].alphaTex).flat());
    if (s.id !== 'g04') for (const p of heard) assert.ok(allowed.includes(p), `${s.nom} : ${p}`);
  }
});

test('gammes de l’outil : noms de notes justes et doigté dans une seule position', () => {
  const major = BASS_SCALES_CATALOG.find((s) => s.id === 'major')!;
  const inE = buildErgonomicScalePositions(major, ROOT_OPTIONS.find((r) => r.label === 'E')!).map((p) => p.noteFr);
  assert.deepEqual(inE, ['Mi', 'Fa#', 'Sol#', 'La', 'Si', 'Do#', 'Ré#', 'Mi']);
  for (const scale of BASS_SCALES_CATALOG) for (const root of ROOT_OPTIONS) {
    const pos = buildErgonomicScalePositions(scale, root);
    const frets = pos.map((p) => p.fret);
    assert.ok(Math.max(...frets) - Math.min(...frets) <= 4, `${scale.id} ${root.label}`);
    pos.forEach((p, i) => assert.ok(i === 0 || p.stringNum <= pos[i - 1].stringNum, `${scale.id} ${root.label}`));
  }
});

test('un jour d’entraînement libre compte, et la sauvegarde le garde', () => {
  let p = createEmptyCourseProgress();
  p = addMeasuredPracticeTime(p, FREE_SESSION, 200);
  assert.equal(daysPlayedThisWeek(p), 0);
  p = addMeasuredPracticeTime(p, FREE_SESSION, 200);
  assert.equal(daysPlayedThisWeek(p), 1);
  assert.equal(daysPlayedThisWeek(parseCourseProgressJson(JSON.stringify(p)).state!), 1);
  assert.equal(daysPlayedThisWeek(parseCourseProgressJson(JSON.stringify({ ...p, days: undefined })).state!), 0, 'ancienne sauvegarde');
});

test('aucun exercice n’est recopié d’une semaine à l’autre', () => {
  const seen = new Map<string, string>();
  for (const w of dataset.weeks) {
    const mine = new Set<string>();
    for (const x of w.seances) for (const e of x.exercices) {
      if (!e.alphaTex || e.nom.startsWith('Rappel')) continue;
      mine.add(e.alphaTex.split('\n').at(-1)!.replace(/\{[^}]*\}/g, ''));
    }
    for (const body of mine) {
      assert.ok(!seen.has(body), `S${w.semaine} reprend ${seen.get(body)}`);
      seen.set(body, `S${w.semaine}`);
    }
  }
  const songs = dataset.weeks.flatMap((w) => w.morceauIntegre!.versions.filter((v) => v.id.startsWith('section')).map((v) => v.alphaTex.split('\\track "Accords"')[0].split('\n').at(-2)!));
  assert.equal(new Set(songs).size, songs.length, 'deux morceaux ont la même section');
});

test('chaque séance garde sa propre étape', () => {
  const store = new Map<string, string>([['basscours_etape_seance_v1', JSON.stringify({ id: 'S01-J2', step: 4 })]]);
  (globalThis as { window?: unknown }).window = { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) } };
  assert.equal(loadStep('S01-J2'), 4, 'ancien format lu');
  saveStep('S01-J4', 1);
  assert.deepEqual([loadStep('S01-J2'), loadStep('S01-J4')], [4, 1], 'regarder un autre jour n’efface rien');
  saveStep('S01-J2', 0);
  assert.deepEqual([loadStep('S01-J2'), loadStep('S01-J4')], [0, 1]);
  delete (globalThis as { window?: unknown }).window;
});
