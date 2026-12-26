import type { LibrarySong } from './libraryStore';
import { pickBassTrack, type SongsterrExportFile } from './songsterrJson';

/**
 * Lit la vraie ligne de basse d'une chanson importée, pour trouver son riff et en donner le rythme seul.
 * Où l'élève en est avec une chanson se calcule dans features/pedagogy/songFit.ts.
 */
interface CoachNote {
  on: number; // position dans la mesure, en noires
  dur: number;
  midi: number;
  dead: boolean;
  tied: boolean;
}

interface CoachBar {
  sig: [number, number];
  bpm: number;
  valid: boolean;
  notes: CoachNote[];
  rhythmTex: string[]; // le rythme sur une corde à vide, un jeton par temps
}

interface CoachSong {
  tuning: number[];
  bars: CoachBar[];
}

const STANDARD = [43, 38, 33, 28];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const near = (a: number, b: number) => Math.abs(a - b) < 0.02;
export const pitchName = (midi: number) => `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;

function readBass(file: SongsterrExportFile): CoachSong | null {
  const track = pickBassTrack(file.tracks ?? []);
  const measures = track?.measures ?? [];
  if (!track || measures.length < 4) return null;
  const source = track.tuning?.length ? track.tuning : STANDARD;
  const keepFrets = source.length <= 5;
  const tuning = keepFrets ? source : STANDARD;
  const lowString = tuning.length;

  const tempos = new Map<number, number>();
  for (const t of file.tracks) for (const c of t.automations?.tempo ?? []) {
    if (typeof c.measure === 'number' && c.bpm && c.bpm > 15 && !tempos.has(c.measure)) tempos.set(c.measure, c.bpm);
  }

  let sig: [number, number] = file.song?.timeSignature ?? [4, 4];
  let bpm = file.song?.tempoBpm || 100;
  const bars = measures.map((m, index): CoachBar => {
    if (m.signature?.[0] && m.signature[1]) sig = m.signature;
    bpm = tempos.get(index) ?? bpm;
    const length = (sig[0] * 4) / sig[1];
    const notes: CoachNote[] = [];
    const rhythmTex: string[] = [];
    let on = 0;
    let valid = true;
    for (const b of m.voices?.[0]?.beats ?? []) {
      if (b.grace || b.graceNote) continue;
      const dur = b.duration?.[1] ? (b.duration[0] / b.duration[1]) * 4 : 0;
      const dots = b.dots ?? 0;
      const tuplet = b.tuplet && b.tuplet > 1 ? b.tuplet : 0;
      // La durée du fichier inclut déjà points et n-olets : on retrouve la figure écrite.
      const plain = (dur / (dots === 2 ? 1.75 : dots === 1 ? 1.5 : 1)) * (tuplet === 3 || tuplet === 6 ? 1.5 : 1);
      const denom = Math.round(4 / plain);
      if (!dur || ![1, 2, 4, 8, 16, 32].includes(denom) || (tuplet && tuplet !== 3 && tuplet !== 6)) valid = false;
      const props = [dots === 2 ? 'dd' : dots === 1 ? 'd' : '', tuplet ? `tu ${tuplet}` : ''].filter(Boolean).join(' ');
      const suffix = `.${denom}${props ? ` {${props}}` : ''}`.replace(' {', '{');
      const played = (b.notes ?? []).filter((n) => !n.rest && typeof n.fret === 'number' && typeof n.string === 'number');
      if (b.rest || played.length === 0) {
        rhythmTex.push(`r${suffix}`);
      } else {
        for (const n of played) {
          const midi = (source[n.string!] ?? NaN) + n.fret!;
          if (!Number.isFinite(midi)) valid = false;
          notes.push({ on, dur, midi, dead: Boolean(n.dead), tied: Boolean(n.tie) });
        }
        const first = played[0];
        rhythmTex.push(`${first.tie ? '-' : first.dead ? 'x' : '0'}.${lowString}${suffix}`);
      }
      on += dur;
    }
    if (!near(on, length)) valid = false;
    return { sig, bpm, valid, notes, rhythmTex };
  });
  return { tuning, bars };
}

const cache = new Map<string, CoachSong | null>();
function getCoachSong(song: LibrarySong): CoachSong | null {
  const raw = song.songsterrJsonPayload;
  if (!raw) return null;
  const key = `${song.id}:${raw.length}:${song.contentHash ?? ''}`;
  if (!cache.has(key)) {
    let value: CoachSong | null = null;
    try {
      value = readBass(JSON.parse(raw) as SongsterrExportFile);
    } catch {
      // Fichier illisible : le morceau reste jouable, il n'est simplement pas analysé.
    }
    cache.set(key, value);
  }
  return cache.get(key) ?? null;
}

const attacks = (b: CoachBar) => b.notes.filter((n) => !n.tied);
const pitched = (b: CoachBar) => attacks(b).filter((n) => !n.dead);
/** Notes par seconde confortables, d'après les exercices de la même période du parcours. */
export const comfort = (week: number) => (week <= 2 ? 1.4 : week <= 9 ? 2.6 : week <= 13 ? 3 : week <= 18 ? 4 : 4.6);

/** Rythme du morceau entier sur la corde la plus grave, comme exercice ; null si une mesure n'est pas lisible. */
export function wholeRhythmTex(song: LibrarySong): string | null {
  const data = getCoachSong(song);
  if (!data || !data.bars.every((b) => b.valid) || !data.bars.some((b) => pitched(b).length > 0)) return null;
  let prev = '';
  const body = data.bars.map((b, i) => {
    const [n, d] = b.sig;
    const ts = `${n} ${d}` === prev ? '' : `\\ts (${n} ${d}) `;
    prev = `${n} ${d}`;
    // Une liaison n'a rien à prolonger sur la toute première note.
    return ts + (i > 0 ? b.rhythmTex : b.rhythmTex.map((t, k) => (k === 0 ? t.replace(/^-/, '0') : t))).join(' ');
  }).join(' | ');
  return [`\\title "${`Le rythme de ${song.title}`.replace(/["\\]/g, "'")}"`, `\\tempo ${Math.max(40, Math.round(data.bars[0].bpm / 2))}`, '\\instrument 33', `\\tuning ${data.tuning.map(pitchName).join(' ')}`, '.', body].join('\n');
}

