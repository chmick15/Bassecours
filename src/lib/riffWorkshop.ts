import type { PathStep } from '../features/pedagogy/courseModel';
import type { LibrarySong } from './libraryStore';
import { mainRiff } from './songCoach';
import { pickBassTrack, readTempos, type SongsterrExportFile } from './songsterrJson';

/**
 * Le vrai riff d'une chanson importée, découpé en exercices : les notes, puis le rythme, puis les gestes du slap,
 * puis l'assemblage et la vitesse. Toutes les notes viennent de la tablature de l'élève ; aucune n'est écrite ici.
 */
type Exercise = PathStep['exercices'][number];
/** Une attaque. `at` et `len` se comptent en triples croches : 32 par mesure, la précision des tablatures. */
interface Hit { at: number; len: number; short: boolean; string: number; fret: number; midi: number; dead: boolean; thumb: boolean; finger: number }
export interface RiffWorkshop {
  exercices: Exercise[];
  /** Pour chaque mesure : notes, rythme, gestes (rangs dans `exercices`). */
  mesures: { notes: number; rythme: number; slap: number }[];
  ensemble: number[];
  vitesse: number[];
  startBar: number;
  endBar: number;
  times: number;
  bpm: number;
  /** Vrai si S et P sont écrits dans la tablature ; sinon ils suivent la règle du cours. */
  written: boolean;
}

interface Beat { duration?: [number, number]; rest?: boolean; grace?: unknown; graceNote?: unknown; slapping?: boolean; popping?: boolean; notes?: { string?: number; fret?: number; rest?: boolean; tie?: boolean; dead?: boolean }[] }

const NAMES = ['Do', 'Do#', 'Ré', 'Mi bémol', 'Mi', 'Fa', 'Fa#', 'Sol', 'La bémol', 'La', 'Si bémol', 'Si'];
/** Armures à bémols, de la plus simple à la plus chargée : [alphaTab, notes de la gamme]. */
const FLAT_KEYS: [string, number[]][] = [['F', [5, 7, 9, 10, 0, 2, 4]], ['Bb', [10, 0, 2, 3, 5, 7, 9]], ['Eb', [3, 5, 7, 8, 10, 0, 2]], ['Ab', [8, 10, 0, 1, 3, 5, 7]]];
const COUNT = ['', 'e', 'et', 'a'];
const LETTERS = ['E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C', 'C#', 'D', 'D#'];
const pitchName = (midi: number) => `${LETTERS[(midi + 8) % 12]}${Math.floor(midi / 12) - 1}`;
/** « 1 e et a » ; vide pour une note qui tombe entre deux syllabes. */
const syllable = (at: number) => (at % 2 ? '' : at % 8 === 0 ? String(at / 8 + 1) : COUNT[(at % 8) / 2]);
const spoken = (at: number) => syllable(at) || `juste après ${syllable(at - 1)}`;

/** Le tempo de l'enregistrement quand la vidéo est calée ; sinon celui de la tablature. */
function realTempo(song: LibrarySong, written: number): number {
  const points = song.youtubeSyncPoints?.[song.selectedYoutubeVideoId ?? ''] ?? [];
  const rates = points.slice(1).map((p, i) => (p.tabSec - points[i].tabSec) / (p.ytSec - points[i].ytSec)).filter((r) => r > 0.5 && r < 2).sort((a, b) => a - b);
  return Math.round(written * (rates.length >= 8 ? rates[rates.length >> 1] : 1));
}

