import assert from 'node:assert/strict';
import { conseil, ecrire, RYTHMES } from '../src/features/pedagogy/maLigne.ts';
import { readRepertoire, saveRepertoire, songsOfDay } from '../src/features/pedagogy/repertoire.ts';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as alphaTab from '@coderline/alphatab';
import { ETAPES } from '../scripts/slapGuide';
import { buildDataset } from '../scripts/build-parcours';
import { DEFIS, ORCHESTRE } from '../scripts/defis';
import { JOUR_6, PLUS_LOIN } from '../scripts/plusLoin';
import { SEMAINES } from '../scripts/parcoursContent';
import {
  BASS_SCALES_CATALOG,
  buildErgonomicScalePositions,
  buildScaleExerciseAlphaTex,
  ROOT_OPTIONS,
} from '../src/features/pedagogy/ScalesDidacticLab';

import { addMeasuredPracticeTime, canUndoReset, createEmptyCourseProgress, createProgressWriter, daysPlayedThisWeek, dueQuizKeys, openCourseProgress, recordEarAnswer, recordEarScore, recordQuizAnswer, getDueReviewQueue, loadCourseProgress, parseCourseProgressJson, resetProgress, saveCourseProgress, setExerciseOutcome, sourceKey, undoReset, updateSessionDeclared } from '../src/features/pedagogy/courseProgressStore';
import { judgeString } from '../src/lib/bassPitchDetector';
import { clickCounts } from '../src/lib/clickGuard';
import { FREE_SESSION, isStepDone, pathStatus, practicePaths, stepsOf } from '../src/features/pedagogy/practicePaths';
import { MONTH_CHECK, REAL_SONG_ROADMAP } from '../src/features/pedagogy/courseModel';
import { earPlan, earQuestion, oldPlan, previews, rhythmPlan, weighted } from '../src/features/pedagogy/earTraining';
import { closeComeback, comeback, fragileItems, songToReplay } from '../src/features/pedagogy/replay';
import { bassOnly, firstSeen, signsOf } from '../src/features/pedagogy/rhythmSigns';
import { noteNames } from '../src/components/NeckGuide';
import { staffStep } from '../src/components/ScoreStrip';
import { beatText } from '../src/components/RhythmGuide';
import { staffNotes } from '../src/components/StaffHelp';
import { quizForDay } from '../src/features/pedagogy/LessonBoost';
import { playsFromMemory, buildExerciseContext, buildSessionSteps, dayToRedo, memoryToRedo, playedOnce, isMonthCheck, loadStep, monthCheckBpm, monthReport, nextSession, saveStep, startingBpm, weekChallenge, withFragileRecall, weekSpeed } from '../src/features/pedagogy/sessionSteps';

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
/** La ligne de basse, même quand une batterie et des accords l'accompagnent. */
const bassLine = (tex: string) => bassOnly(tex).split('\n').at(-1)!;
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
  // Une semaine refaite n'écrit plus « variante » : elle change la ligne, et le dit dans le titre.
  for (const w of dataset.weeks) {
    if (w.seances.every((x) => x.guidee)) {
      for (const k of ['a', 'b', 'c']) {
        const same = w.seances.flatMap((x) => x.exercices).filter((e) => e.id.endsWith(`-${k}`));
        assert.ok(same.length >= 2 && new Set(same.map((e) => bassLine(e.alphaTex!))).size === same.length && new Set(same.map((e) => e.nom)).size === same.length, `S${w.semaine} ${k} : ligne ou titre répété`);
      }
      continue;
    }
    const noms = w.seances.flatMap((x) => x.exercices).filter((e) => e.nom.endsWith('(variante)')).map((e) => e.id!.at(-1));
    assert.ok(['a', 'b', 'c'].every((x) => noms.includes(x)), `S${w.semaine} : variantes ${noms}`);
  }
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
  for (const s of sessions) for (const e of s.exercices) if (e.alphaTex) assert.match(sourceKey(s.id, e.id!), /^\d\d-(a|b|c|lecture|defi|vitesse)$/);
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
      let silent = 0;
      bass.bars.forEach((b, i) => {
        const first = b.voices[0].beats[0];
        if (first.text === '?') return assert.equal(first.notes.length, i === bass.bars.length - 1 ? 1 : 0);
        const m = /^([A-G]#?)(m?)$/.exec(first.text!)!;
        const root = NOTES[m[1]];
        const [r, third, fifth, seventh] = [0, m[2] ? 3 : 4, 7, 10].map((x) => (root + x) % 12);
        const heard = new Set(keys.bars[i].voices[0].beats.flatMap((x) => x.notes.map((n) => n.realValue % 12)));
        // Passages « basse et batterie » : le clavier se tait, jamais plus de 8 mesures.
        if (!heard.size) { silent++; return; }
        for (const p of heard) assert.ok([r, third, fifth, w.semaine === 22 && !m[2] && m[1] !== 'D' ? (root + 11) % 12 : seventh].includes(p), `S${w.semaine} ${v.id} mesure ${i + 1} : accord ${first.text}`);
        assert.ok(heard.has(third), `S${w.semaine} ${v.id} mesure ${i + 1} : tierce absente`);
        const played = b.voices[0].beats.find((x) => x.notes.length);
        if (played) assert.equal(played.notes[0].realValue % 12, r, `S${w.semaine} ${v.id} mesure ${i + 1} : la basse commence par la fondamentale`);
        if (w.semaine === 1) for (const x of b.voices[0].beats) for (const n of x.notes) assert.equal(n.fret, 0);
      });
      assert.ok(silent <= 8 && (silent === 0 || [14, 17, 24].includes(w.semaine)), `S${w.semaine} ${v.id} : ${silent} mesures sans accords`);
    }
  }
  for (const s of dataset.weeks[0].seances) for (const e of s.exercices) if (e.alphaTex) {
    assert.ok(!/(^|[ |])[1-9]\d*\.[1-4]/m.test(bassLine(e.alphaTex)), `${s.id} ${e.nom} : une case est demandée avant la main gauche`);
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
    const bars = readScore(e.nom, `\\tuning G2 D2 A1 E1\n.\n${e.mesure ? `\\ts (${e.mesure}) ` : ''}${e.tex}`);
    return t + (bars.flat().length / (bars.length * 4)) * (e.bpm[1] / 60);
  }, 0) / 3);
  load.forEach((x, i) => {
    assert.ok(x <= 2.7, `S${i + 1} : ${x.toFixed(2)} notes par seconde`);
    const before = Math.max(...load.slice(Math.max(0, i - 3), i), 1.2);
    assert.ok(x <= before * 1.6, `S${i + 1} : ${x.toFixed(2)} après ${before.toFixed(2)}`);
  });
});

test('slap : le pouce sur les graves, l’index sur les aigus, et chaque mesure tient dans son accord', () => {
  const steps = stepsOf(practicePaths(dataset).find((p) => p.id === 'slap')!);
  const tones: Record<string, string[]> = { Em: ['E', 'G', 'B'], Em7: ['E', 'G', 'B', 'D'], Am: ['A', 'C', 'E'], Am7: ['A', 'C', 'E', 'G'], Dm7: ['D', 'F', 'A', 'C'], G: ['G', 'B', 'D'], C: ['C', 'E', 'G'], D: ['D', 'F#', 'A'], E: ['E', 'G#', 'B'], Bm: ['B', 'D', 'F#'], Gm: ['G', 'A#', 'D'], Cm: ['C', 'D#', 'G'], Eb: ['D#', 'G', 'A#'], F: ['F', 'A', 'C'] };
  for (const { etapes } of ETAPES) for (const x of etapes) for (const set of [x.exercice, x.musique, x.seul]) for (const [chord] of set) assert.ok(tones[chord], `${x.id} : ${chord}`);
  for (const s of steps) {
    assert.equal(s.exercices.length, 4);
    const src = ETAPES.flatMap((n) => n.etapes).find((x) => x.id === s.id)!;
    for (const [k, set] of [[1, src.exercice], [2, src.musique], [3, src.seul]] as const) {
      const score = readBand(s.exercices[k].id, s.exercices[k].alphaTex);
      const bars = score.tracks[0].staves[0].bars;
      assert.equal(score.tracks[0].playbackInfo.program, 36, 'le son slappé');
      bars.forEach((b, i) => {
        const beats = b.voices[0].beats;
        const [chord] = set[i % set.length];
        assert.equal(beats.reduce((t, x) => t + x.playbackDuration, 0), 3840, `${s.exercices[k].id} mesure ${i + 1}`);
        const first = beats.flatMap((x) => x.notes).find((n) => !n.isDead)!;
        assert.ok(tones[chord].includes(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][first.realValue % 12]), `${s.exercices[k].id} mesure ${i + 1} : ${first.realValue} sur ${chord}`);
        for (const x of beats) if (x.notes.length) {
          const n = x.notes[0];
          // alphaTab compte les cordes depuis la plus grave.
          if (x.text === 'P') assert.ok(n.string >= 3, `${s.exercices[k].id} : l’index tire une corde aiguë`);
          if (x.text === 'S') assert.ok(n.string <= (['l03', 'l10', 'l11', 'l15'].includes(s.id) ? 3 : 2), `${s.exercices[k].id} : le pouce frappe une corde grave`);
          const linked = n.isHammerPullDestination || Boolean(n.slideOrigin);
          if (k < 3) assert.equal(!x.text, linked, `${s.exercices[k].id} mesure ${i + 1} : chaque attaque a son geste`);
          else assert.ok(!x.text, `${s.exercices[k].id} : plus aucune lettre`);
        }
        const frets = beats.flatMap((x) => x.notes.filter((n) => !n.isDead && n.fret > 0).map((n) => n.fret));
        if (frets.length) assert.ok(Math.max(...frets) - Math.min(...frets) <= 4, `${s.exercices[k].id} mesure ${i + 1} : trop grand écart`);
      });
    }
    assert.ok(src.sources.length > 0 && src.sources.every((x) => x.url || /livre/.test(x.nom)), `${s.id} : aucune règle sans source`);
    assert.ok(!/https?:|D’après/.test(JSON.stringify(s)), `${s.id} : rien ne renvoie dehors`);
    for (const t of [s.bref!, ...s.gestes!.map((g) => g.texte)]) assert.ok(t.length <= 230, `${s.id} : ${t}`);
    for (const g of s.gestes!) assert.ok(g.titre.length <= 45, g.titre);
  }
});

