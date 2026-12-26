import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import * as alphaTab from '@coderline/alphatab';
import {
  applyAdaptationsToScore,
  buildInitialAdaptations,
  getTracksForPracticeMode,
} from '../src/lib/instrumentAdapter';
import { buildLyricPhrases, displaySyllable, getLyricCues } from '../src/lib/lyricsSync';
import { loadSyllableDictionary, restoreSyllableHyphens } from '../src/lib/syllableJoiner';
import { alignVideoPoints, parseSongsterrHar, refreshedSong } from '../src/lib/songsterrHarParser';
import type { LibrarySong } from '../src/lib/libraryStore';
import {
  isRealBassTuning,
  pickBassTrack,
  resolveTabTimeFromYoutubeSec,
  resolveYoutubeTimeFromSyncPoints,
} from '../src/lib/songsterrJson';

// Every song below is invented: no Songsterr content is stored in the project.
const GUITAR_AS_BASS = [52, 49, 45, 40, 33, 28];
const BASS = [43, 38, 33, 28];
const GUITAR = [64, 59, 55, 50, 45, 40];

type N = { string: number; fret: number };
const bar = (notes: N[], extra = {}) => ({
  signature: [4, 4],
  voices: [{ beats: notes.map((n) => ({ duration: [1, 4], notes: [n] })) }],
  ...extra,
});
const riff: N[] = [
  { string: 4, fret: 7 }, // A string, 7th fret = E2
  { string: 4, fret: 5 },
  { string: 3, fret: 2 }, // E string of the guitar (no equivalent on a bass)
  { string: 5, fret: 3 },
];
const track = (songId: number, partId: number, over: object) => ({
  songId,
  revisionId: 9,
  partId,
  automations: { tempo: [{ measure: 0, position: 0, bpm: 120 }] },
  measures: [bar(riff), bar(riff), bar(riff), bar(riff)],
  ...over,
});
const fakeBass = (id = 111) =>
  track(id, 0, { name: 'Guitariste | "Bass"', instrument: 'Electric Guitar (muted)', instrumentId: 28, tuning: GUITAR_AS_BASS });
const vocals = (id = 111) =>
  track(id, 1, {
    name: 'Voix | Vocals', instrument: 'Clarinet', instrumentId: 71, tuning: GUITAR, isVocalTrack: true,
    newLyrics: [{ offset: 1, text: 'Un deux trois quatre cinq six' }],
  });
const drums = (id = 111) =>
  track(id, 2, { name: 'Bass Drum Kit', instrument: 'Drums', instrumentId: 1024, measures: [bar([{ string: 0, fret: 36 }])] });

const entry = (url: string, body: unknown, status = 200) => ({
  request: { method: 'GET', url },
  response: { status, content: { mimeType: 'application/json', text: typeof body === 'string' ? body : JSON.stringify(body) } },
});
const trackEntry = (t: { songId: number; partId: number }) =>
  entry(`https://cdn.cloudfront.net/${t.songId}/9/img/${t.partId}.json`, t);
const metaEntry = (songId: number, title: string, extra = {}) =>
  entry(`https://www.songsterr.com/api/meta/${songId}`, { songId, revisionId: 9, title, artist: 'Groupe', ...extra });
const har = (entries: unknown[], page = '') => JSON.stringify({ log: { pages: [{ title: page }], entries } });

function openInPlayer(musicXml: string) {
  const settings = new alphaTab.Settings();
  const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(musicXml), settings);
  const configs = buildInitialAdaptations(score);
  const selection = getTracksForPracticeMode(score, configs, 'bass');
  const pitches = () =>
    score.tracks[selection.focus].staves[0].bars.flatMap((b) =>
      b.voices.flatMap((v) => v.beats.flatMap((bt) => bt.notes.map((n) => n.realValue)))
    );
  const before = pitches();
  applyAdaptationsToScore(score, configs, settings);
  return { score, configs, settings, selection, before, after: pitches() };
}