/** Une mesure à quatre temps, chaque attaque à sa vraie place ; `null` si son rythme n'y tient pas (triolets, autre métrique). */
function readBar(beats: Beat[], tuning: number[]): { hits: Omit<Hit, 'thumb' | 'finger'>[]; signs: (boolean | null)[] } | null {
  const hits: Omit<Hit, 'thumb' | 'finger'>[] = [];
  const signs: (boolean | null)[] = [];
  let on = 0;
  let open = false;
  for (const b of beats) {
    if (b.grace || b.graceNote) continue;
    const dur = b.duration?.[1] ? (b.duration[0] / b.duration[1]) * 32 : 0;
    if (!dur || Math.abs(on - Math.round(on)) > 0.04) return null;
    // La note la plus grave porte la ligne : on n'en garde qu'une.
    const note = (b.rest ? [] : b.notes ?? []).filter((n) => !n.rest && typeof n.string === 'number').sort((x, y) => y.string! - x.string!)[0];
    if (!note) open = false;
    else if (note.tie) { if (open) hits[hits.length - 1].len = on + dur - hits[hits.length - 1].at; }
    else {
      const at = Math.round(on);
      const midi = (tuning[note.string!] ?? 0) + (note.fret ?? 0);
      hits.push({ at, len: dur, short: false, string: note.string! + 1, fret: note.fret ?? 0, midi, dead: Boolean(note.dead) });
      signs.push(b.slapping ? true : b.popping ? false : null);
      open = true;
    }
    on += dur;
  }
  if (Math.abs(on - 32) > 0.05) return null;
  hits.forEach((h, i) => {
    const gap = (hits[i + 1]?.at ?? 32) - h.at;
    const real = Math.max(1, Math.min(gap, Math.round(h.len)));
    // Entre deux doubles croches, la durée s'écrit telle quelle.
    if (h.at % 2) { h.len = real; return; }
    // Ailleurs, une note courte s'écrit avec un point (staccato), pas avec une poussière de silences.
    const written = [2, 4, 6, 8, 12, 16, 24, 32].find((v) => v >= real && v <= gap) ?? gap;
    h.len = gap - written <= 2 ? gap : written;
    h.short = real <= h.len * 0.6;
  });
  return { hits, signs };
}

/** Pouce sur les deux cordes graves, index sur les deux aiguës. Une série rapide sur une corde se frappe au pouce, et se finit par un pop. */
function gestures(hits: Omit<Hit, 'thumb' | 'finger'>[], signs: (boolean | null)[], strings: number): boolean[] {
  const thumbs = hits.map((h, i) => signs[i] ?? h.string > strings - 2);
  if (signs.some((s) => s !== null)) return thumbs;
  for (let i = 0; i < hits.length;) {
    let j = i;
    while (j + 1 < hits.length && hits[j + 1].at - hits[j].at === 2 && hits[j + 1].string === hits[j].string) j++;
    if (j - i >= 3) for (let k = i; k <= j; k++) thumbs[k] = !(k === j && hits[j].at % 8 === 0);
    i = j + 1;
  }
  return thumbs;
}

/** Un doigt par case. La main se déplace quand la note suivante n'est plus sous les quatre doigts. */
function fingers(hits: { string: number; fret: number }[]): number[] {
  const out = hits.map(() => 0);
  let group: number[] = [];
  const close = () => {
    const frets = group.map((i) => hits[i].fret);
    const low = Math.min(...frets);
    const hasOpen = hits.some((h) => h.fret === 0);
    const base = hasOpen && Math.max(...frets) <= 4 ? 1 : low;
    for (const i of group) {
      const root = group.some((g) => hits[g].fret === hits[i].fret - 2 && hits[g].string === hits[i].string + 2);
      // La forme de l'octave : index, puis auriculaire.
      out[i] = root && base === low && low > 1 ? 4 : Math.min(4, hits[i].fret - base + 1);
    }
    group = [];
  };
  hits.forEach((h, i) => {
    if (h.fret === 0) return;
    const frets = [...group.map((g) => hits[g].fret), h.fret];
    if (group.length > 0 && Math.max(...frets) - Math.min(...frets) > 3) close();
    group.push(i);
  });
  if (group.length > 0) close();
  return out;
}