test('parcours libres : chaque exercice est juste, et la progression se suit', () => {
  const paths = practicePaths(dataset);
  assert.deepEqual(paths.map((p) => [p.id, stepsOf(p).length]), [['rythme', 48], ['gammes', 16], ['technique', 30], ['slap', 22], ['morceaux', 29]]);
  const ids = paths.flatMap((p) => stepsOf(p).flatMap((s) => [s.id, ...s.exercices.map((e) => e.id)]));
  assert.equal(new Set(ids).size, ids.length);
  for (const p of paths) for (const s of stepsOf(p)) {
    assert.ok((s.infos.length || s.rythme || s.gestes) && s.erreur && s.critere && s.valide.every((id) => s.exercices.some((e) => e.id === id)), s.id);
    for (const e of s.exercices) {
      assert.ok(e.paliers.length >= 3 && e.paliers.every((v, i) => i === 0 || v > e.paliers[i - 1]), e.id);
      if (p.id !== 'morceaux') readBand(e.id, e.alphaTex);
    }
  }
  // Rythme : les attaques écrites sont celles qu'on entend, y compris les liaisons (rythme 9 : rien sur le 1 de la deuxième mesure).
  const tie = readBand('r09', stepsOf(paths[0]).find((s) => s.id === 'r09')!.exercices[1].alphaTex).tracks[0].staves[0].bars[1].voices[0].beats[0];
  assert.ok(tie.notes[0].isTieDestination);
  const signatures = new Set(stepsOf(paths[0]).map((s) => { const b = readBand(s.id, s.exercices[1].alphaTex).masterBars[0]; return `${b.timeSignatureNumerator}/${b.timeSignatureDenominator}`; }));
  assert.deepEqual([...signatures].sort(), ['12/8', '2/4', '3/4', '4/4', '5/4', '6/8', '7/8', '9/8']);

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

test('doigts du programme : chaque note en a un, jouable, et les leçons sont respectées', () => {
  const score = (tex: string) => { const x = new alphaTab.importer.AlphaTexImporter(); x.initFromString(tex, new alphaTab.Settings()); return x.readScore().tracks[0].staves[0]; };
  const lines = dataset.weeks.flatMap((w) => [...w.seances.flatMap((x) => x.exercices.filter((e) => e.alphaTex).map((e) => ({ id: e.id, tex: e.alphaTex! }))), ...w.morceauIntegre!.versions.map((v) => ({ id: `m${w.semaine}-${v.id}`, tex: v.alphaTex }))]);
  const clashes = new Set<string>();
  for (const { id, tex } of lines) score(tex).bars.forEach((b, i) => {
    const notes = b.voices[0].beats.flatMap((x) => x.notes.filter((n) => !n.isDead && !n.isTieDestination));
    for (const n of notes) {
      const finger = Number(n.leftHandFinger);
      if (id.endsWith('lecture') || n.fret === 0) assert.ok(finger < 1, `${id} mesure ${i + 1} : un doigt en trop`);
      else assert.ok(finger >= 1 && finger <= 4, `${id} mesure ${i + 1} : case ${n.fret} sans doigt`);
      // Un glissé garde le même doigt.
      if (n.slideTarget) assert.equal(Number(n.slideTarget.leftHandFinger), finger, `${id} : glissé`);
    }
    const slides = notes.some((n) => n.slideTarget || n.slideOrigin);
    if (!slides && !id.endsWith('lecture')) for (const p of notes) for (const q of notes) if (p.string === q.string && p.fret > q.fret && q.fret > 0 && Number(p.leftHandFinger) <= Number(q.leftHandFinger)) clashes.add(id.replace(/-.*/, ''));
  });
  // Deux approches lointaines demandent vraiment de déplacer la main : partout ailleurs, aucun croisement.
  assert.ok(clashes.size <= 2, [...clashes].join());
  const fingers = (id: string, n: number) => score(lines.find((l) => l.id === id)!.tex).bars.flatMap((b) => b.voices[0].beats.flatMap((x) => x.notes.map((k) => Number(k.leftHandFinger)))).slice(0, n).join('');
  assert.equal(fingers('s06-j1-a', 8), '24124134', 'gamme majeure : on commence avec le majeur');
  assert.equal(fingers('s09-j1-a', 8), '13413413', 'gamme mineure : on commence avec l’index');
  assert.equal(fingers('s04-j1-a', 4), '1343', 'fondamentale, quinte, octave');
  assert.ok(!/4/.test(fingers('s15-j1-a', 24)), 'semaine 15 : index case 5, annulaire case 7');
});

test('séance guidée : les trois premiers mois refaits, le geste avant de jouer, les mêmes minutes', () => {
  const guided = dataset.weeks.flatMap((w) => w.seances).filter((x) => x.guidee);
  assert.deepEqual(guided.map((x) => x.id), Array.from({ length: 26 }, (_, i) => i + 1).flatMap((n) => [1, 2, 3, 4, 5, 6].map((j) => `S${String(n).padStart(2, '0')}-J${j}`)), 'les 26 semaines sont refaites');
  let compared = 0;
  for (const x of guided) {
    assert.ok(x.guidee!.aujourdhui.length < 200 && (x.guidee!.comprendre?.texte.length ?? 0) < 260 && x.guidee!.morceau.length < 260, 'textes courts');
    // Le plan de la leçon est celui du vrai morceau de la semaine.
    const plan = x.guidee!.comprendre?.plan;
    if (plan) {
      const song = dataset.weeks[Number(x.id.slice(1, 3)) - 1].morceauIntegre!.versions.find((v) => v.id === 'entier')!;
      const marks = [...song.alphaTex.split('\\track "Accords"')[0].matchAll(/\\section "([^"]+)"/g)].map((m) => m[1]).filter((m) => m !== 'Intro' && m !== 'Fin');
      assert.deepEqual(plan.map((p) => p.nom), marks, 'le plan du morceau');
    }
    assert.equal(Boolean(x.guidee!.comprendre), x.id.endsWith('J1'), 'une notion nouvelle le jour 1 seulement');
    const known = dataset.weeks[Number(x.id.slice(1, 3)) - 1].morceauIntegre!.versions.map((v) => v.id);
    // Le jour du concert, les morceaux du mois remplacent celui de la semaine.
    assert.equal(Boolean(x.guidee!.versions.length && x.guidee!.morceau), !x.defi, x.id);
    assert.ok( x.guidee!.versions.every((v) => known.includes(v)), x.id);
    for (const e of x.exercices.filter((k) => k.alphaTex)) {
      // Un rappel se joue de mémoire : la partition est cachée, et le geste n'est pas montré avant.
      const recall = e.nom.startsWith('Rappel');
      assert.equal(!e.guide, recall, e.id);
      // Le bilan du mois compare une vitesse : là, la partition reste visible.
      if (!/^s20-j\d-(a|b|c|defi)$/.test(e.id)) assert.equal(playsFromMemory(e), recall && !/^Ton bilan du mois/.test(e.description) && !e.id.endsWith('lecture'), e.id);
      assert.ok(e.description.length < 200 && (e.guide?.gestes ?? []).every((g) => g.titre.length < 45 && g.texte.length < 220), `${e.id} : textes courts`);
      // Le pouce est toujours dessiné à sa place : micro pour Mi, corde de Mi pour La et Ré, corde de La pour Sol.
      for (const { dessin } of e.guide?.gestes ?? []) if (dessin.type === 'droite') assert.equal(dessin.pouce, ({ 4: 'micro', 3: 4, 2: 4, 1: 3 } as Record<number, unknown>)[dessin.corde], e.id);
      const [bass, keys, drums] = readBand(e.id, e.alphaTex!).tracks.map((t) => t.staves[0]);
      assert.ok(drums.isPercussion, `${e.id} : pas de batterie`);
      bass.bars.forEach((b, i) => {
        const chord = new Set(keys.bars[i].voices[0].beats.flatMap((k) => k.notes.map((n) => n.realValue % 12)));
        // La7 au piano : Mi, Sol, Do#. C'est la basse qui joue le La.
        const rootless = [...chord].sort((p, q) => p - q).join();
        if (rootless === '1,4,7') chord.add(9);
        if (rootless === '0,6,9') chord.add(2);
        b.voices[0].beats.forEach((k, j) => {
          if (k.isRest) return;
          if (j === 0) assert.ok(chord.has(k.notes[0].realValue % 12), `${e.id} mesure ${i + 1}`);
        });
      });
      const played = bass.bars.flatMap((b) => b.voices[0].beats).flatMap((k) => k.notes.filter((n) => !n.isTieDestination).map((n) => ({ corde: 5 - n.string, case: n.fret, doigt: n.leftHandFinger as number, mot: k.text })));
      const left = played.some((n) => n.case > 0);
      const reading = e.id.endsWith('-lecture') && x.id !== 'S01-J4';
      if (!left) assert.ok(played.every((n) => (reading ? !n.mot : ['index', 'majeur'].includes(n.mot!))), e.id);
      if (!e.guide) continue;
      // Le doigt dessiné est celui de la partition ; en lecture, la partition ne le donne pas.
      if (left) for (const n of played.filter((k) => k.case > 0)) assert.equal(n.doigt >= 1 && n.doigt <= 4, !reading, `${e.id} : doigt`);
      for (const { dessin } of e.guide.gestes) if (dessin.type === 'manche' && !reading) for (const i of dessin.montre) {
        const shown: { corde: number; case: number; doigt: number } = dessin.notes[i];
        // La même case peut servir à deux accords, avec deux doigts : l'un des deux doit être le bon.
        const same = played.filter((n) => n.corde === shown.corde && n.case === shown.case);
        // Une réserve pour inventer se joue dans les mesures vides : sa position peut différer de la ligne écrite.
        const reserve = e.alphaTex!.includes('"À toi"');
        if (same.length && shown.case && !reserve && ++compared) assert.ok(same.some((n) => n.doigt === shown.doigt), `${e.id} : case ${shown.case}`);
      }
      // Une mesure de rythme dessinée dure quatre temps, et se compte comme elle s'écrit.
      for (const { dessin } of e.guide.gestes) if (dessin.type === 'rythme') {
        const long = (n: { valeur: number; point?: boolean; triolet?: boolean }) => n.valeur * (n.point ? 1.5 : 1) * (n.triolet ? 2 / 3 : 1);
        assert.equal(Math.round(dessin.notes.reduce((t, n) => t + long(n), 0) * 100) / 100, e.guide.suite.signature ? (e.guide.suite.signature[0] * 4) / e.guide.suite.signature[1] : 4, `${e.id} : une mesure entière`);
        assert.equal(dessin.temps.flatMap((b) => b.cases).filter((c) => c.etat === 'note').length, dessin.notes.filter((n) => !n.silence && !n.tenue).length, `${e.id} : autant de notes`);
      }
      // À l'oreille, le dernier geste est un essai, et ce n'est jamais une phrase de l'exercice.
      const essai = e.guide!.gestes.at(-1)!.dessin;
      const oreille = /^s20-j\d-(a|b|c|defi)$/.test(e.id);
      assert.equal(essai.type, oreille ? 'oreille' : 'suite', e.id);
      if (essai.type === 'oreille') {
        assert.ok(playsFromMemory(e) && e.guide!.gestes.every((g) => g.dessin.type !== 'suite'), `${e.id} : la réponse est cachée`);
        const open: Record<number, number> = { 1: 43, 2: 38, 3: 33, 4: 28 };
        const phrase = essai.suite.map((i) => open[essai.notes[i].corde] + essai.notes[i].case).join();
        if (essai.suite.length > 2) for (const b of bass.bars) assert.notEqual(b.voices[0].beats.flatMap((k) => k.notes.map((n) => n.realValue)).join(), phrase, `${e.id} : l’essai donne la réponse`);
      }
      const NAMES = ['Do', 'Do#', 'Ré', 'Ré#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
      const extrait = e.guide.suite.extrait;
      if (extrait) {
        assert.equal(extrait.total, bass.bars.length, e.id);
        assert.ok(extrait.pourquoi.length > 20 && extrait.pourquoi.length < 130, `${e.id} : dire pourquoi ces mesures`);
        const bar = (i: number) => JSON.stringify(bass.bars[i].voices[0].beats.map((k) => [k.playbackDuration, k.notes.map((n) => n.realValue)]));
        if (/5 à 8 rejouent/.test(extrait.pourquoi)) for (let i = 0; i < 4; i++) assert.equal(bar(i), bar(i + 4), `${e.id} : mesure ${i + 5}`);
      }
      (extrait?.numeros ?? [1, 2]).forEach((n, m) => bass.bars[n - 1].voices[0].beats.forEach((k, j) => {
        const shown = e.guide!.suite.mesures[m][j];
        // Le numéro écrit est bien celui de la note, compté depuis l'accord de la mesure.
        if (shown.degre === '→') {
          const next = bass.bars[n % bass.bars.length].voices[0].beats[0].notes[0].realValue;
          assert.ok([1, 11].includes((k.notes[0].realValue - next + 24) % 12), `${e.id} : approche`);
        } else if (shown.degre) {
          const chord = e.guide!.suite && /\\track "Accords"/.test(e.alphaTex!) ? new Set(keys.bars[n - 1].voices[0].beats.flatMap((b) => b.notes.map((x) => x.realValue % 12))) : new Set<number>();
          const root = (k.notes[0].realValue - ({ 1: 0, 2: 2, '♭3': 3, 3: 4, 4: 5, 5: 7, 6: 9, '♭7': 10, 7: 11, '♯4': 6 } as Record<string, number>)[shown.degre.replace(/[()]/g, '')] + 24) % 12;
          // Ré7 au piano n'a pas de Ré : la quinte suffit à le reconnaître.
          assert.ok(chord.has((root + 7) % 12) && (chord.has(root) || chord.has((root + 10) % 12)), `${e.id} : numéro ${shown.degre}`);
        }
        const toc = !k.isRest && k.notes[0].isDead;
        assert.equal(shown.midi, k.isRest || toc ? null : k.notes[0].realValue, e.id);
        // Un arc ou un glissé dessiné est bien joué lié sur la grande partition.
        if (!k.isRest) assert.deepEqual([Boolean(shown.lie), Boolean(shown.glisse)], [k.notes[0].isHammerPullOrigin || k.notes[0].slideOutType !== alphaTab.model.SlideOutType.None, k.notes[0].slideOutType !== alphaTab.model.SlideOutType.None], `${e.id} : liaison`);
        if (toc) { assert.equal(shown.mot, 'toc', e.id); return; }
        // Une note tenue ne se rejoue pas : la case reste vide.
        assert.equal(Boolean(shown.tenue), !k.isRest && k.notes[0].isTieDestination, `${e.id} : note tenue`);
        if (shown.tenue) { assert.equal(shown.mot, '', e.id); return; }
        // La grande partition écrit un bémol : le petit schéma aussi.
        const flat = !k.isRest && k.notes[0].accidentalMode === alphaTab.model.NoteAccidentalMode.ForceFlat;
        // La force écrite est celle de la grande partition.
        if (shown.nuance) assert.equal(alphaTab.model.DynamicValue[k.dynamics].toLowerCase(), shown.nuance, `${e.id} : nuance`);
        assert.equal(Boolean(shown.bemol), flat, `${e.id} : bémol`);
        const name = k.isRest ? null : flat ? ({ 1: 'Réb', 3: 'Mib', 8: 'Lab', 10: 'Sib' } as Record<number, string>)[k.notes[0].realValue % 12] : NAMES[k.notes[0].realValue % 12];
        assert.equal(shown.mot, k.isRest ? null : reading ? name : !left ? k.text : k.notes[0].fret ? String(k.notes[0].leftHandFinger) : '0', e.id);
        // Une mesure vide à inventer : « À toi », jamais « chut », et la grande partition le dit aussi.
        if (k.isRest && shown.nom) assert.deepEqual([shown.nom, shown.duree >= 2, k.text], ['À toi', true, 'À toi'], e.id);
        else if (shown.nom) assert.equal(shown.nom, name, e.id);
        // Une case d'une croche est étroite : le nom et le doigt n'y tiendraient pas.
        if (shown.duree < 1) assert.ok(!shown.nom, e.id);
      }));
    }
  }
  assert.ok(compared >= 25, `${compared} doigts comparés`);
});

test('petites partitions : mêmes notes, mêmes durées et même place que sur la grande', () => {
  const real = (n: { valeur: number; point?: boolean; triolet?: boolean }) => n.valeur * (n.point ? 1.5 : 1) * (n.triolet ? 2 / 3 : 1);
  for (const s of stepsOf(practicePaths(dataset)[0])) {
    const bars = readBand(s.id, s.exercices[1].alphaTex).tracks[0].staves[0].bars;
    s.rythme!.notes.forEach((bar, i) => {
      const beats = bars[i].voices[0].beats;
      assert.equal(bar.length, beats.length, s.id);
      bar.forEach((n, j) => {
        assert.ok(Math.abs(real(n) * 960 - beats[j].playbackDuration) < 2, `${s.id} mesure ${i + 1}`);
        assert.equal(Boolean(n.silence), beats[j].isRest, s.id);
        if (n.midi !== null) assert.equal(n.midi, beats[j].notes[0].realValue, `${s.id} mesure ${i + 1} note ${j + 1}`);
      });
      assert.ok(Math.abs(bar.reduce((t, n) => t + real(n), 0) - (s.rythme!.signature[0] * 4) / s.rythme!.signature[1]) < 0.01, `${s.id} : chiffrage`);
    });
  }
  // Mi sous la portée, La dans le premier interligne, Ré au milieu, Sol dans l'interligne du haut.
  assert.deepEqual([28, 33, 38, 43, 30, 31].map(staffStep), [-2, 1, 4, 7, -1, 0]);
});

test('technique : 30 gestes montrés, et le dessin, les doigts et les notes disent la même chose', () => {
  const steps = stepsOf(practicePaths(dataset)[2]);
  assert.equal(steps.length, 30);
  assert.equal(new Set(steps.map((s) => s.bref)).size, 30);
  const Q = 960;
  for (const s of steps) {
    assert.ok(s.bref!.length > 50 && s.gestes!.length >= 3 && s.gestes!.length <= 4, s.id);
    assert.ok(!/fondamentale|tierce|quinte|hammer|pull-off|\bcroches?\b|degré|♭/i.test(`${s.bref} ${s.erreur} ${s.remede} ${s.critere} ${s.gestes!.map((g) => g.texte).join(' ')}`), `${s.id} : mot savant`);
    assert.deepEqual(s.exercices.map((e) => e.id.slice(-1)), ['2', '1', '3', '4']);
    assert.equal(new Set(s.exercices.map((e) => bassLine(e.alphaTex).replace(/\{[^}]*\}/g, ''))).size >= 3, true, s.id);
    for (const g of s.gestes!) if (g.dessin.type === 'manche') {
      const { notes, montre } = g.dessin;
      assert.ok(montre.every((i) => notes[i]) && notes.every((n) => n.doigt >= 1 && n.doigt <= 4 && n.case >= 1 && n.case <= 15), `${s.id} ${g.titre}`);
      // Une case écrite dans le texte existe sur le dessin.
      for (const m of g.texte.matchAll(/case (\d+)/g)) assert.ok(notes.some((n) => n.case === Number(m[1])), `${s.id} ${g.titre} : case ${m[1]}`);
    }
    s.exercices.forEach((e, k) => {
      const score = readBand(e.id, e.alphaTex);
      assert.equal(score.masterBars.length, k < 2 ? 8 : 16, e.id);
      assert.equal(score.tracks.length, [1, 2, 3, 3][k], e.id);
      const bars = score.tracks[0].staves[0].bars;
      const labelled = bars.flatMap((b) => b.voices[0].beats).filter((x) => x.text || x.notes.some((n) => Number(n.leftHandFinger) >= 1)).length;
      if (k === 3) assert.equal(labelled, 0, `${e.id} : encore une aide`);
      else assert.ok(labelled > 0, `${e.id} : aucun doigt écrit`);
      if (k === 1) s.suite!.mesures.forEach((bar, i) => {
        const beats = bars[i].voices[0].beats;
        assert.equal(bar.length, beats.length, `${e.id} mesure ${i + 1}`);
        bar.forEach((n, j) => {
          const b = beats[j]; const note = b.notes[0];
          assert.equal(n.mot === null, b.isRest, e.id);
          assert.ok(Math.abs(n.duree * Q - b.playbackDuration) < 2, `${e.id} : durée`);
          if (n.midi !== null) assert.equal(n.midi, note.realValue, `${e.id} mesure ${i + 1} note ${j + 1}`);
          if (b.text) assert.equal(n.mot, b.text);
          else if (note && !note.isDead && note.fret > 0) assert.equal(Number(n.mot), Number(note.leftHandFinger));
        });
      });
      // Avec le groupe, la première note de chaque mesure va avec l'accord du clavier.
      if (k >= 2) {
        const keys = score.tracks[1].staves[0].bars;
        bars.forEach((b, i) => {
          const chord = new Set(keys[i].voices[0].beats.flatMap((x) => x.notes.map((n) => n.realValue % 12)));
          const line = b.voices[0].beats.flatMap((x) => x.notes.filter((n) => !n.isDead).map((n) => n.realValue % 12));
          assert.ok(line.some((p) => chord.has(p)), `${e.id} mesure ${i + 1} : hors de l’accord`);
        });
      }
    });
  }
});

test('rythmes : le dessin est celui qu’on entend, les exercices sont longs, accompagnés et tous différents', () => {
  const Q = 960;
  for (const s of stepsOf(practicePaths(dataset)[0])) {
    assert.ok(s.bref!.length > 50 && s.conseils!.length === 3, s.id);
    assert.ok(!/contretemps|syncope|pointée|binaire|ternaire|levée/i.test(`${s.bref} ${s.erreur} ${s.critere}`), `${s.id} : mot savant`);
    assert.deepEqual(s.exercices.map((e) => e.id.slice(-1)), ['1', '2', '3', '4', '5'], s.id);
    assert.equal(new Set(s.exercices.map((e) => bassLine(e.alphaTex))).size, 5, `${s.id} : deux exercices identiques`);
    s.exercices.forEach((e, k) => {
      const score = readBand(e.id, e.alphaTex);
      assert.equal(score.tracks.length, 3, e.id);
      assert.equal(score.masterBars.length, [8, 8, 16, 16, 16][k], e.id);
    });
    // Chaque case du dessin, comparée aux notes que le moteur va jouer.
    const bars = readBand(s.id, s.exercices[1].alphaTex).tracks[0].staves[0].bars;
    s.rythme!.mesures.forEach((bar, i) => {
      let at = 0; const drawn: number[] = [];
      for (const beat of bar) { beat.cases.forEach((c, j) => { if (c.etat === 'note') drawn.push(at + (j * beat.duree) / beat.cases.length); }); at += beat.duree; assert.ok(beatText(beat).length > 10); }
      const heard = bars[i].voices[0].beats.filter((b) => b.notes.some((n) => !n.isTieDestination)).map((b) => b.playbackStart / Q);
      assert.equal(drawn.length, heard.length, `${s.id} mesure ${i + 1}`);
      drawn.forEach((x, j) => assert.ok(Math.abs(x - heard[j]) < 0.01, `${s.id} mesure ${i + 1} : ${x} au lieu de ${heard[j]}`));
    });
    // Sur les accords, la première note de chaque mesure appartient à l'accord du clavier.
    for (const e of s.exercices.slice(2, 4)) {
      const [bass, keys] = readBand(e.id, e.alphaTex).tracks.map((t) => t.staves[0]);
      bass.bars.forEach((b, i) => {
        const chord = new Set(keys.bars[i].voices[0].beats.flatMap((x) => x.notes.map((n) => n.realValue % 12)));
        for (const n of b.voices[0].beats.flatMap((x) => x.notes)) assert.ok(chord.has(n.realValue % 12), `${e.id} mesure ${i + 1}`);
      });
    }
  }
});

test('rythmes : toutes les façons de remplir un temps sont là, et les notes dessinées durent le bon nombre de temps', () => {
  const four = new Set<string>(); const three = new Set<string>();
  for (const s of stepsOf(practicePaths(dataset)[0])) {
    for (const b of s.rythme!.mesures.flat()) {
      const hits = b.cases.map((c) => (c.etat === 'note' ? 1 : 0));
      if (hits.length === 3) three.add(hits.join(''));
      else if (hits.length <= 4) { const cell = [0, 0, 0, 0]; hits.forEach((h, i) => { cell[(i * 4) / hits.length] = h; }); four.add(cell.join('')); }
    }
    const beats = s.rythme!.mesures[0].map((b) => b.duree);
    for (const f of s.rythme!.figures) {
      const long = f.notes.reduce((t, n) => t + n.valeur * (n.point ? 1.5 : 1) * (n.triolet ? 2 / 3 : 1), 0);
      // Le groupe commence et finit avec un temps.
      assert.ok(beats.some((_, i) => Math.abs(beats.slice(i, i + f.temps).reduce((t, x) => t + x, 0) - long) < 0.01), `${s.id} : ${f.texte} = ${f.temps}`);
    }
  }
  assert.equal(four.size, 16, 'un temps coupé en quatre');
  assert.equal(three.size, 8, 'un temps coupé en trois');
});

test('gammes : des phrases assez longues, un groupe, un doigt sur chaque note et de quoi comprendre', () => {
  const importer = (tex: string) => { const x = new alphaTab.importer.AlphaTexImporter(); x.initFromString(tex, new alphaTab.Settings()); return x.readScore(); };
  for (const s of stepsOf(practicePaths(dataset)[1])) {
    assert.ok(s.bref && !/♭|degré|arpège|octave|mode/i.test(s.bref), `${s.id} : le résumé emploie un mot savant`);
    assert.ok(!/♭|degré|tierce|fondamentale/i.test(`${s.critere} ${s.erreur}`), `${s.id} : ${s.critere} ${s.erreur}`);
    for (const f of s.formes!) {
      const pitch: Record<string, number> = { Do: 0, Ré: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 };
      const open: Record<number, number> = { 1: 43, 2: 38, 3: 33, 4: 28 };
      noteNames(f).forEach((name, i) => {
        const m = /^(Do|Ré|Mi|Fa|Sol|La|Si)([#b]?)$/.exec(name);
        assert.ok(m, `${s.id} : ${name}`);
        assert.equal((pitch[m![1]] + (m![2] === '#' ? 1 : m![2] === 'b' ? 11 : 0)) % 12, (open[f.notes[i].corde] + f.notes[i].case) % 12, `${s.id} ${name}`);
      });
    }
    assert.ok(s.explication!.length > 120 && s.conseils!.length === 3, s.id);
    assert.deepEqual(s.exercices.map((e) => e.id.slice(-1)), ['4', '1', '2', '5', '3'], s.id);
    s.exercices.forEach((e, k) => {
      const score = importer(e.alphaTex);
      const [bass, keys] = score.tracks.map((t) => t.staves[0]);
      assert.equal(score.tracks.length, 3, `${e.id} : basse, accords et batterie`);
      assert.ok(score.masterBars.length >= [8, 8, 8, 12, 16][k], `${e.id} : ${score.masterBars.length} mesures`);
      bass.bars.forEach((b, i) => {
        const notes = b.voices[0].beats.flatMap((x) => x.notes);
        for (const n of notes) {
          const finger = Number(n.leftHandFinger);
          if (n.fret === 0) assert.ok(finger < 1, `${e.id} : un doigt sur une corde à vide`);
          else assert.ok(finger >= 1 && finger <= 4, `${e.id} mesure ${i + 1} : doigt ${finger}`);
        }
        // Dans une mesure, sur une même corde, une case plus haute ne se joue jamais avec un doigt plus bas.
        for (const p of notes) for (const q of notes) if (p.string === q.string && p.fret > q.fret && q.fret > 0) assert.ok(Number(p.leftHandFinger) > Number(q.leftHandFinger) || ['g13', 'g14', 'g06'].includes(s.id), `${e.id} mesure ${i + 1} : cases ${q.fret} et ${p.fret}, même doigt`);
        const chord = new Set<number>(keys.bars[i].voices[0].beats.flatMap((x) => x.notes.map((n) => n.realValue % 12)));
        // La7 et Ré7 se jouent au clavier sans leur fondamentale : c'est la basse qui la donne.
        const key = [...chord].sort((p, q) => p - q).join();
        if (key === '1,4,7') chord.add(9);
        if (key === '0,6,9') chord.add(2);
        if (k > 0 && notes.length) assert.ok(notes.some((n) => chord.has(n.realValue % 12)), `${e.id} mesure ${i + 1} : aucune note de l’accord`);
      });
      if (k === 4) assert.ok(bass.bars.filter((b) => b.voices[0].beats.every((x) => x.isRest)).length >= 12, e.id);
    });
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
      mine.add(bassLine(e.alphaTex).replace(/\{[^}]*\}/g, ''));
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

test('recommencer du début : tout repart de zéro, les chansons restent, et on peut revenir en arrière', () => {
  const store = new Map<string, string>([['basscours.lyricOffsetTicks.v1', 'réglage'], ['basscours_entrainement_v1', '{"rythme":"r07"}']]);
  let full = false;
  (globalThis as { window?: unknown }).window = { localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { if (full) throw new Error('plein'); store.set(k, v); },
    removeItem: (k: string) => store.delete(k),
  } };
  saveCourseProgress(updateSessionDeclared(createEmptyCourseProgress(), 'S01-J1', { completed: true }));
  saveStep('S01-J2', 3);
  full = true;
  assert.equal(resetProgress(), false);
  assert.ok(loadCourseProgress().sessions['S01-J1'].declared.completed, 'stockage plein : rien n’est effacé');
  full = false;
  assert.equal(canUndoReset(), false);
  assert.ok(resetProgress());
  assert.equal(nextSession(dataset, loadCourseProgress())!.session.id, 'S01-J1');
  assert.equal(loadStep('S01-J2'), 0);
  assert.equal(store.get('basscours.lyricOffsetTicks.v1'), 'réglage');
  assert.ok(canUndoReset() && undoReset());
  assert.equal(nextSession(dataset, loadCourseProgress())!.session.id, 'S01-J2');
  assert.deepEqual([loadStep('S01-J2'), store.get('basscours_entrainement_v1'), canUndoReset()], [3, '{"rythme":"r07"}', false]);
  delete (globalThis as { window?: unknown }).window;
});

/** Notions entendues dans une partition, pour vérifier qu'aucune n'arrive avant sa semaine. */
function notions(tex: string): Set<string> {
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(tex.startsWith('\\title') ? tex : `\\tuning G2 D2 A1 E1\n.\n${tex}`, new alphaTab.Settings());
  const found = new Set<string>();
  for (const bar of importer.readScore().tracks[0].staves[0].bars) for (const b of bar.voices[0].beats) {
    if (b.hasTuplet) found.add('triolet');
    else if (b.duration === alphaTab.model.Duration.Eighth) found.add('croche');
    if (b.duration === alphaTab.model.Duration.Sixteenth) found.add('double');
    if (b.dots) found.add('point');
    if (b.isRest) found.add('silence');
    for (const n of b.notes) {
      if (n.fret > 0) found.add('main gauche');
      if (n.isDead) found.add('étouffée');
      if (n.isHammerPullOrigin) found.add('liaison');
      if (n.slideOutType !== alphaTab.model.SlideOutType.None) found.add('glissé');
    }
  }
  return found;
}

test('26 défis : nouveaux, sans notion jamais vue, préparés la veille', () => {
  assert.equal(DEFIS.length, 26);
  assert.equal(new Set(DEFIS.map((x) => x.nom)).size, 26);
  const known = new Set<string>();
  dataset.weeks.forEach((w, i) => {
    const before = w.seances.slice(0, 5).flatMap((s) => s.exercices).filter((e) => e.alphaTex && !e.id.endsWith('defi'));
    for (const e of before) for (const n of notions(e.alphaTex!)) known.add(n);
    for (const n of notions(DEFIS[i].tex)) assert.ok(known.has(n), `S${w.semaine} : « ${n} » jamais travaillé avant le défi`);
    const [half, whole] = [w.seances[4], w.seances[5]].map((s) => s.exercices.find((e) => /^s\d\d-j\d-defi$/.test(e.id))!);
    // Quand le jour 5 joue sa partie deux fois, seule la première compte ici.
    const bars = (t: string) => { const b = bassLine(t).replace(/\{txt "(index|majeur)"\}/g, '').split(' | '); const h = b.length / 2; return b.slice(0, h).join() === b.slice(h).join() ? b.slice(0, h) : b; };
    assert.ok(bars(whole.alphaTex!).length >= 8, whole.id);
    assert.deepEqual(bars(whole.alphaTex!).slice(0, bars(half.alphaTex!).length), bars(half.alphaTex!), whole.id);
    const shown = bars(half.alphaTex!).length;
    assert.ok(shown >= 4 && shown < bars(whole.alphaTex!).length, half.id);
    // Le texte du jour 5 ne parle que des mesures affichées.
    const said = `${half.description} ${half.noteTab}`;
    for (const m of said.matchAll(/(?:mesures? |-| et )(\d+)|(\d+) (?:premières )?mesures/gi)) assert.ok(Number(m[1] ?? m[2]) <= shown, `${half.id} : « ${m[0]} » pour ${shown} mesures`);
    assert.equal(weekChallenge(w)!.id, whole.id);
    assert.ok(new Set(bars(whole.alphaTex!)).size >= 5, `S${w.semaine} : défi trop répétitif`);
    // Aussi exigeant que la semaine, sans saut brutal.
    const speed = (tex: string, bpm: number) => { const b = readScore('défi', tex); return (b.flat().length / (b.length * 4)) * (bpm / 60); };
    const load = speed(whole.alphaTex!, whole.paliers.at(-1)!);
    const week = [w.seances[0], w.seances[1], w.seances[2], w.seances[3]].flatMap((s) => s.exercices).filter((e) => e.alphaTex && !e.nom.startsWith('Rappel')).map((e) => speed(e.alphaTex!, e.paliers.at(-1)!));
    assert.ok(load <= Math.max(...week) * 1.15, `S${w.semaine} : défi trop dense (${load.toFixed(2)})`);
  });
});

test('dans la semaine, chaque jour apporte du nouveau, et le jour libre n’impose rien', () => {
  const body = bassLine;
  for (const w of dataset.weeks) {
    const seen = new Set<string>();
    for (const s of w.seances) {
      const played = s.exercices.filter((e) => e.alphaTex && !e.nom.startsWith('Rappel'));
      const fresh = played.filter((e) => !seen.has(body(e.alphaTex!)));
      assert.ok(fresh.length >= 1, `${s.id} : rien de nouveau`);
      assert.ok(played.length - fresh.length <= 1, `${s.id} : trop de reprises`);
      for (const e of played) seen.add(body(e.alphaTex!));
    }
    assert.equal(w.seanceFacultative!.exercices.length, 0);
    assert.equal(new Set(w.seances.map((s) => s.objectif)).size, 6, `S${w.semaine} : buts répétés`);
  }
});

test('le gain de vitesse de la semaine vient des vraies réponses', () => {
  const w = dataset.weeks[0];
  let p = createEmptyCourseProgress();
  const t0 = Date.parse('2026-01-01T10:00:00Z');
  assert.equal(weekSpeed(p, w), null);
  p = setExerciseOutcome(p, 'S01-J1', 's01-j1-a', 'reussi', '', 60, t0);
  assert.equal(weekSpeed(p, w), null, 'une seule fois : pas encore de progrès à montrer');
  p = setExerciseOutcome(p, 'S01-J2', 's01-j2-a', 'difficile', '', 66, t0 + 86_400_000);
  assert.equal(weekSpeed(p, w), null, 'un échec ne compte pas');
  p = setExerciseOutcome(p, 'S01-J4', 's01-j4-a', 'reussi', '', 74, t0 + 3 * 86_400_000);
  assert.deepEqual(weekSpeed(p, w), { name: 'Noires à vide, une corde à la fois', from: 60, to: 74 });
});

test('défi raté : un seul jour à reprendre, celui de l’exercice fragile', () => {
  const w = dataset.weeks[5];
  const key = weekChallenge(w)!.id;
  let p = createEmptyCourseProgress();
  assert.equal(dayToRedo(p, w), null, 'pas de réponse : rien à proposer');
  p = setExerciseOutcome(p, 'S06-J6', key, 'difficile', '', 44);
  assert.equal(dayToRedo(p, w)!.sessionId, 'S06-J5', 'exercices bons : on assemble');
  p = setExerciseOutcome(p, 'S06-J3', 's06-j3-b', 'a_retravailler', '', 44);
  assert.equal(dayToRedo(p, w)!.sessionId, 'S06-J3');
  p = setExerciseOutcome(p, 'S06-J4', 's06-j4-lecture', 'difficile', '', 50);
  assert.equal(dayToRedo(p, w)!.sessionId, 'S06-J4', 'le plus dur d’abord');
  assert.equal(dayToRedo(setExerciseOutcome(p, 'S06-J6', key, 'reussi', '', 44), w), null);
});

test('quiz : une question ratée revient, puis disparaît après deux réussites espacées', () => {
  const day = 86_400_000;
  const t0 = Date.parse('2026-01-01T10:00:00Z');
  let p = recordQuizAnswer(createEmptyCourseProgress(), '01-2', true, t0);
  assert.deepEqual(dueQuizKeys(p, t0 + 9 * day), [], 'une bonne réponse ne crée rien');
  p = recordQuizAnswer(p, '01-2', false, t0);
  assert.deepEqual(dueQuizKeys(p, t0), []);
  assert.deepEqual(dueQuizKeys(p, t0 + day), ['01-2']);
  assert.deepEqual(recordQuizAnswer(p, '01-2', true, t0 + 60_000).quiz, p.quiz, 'répondre juste après la solution ne compte pas');
  const saved = parseCourseProgressJson(JSON.stringify(p)).state!;
  assert.deepEqual(saved.quiz, p.quiz, 'la sauvegarde la garde');
  const shown = quizForDay(dataset.weeks, dataset.weeks[2], 'S03-J1', dueQuizKeys(saved, t0 + day))!.questions;
  assert.deepEqual(shown.map((q) => [q.key, Boolean(q.again)]), [['01-2', true], ['03-0', false], ['03-1', false], ['03-2', false]]);
  p = recordQuizAnswer(p, '01-2', true, t0 + day);
  assert.deepEqual(dueQuizKeys(p, t0 + 3 * day), []);
  assert.deepEqual(dueQuizKeys(p, t0 + 7 * day), ['01-2']);
  assert.deepEqual(recordQuizAnswer(p, '01-2', true, t0 + 7 * day).quiz, {});
  assert.equal(parseCourseProgressJson(JSON.stringify({ ...p, quiz: { x: 1, '01-1': null }, ear: 4 })).error, null, 'données abîmées ignorées');
});

test('bilan du mois : chaque fin de mois rejoue un ancien défi, plus vite', () => {
  const ends = dataset.weeks.filter((w, i) => dataset.weeks[i + 1]?.mois !== w.mois).map((w) => w.semaine);
  assert.deepEqual(Object.keys(MONTH_CHECK).map(Number), ends);
  for (const n of ends) {
    const ex = dataset.weeks[n - 1].seances[5].exercices.filter((e) => isMonthCheck(dataset.weeks[n - 1], e.id));
    assert.equal(ex.length, 1, `S${n}`);
    assert.ok(ex[0].paliers.at(-1)! > weekChallenge(dataset.weeks[MONTH_CHECK[n] - 1])!.paliers.at(-1)!, `S${n} : pas de place pour progresser`);
  }
  const w = dataset.weeks[3];
  const ex = w.seances[5].exercices.find((e) => isMonthCheck(w, e.id))!;
  let p = createEmptyCourseProgress();
  assert.equal(monthCheckBpm(p, ex), ex.paliers[0]);
  assert.equal(monthReport(p, w), null);
  p = setExerciseOutcome(p, 'S01-J6', 's01-j6-defi', 'reussi', '', ex.paliers[0]);
  p = setExerciseOutcome(p, 'S02-J6', 's02-j6-r01defi', 'reussi', '', ex.paliers[1]);
  assert.equal(monthCheckBpm(p, ex), ex.paliers[2]);
  p = setExerciseOutcome(p, 'S04-J6', ex.id, 'reussi', '', ex.paliers[2]);
  assert.deepEqual(monthReport(p, w), { month: 1, name: 'Les 4 cordes sans arrêt', before: ex.paliers[0], now: ex.paliers[2] });
});

test('oreille : chaque semaine change quelque chose, et chaque réponse est celle qu’on entend', () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const plans = Array.from({ length: 26 }, (_, i) => earPlan(i + 1));
  plans.forEach((plan, i) => {
    if (i) assert.notDeepEqual(plan, plans[i - 1], `S${i + 1} identique à la précédente`);
    for (let k = 0; k < 200; k++) {
      const q = earQuestion(plan, {}, rnd);
      const ids = q.choices.map((c) => c.id);
      assert.equal(ids.filter((x) => x === q.id).length, 1);
      assert.equal(new Set(q.choices.map((c) => c.label)).size, ids.length, `S${i + 1} : réponses en double`);
      for (const s of q.sounds) for (const m of s.midis) assert.ok(m >= 28 && m <= 76, `S${i + 1} : note ${m}`);
      const [a, b] = q.sounds.map((s) => s.midis[0]);
      if (plan.kind === 'hauteur') assert.equal(['grave', 'identique', 'aigue'][Math.sign(b - a) + 1], q.id);
      if (plan.kind === 'intervalle') {
        const semis = { m2: 1, M2: 2, m3: 3, M3: 4, P4: 5, P5: 7, M6: 9, m7: 10, P8: 12 }[q.id];
        const gap = plan.mode === 'ensemble' ? q.sounds[0].midis[1] - q.sounds[0].midis[0] : b - a;
        assert.equal(Math.abs(gap), semis, `S${i + 1} ${q.id}`);
        if (plan.mode === 'bas') assert.ok(gap < 0);
      }
      if (plan.kind === 'couleur') {
        const heard = q.sounds.flatMap((s) => s.midis).map((m, _, all) => m - all[0]).join();
        assert.equal(heard, { maj: '0,4,7', min: '0,3,7', sept: '0,4,7,10' }[q.id]);
      }
      if (plan.kind === 'accord' || plan.kind === 'suite') {
        const roman = { 0: 'I', 5: 'IV', 7: 'V', 9: 'vi' } as Record<number, string>;
        const heard = q.sounds.map((s) => roman[s.midis[0] - q.sounds[0].midis[0]]).join('-');
        assert.equal(heard, plan.kind === 'suite' ? q.id : `I-${q.id}`);
      }
    }
  });
  const hits = Array.from({ length: 3000 }, () => weighted(['P5', 'P8'], { P5: 5 }, rnd)).filter((x) => x === 'P5').length;
  assert.ok(hits > 2300, 'ce qui est manqué revient plus souvent');
  let p = recordEarAnswer(createEmptyCourseProgress(), 'P5', false);
  assert.equal(p.ear!.misses.P5, 2);
  p = recordEarScore(recordEarAnswer(recordEarAnswer(p, 'P5', true), 'P5', true), 4, 7);
  assert.deepEqual(parseCourseProgressJson(JSON.stringify(p)).state!.ear, { scores: { 4: 7 }, misses: {} });
});

test('oreille : des rythmes à reconnaître dès la semaine 3, et la réponse est bien ce qu’on entend', () => {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  assert.equal(rhythmPlan(2), null, 'pas avant les croches');
  for (let week = 3; week <= 26; week++) {
    const { plan, count } = rhythmPlan(week)!;
    assert.ok(count >= 3 && count <= 6);
    assert.equal(previews(plan).length, plan.pool.length);
    for (let k = 0; k < 200; k++) {
      const q = earQuestion(plan, {}, rnd);
      assert.equal(new Set(q.choices.map((c) => c.label)).size, plan.kind === 'mesure' ? 2 : 3);
      assert.equal(q.choices.filter((c) => c.id === q.id).length, 1);
      const notes = q.sounds.filter((s) => !s.clic);
      if (plan.kind === 'mesure') {
        const low = Math.min(...notes.map((s) => s.midis[0]));
        assert.deepEqual(notes.flatMap((s, i) => (s.midis[0] === low ? [i % Number(q.id)] : [])), Array(12 / Number(q.id)).fill(0));
        continue;
      }
      // On relit la réponse affichée : chaque syllabe hors parenthèses est une note, à sa place dans le temps.
      const PLACES: Record<string, number> = { et: 1 / 2, e: 1 / 4, a: 3 / 4 };
      const said = q.choices.find((c) => c.id === q.id)!.label.split(' · ').flatMap((beat, i) => {
        if (beat.endsWith('-o-let')) return [i, i + 1 / 3, i + 2 / 3];
        if (beat.endsWith('…let')) return [i, i + 2 / 3];
        return beat.split(' ').flatMap((x) => (x.startsWith('(') ? [] : [i + (PLACES[x] ?? 0)]));
      });
      const heard = notes.map((s) => s.at / 0.75 - 4);
      assert.equal(heard.length, said.length, q.id);
      heard.forEach((x, i) => assert.ok(Math.abs(x - said[i]) < 1e-6, `${q.id} : ${x} au lieu de ${said[i]}`));
      assert.equal(q.sounds.filter((s) => s.clic).length, 8);
      assert.ok(plan.pool.includes(q.cle!.slice(2)));
    }
  }
});

test('oreille : un ancien acquis revient chaque semaine, celui qui résiste d’abord', () => {
  assert.equal(oldPlan(12), null);
  for (let week = 13; week <= 26; week++) assert.notEqual(oldPlan(week)!.kind, earPlan(week).kind, `S${week}`);
  assert.equal(oldPlan(21, { M6: 4 })!.kind, 'intervalle');
  assert.equal(oldPlan(20, { min: 4 })!.kind, 'couleur');
});

test('rappels lointains : les techniques reviennent jusqu’à la fin, et une ancienne lecture chaque semaine', () => {
  const recalls = dataset.weeks.flatMap((w) => w.seances.flatMap((x) => x.exercices.filter((e) => /-r\d\d/.test(e.id)).map((e) => ({ e, week: w.semaine, from: Number(/r(\d\d)/.exec(e.id)![1]) }))));
  for (let n = 9; n <= 26; n++) if (n !== 23) {
    const mine = recalls.filter((r) => r.week === n);
    assert.ok(mine.some((r) => n - r.from >= 6), `S${n} : aucun rappel lointain`);
    assert.ok(mine.some((r) => r.e.id.endsWith('lecture')), `S${n} : aucune lecture relue`);
  }
  for (const [sign, after] of [['triolet', 19], ['étouffée', 20], ['glissé', 21], ['liaison', 25]] as const) assert.ok(recalls.some((r) => r.week >= after && notions(r.e.alphaTex!).has(sign)), sign);
});

test('trois temps, 6/8 et lectures longues sont dans les vrais exercices', () => {
  const played = dataset.weeks.flatMap((w) => w.seances.flatMap((x) => x.exercices.filter((e) => e.alphaTex).map((e) => ({ e, week: w.semaine }))));
  for (const ts of ['3 4', '6 8']) assert.ok(new Set(played.filter(({ e }) => e.alphaTex!.includes(`\\ts (${ts})`)).map((x) => x.week)).size >= 3, ts);
  for (const { e, week } of played) if (/-j4-lecture$/.test(e.id) && week >= 13) assert.ok(bassLine(e.alphaTex!).split(' | ').length >= 8, e.id);
  // Le clavier joue un accord qui contient la fondamentale de la ligne, mesure par mesure.
  let withChords = 0;
  for (const { e } of played) {
    if (e.id.endsWith('defi') || !e.alphaTex!.includes('"Accords"')) continue;
    withChords++;
    const [bass, keys] = readBand(e.id, e.alphaTex!).tracks.map((t) => t.staves[0]);
    bass.bars.forEach((b, i) => {
      const heard = new Set(keys.bars[i].voices[0].beats.flatMap((x) => x.notes.map((n) => n.realValue % 12)));
      const line = b.voices[0].beats.flatMap((x) => x.notes.filter((n) => !n.isDead).map((n) => n.realValue % 12));
      if (line.length) assert.ok(line.some((p) => heard.has(p)), `${e.id} mesure ${i + 1}`);
    });
  }
  assert.ok(withChords >= 180, `${withChords} exercices avec accords`);
});

test('haut du manche, armure, lectures et improvisation : chaque étape est là', () => {
  const all = dataset.weeks.flatMap((w) => w.seances.flatMap((x) => x.exercices.filter((e) => e.alphaTex).map((e) => ({ e, week: w.semaine }))));
  const high = all.filter(({ e }) => [...bassLine(e.alphaTex!).matchAll(/(?:^|[ |])(\d+)\.[1-4]/g)].filter((m) => Number(m[1]) >= 9).length >= 6);
  assert.deepEqual([...new Set(high.map((x) => x.week))].filter((n) => n >= 21), [21, 22, 24, 26]);
  for (const { e, week } of all) if (/-j4-lecture$/.test(e.id) && week >= 5) assert.ok(bassLine(e.alphaTex!).split(' | ').length >= 8, e.id);
  for (const { e } of all) if (e.alphaTex!.includes('\\ks G')) {
    const importer = new alphaTab.importer.AlphaTexImporter();
    importer.initFromString(e.alphaTex!, new alphaTab.Settings());
    assert.equal(importer.readScore().tracks[0].staves[0].bars[0].keySignature, 1, e.id);
    assert.ok(!classes(readScore(e.id, e.alphaTex!).flat()).includes(5), `${e.id} : un Fa naturel contredit l’armure`);
  }
  // Mesures libres d'affilée : une, puis deux, puis quatre.
  const free = (id: string) => Math.max(...bassLine(all.find(({ e }) => e.id === id)!.e.alphaTex!).split(' | ').map((b) => (/^(\\ts \([^)]*\) )?r\.1(\{txt "À toi"\})?$/.test(b.trim()) ? 'x' : ' ')).join('').split(' ').map((x) => x.length));
  assert.deepEqual([free('s05-j2-c'), free('s21-j3-b'), free('s25-j2-c')], [1, 2, 4]);
});

test('variété : pas deux défis sur la même grille, un concert final à lui, des textes propres à chaque semaine', () => {
  const grids = ORCHESTRE.slice(6).flatMap((o, i) => (o.accords ? [`${i}:${o.accords}`.split(':')[1]] : []));
  assert.equal(new Set(grids).size, grids.length, 'deux défis ont la même grille');
  const song = (n: number) => [...dataset.weeks[n - 1].morceauIntegre!.versions.at(-2)!.alphaTex.matchAll(/txt "([^"]+)"/g)].map((m) => m[1]).slice(2, 18).join(' ');
  assert.notEqual(song(22), song(26));
  assert.equal(new Set(PLUS_LOIN.flat()).size >= 70, true, `${new Set(PLUS_LOIN.flat()).size} conseils`);
  assert.equal(new Set(JOUR_6).size, 26);
});

test('semaine 23 : une chanson nouvelle, une étape et au moins un quart d’heure par jour', () => {
  for (const x of dataset.weeks[22].seances) {
    assert.ok(x.chanson, x.id);
    assert.ok(Number.parseInt(x.repartition!.morceau, 10) >= 12, x.id);
  }
  assert.ok(dataset.weeks.every((w) => w.semaine === 23 || w.seances.every((x) => !x.chanson)));
});

test('jour 5 : les accords annoncés sont ceux des mesures affichées', () => {
  const NOMS: Record<string, number> = { Do: 0, Ré: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 };
  let checked = 0;
  dataset.weeks.forEach((w) => {
    // Une séance refaite n'écrit plus cette ligne de repère : ses accords sont comparés à la basse, mesure par mesure, dans « séance guidée ».
    if (w.seances[4].guidee) { checked++; return; }
    const half = w.seances[4].exercices.find((e) => e.id.endsWith('-defi'))!;
    const names = (half.noteTab ?? '').split(' – ').map((x) => /^(Do|Ré|Mi|Fa|Sol|La|Si)( mineur|m)?( ×2)?$/.exec(x));
    if (names.length < 2 || names.some((m) => !m)) return;
    const said = names.flatMap((m) => Array(m![3] ? 2 : 1).fill(NOMS[m![1]]) as number[]);
    const bars = readScore(half.id, half.alphaTex!);
    if (said.length !== bars.length) return;
    // La fondamentale annoncée s'entend dans sa mesure.
    bars.forEach((b, i) => b.length && assert.ok(b.some((p) => p % 12 === said[i]), `${half.id} mesure ${i + 1}`));
    checked++;
  });
  assert.ok(checked >= 20, `${checked} semaines contrôlées`);
});

test('bilan final : un défi jamais rejoué, et chaque passage compte', () => {
  const w = dataset.weeks[25];
  const ex = w.seances[5].exercices.find((e) => isMonthCheck(w, e.id))!;
  assert.equal(new Set(Object.values(MONTH_CHECK)).size, 6, 'jamais deux bilans sur le même défi');
  const replayed = dataset.weeks.slice(12, 25).flatMap((x) => x.seances).flatMap((x) => x.exercices).filter((e) => e.id.endsWith('r12defi'));
  assert.equal(replayed.length, 0);
  let p = setExerciseOutcome(createEmptyCourseProgress(), 'S12-J6', 's12-j6-defi', 'reussi', '', ex.paliers[0]);
  assert.equal(monthCheckBpm(p, ex), ex.paliers[1]);
  p = setExerciseOutcome(p, 'S12-J5', 's12-j5-defi', 'reussi', '', ex.paliers[2]);
  assert.equal(monthCheckBpm(p, ex), ex.paliers[3]);
});

test('accordeur : jamais « juste » sur une autre note, jamais de conseil dangereux', () => {
  const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
  for (const midi of [28, 33, 38, 43]) assert.equal(judgeString(hz(midi), '4-standard').verdict, 'juste');
  for (let midi = 24; midi <= 50; midi++) if (![28, 33, 38, 43].includes(midi)) assert.notEqual(judgeString(hz(midi), '4-standard').verdict, 'juste', `note ${midi}`);
  const fa = judgeString(43.65, '4-standard');
  assert.deepEqual([fa.target.latin, fa.verdict], ['Mi1', 'haut']);
  assert.equal(judgeString(42.9, '4-standard').verdict, 'haut', 'déjà trop haut : ne pas tendre');
  assert.equal(judgeString(38.9, '4-standard').verdict, 'bas');
  assert.equal(judgeString(hz(30.4), '4-standard').verdict, 'incertain', 'entre deux cordes');
  assert.equal(judgeString(hz(30.4), '4-standard', 33).verdict, 'bas', 'La très détendu, choisi par l’élève');
  assert.equal(judgeString(hz(28), '4-standard', 43).verdict, 'incertain', 'mauvaise corde jouée : ne rien tendre');
  assert.equal(judgeString(hz(26), '4-drop-d').verdict, 'juste');
});

test('double clic : seul le premier compte', () => {
  assert.ok(clickCounts(10_000));
  assert.ok(!clickCounts(10_150));
  assert.ok(clickCounts(10_700));
});

test('deux onglets s’additionnent, et une progression abîmée n’est jamais perdue', () => {
  const KEY = 'basscours_pedagogy_progress_v1';
  const store = new Map<string, string>();
  let full = false;
  (globalThis as { window?: unknown }).window = { localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { if (full) throw new Error('plein'); store.set(k, v); },
    removeItem: (k: string) => store.delete(k),
  } };
  const done = (id: string) => (p: ReturnType<typeof createEmptyCourseProgress>) => updateSessionDeclared(p, id, { completed: true });
  const finished = (p: ReturnType<typeof createEmptyCourseProgress>) => Object.keys(p.sessions).filter((k) => p.sessions[k].declared.completed).sort();
  const a = createProgressWriter(openCourseProgress().state);
  const b = createProgressWriter(openCourseProgress().state);
  a.update(done('S01-J1'));
  b.update((p) => addMeasuredPracticeTime(p, 'S01-J2', 15));
  a.update(done('S01-J2'));
  b.update(done('S01-J3'));
  assert.deepEqual(finished(loadCourseProgress()), ['S01-J1', 'S01-J2', 'S01-J3']);
  assert.equal(loadCourseProgress().sessions['S01-J2'].measured.practiceSeconds, 15);
  // Stockage plein : le changement reste en mémoire et s'écrit dès que possible.
  full = true;
  b.update(done('S01-J4'));
  assert.equal(finished(loadCourseProgress()).length, 3);
  full = false;
  b.update(done('S01-J5'));
  assert.deepEqual(finished(loadCourseProgress()), ['S01-J1', 'S01-J2', 'S01-J3', 'S01-J4', 'S01-J5']);
  // Texte coupé : la copie de secours reprend la main, et l'original est gardé.
  const broken = store.get(KEY)!.slice(0, 200);
  store.set(KEY, broken);
  const opened = openCourseProgress();
  assert.equal(opened.rescue, 'copie');
  assert.equal(finished(opened.state).length, 5);
  assert.equal(store.get('basscours_progression_illisible_v1'), broken);
  assert.equal(openCourseProgress().rescue, null, 'réparé pour de bon');
  // Sans copie de secours, on repart à vide mais l'original reste.
  store.clear();
  store.set(KEY, '{"sessions":');
  assert.equal(openCourseProgress().rescue, 'perdue');
  assert.equal(store.get('basscours_progression_illisible_v1'), '{"sessions":');
  delete (globalThis as { window?: unknown }).window;
});

test('légende : chaque signe de la partition est expliqué, au moment où il arrive', () => {
  const D = alphaTab.model.Duration;
  for (const s of sessions) for (const e of s.exercices) {
    if (!e.alphaTex) continue;
    const importer = new alphaTab.importer.AlphaTexImporter();
    importer.initFromString(e.alphaTex, new alphaTab.Settings());
    const expected = new Set<string>();
    for (const bar of importer.readScore().tracks[0].staves[0].bars) for (const b of bar.voices[0].beats) {
      const name = ((b.isRest ? { [D.Whole]: 'pause', [D.Half]: 'demiPause', [D.Quarter]: 'soupir', [D.Eighth]: 'demiSoupir' } : { [D.Whole]: 'ronde', [D.Half]: 'blanche', [D.Quarter]: 'noire', [D.Eighth]: 'croche', [D.Sixteenth]: 'double' }) as Record<number, string>)[b.duration];
      assert.ok(name, `${e.id} : durée ${b.duration} sans explication`);
      expected.add(name);
      if (b.dots) expected.add('point');
      if (b.hasTuplet) expected.add('triolet');
      for (const n of b.notes) {
        if (n.isTieDestination) expected.add('tenue');
        if (n.isDead) expected.add('etouffee');
        if (n.isHammerPullOrigin) expected.add('liee');
        if (n.slideOutType !== alphaTab.model.SlideOutType.None) expected.add('glisse');
      }
    }
    assert.deepEqual([...signsOf(e.alphaTex)].sort(), [...expected].sort(), e.id);
  }
  const first = firstSeen(dataset);
  assert.equal(first.get('noire'), 's01-j1-a');
  assert.equal(first.get('blanche'), 's01-j2-c');
  assert.equal(first.size, 15);
});

test('à rejouer : tout ce qui résiste est là, et l’ancien morceau aussi', () => {
  const day = 86_400_000;
  const t0 = Date.parse('2026-01-01T10:00:00Z');
  let p = createEmptyCourseProgress();
  assert.deepEqual(fragileItems(dataset, p, t0), { due: [], all: [] });
  assert.equal(songToReplay(dataset, p, 0, t0), null);
  p = setExerciseOutcome(p, 'S01-J1', 's01-j1-a', 'difficile', 'Noires', 60, t0);
  p = setExerciseOutcome(p, 'S01-J1', 's01-j1-b', 'reussi', 'Cordes', 56, t0);
  p = setExerciseOutcome(p, FREE_SESSION, stepsOf(practicePaths(dataset)[0])[2].exercices[1].id, 'a_retravailler', '', 50, t0);
  p = setExerciseOutcome(p, FREE_SESSION, 'm01-simple', 'reussi', '', 66, t0);
  p = setExerciseOutcome(p, FREE_SESSION, 'm02-simple', 'reussi', '', 60, t0 + 10 * day);
  const now = fragileItems(dataset, p, t0 + 60_000);
  assert.equal(now.due.length, 0);
  assert.deepEqual(now.all.map((x) => x.kind), ['review', 'free'], 'rien ne se cache, même avant l’échéance');
  assert.equal(songToReplay(dataset, p, 14, t0 + 5 * day), null, 'trop tôt');
  const song = songToReplay(dataset, p, 14, t0 + 35 * day)!;
  assert.deepEqual([song.kind === 'free' && song.stepId, song.detail], ['m01', 'réussi à 66, il y a 5 semaines']);
});

test('reprise : après 7 jours, deux exercices et un morceau qui ne changent pas en route', () => {
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } };
  const day = 86_400_000;
  const t0 = new Date('2026-01-01T12:00:00').getTime();
  let p = setExerciseOutcome(createEmptyCourseProgress(), 'S01-J1', 's01-j1-a', 'reussi', '', 60, t0);
  p = setExerciseOutcome(p, 'S01-J2', 's01-j2-c', 'difficile', '', 60, t0);
  p = setExerciseOutcome(p, FREE_SESSION, 'm01-simple', 'reussi', '', 60, t0);
  p = { ...p, days: { '2026-01-01': 900 } };
  assert.equal(comeback(dataset, p, t0 + 6 * day), null);
  const now = t0 + 12 * day;
  const first = comeback(dataset, p, now)!;
  assert.equal(first.days, 12);
  assert.deepEqual(first.items.map((x) => x.key), ['review|S01-J2|s01-j2-c', 'review|S01-J1|s01-j1-a', 'free|morceaux|m01|0']);
  // Jouer aujourd'hui n'efface pas la reprise, et chaque réponse la fait avancer.
  p = { ...setExerciseOutcome(p, 'S01-J2', 's01-j2-c', 'reussi', '', 51, now + 60_000), days: { '2026-01-01': 900, '2026-01-13': 300 } };
  p = setExerciseOutcome(p, FREE_SESSION, 'm01-simple', 'a_retravailler', '', 60, now + 120_000);
  assert.deepEqual(comeback(dataset, p, now + 180_000)!.items.map((x) => x.done), [true, false, true]);
  closeComeback();
  assert.equal(comeback(dataset, p, now + 200_000), null);
  assert.equal(comeback(dataset, p, now + 3 * day), null, 'il a rejoué depuis : plus de reprise');
  delete (globalThis as { window?: unknown }).window;
});