test('une guitare qui imite la basse est réécrite sur 4 cordes, mêmes notes', () => {
  const [song] = parseSongsterrHar(har([metaEntry(111, 'Morceau A'), trackEntry(fakeBass()), trackEntry(vocals()), trackEntry(drums())]));
  const p = openInPlayer(song.musicXml);
  const staff = p.score.tracks[p.selection.focus].staves[0];
  assert.deepEqual([...staff.tuning], BASS);
  assert.equal(p.before[0], 40);
  assert.deepEqual(p.after, p.before);
  const first = staff.bars[0].voices[0].beats[0].notes[0];
  assert.deepEqual([first.string, first.fret], [2, 7], 'corde de La, case 7 conservée');
  // Applying the adaptation twice (mixer change) must not move anything
  applyAdaptationsToScore(p.score, p.configs, p.settings);
  assert.deepEqual([first.string, first.fret], [2, 7]);
});

test('la vraie basse passe avant la guitare qui l’imite', () => {
  const real = track(111, 3, { name: 'Jean', instrument: 'Electric Bass (finger)', instrumentId: 33, tuning: BASS, measures: [bar([{ string: 2, fret: 7 }])] });
  assert.equal(pickBassTrack([fakeBass(), real] as never)?.name, 'Jean');
  const [song] = parseSongsterrHar(har([metaEntry(111, 'Morceau A'), trackEntry(fakeBass()), trackEntry(real)]));
  const p = openInPlayer(song.musicXml);
  assert.equal(p.score.tracks[p.selection.focus].name, 'Jean');
});

test('accordages : vraies basses et guitares', () => {
  assert.ok(isRealBassTuning(BASS));
  assert.ok(isRealBassTuning([43, 38, 33, 26]));
  assert.ok(isRealBassTuning([43, 38, 33, 28, 23]));
  assert.ok(isRealBassTuning([48, 43, 38, 33, 28, 23]));
  assert.ok(!isRealBassTuning(GUITAR_AS_BASS));
  assert.ok(!isRealBassTuning(GUITAR));
  assert.ok(!isRealBassTuning(undefined));
});

test('le titre d’un autre morceau n’est jamais emprunté', () => {
  const only = har([metaEntry(222, 'Autre chanson'), trackEntry(fakeBass())], 'https://www.songsterr.com/a/wsa/groupe-autre-chanson-tab-s222');
  const [song] = parseSongsterrHar(only);
  assert.equal(song.title, 'Morceau Songsterr n°111');
  assert.ok(song.warnings?.some((w) => w.includes('ne donne pas son vrai titre')));
  const two = parseSongsterrHar(har([metaEntry(222, 'B'), metaEntry(111, 'A'), trackEntry(fakeBass(111)), trackEntry(fakeBass(222))]));
  assert.deepEqual(two.map((s) => [s.songId, s.title]), [[111, 'A'], [222, 'B']]);
});

test('paroles, musique et vidéo sont alignées', () => {
  const points = [2, 4.5, 7, 9.5];
  const [song] = parseSongsterrHar(har([
    metaEntry(111, 'Morceau A', { videos: [{ videoId: 'abcdefghijk', status: 'done', feature: null }] }),
    entry('https://www.songsterr.com/api/video-points/111/9/list', [{ videoId: 'abcdefghijk', points }]),
    trackEntry(fakeBass()), trackEntry(vocals()),
  ]));
  assert.ok(song.hasLyrics);
  const sync = song.videoSyncPoints!.abcdefghijk;
  assert.deepEqual(sync.map((s) => [s.tabSec, s.ytSec]), [[0, 2], [2, 4.5], [4, 7], [6, 9.5], [8, 12]]);
  assert.equal(resolveYoutubeTimeFromSyncPoints(3, 0, sync), 5.75);
  assert.equal(resolveTabTimeFromYoutubeSec(5.75, 0, sync), 3);

  const { score } = openInPlayer(song.musicXml);
  const cues = getLyricCues(score, song.songJson);
  assert.deepEqual(cues.map((c) => c.text), ['Un', 'deux', 'trois', 'quatre', 'cinq', 'six']);
  assert.deepEqual(cues.map((c) => c.tick), [0, 960, 1920, 2880, 3840, 4800]);
});

