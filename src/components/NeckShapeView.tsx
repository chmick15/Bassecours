import { Volume2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { playBassReferenceMidi } from '../lib/bassTonePlayer';
import type { NeckShape } from '../features/pedagogy/courseModel';

const OPEN = { 1: 43, 2: 38, 3: 33, 4: 28 } as Record<number, number>;
const NAMES = { 1: 'Sol', 2: 'Ré', 3: 'La', 4: 'Mi' } as Record<number, string>;

/** Une forme dessinée sur le manche, vue comme dans la tablature : le Mi grave est en bas. */
export function NeckShapeView({ shape }: { shape: NeckShape }) {
  const timers = useRef<number[]>([]);
  const stop = () => timers.current.forEach((t) => window.clearTimeout(t));
  useEffect(() => stop, []);
  const listen = () => {
    stop();
    timers.current = shape.notes.map((n, i) => window.setTimeout(() => playBassReferenceMidi(OPEN[n.corde] + n.case, 0.6, 0.45), i * 420));
  };
  const frets = shape.notes.map((n) => n.case);
  const low = Math.max(0, Math.min(...frets) - 1);
  const count = Math.max(4, Math.max(...frets) - low + 1);
  const x = (fret: number) => 46 + (fret - low + 0.5) * 52;
  const y = (corde: number) => 26 + (corde - 1) * 30;
  const width = 46 + count * 52 + 6;
  const text = shape.notes.map((n) => `${n.degre} : corde de ${NAMES[n.corde]}, ${n.case === 0 ? 'à vide' : `case ${n.case}`}`).join(' ; ');
  return (
    <figure className="rounded-xl bg-bg p-4">
      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-base font-semibold text-white">{shape.titre}</span>
        <button type="button" className="btn btn-quiet" onClick={listen}><Volume2 className="h-5 w-5" /> Écouter</button>
      </figcaption>
      <svg viewBox={`0 0 ${width} 148`} className="mt-1 w-full text-white" style={{ maxWidth: width * 1.25 }} role="img" aria-label={text}>
        {[1, 2, 3, 4].map((c) => (
          <g key={c}>
            <text x={4} y={y(c) + 5} fontSize={13} fill="currentColor" opacity={0.75}>{NAMES[c]}</text>
            <line x1={46} x2={width - 6} y1={y(c)} y2={y(c)} stroke="currentColor" strokeOpacity={0.4} strokeWidth={0.8 + c * 0.4} />
          </g>
        ))}
        {Array.from({ length: count }, (_, i) => (
          <g key={i}>
            <line x1={46 + i * 52} x2={46 + i * 52} y1={y(1)} y2={y(4)} stroke="currentColor" strokeOpacity={0.3} />
            <text x={x(low + i)} y={143} fontSize={12} textAnchor="middle" fill="currentColor" opacity={0.7}>{low + i === 0 ? 'à vide' : `case ${low + i}`}</text>
          </g>
        ))}
        {shape.notes.map((n) => (
          <g key={`${n.corde}-${n.case}`}>
            <circle cx={x(n.case)} cy={y(n.corde)} r={13} className={n.degre === '1' || n.degre === '8' ? 'fill-accent' : 'fill-raised'} stroke="currentColor" strokeOpacity={0.6} />
            <text x={x(n.case)} y={y(n.corde) + 4.5} fontSize={13} fontWeight={700} textAnchor="middle" fill="currentColor">{n.degre}</text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