test('sauvegarde : la copie contient aussi gammes, rythmes écrits et calage des paroles', () => {
  const source = readFileSync(new URL('../src/lib/unifiedBackup.ts', import.meta.url), 'utf8');
  const start = source.indexOf('const LOCAL_KEYS');
  const kept = source.slice(start, source.indexOf('];', start));
  for (const key of ['basscours_etape_seance_v1', 'basscours_mastered_scales_v1', 'basscours.customRhythms.v1', 'basscours.lyricOffsetTicks.v1', 'basscours_chanson_mois_v1']) assert.ok(kept.includes(key), key);
});

test('répertoire : 4 morceaux au plus, un par jour, tous le jour 5, deux enchaînés le jour 6', () => {
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) } };
  saveRepertoire(['m01', 'm08', 'm16', 'm18', 'm20']);
  assert.deepEqual(readRepertoire(), ['m01', 'm08', 'm16', 'm18']);
  store.set('basscours_repertoire_v1', 'abîmé');
  assert.deepEqual(readRepertoire(), []);
  delete (globalThis as { window?: unknown }).window;
  const three = ['a', 'b', 'c'];
  assert.deepEqual(['J1', 'J2', 'J3', 'J4', 'J5', 'J6'].map((d) => songsOfDay(three, d).join('')), ['a', 'b', 'c', 'a', 'abc', 'ab']);
  assert.ok(dataset.weeks[23].seances.every((x) => x.guidee!.repertoire));
});