test('fichiers abîmés : message clair, le reste est importé', () => {
  assert.throws(() => parseSongsterrHar(''), /vide/);
  assert.throws(() => parseSongsterrHar('{oups'), /invalide/);
  assert.throws(() => parseSongsterrHar(har([])), /aucune requête/);
  assert.throws(() => parseSongsterrHar(har([entry('https://www.songsterr.com/api/meta/111', '{}', 403)])), /Aucune piste/);
  const broken = { ...fakeBass(222), measures: [null, bar(riff)] };
  const songs = parseSongsterrHar(har([metaEntry(111, 'A'), trackEntry(fakeBass()), trackEntry(broken)]));
  assert.equal(songs[0].title, 'A');
  // "null" video points are what Songsterr returns when it has none
  const [noSync] = parseSongsterrHar(har([
    metaEntry(111, 'A', { videos: [{ videoId: 'abcdefghijk', status: 'done' }] }),
    entry('https://www.songsterr.com/api/video-points/111/9/list', 'null'),
    trackEntry(fakeBass()),
  ]));
  assert.ok(noSync.warnings?.some((w) => w.includes('la vidéo n’est pas calée')));
});

type Served = { status?: number; body: unknown; type?: string; range?: string };

/** Une fausse page Songsterr qui exécute le vrai script de capture. */
function openCapture(served: Record<string, Served>) {
  const requested: string[] = [];
  const labels: { textContent: string }[] = [];
  const out = { saved: '' };
  const element = () => {
    const el = {
      style: {}, textContent: '', parentNode: null, append() {}, appendChild() {}, setAttribute() {},
      addEventListener() {}, removeEventListener() {}, click() {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 40 }),
    };
    labels.push(el);
    return el;
  };
  const location = { href: 'https://www.songsterr.com/', pathname: '/' };
  const go = (path: string) => Object.assign(location, { href: `https://www.songsterr.com${path}`, pathname: path });
  const sandbox: Record<string, unknown> = {
    location, console: { log() {}, warn() {} }, URL: Object.assign(class extends URL {}, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }),
    Blob: class { constructor(parts: string[]) { out.saved = parts[0]; } },
    history: { pushState() {}, replaceState() {} }, localStorage: { getItem: () => null, setItem() {} },
    XMLHttpRequest: class { open() {} send() {} }, setTimeout, clearTimeout, confirm: () => true, btoa, TextDecoder,
    document: { readyState: 'complete', body: { appendChild() {} }, createElement: element, getElementById: () => null, addEventListener() {} },
    addEventListener() {}, removeEventListener() {}, innerWidth: 1200, innerHeight: 800,
    fetch: async (url: string) => {
      requested.push(url);
      const { status = 200, body, type = 'application/json', range } = served[url];
      const headers: Record<string, string> = { 'content-type': type, ...(range ? { 'content-range': range } : {}) };
      return new Response(body instanceof Uint8Array ? new Uint8Array(body) : JSON.stringify(body), { status, headers });
    },
  };
  sandbox.window = sandbox;
  vm.runInNewContext(readFileSync(new URL('../public/bass-cours-capture.user.js', import.meta.url), 'utf8'), sandbox);
  const page = sandbox as unknown as { fetch: (u: string) => Promise<Response>; bassCoursExport: () => void };
  const tick = () => new Promise((r) => setTimeout(r, 20));
  const load = async (...urls: string[]) => { for (const u of urls) await page.fetch(u); await tick(); };
  const save = () => { page.bassCoursExport(); return JSON.parse(out.saved).log; };
  return { page, go, load, save, out, labels, requested };
}