const VALUES: [number, string][] = [[32, '1'], [16, '2'], [8, '4'], [6, '8 d'], [4, '8'], [2, '16'], [1, '32']];
/** Découpe une durée pour qu'on voie toujours les temps. */
function pieces(at: number, len: number): string[] {
  const out: string[] = [];
  while (len > 0) {
    const room = at % 8 === 0 ? (at === 0 ? 32 : at === 16 ? 16 : 8) : at % 2 ? 1 : 8 - (at % 8);
    const [size, name] = VALUES.find(([v]) => v <= len && v <= room && !(v === 6 && at % 8 !== 0))!;
    out.push(name);
    at += size;
    len -= size;
  }
  return out;
}
const token = (head: string, value: string, text?: string) => {
  const [n, dot] = value.split(' ');
  const props = [dot && 'd', text && `txt "${text}"`].filter(Boolean).join(' ');
  return `${head}.${n}${props ? `{${props}}` : ''}`;
};

function writeBar(hits: Hit[], head: (h: Hit) => string, text: (h: Hit) => string): string {
  const out: string[] = [];
  let at = 0;
  for (const h of hits) {
    if (h.at > at) for (const v of pieces(at, h.at - at)) out.push(token('r', v));
    pieces(h.at, h.len).forEach((v, i) => out.push(i === 0 ? token(head(h), v, text(h)) : token(`-.${/\.(\d)/.exec(head(h))![1]}`, v)));
    at = h.at + h.len;
  }
  if (at < 32) for (const v of pieces(at, 32 - at)) out.push(token('r', v));
  return out.join(' ');
}

const DRUMS = '(KickHit HiHatClosed).8 HiHatClosed.8 (SnareHit HiHatClosed).8 HiHatClosed.8 (KickHit HiHatClosed).8 HiHatClosed.8 (SnareHit HiHatClosed).8 HiHatClosed.8';
const fretted = (h: Hit) => {
  const props = [h.short && 'st', h.fret > 0 && !h.dead && `lf ${h.finger + 1}`].filter(Boolean).join(' ');
  return `${h.dead ? 'x' : h.fret}.${h.string}${props ? `{${props}}` : ''}`;
};
const sign = (h: Hit) => (h.thumb ? 'S' : 'P');
const repeat = (bars: string[], times: number) => Array.from({ length: times }, () => bars).flat();
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const steps = (bpm: number, percents: number[]) => [...new Set(percents.map((p) => Math.max(40, Math.round((bpm * p) / 100))))];