test('ma ligne : des mesures entières, des notes justes sur chaque accord, une approche à une case', () => {
  const roots = [9, 5, 0, 7];
  const thirds = [3, 4, 4, 4];
  for (let rythme = 0; rythme < RYTHMES.length; rythme++) for (const choix of ['1', '3', '5', '8', 'silence', 'approche'] as const) {
    const bars = ecrire({ rythme, notes: ['1', choix === 'approche' ? '5' : choix, '5', choix] });
    assert.equal(bars.length, 4);
    bars.forEach((bar, m) => {
      assert.equal(bar.reduce((t, n) => t + n.valeur * (n.point ? 1.5 : 1), 0), 4, 'mesure entière');
      assert.equal(bar[0].midi! % 12, roots[m]);
      const last = bar.at(-1)!;
      if (choix === 'silence') assert.ok(last.silence);
      else if (choix === 'approche') assert.ok([1, 11].includes((last.midi! - roots[(m + 1) % 4] + 24) % 12), `approche ${m}`);
      else assert.equal((last.midi! - roots[m] + 24) % 12, { 1: 0, 3: thirds[m], 5: 7, 8: 0 }[choix]);
    });
  }
  // Un conseil toujours, et le dernier félicite.
  assert.match(conseil({ rythme: 0, notes: ['1', '1', '1', '1'] }), /change une seule note/);
  assert.match(conseil({ rythme: 2, notes: ['1', '5', '3', 'approche'] }), /vraie ligne/);
  // Les accords de l'atelier sont ceux du couplet : la ligne inventée s'y joue telle quelle.
  const vide = dataset.weeks[24].morceauIntegre!.versions.find((v) => v.id === 'vide')!.alphaTex;
  assert.deepEqual([...vide.split('"Couplet"')[1].matchAll(/txt "([^"]+)"/g)].slice(0, 4).map((x) => x[1]), ['Am', 'F', 'C', 'G']);
  assert.ok(dataset.weeks[24].seances.every((x) => x.guidee!.composer));
});

test('vocabulaire : les outils parlent comme le cours', () => {
  const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  for (const f of ['features/pedagogy/ScalesDidacticLab.tsx', 'features/pedagogy/RhythmComposerLab.tsx', 'features/pedagogy/ClefTrainer.tsx', 'components/Fretboard.tsx']) {
    const text = read(f);
    for (const word of ['Backbeat', 'note morte', 'notes mortes', 'démancher', 'corde E', 'Tonalité', '𝅗𝅥', '𝄽']) assert.ok(!text.includes(word), `${f} : « ${word} »`);
    assert.ok(!/(emerald|indigo)-\d/.test(text), `${f} : couleur hors charte`);
  }
});

test('lignes rapides : vers 110 BPM en dix semaines, sans saut', () => {
  const fast = dataset.weeks.flatMap((w) => w.seances[1].exercices.filter((e) => e.id.endsWith('-vitesse')).map((e) => ({ week: w.semaine, e })));
  assert.deepEqual(fast.map((x) => x.week), [17, 18, 19, 20, 21, 22, 23, 24, 25, 26]);
  const top = fast.map(({ e }) => e.paliers.at(-1)!);
  assert.deepEqual(top, [78, 82, 86, 88, 92, 96, 100, 104, 108, 112]);
  fast.forEach(({ e }, i) => {
    const bars = readScore(e.id, e.alphaTex!);
    const perSecond = (bars.flat().length / (bars.length * 4)) * (e.paliers.at(-1)! / 60);
    assert.ok(perSecond <= 3.8, `${e.id} : ${perSecond.toFixed(2)} notes par seconde`);
    // Le départ est toujours sous la vitesse déjà atteinte la semaine d'avant.
    if (i) assert.ok(e.paliers[0] < top[i - 1], e.id);
    assert.ok(/arrête-toi/.test(e.description));
  });
});

test('morceaux : des formes, des sons et des vitesses variés', () => {
  const shapes = new Map<string, number>();
  const sounds = new Set<string>();
  for (const w of dataset.weeks) {
    const m = w.morceauIntegre!;
    const whole = m.versions.find((v) => v.id === 'entier')!;
    const marks = [...whole.alphaTex.split('\\track "Accords"')[0].matchAll(/\\section "([^"]+)"/g)].map((x) => x[1]).filter((x) => x !== 'Intro' && x !== 'Fin');
    const letters = marks.map((x) => String.fromCharCode(65 + [...new Set(marks)].indexOf(x))).join('');
    shapes.set(letters, (shapes.get(letters) ?? 0) + 1);
    sounds.add(m.accords);
    if (w.semaine >= 14) {
      assert.ok(whole.paliers.length >= 5);
      whole.paliers.forEach((p, i) => i && assert.ok(p / whole.paliers[i - 1] <= 1.2, `S${w.semaine} : saut de vitesse ${whole.paliers}`));
      assert.ok(whole.paliers.every((p, i) => i === 0 || p > whole.paliers[i - 1]), `S${w.semaine} : ${whole.paliers}`);
      assert.ok(whole.description.includes(String(whole.paliers.at(-1))), 'la vraie vitesse est expliquée');
      const bass = readBand(m.titre, whole.alphaTex).tracks[0].staves[0].bars;
      const notes = bass.map((b) => b.voices[0].beats.filter((x) => x.notes.length).length);
      const beats = whole.alphaTex.includes('\\ts (6 8)') ? 3 : 4;
      const densest = (Math.max(...notes) / beats) * (whole.paliers.at(-1)! / 60);
      assert.ok(densest <= 4.4, `S${w.semaine} : ${densest.toFixed(1)} notes par seconde`);
    }
  }
  assert.ok(shapes.size >= 9, `${shapes.size} formes`);
  assert.ok(Math.max(...shapes.values()) <= 8, JSON.stringify([...shapes]));
  assert.equal(sounds.size, 9);
});

test('page Morceaux : un plan complet, des consignes courtes, sans mot savant ni renvoi aux leçons', () => {
  const songs = stepsOf(practicePaths(dataset).find((p) => p.id === 'morceaux')!).filter((s) => !s.id.startsWith('air-'));
  assert.equal(new Set(songs.map((s) => s.bref)).size, 26);
  for (const s of songs) {
    const { forme, parties, change } = s.plan!;
    assert.deepEqual(parties.map((x) => x.id), [...new Set(forme)], s.id);
    if (change) {
      // La mesure annoncée comme nouvelle est bien celle du morceau entier, au retour de la partie.
      const at = forme.indexOf(change.id, forme.indexOf(change.id) + 1);
      assert.ok(at > 0, `${s.id} : la partie qui change doit revenir`);
      const whole = readBand(s.id, s.exercices.find((e) => e.id.endsWith('-entier'))!.alphaTex).tracks[0].staves[0].bars;
      const start = (/^Avant/.test(s.plan!.depart) ? 2 : 0) + forme.slice(0, at).reduce((n, id) => n + parties.find((x) => x.id === id)!.suite.extrait!.total, 0);
      change.suite.mesures.forEach((m, i) => assert.deepEqual(m.filter((n) => !n.tenue).map((n) => n.midi), whole[start + 2 + i].voices[0].beats.filter((b) => !b.notes.some((n) => n.isTieDestination)).map((b) => (b.notes.length && !b.notes[0].isDead ? b.notes[0].realValue : null)), `${s.id} mesure ${3 + i}`));
    }
    const texts = [s.bref!, s.erreur, s.remede!, ...parties.map((x) => x.texte), ...s.exercices.filter((e) => !/-(entier|section-\w+)$/.test(e.id)).map((e) => e.description)];
    for (const x of texts) {
      assert.ok(x && x.length <= 175, `${s.id} : ${x}`);
      assert.ok(!/fondamentale|triade|syncop|quinte|octave|tonalité|shuffle|\bfill\b|groove|tempo|semaine|leçon|♭/i.test(x), `${s.id} : ${x}`);
    }
    for (const x of parties) {
      const whole = s.exercices.find((e) => e.id === `${s.id}-${x.id}`)!;
      const bass = readBand(whole.nom, whole.alphaTex).tracks[0].staves[0].bars;
      assert.equal(x.suite.extrait!.total, bass.length, whole.id);
      // Les deux mesures montrées sont bien celles qu'on jouera, note pour note.
      x.suite.mesures.forEach((m, i) => {
        const beats = bass[x.suite.extrait!.numeros[i] - 1].voices[0].beats;
        assert.deepEqual(m.filter((n) => !n.tenue).map((n) => n.midi), beats.filter((b) => !b.notes.some((n) => n.isTieDestination)).map((b) => (b.notes.length && !b.notes[0].isDead ? b.notes[0].realValue : null)), whole.id);
      });
    }
  }
});

test('chansons suggérées : une seule fois chacune, et d’accord avec les semaines', () => {
  const all = REAL_SONG_ROADMAP.flatMap((p) => p.songs.map((x) => ({ ...x, month: p.month })));
  assert.equal(new Set(all.map((x) => x.title)).size, all.length, 'chanson en double');
  assert.ok(REAL_SONG_ROADMAP.every((p) => p.songs.length >= 3 || p.note), 'un mois sans idée ni explication');
  const months = new Map<string, Set<number>>();
  for (const w of dataset.weeks) for (const x of all) if (w.morceau!.nom === `${x.title} (${x.artist})`) months.set(x.title, (months.get(x.title) ?? new Set()).add(w.mois));
  for (const x of all) assert.deepEqual([...(months.get(x.title) ?? [])], [x.month, ...(x.again ? [x.again.month] : [])], x.title);
  // Et inversement : aucune chanson des semaines n'est oubliée dans la liste.
  for (const w of dataset.weeks) if (!/ta bibliothèque|exercice du parcours|\(toi\)/.test(w.morceau!.nom)) assert.ok(all.some((x) => w.morceau!.nom === `${x.title} (${x.artist})`), w.morceau!.nom);
});

test('chaque jour a sa consigne, chaque exercice son aide, chaque travail de mémoire sa réponse', () => {
  const plain = (t: string) => t.replace(/\u00a0/g, ' ');
  const intros = dataset.weeks.flatMap((w) => w.seances.map((x) => plain(x.explication)));
  assert.equal(new Set(intros).size, intros.length, 'deux jours ont la même introduction');
  for (const w of dataset.weeks) {
    assert.ok(w.theoryBridge!.solution.length > 20, `S${w.semaine}`);
    assert.ok(!/réponse :/.test(plain(w.theoryBridge!.independenceDrill)), `S${w.semaine} : la réponse est dans la question`);
    for (const x of w.seances) for (const e of x.exercices) if (e.alphaTex) {
      assert.ok(e.facile && e.facile.length > 20, e.id);
      assert.equal(Boolean(e.aide), e.nom.startsWith('Rappel'), e.id);
    }
  }
  const helps = SEMAINES.flatMap((_, i) => ['a', 'b', 'c'].map((k) => dataset.weeks[i].seances.flatMap((x) => x.exercices).find((e) => e.id.endsWith(`-${k}`) && !e.nom.startsWith('Rappel') && !e.nom.endsWith('(variante)'))!.facile));
  assert.ok(new Set(helps).size >= 74, `${new Set(helps).size} aides différentes`);
});

test('typographie : aucune ponctuation ne peut se retrouver seule en début de ligne', () => {
  const walk = (o: unknown, key = ''): void => {
    if (typeof o === 'string') { if (!['alphaTex', 'url', 'id', 'criteresReussite'].includes(key)) assert.ok(!/ [:;!?»]|« /.test(o), o); }
    else if (Array.isArray(o)) o.forEach((v) => walk(v, key));
    else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => walk(v, k));
  };
  walk(dataset);
});