const META = 'https://www.songsterr.com/api/meta/';
const CDN = 'https://cdn.cloudfront.net/';
const sheet = (songId: number, title: string, parts = 2) => ({ songId, revisionId: 9, title, artist: 'Groupe', audioV4: 'v4-son', tracks: Array.from({ length: parts }, (_, partId) => ({ partId, name: `Piste ${partId}` })) });

test('le script de capture est passif et son fichier se réimporte', async () => {
  const served: Record<string, Served> = {
    [`${META}111`]: { body: sheet(111, 'Morceau A') },
    [`${CDN}111/9/img/0.json`]: { body: fakeBass() },
    [`${CDN}111/9/img/1.json`]: { body: vocals() },
    [`${CDN}222/9/img/0.json`]: { body: fakeBass(222) },
    [`${META}333`]: { status: 403, body: { error: 'Access declined' } },
  };
  const c = openCapture(served);
  await c.load(`${META}333`);
  assert.ok(c.labels.some((l) => /refuse l’accès/.test(l.textContent)), 'le refus 403 est signalé');

  c.go('/a/wsa/groupe-morceau-a-tab-s111');
  const opened = Object.keys(served).filter((u) => !u.endsWith('/333'));
  await c.load(...opened);
  c.save();
  assert.equal(c.requested.length, opened.length + 1, 'aucune requête ajoutée par le script');
  const songs = parseSongsterrHar(c.out.saved);
  assert.deepEqual(songs.map((s) => [s.songId, s.title, s.trackCount, s.hasLyrics]), [[111, 'Morceau A', 2, true]]);
});

test('capture : accords, plan du fichier, aucun doublon, texte d’origine intact', async () => {
  const chords = { revisionId: 9, segments: [{ chord: 'Gm7', start_tick: 0, end_tick: 3840, confidence: 0.9 }] };
  const served: Record<string, Served> = {
    [`${META}111?allowOwnUnpublished=true`]: { body: sheet(111, 'Morceau A', 3) },
    [`${META}111/revisions?translateTo=fr`]: { body: [{ revisionId: 1 }] },
    [`${CDN}111/9/jeton-1/0.json`]: { body: fakeBass() },
    [`${CDN}111/9/jeton-2/0.json`]: { body: fakeBass() },
    [`${CDN}111/9/jeton-1/1.json`]: { body: vocals() },
    'https://www.songsterr.com/api/chords/9/auto': { body: chords },
    'https://www.songsterr.com/api/video-points/111/9/list': { body: [{ videoId: 'abcdefghijk', points: [1, 3, 5, 7] }] },
  };
  const c = openCapture(served);
  c.go('/a/wsa/groupe-morceau-a-tab-s111t1');
  await c.load(...Object.keys(served));
  const log = c.save();
  const plan = log._basscours;
  assert.equal(log.entries.length, 5, 'une fiche, deux pistes, les repères, les accords');
  assert.deepEqual(plan.tracks.map((t: { part: number; entry: number | null }) => [t.part, t.entry === null]), [[0, false], [1, false], [2, true]]);
  assert.equal(log.entries[plan.tracks[0].entry].response.content.text, JSON.stringify(fakeBass()));
  assert.equal(log.entries[plan.chords.entry].response.content.text, JSON.stringify(chords));
  assert.deepEqual([plan.complete, plan.missing], [false, ['piste(s) 2']]);
  const [song] = parseSongsterrHar(c.out.saved);
  assert.deepEqual(song.songJson.song.autoChords, [{ chord: 'Gm7', startTick: 0, endTick: 3840, confidence: 0.9 }]);
  assert.equal(song.songJson.song.audio?.hash, 'v4-son');
  assert.equal(song.videoSyncPoints!.abcdefghijk.length, 5);
});