/**
 * Le riff : les 4 mesures qui reviennent le plus souvent, à leur première apparition.
 * Deux passages se ressemblent si les trois quarts de leurs notes tombent au même endroit : une transcription note
 * à note change toujours un détail (une note tenue, une note fantôme) d'une fois à l'autre.
 */
export function mainRiff(song: LibrarySong): { startBar: number; endBar: number; times: number } | null {
  const data = getCoachSong(song);
  if (!data || data.bars.length < 4) return null;
  const bars = data.bars.map((b) => new Set(pitched(b).map((n) => `${Math.round(n.on * 4)}:${n.midi}`)));
  const alike = (i: number, j: number) => {
    let common = 0;
    let all = 0;
    for (let k = 0; k < 4; k++) {
      const [a, b] = [bars[i + k], bars[j + k]];
      const both = [...a].filter((x) => b.has(x)).length;
      common += both;
      all += a.size + b.size - both;
    }
    return all > 0 && common / all >= 0.75;
  };
  let best: { at: number; times: number; distinct: number } | null = null;
  for (let i = 0; i + 4 <= bars.length; i++) {
    const four = bars.slice(i, i + 4);
    if (four[0].size === 0 || four.filter((b) => b.size > 0).length < 3) continue;
    let times = 1;
    for (let j = i + 4; j + 4 <= bars.length; j++) if (alike(i, j)) { times++; j += 3; }
    const distinct = new Set(four.map((b) => [...b].join(' '))).size;
    if (!best || times > best.times || (times === best.times && distinct > best.distinct)) best = { at: i, times, distinct };
  }
  return best ? { startBar: best.at + 1, endBar: best.at + 4, times: best.times } : null;
}