test('dessins des leçons : les notes sont celles des degrés annoncés', () => {
  const open: Record<number, number> = { 4: 28, 3: 33, 2: 38, 1: 43 };
  const semis: Record<string, number> = { '1': 0, '2': 2, '♭3': 3, '3': 4, '4': 5, '5': 7, '♭6': 8, '6': 9, '♭7': 10, '7': 11, '8': 12 };
  const shapes = dataset.weeks.flatMap((w) => w.lecon!.formes ?? []);
  assert.equal(shapes.length, 6);
  for (const f of shapes) {
    const root = open[f.notes[0].corde] + f.notes[0].case;
    for (const n of f.notes) assert.equal(open[n.corde] + n.case - root, semis[n.degre], `${f.titre} ${n.degre}`);
  }
});

test('un exercice qui résiste prend la place du rappel prévu, sans perdre son histoire', () => {
  const w = dataset.weeks[7];
  const j5 = w.seances[4];
  const t0 = Date.parse('2026-01-01T10:00:00Z');
  const day = 86_400_000;
  let p = createEmptyCourseProgress();
  assert.equal(withFragileRecall(dataset, p, w, j5, t0), j5, 'rien ne résiste : le rappel prévu reste');
  p = setExerciseOutcome(p, 'S02-J1', 's02-j1-b', 'difficile', 'Les notes naturelles', 50, t0);
  const changed = withFragileRecall(dataset, p, w, j5, t0 + 2 * day);
  assert.equal(changed.exercices[0].id, 's02-j1-b');
  assert.equal(changed.exercices[0].origine, 'S02-J1');
  assert.equal(changed.exercices[0].repetitions, j5.exercices[0].repetitions);
  assert.equal(buildSessionSteps(w, changed).reduce((t, x) => t + x.minutes, 0), 45);
  p = setExerciseOutcome(p, changed.exercices[0].origine!, changed.exercices[0].id, 'reussi', '', 50, t0 + 2 * day);
  assert.equal(withFragileRecall(dataset, p, w, j5, t0 + 4 * day), j5, 'réussi : il laisse la place');
});