test('capture : le morceau suivant, chargé avant le changement d’adresse, n’est ni perdu ni mélangé', async () => {
  const served: Record<string, Served> = {};
  for (const id of [111, 222]) {
    served[`${META}${id}`] = { body: sheet(id, `Morceau ${id}`, 1) };
    served[`${CDN}${id}/9/img/0.json`] = { body: fakeBass(id) };
  }
  const c = openCapture(served);
  const of = (id: number) => Object.keys(served).filter((u) => u.includes(String(id)));
  c.go('/a/wsa/a-tab-s111');
  await c.load(...of(111));
  await c.load(...of(222));
  c.go('/a/wsa/b-tab-s222');
  assert.deepEqual([c.save()._basscours.song.songId, parseSongsterrHar(c.out.saved).map((s) => s.title)], [222, ['Morceau 222']]);
  c.go('/a/wsa/a-tab-s111');
  assert.deepEqual([c.save()._basscours.song.songId, parseSongsterrHar(c.out.saved).map((s) => s.title)], [111, ['Morceau 111']]);
});

test('capture : le son reçu par morceaux (206) est rangé sans doublon, et le trou est signalé', async () => {
  const son = `${'https://audio4-1.songsterr.com/'}111/9/v4-son/100/f/0.opus`;
  const bytes = (n: number) => new Uint8Array(n).fill(7);
  const served: Record<string, Served> = {
    [`${META}111`]: { body: sheet(111, 'A', 1) },
    [`${CDN}111/9/img/0.json`]: { body: fakeBass() },
    [`${son}.index`]: { body: bytes(8), type: 'application/octet-stream' },
    [son]: { status: 206, body: bytes(10), type: 'audio/ogg', range: 'bytes 0-9/30' },
  };
  const c = openCapture(served);
  c.go('/a/wsa/a-tab-s111');
  await c.load(...Object.keys(served), son);
  served[son] = { status: 206, body: bytes(10), type: 'audio/ogg', range: 'bytes 20-29/30' };
  await c.load(son);
  const sound = () => c.save()._basscours.audio.captured[0];
  assert.deepEqual([sound().hasIndex, sound().ranges, sound().complete], [true, [[0, 9], [20, 29]], false]);
  served[son] = { status: 206, body: bytes(10), type: 'audio/ogg', range: 'bytes 10-19/30' };
  await c.load(son);
  assert.deepEqual([sound().ranges, sound().complete], [[[0, 29]], true]);
  const entries = c.save().entries.filter((e: { request: { url: string } }) => e.request.url === son);
  assert.equal(entries.length, 3);
  assert.equal(Buffer.from(entries[0].response.content.text, 'base64').length, 10);
  assert.equal(parseSongsterrHar(c.out.saved)[0].trackCount, 1, 'le son ne gêne pas l’import');
});

test('repères vidéo : mesures jouées, tablature plus longue que la vidéo, autre arrangement refusé', () => {
  const played = (bars: number) => ({ unrolledBarStartSec: Array.from({ length: bars }, (_, i) => i * 2), endSec: bars * 2 });
  const points = (n: number, step: number) => Array.from({ length: n }, (_, i) => 10 + i * step);
  const align = (n: number, step: number, bars: number) => alignVideoPoints([{ videoId: 'abcdefghijk', points: points(n, step) }], played(bars)).syncPoints.abcdefghijk;
  const partial = align(96, 2.15, 209);
  assert.equal(partial.length, 97);
  assert.deepEqual([partial[95].tabSec, partial[96].tabSec, partial[96].label], [190, 192, 'fin']);
  assert.equal(align(96, 4.2, 209), undefined, 'un repère toutes les deux mesures n’est pas un repère par mesure');
  assert.equal(align(229, 2, 91), undefined, 'autre arrangement');
  assert.equal(align(300, 2, 300).length, 301, 'aucun repère sauté dans un long morceau');
});