export function riffWorkshop(song: LibrarySong): RiffWorkshop | null {
  const riff = mainRiff(song);
  if (!riff || !song.songsterrJsonPayload) return null;
  const file = JSON.parse(song.songsterrJsonPayload) as SongsterrExportFile;
  const track = pickBassTrack(file.tracks ?? []);
  const tuning = track?.tuning ?? [];
  if (!track || tuning.length < 4 || tuning.length > 5) return null;
  let sig: [number, number] = file.song?.timeSignature ?? [4, 4];
  track.measures!.slice(0, riff.startBar).forEach((m) => { if (m?.signature) sig = m.signature; });
  const measures = track.measures!.slice(riff.startBar - 1, riff.endBar);
  if (sig[0] !== 4 || sig[1] !== 4 || measures.slice(1).some((m) => m.signature && (m.signature[0] !== 4 || m.signature[1] !== 4))) return null;
  const read = measures.map((m) => readBar((m.voices?.[0]?.beats ?? []) as Beat[], tuning));
  if (read.some((b) => !b)) return null;
  const written = read.some((b) => b!.signs.some((s) => s !== null));
  const bars: Hit[][] = read.map((b) => {
    const thumbs = gestures(b!.hits, b!.signs, tuning.length);
    const hand = fingers(b!.hits);
    return b!.hits.map((h, i) => ({ ...h, thumb: thumbs[i], finger: hand[i] }));
  });
  if (bars.filter((b) => b.length > 0).length < 3) return null;

  const tempo = readTempos(file.tracks).filter((t) => t.measure < riff.startBar).at(-1)?.bpm ?? file.song.tempoBpm;
  const bpm = realTempo(song, tempo);
  const all = bars.flat().filter((h) => !h.dead);
  const classes = new Set(all.map((h) => h.midi % 12));
  const key = [1, 3, 8, 10].some((p) => classes.has(p)) ? FLAT_KEYS.find(([, scale]) => [...classes].every((p) => scale.includes(p)))?.[0] : undefined;
  const lowest = new Map<number, number>();
  for (const h of all) lowest.set(h.midi % 12, Math.min(lowest.get(h.midi % 12) ?? 999, h.midi));
  const name = (h: Hit) => (h.dead ? 'toc' : `${NAMES[h.midi % 12]}${h.midi - lowest.get(h.midi % 12)! >= 12 ? ' aigu' : ''}`);

  const head = (title: string, at: number) => [`\\title "${title}"`, `\\tempo ${at}`];
  const tune = `\\tuning ${tuning.map(pitchName).join(' ')}`;
  const ks = key ? `\\ks ${key} ` : '';
  const alone = (title: string, at: number, lines: string[]) => [...head(title, at), '\\instrument 36', tune, '.', ks + lines.join(' | ')].join('\n');
  const withDrums = (title: string, at: number, lines: string[]) => [
    ...head(title, at), '.', '\\track "Basse"', '\\staff {tabs score}', tune, '\\instrument 36', ks + lines.join(' | '),
    '\\track "Batterie"', '\\staff {score}', '\\instrument percussion', '\\articulation defaults', lines.map(() => DRUMS).join(' | '),
  ].join('\n');

  const exercices: Exercise[] = [];
  const id = `riff-${song.songsterrSongId ?? song.id}`;
  const add = (cle: string, nom: string, description: string, paliers: number[], alphaTex: string, critere: string) => exercices.push({ id: `${id}-${cle}`, nom, description, paliers, alphaTex, critere }) - 1;
  const line = (b: Hit[]) => writeBar(b, fretted, sign);

  const mesures = bars.map((b, i) => {
    const n = i + 1;
    if (b.length === 0) return null;
    const quarters = b.map((h) => token(fretted({ ...h, short: false }), '4', sign(h)));
    while (quarters.length % 4 > 0) quarters.push('r.4');
    const calm = Array.from({ length: quarters.length / 4 }, (_, k) => quarters.slice(k * 4, k * 4 + 4).join(' '));
    const slow = steps(bpm, [50, 60, 70, 80]);
    // Une mesure presque connue s'apprend plus vite quand on sait laquelle.
    const same = (o: Hit[]) => b.filter((h) => o.some((x) => x.at === h.at && x.midi === h.midi)).length / Math.max(b.length, o.length);
    const twin = bars.slice(0, i).findIndex((o) => same(o) >= 0.75);
    const like = twin < 0 ? '' : same(bars[twin]) === 1 ? ` C’est la mesure ${twin + 1}.` : ` C’est presque la mesure ${twin + 1} : ${b.every((h, k) => k === b.length - 1 || bars[twin].some((x) => x.at === h.at && x.midi === h.midi)) ? 'seule la fin change' : 'cherche ce qui change'}.`;
    const held = b.filter((h) => h.fret > 0);
    const jump = held.findIndex((h, k) => k > 0 && Math.abs(h.fret - held[k - 1].fret) > 4);
    const move = jump < 0 ? '' : ` Attention : la main saute de la case ${held[jump - 1].fret} à la case ${held[jump].fret}.`;
    const dry = b.filter((h) => h.short).map((h) => (h.at % 8 === 0 ? `le ${syllable(h.at)}` : `le « ${syllable(h.at)} » de ${Math.floor(h.at / 8) + 1}`));
    const brief = dry.length > 0 ? ` À couper tout de suite : ${dry.join(', ')}.` : '';
    return {
      notes: add(`n${n}`, `Mesure ${n}, les notes`, `Une note par temps, sans penser au rythme : ${b.map(name).join(', ')}.${like}${move}`, slow, alone(`Mesure ${n}, les notes`, slow[0], repeat(calm, 2)), 'Tu joues la suite sans t’arrêter, et tu peux dire le nom de chaque note.'),
      rythme: add(`r${n}`, `Mesure ${n}, le rythme`, `La corde grave à vide, rien d’autre. Compte à voix haute, le pouce frappe sur : ${b.map((h) => spoken(h.at)).join(', ')}.${brief}`, slow, alone(`Mesure ${n}, le rythme`, slow[0], repeat([writeBar(b, (h) => `0.${tuning.length}${h.short ? '{st}' : ''}`, (h) => syllable(h.at))], 4)), 'Tu tombes au même endroit quatre fois de suite.'),
      slap: add(`s${n}`, `Mesure ${n}, le slap`, `Les vraies notes, le vrai rythme et les gestes. S : le pouce frappe. P : l’index tire.${brief}`, slow, alone(`Mesure ${n}, le slap`, slow[0], repeat([line(b)], 4)), 'Quatre réussites de suite, puis la vitesse au-dessus.'),
    };
  }).filter((m) => m !== null);

  const group = steps(bpm, [55, 65, 75, 85]);
  const pair = (cle: string, a: number, b: number) => add(cle, `Mesures ${a + 1} et ${b + 1}`, 'Avec la batterie. Le passage d’une mesure à l’autre compte autant que les notes.', group, withDrums(`Mesures ${a + 1} et ${b + 1}`, group[0], repeat([line(bars[a]), line(bars[b])], 4)), 'Tu passes de l’une à l’autre sans ralentir.');
  const ensemble = [
    pair('e12', 0, 1), pair('e34', 2, 3),
    add('e14', 'Les quatre mesures', 'Le riff entier, deux fois, avec la batterie.', group, withDrums('Les quatre mesures', group[0], repeat(bars.map(line), 2)), 'Deux tours sans t’arrêter.'),
  ];

  const vitesse: number[] = [];
  // Le passage le plus serré : la plus longue suite de doubles croches.
  let run: Hit[] = [];
  let where = 0;
  bars.forEach((b, i) => b.forEach((_, k) => {
    let j = k;
    while (j + 1 < b.length && b[j + 1].at - b[j].at === 2) j++;
    if (j - k + 1 > run.length) [run, where] = [b.slice(k, Math.min(j + 1, k + 5)), i];
  }));
  if (run.length >= 3) {
    const from = run[0].at - (run[0].at % 8);
    const short = run.map((h, k) => ({ ...h, at: h.at - from, short: false, len: k === run.length - 1 ? 8 - ((h.at - from) % 8) : 2 })).filter((h) => h.at < 24);
    vitesse.push(add('v1', 'Le passage le plus rapide', `Il est dans la mesure ${where + 1}. Seul, en boucle, avec un silence pour relâcher l’épaule. Petit geste : c’est la précision qui donne la vitesse.`, steps(bpm, [50, 60, 70, 80, 90, 100]), alone('Le passage le plus rapide', Math.round(bpm / 2), repeat([line(short)], 8)), 'Toutes les notes ont la même force.'));
  }
  const climb = steps(bpm, [70, 77, 84, 92, 100]);
  vitesse.push(add('v2', 'Le riff jusqu’à la vraie vitesse', `Quatre tours avec la batterie. Quatre réussites de suite, puis la vitesse suivante, jusqu’à ${bpm} BPM : celle de la chanson.`, climb, withDrums('Le riff jusqu’à la vraie vitesse', climb[0], repeat(bars.map(line), 4)), `Tu tiens quatre tours à ${bpm} BPM.`));

  return { exercices: exercices.map((e) => ({ ...e, nom: capital(e.nom) })), mesures, ensemble, vitesse, startBar: riff.startBar, endBar: riff.endBar, times: riff.times, bpm, written };
}