test('questions du bilan : en six mois, chacune revient au moins une fois plus tard', () => {
  const later = new Set<string>();
  for (const w of dataset.weeks) for (const q of quizForDay(dataset.weeks, w, `S${String(w.semaine).padStart(2, '0')}-J6`)!.questions) if (Number(q.key.slice(0, 2)) < w.semaine) later.add(q.key);
  const wanted = dataset.weeks.slice(0, 14).flatMap((w) => [0, 1, 2].map((i) => `${String(w.semaine).padStart(2, '0')}-${i}`));
  const found = wanted.filter((k) => later.has(k)).length;
  assert.ok(found === wanted.length, `${found} questions sur ${wanted.length} revues`);
});

test('défis : une batterie et des accords justes, sauf quand il faut chercher à l’oreille', () => {
  for (const x of sessions) for (const e of x.exercices) {
    if (!e.alphaTex || !e.id.endsWith('defi') || x.guidee) continue; // séance guidée : vérifiée avec les autres exercices du jour
    const score = readBand(e.id, e.alphaTex);
    assert.ok(score.tracks.at(-1)!.staves[0].isPercussion, `${e.id} : pas de batterie`);
    if (score.tracks.length < 3) { assert.ok(/(^s0[12]-|^s20-|r01|r02|r20)/.test(e.id), `${e.id} : pas d’accords`); continue; }
    // L'accord annoncé pour chaque mesure est bien celui que la basse joue : sa fondamentale s'y entend.
    const names = ORCHESTRE[Number(/r(\d\d)defi$/.exec(e.id)?.[1] ?? e.id.slice(1, 3)) - 1].accords!.split(' ');
    score.tracks[0].staves[0].bars.forEach((b, i) => {
      const heard = new Set(b.voices[0].beats.flatMap((n) => n.notes.filter((k) => !k.isDead).map((k) => k.realValue % 12)));
      if (heard.size) assert.ok(heard.has(pc(names[i].replace(/m|7/g, ''))[0]), `${e.id} mesure ${i + 1}`);
    });
  }
});

