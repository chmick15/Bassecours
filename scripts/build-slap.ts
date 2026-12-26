/**
 * Fabrique public/soundfont/slapbass.sf2 à partir de la corde calculée de src/lib/slapString.ts (modèle de Rank et Kubin, 1997).
 * Trois sons : 36, le pouce frappe ; 37, l'index tire ; 120, le « toc » étouffé. Aucun enregistrement n'est utilisé.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { slapString, type SlapKind } from '../src/lib/slapString.ts';

const RATE = 22050;
const text = (t: string, n: number) => { const b = Buffer.alloc(n); b.write(t.slice(0, n - 1), 'ascii'); return b; };
const chunk = (id: string, data: Buffer) => { const h = Buffer.alloc(8); h.write(id, 'ascii'); h.writeUInt32LE(data.length, 4); return Buffer.concat([h, data, Buffer.alloc(data.length & 1)]); };
const list = (id: string, ...parts: Buffer[]) => chunk('LIST', Buffer.concat([Buffer.from(id, 'ascii'), ...parts]));
const u16 = (...v: number[]) => { const b = Buffer.alloc(v.length * 2); v.forEach((x, i) => b.writeUInt16LE(x & 0xffff, i * 2)); return b; };

const step = (from: number, to: number, by: number) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);
const SOUNDS: { program: number; name: string; kind: SlapKind; keys: number[]; quiet: number }[] = [
  { program: 36, name: 'Slap pouce', kind: 'slap', keys: step(28, 60, 4), quiet: 0 },
  { program: 37, name: 'Slap pop', kind: 'pop', keys: step(32, 68, 4), quiet: 30 },
  { program: 120, name: 'Slap toc', kind: 'toc', keys: [28, 36, 44], quiet: 40 },
];

const samples: { name: string; key: number; from: number; to: number }[] = [];
const pcm: Buffer[] = [];
let at = 0;
const phdr: Buffer[] = []; const pbag: Buffer[] = []; const pgen: Buffer[] = [];
const inst: Buffer[] = []; const ibag: Buffer[] = []; const igen: Buffer[] = [];
let zones = 0; let gens = 0;
SOUNDS.forEach((s, i) => {
  phdr.push(Buffer.concat([text(s.name, 20), u16(s.program, 0, i), Buffer.alloc(12)]));
  pbag.push(u16(i, 0));
  pgen.push(u16(41, i));
  inst.push(Buffer.concat([text(s.name, 20), u16(zones)]));
  s.keys.forEach((key, k) => {
    // Calculé à 44,1 kHz, puis réduit de moitié : la moyenne de deux points évite le repliement.
    const wave = slapString(key, s.kind, RATE * 2, 1.4);
    const n = wave.length >> 1;
    const data = Buffer.alloc((n + 46) * 2);
    for (let j = 0; j < n; j++) data.writeInt16LE(Math.round(((wave[2 * j] + wave[2 * j + 1]) / 2) * 32000), j * 2);
    pcm.push(data);
    const low = k ? Math.ceil((s.keys[k - 1] + key) / 2) : 0;
    const high = k < s.keys.length - 1 ? Math.ceil((key + s.keys[k + 1]) / 2) - 1 : 127;
    // 43 : touches ; 48 : atténuation ; 38 : relâchement court ; 58 : note d'origine ; 53 : échantillon.
    ibag.push(u16(gens, 0));
    igen.push(u16(43, low | (high << 8), 48, s.quiet, 38, -5200, 58, key, 53, samples.length));
    gens += 5; zones++;
    samples.push({ name: `${s.kind}${key}`, key, from: at, to: at + n });
    at += n + 46;
  });
});
phdr.push(Buffer.concat([text('EOP', 20), u16(0, 0, SOUNDS.length), Buffer.alloc(12)]));
pbag.push(u16(SOUNDS.length, 0)); pgen.push(u16(0, 0));
inst.push(Buffer.concat([text('EOI', 20), u16(zones)]));
ibag.push(u16(gens, 0)); igen.push(u16(0, 0));
const shdr = Buffer.concat([...samples.map((s) => {
  const b = Buffer.alloc(46);
  text(s.name, 20).copy(b);
  [s.from, s.to, s.from, s.to, RATE].forEach((v, i) => b.writeUInt32LE(v, 20 + i * 4));
  b.writeUInt8(s.key, 40); b.writeUInt16LE(1, 44);
  return b;
}), Buffer.concat([text('EOS', 20), Buffer.alloc(26)])]);
const body = Buffer.concat([
  Buffer.from('sfbk', 'ascii'),
  list('INFO', chunk('ifil', u16(2, 1)), chunk('isng', text('EMU8000', 8)), chunk('INAM', text('Bass Cours Slap', 16)), chunk('ICMT', text('Modele : Rank et Kubin, ICASSP 1997. Aucun enregistrement.', 60))),
  list('sdta', chunk('smpl', Buffer.concat(pcm))),
  list('pdta', chunk('phdr', Buffer.concat(phdr)), chunk('pbag', Buffer.concat(pbag)), chunk('pmod', Buffer.alloc(10)), chunk('pgen', Buffer.concat(pgen)), chunk('inst', Buffer.concat(inst)), chunk('ibag', Buffer.concat(ibag)), chunk('imod', Buffer.alloc(10)), chunk('igen', Buffer.concat(igen)), chunk('shdr', shdr)),
]);
const file = chunk('RIFF', body);
const out = fileURLToPath(new URL('../public/soundfont/slapbass.sf2', import.meta.url));
writeFileSync(out, file);
console.log(`Son slap écrit : ${out} (${Math.round(file.length / 1024)} Ko)`);