test('réimporter une chanson la complète sans effacer les réglages de l’élève', () => {
  const videos = { videos: [{ videoId: 'abcdefghijk', status: 'done', feature: null }, { videoId: 'bbbbbbbbbbb', status: 'done', feature: 'solo' }] };
  const file = (list: unknown[]) => parseSongsterrHar(har([
    metaEntry(111, 'A', videos), ...(list.length > 0 ? [entry('https://www.songsterr.com/api/video-points/111/9/list', list)] : []), trackEntry(fakeBass()),
  ]))[0];
  const old = file([]);
  const mine = [{ tabSec: 0, ytSec: 4, label: 'm.1' }];
  const saved = {
    id: 's1', title: 'A', artist: 'Groupe', mastery: 'maitrise', favorite: true, songsterrSongId: 111, trackCount: old.trackCount, measureCount: old.measureCount,
    payload: old.musicXml, songsterrJsonPayload: JSON.stringify(old.songJson), youtubeVideos: old.youtubeVideos, youtubeSyncPoints: { abcdefghijk: mine },
  } as unknown as LibrarySong;
  const points = [1, 3, 5, 7];
  const fresh = refreshedSong(saved, file([{ videoId: 'abcdefghijk', points }, { videoId: 'bbbbbbbbbbb', points }]))!;
  assert.deepEqual([fresh.id, fresh.favorite, fresh.youtubeSyncPoints!.abcdefghijk, fresh.youtubeSyncPoints!.bbbbbbbbbbb.length], ['s1', true, mine, 5]);
  assert.equal(refreshedSong(fresh, file([{ videoId: 'abcdefghijk', points }, { videoId: 'bbbbbbbbbbb', points }])), null, 'le même fichier n’apporte rien');
});

const sing = (text: string, measures: object[]) => {
  const voice = track(111, 1, {
    name: 'Voix', instrument: 'Clarinet', instrumentId: 71, tuning: GUITAR, isVocalTrack: true,
    measures, newLyrics: [{ offset: 1, text }],
  });
  const [song] = parseSongsterrHar(har([metaEntry(111, 'A'), trackEntry(fakeBass()), trackEntry(voice)]));
  const { score } = openInPlayer(song.musicXml);
  return { score, cues: getLyricCues(score, song.songJson) };
};
const note = { string: 0, fret: 3 };

test('une note tenue ne consomme pas de syllabe', () => {
  const held = { ...note, tie: true };
  const { cues } = sing('un deux trois', [bar([note, held, note, note])]);
  assert.deepEqual(cues.map((c) => [c.text, c.tick]), [['un', 0], ['deux', 1920], ['trois', 2880]]);
  assert.equal(cues[0].endTick, 1920, 'la première syllabe dure pendant la tenue');
});

test('le tiret placé avant la syllabe suivante est compris', () => {
  const { cues, score } = sing('a -way we go', [bar([note, note, note, note])]);
  assert.deepEqual(cues.map((c) => c.tick), [0, 960, 1920, 2880]);
  const [phrase] = buildLyricPhrases(cues, score);
  assert.deepEqual(phrase.tokens.map((_, i) => displaySyllable(phrase.tokens, i)), ['a', 'way', 'we', 'go']);
  assert.deepEqual(phrase.tokens.map((t) => Boolean(t.joinPrev)), [false, true, false, false]);
});

test('les mots écrits sans tirets sont recollés, sans changer le nombre de syllabes', async () => {
  await loadSyllableDictionary();
  const join = (text: string) => {
    const before = text.split(' ');
    const after = restoreSyllableHyphens(before);
    assert.equal(after.length, before.length);
    return after.join(' ').replaceAll('- ', '');
  };
  assert.equal(
    join("the pic tures in a ban doned stu di o and we re mem ber the time"),
    'the pictures in abandoned studio and we remember the time'
  );
  assert.equal(join("we go back in '5 and you will see a light on the sea"), "we go back in '5 and you will see a light on the sea");
  // Already hyphenated, or not English: untouched
  const marked = 'the pic- tures in the big old house we see'.split(' ');
  assert.equal(restoreSyllableHyphens(marked), marked);
  const french = 'dans la mai son de mon grand pè re on chan te'.split(' ');
  assert.equal(restoreSyllableHyphens(french), french);
});