test('lecture : la portée seule dès la semaine 5, avec le nom et la place de chaque note', () => {
  for (const w of dataset.weeks) for (const x of w.seances) for (const e of x.exercices) {
    if (!/-j\d-lecture$/.test(e.id)) continue;
    assert.equal(Boolean(buildExerciseContext(w, x, e, 60).staffOnly), w.semaine >= 5, e.id);
    if (w.semaine < 3) continue;
    const written = new Set(readScore(e.id, e.alphaTex!).flat());
    assert.equal(staffNotes(e.alphaTex!).length, written.size, `${e.id} : une note sans aide`);
  }
  assert.deepEqual(staffNotes('x\n.\n0.4.4 0.3.4 0.2.4 0.1.4 5.1.4').map((n) => [n.name, n.step]), [['Mi', -2], ['La', 1], ['Ré', 4], ['Sol', 7], ['Do', 10]]);
});

test('jouer une fois ou répéter : la consigne et le critère disent la même chose', () => {
  for (const x of sessions) for (const e of x.exercices) if (e.alphaTex) {
    assert.equal(playedOnce(e), (e.id.endsWith('defi') && !e.id.endsWith('-j5-defi')) || /une seule fois, sans t’arrêter/.test(e.description), e.id);
    assert.ok(e.difficile, e.id);
  }
});

test('travail de mémoire : ce qui a résisté revient la semaine suivante, puis disparaît', () => {
  let p = createEmptyCourseProgress();
  assert.equal(memoryToRedo(dataset, p, 5), null);
  p = setExerciseOutcome(p, 'S04-J5', 's04-memoire', 'difficile', 'Sans tablature');
  assert.equal(memoryToRedo(dataset, p, 5)!.semaine, 4);
  p = setExerciseOutcome(p, 'S04-J5', 's04-memoire', 'reussi', 'Sans tablature');
  assert.equal(memoryToRedo(dataset, p, 5), null);
});
