import { Volume2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { RhythmFigure } from '../features/pedagogy/courseModel';
import { playSounds, type TimedSound } from '../lib/playSounds';

type Note = RhythmFigure['notes'][number];
const NAMES: Record<number, string> = { 4: 'ronde', 2: 'blanche', 1: 'noire', 0.5: 'croche', 0.25: 'double croche' };
const RESTS: Record<number, string> = { 4: 'pause', 2: 'demi-pause', 1: 'soupir', 0.5: 'demi-soupir', 0.25: 'quart de soupir' };
const PARTS: [number, string][] = [[1 / 6, '⅙ de temps'], [1 / 4, '¼ de temps'], [1 / 3, '⅓ de temps'], [1 / 2, '½ temps'], [2 / 3, '⅔ de temps'], [3 / 4, '¾ de temps'], [1, '1 temps'], [4 / 3, '1 temps ⅓'], [1.5, '1 temps ½'], [2, '2 temps'], [3, '3 temps'], [4, '4 temps']];
/** Durée réelle, en noires. */
const real = (n: Note) => n.valeur * (n.point ? 1.5 : 1) * (n.triolet ? 2 / 3 : 1);
const near = (a: number, b: number) => Math.abs(a - b) < 0.01;

function Rest({ x, v }: { x: number; v: number }) {
  if (v === 4) return <><line x1={x - 13} x2={x + 13} y1={34} y2={34} stroke="currentColor" strokeOpacity={0.5} /><rect x={x - 7} y={34} width={14} height={6} fill="currentColor" /></>;
  if (v === 2) return <><line x1={x - 13} x2={x + 13} y1={42} y2={42} stroke="currentColor" strokeOpacity={0.5} /><rect x={x - 7} y={36} width={14} height={6} fill="currentColor" /></>;
  if (v === 1) return <path d={`M${x - 3} 24 l7 10 q-6 5 -1 13 q-10 -5 -4 7`} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />;
  return <><circle cx={x - 4} cy={32} r={3} fill="currentColor" /><path d={`M${x - 4} 34 q7 1 10 -5 l-7 ${v === 0.25 ? 30 : 24}`} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />{v === 0.25 && <><circle cx={x - 6} cy={41} r={3} fill="currentColor" /><path d={`M${x - 6} 43 q6 1 9 -5`} fill="none" stroke="currentColor" strokeWidth={1.8} /></>}</>;
}

/** Les notes telles qu'on les écrit : tête, trait, et une ou deux barres quand elles sont rapides. */
function Drawing({ figure }: { figure: RhythmFigure }) {
  let x = 20; let t = 0;
  const total = figure.notes.reduce((s, n) => s + real(n), 0);
  const beat = total / figure.temps;
  const placed = figure.notes.map((n) => {
    const p = { n, x, beat: Math.floor(t / beat + 0.001) };
    x += 24 + Math.min(real(n), 2) * 16; t += real(n);
    return p;
  });
  const width = x + 4;
  const fast = (i: number) => { const p = placed[i]; return Boolean(p && !p.n.silence && p.n.valeur <= 0.5); };
  /** Deux notes rapides voisines, dans le même temps, partagent leurs barres. */
  const joined = (i: number) => fast(i) && fast(i + 1) && placed[i].beat === placed[i + 1].beat;
  const stem = (px: number) => px + 6;
  const triplet = figure.notes.every((n) => n.triolet);
  return (
    <svg viewBox={`0 0 ${width} 76`} style={{ width: width * 1.1 }} className="h-auto max-w-full text-white" aria-hidden="true">
      {placed.map(({ n, x: px }, i) => n.silence ? <g key={i}><Rest x={px} v={n.valeur} />{n.point && <circle cx={px + 12} cy={38} r={2.4} fill="currentColor" />}</g> : (
        <g key={i} opacity={n.tenue ? 0.55 : 1}>
          <ellipse cx={px} cy={62} rx={6.6} ry={4.8} transform={`rotate(-18 ${px} 62)`} fill={n.valeur >= 2 ? 'none' : 'currentColor'} stroke="currentColor" strokeWidth={n.valeur >= 2 ? 2 : 0.5} />
          {n.valeur < 4 && <line x1={stem(px)} x2={stem(px)} y1={60} y2={20} stroke="currentColor" strokeWidth={1.8} />}
          {n.point && <circle cx={px + 13} cy={61} r={2.4} fill="currentColor" />}
          {n.tenue && <path d={`M${px - 16} 70 Q${px - 8} 77 ${px} 70`} fill="none" stroke="currentColor" strokeWidth={1.6} />}
          {joined(i) && <rect x={stem(px) - 0.9} y={20} width={placed[i + 1].x - px + 1.8} height={4.6} fill="currentColor" />}
          {joined(i) && n.valeur === 0.25 && placed[i + 1].n.valeur === 0.25 && <rect x={stem(px) - 0.9} y={27.5} width={placed[i + 1].x - px + 1.8} height={4.6} fill="currentColor" />}
          {/* Une double croche isolée dans son groupe garde un petit bout de deuxième barre. */}
          {n.valeur === 0.25 && (joined(i) || joined(i - 1)) && !(joined(i) && placed[i + 1].n.valeur === 0.25) && !(joined(i - 1) && placed[i - 1].n.valeur === 0.25) && <rect x={joined(i - 1) ? stem(px) - 10 : stem(px)} y={27.5} width={10} height={4.6} fill="currentColor" />}
          {fast(i) && !joined(i) && !joined(i - 1) && <><path d={`M${stem(px)} 20 q1 8 8 11 q3 5 -1 10`} fill="none" stroke="currentColor" strokeWidth={2.2} />{n.valeur === 0.25 && <path d={`M${stem(px)} 28 q1 8 8 11 q3 5 -1 10`} fill="none" stroke="currentColor" strokeWidth={2.2} />}</>}
        </g>
      ))}
      {triplet && <><path d={`M${placed[0].x} 14 V9 H${width / 2 - 9} M${width / 2 + 5} 9 H${placed.at(-1)!.x + 6} V14`} fill="none" stroke="currentColor" strokeWidth={1.3} /><text x={width / 2 - 2} y={14} fontSize={14} fontWeight={700} fontStyle="italic" textAnchor="middle" fill="currentColor">{figure.notes.length === 6 ? 6 : 3}</text></>}
    </svg>
  );
}

/** À quoi ça correspond : les notes écrites, leur nom et le nombre de temps qu'elles remplissent, avant tout découpage. */
export function RhythmFigures({ figures, quarter, title = 'À quoi ça ressemble', intro }: { figures: RhythmFigure[]; quarter: number; title?: string; intro?: string }) {
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  const listen = (f: RhythmFigure) => {
    stop.current();
    const total = f.notes.reduce((s, n) => s + real(n), 0);
    const sounds: TimedSound[] = Array.from({ length: f.temps + 1 }, (_, i) => ({ midis: [], at: ((i * total) / f.temps) * quarter, seconds: 0.05, clic: true }));
    let at = 0;
    for (const n of f.notes) { if (!n.silence && !n.tenue) sounds.push({ midis: [40], at: at * quarter, seconds: Math.max(0.16, real(n) * quarter * 0.92) }); at += real(n); }
    stop.current = playSounds(sounds);
  };
  // La longueur d'un temps, si tous les groupes ont le même : sinon (7/8), une seule durée par note serait fausse.
  const beats = figures.map((f) => f.notes.reduce((s, n) => s + real(n), 0) / f.temps);
  const beat = beats.every((b) => near(b, beats[0])) ? beats[0] : null;
  const kinds = new Map<string, string>();
  if (beat) for (const n of figures.flatMap((f) => f.notes)) {
    const part = PARTS.find(([v]) => near(v, real(n) / beat))?.[1];
    const name = (n.silence ? RESTS : NAMES)[n.valeur] + (n.point ? (n.silence && !/pause$/.test(RESTS[n.valeur]) ? ' pointé' : ' pointée') : '');
    if (part) kinds.set(name, part);
  }
  return (
    <section className="rounded-xl bg-raised p-4 sm:p-5" aria-label={title}>
      <h2 className="text-section font-bold text-white">{title}</h2>
      <p className="mt-1 text-base leading-relaxed text-ink">{intro ?? (figures.length > 1 ? 'Ce rythme est fait de ces groupes de notes. Touche un groupe pour l’entendre.' : 'Ce rythme est fait d’un seul groupe de notes, qui se répète. Touche-le pour l’entendre.')}</p>
      <ul className={`mt-3 flex flex-wrap gap-3 ${figures.length > 3 ? 'sm:grid sm:grid-cols-2' : ''}`}>
        {figures.map((f) => (
          <li key={f.texte + f.temps} className="max-w-full">
            <button type="button" onClick={() => listen(f)} aria-label={`Écouter : ${f.texte}, ${f.temps} temps`} className={`flex h-full max-w-full ${figures.length > 3 ? 'sm:w-full' : ''} flex-col items-start gap-1 rounded-xl bg-bg px-4 py-3 text-left hover:ring-1 hover:ring-accent-ink`}>
              <Drawing figure={f} />
              <span className="text-base leading-snug text-white">{f.texte}</span>
              <span className="flex items-center gap-2 text-base font-bold text-white">= {f.temps} temps <Volume2 className="h-4 w-4 text-accent-ink" /></span>
            </button>
          </li>
        ))}
      </ul>
      {kinds.size > 1 && <p className="mt-3 text-base leading-relaxed text-ink">{[...kinds].map(([name, part], i) => <span key={name}>{i > 0 && ' · '}<strong className="text-white">{name}</strong> : {part}</span>)}</p>}
    </section>
  );
}
