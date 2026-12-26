import { slapString, type SlapKind } from './slapString';

let sharedToneCtx: AudioContext | null = null;

function getToneContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedToneCtx || sharedToneCtx.state === 'closed') {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    sharedToneCtx = new AudioCtx();
  }
  if (sharedToneCtx.state === 'suspended') {
    void sharedToneCtx.resume().catch(() => {});
  }
  return sharedToneCtx;
}

/** Une note qui en rejoint une autre sans être rejouée : elle glisse, ou elle change d'un coup (doigt qui tombe ou se décroche). */
export interface ToneMove { midi: number; /** Arrivée, en secondes depuis l'attaque. */ at: number; glisse: boolean }
/** Près du manche, le son est rond ; près du chevalet, il est clair et sec. */
/** `slap` : la corde frappée tape contre le manche ; `pop` : tirée, elle claque encore plus sec. */
export type Timbre = 'rond' | 'normal' | 'clair' | SlapKind;
const hzOf = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
const BRIGHT: Record<Timbre, number> = { rond: 0.45, normal: 1, clair: 2.4, slap: 1, pop: 1, toc: 1 };

/**
 * Plays a warm electric-bass-style reference pitch using gentle additive harmonics
 * so low notes like E1 (41.2 Hz) remain clearly audible even on small laptop speakers.
 */
function playBassReferenceHz(freqHz: number, durationSec = 1.4, volume = 0.28, waitSec = 0, moves: ToneMove[] = [], timbre: Timbre = 'normal'): void {
  const ctx = getToneContext();
  if (!ctx || !Number.isFinite(freqHz) || freqHz <= 0) return;

  if (moves.length > 0) durationSec = Math.max(durationSec, moves.at(-1)!.at + 0.2);
  if (timbre === 'slap' || timbre === 'pop') return playSlapNote(ctx, freqHz, durationSec, volume, waitSec, moves, timbre);
  const now = ctx.currentTime + waitSec;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(volume, now + 0.018);
  master.gain.exponentialRampToValueAtTime(volume * 0.45, now + 0.22);
  if (moves.length > 0) {
    // Une seule attaque pour plusieurs notes : le son doit tenir jusqu'à la dernière.
    let level = volume * 0.45;
    for (const m of moves) {
      const t = now + Math.max(0.24, m.at);
      level *= 0.9;
      master.gain.linearRampToValueAtTime(level, t);
      // Le doigt qui frappe la corde donne un petit élan, bien plus faible qu'une attaque.
      if (!m.glisse) { level = Math.min(volume * 0.55, level * 1.25); master.gain.linearRampToValueAtTime(level, t + 0.02); }
    }
    master.gain.linearRampToValueAtTime(level * 0.7, now + Math.max(durationSec - 0.12, moves.at(-1)!.at + 0.06));
  }
  master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(1800, freqHz * 8.5) * BRIGHT[timbre], now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(220, freqHz * 3.2) * BRIGHT[timbre], now + durationSec * 0.8);
  filter.Q.value = timbre === 'clair' ? 3 : 1.2;

  filter.connect(master);
  master.connect(ctx.destination);

  // Près du chevalet, la corde donne beaucoup d'aigus et peu de grave ; près du manche, c'est l'inverse.
  const levels = timbre === 'clair' ? [0.2, 0.21, 0.19, 0.16, 0.14, 0.12, 0.1, 0.08, 0.06] : timbre === 'rond' ? [0.75, 0.2, 0.05] : [0.55, 0.34, 0.18, 0.08];
  const partials = levels.map((gain, i) => ({ mult: i + 1, gain, type: (i < 2 && timbre !== 'rond' ? 'triangle' : 'sine') as OscillatorType }));

  for (const p of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = p.type;
    osc.frequency.setValueAtTime(freqHz * p.mult, now);
    let from = freqHz; let since = 0;
    for (const m of moves) {
      const hz = hzOf(m.midi);
      // Le glissé part un peu avant l'arrivée ; un doigt qui tombe change la note d'un coup.
      const start = m.glisse ? Math.max(since + 0.05, m.at - Math.min(0.32, (m.at - since) * 0.5)) : m.at - 0.006;
      osc.frequency.setValueAtTime(from * p.mult, now + start);
      osc.frequency.exponentialRampToValueAtTime(hz * p.mult, now + m.at);
      from = hz; since = m.at;
    }
    g.gain.setValueAtTime(p.gain, now);
    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    osc.stop(now + durationSec + 0.04);
  }
}

const slapNotes = new Map<string, AudioBuffer>();
/** La corde slappée calculée (slapString.ts), gardée en mémoire. */
function slapBuffer(ctx: AudioContext, midi: number, kind: SlapKind): AudioBuffer {
  const key = `${kind}${midi}`;
  let buffer = slapNotes.get(key);
  if (!buffer) {
    const wave = slapString(midi, kind, ctx.sampleRate);
    buffer = ctx.createBuffer(1, wave.length, ctx.sampleRate);
    buffer.getChannelData(0).set(wave);
    slapNotes.set(key, buffer);
  }
  return buffer;
}

function playSlapNote(ctx: AudioContext, freqHz: number, durationSec: number, volume: number, waitSec: number, moves: ToneMove[], kind: SlapKind): void {
  const midi = Math.round(69 + 12 * Math.log2(freqHz / 440));
  const source = ctx.createBufferSource();
  source.buffer = slapBuffer(ctx, midi, kind);
  const now = ctx.currentTime + waitSec;
  let since = 0; let rate = 1;
  for (const m of moves) {
    const next = 2 ** ((m.midi - midi) / 12);
    source.playbackRate.setValueAtTime(rate, now + (m.glisse ? Math.max(since + 0.05, m.at - Math.min(0.32, (m.at - since) * 0.5)) : m.at - 0.006));
    source.playbackRate.exponentialRampToValueAtTime(next, now + m.at);
    rate = next; since = m.at;
  }
  const out = ctx.createGain();
  // La corde a une attaque très forte et une suite plus douce : on remonte l'ensemble, sans saturer.
  const level = Math.min(1, volume * 1.5);
  out.gain.setValueAtTime(level, now);
  out.gain.setValueAtTime(level, now + Math.max(0.02, durationSec - 0.04));
  out.gain.linearRampToValueAtTime(0, now + durationSec);
  source.connect(out);
  out.connect(ctx.destination);
  source.start(now);
  source.stop(now + durationSec + 0.02);
}

/** Le toc du slap : la même corde, étouffée. */
export function playSlapToc(volume = 0.4, waitSec = 0): void {
  const ctx = getToneContext();
  if (ctx) playSlapNote(ctx, 41.2, 0.12, volume, waitSec, [], 'toc');
}

/** Une note étouffée : un choc court et sourd, sans hauteur reconnaissable. */
export function playToc(volume = 0.3, waitSec = 0): void {
  const ctx = getToneContext();
  if (!ctx) return;
  const now = ctx.currentTime + waitSec;
  const out = ctx.createGain();
  out.gain.setValueAtTime(volume, now);
  out.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  out.connect(ctx.destination);
  const body = ctx.createOscillator();
  body.type = 'triangle';
  body.frequency.setValueAtTime(170, now);
  body.frequency.exponentialRampToValueAtTime(70, now + 0.05);
  body.connect(out);
  body.start(now);
  body.stop(now + 0.1);
  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.03), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  noise.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 900;
  noise.connect(band);
  band.connect(out);
  noise.start(now);
}

export function playBassReferenceMidi(midi: number, durationSec = 1.15, volume = 0.26, waitSec = 0, moves: ToneMove[] = [], timbre: Timbre = 'normal'): void {
  playBassReferenceHz(hzOf(midi), durationSec, volume, waitSec, moves, timbre);
}
