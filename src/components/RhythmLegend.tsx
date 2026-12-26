import type { ReactNode } from 'react';
import { SIGNS, type Sign } from '../features/pedagogy/rhythmSigns';

/** Les dessins reprennent ceux de la partition : chiffre sur la corde, trait en dessous. */
const Digit = ({ x, text = '5' }: { x: number; text?: string }) => <text x={x} y={17} textAnchor="middle" fontSize={14} fontFamily="Arial, sans-serif" fill="currentColor">{text}</text>;
const Stem = ({ x }: { x: number }) => <rect x={x - 0.6} y={22} width={1.4} height={22} fill="currentColor" />;
const Beam = ({ from, to, y = 41 }: { from: number; to: number; y?: number }) => <rect x={from - 0.6} y={y} width={to - from + 1.4} height={3.4} fill="currentColor" />;
const Line = () => <line x1={2} x2={62} y1={12} y2={12} stroke="currentColor" opacity={0.3} />;

const DRAWINGS: Record<Sign, ReactNode> = {
  ronde: <Digit x={32} />,
  blanche: <><Digit x={32} /><rect x={29.5} y={22} width={5} height={22} fill="none" stroke="currentColor" strokeWidth={1.1} /></>,
  noire: <><Digit x={32} /><Stem x={32} /></>,
  croche: <><Digit x={20} /><Digit x={44} /><Stem x={20} /><Stem x={44} /><Beam from={20} to={44} /></>,
  double: <>{[11, 25, 39, 53].map((x) => <g key={x}><Digit x={x} /><Stem x={x} /></g>)}<Beam from={11} to={53} /><Beam from={11} to={53} y={35} /></>,
  point: <><Digit x={30} /><Stem x={30} /><circle cx={37} cy={41} r={1.9} fill="currentColor" /></>,
  triolet: <>{[14, 32, 50].map((x) => <g key={x}><Digit x={x} /><Stem x={x} /></g>)}<Beam from={14} to={50} y={38} /><text x={32} y={56} textAnchor="middle" fontSize={12} fontStyle="italic" fontWeight={700} fill="currentColor">3</text></>,
  pause: <><Line /><rect x={26} y={12} width={12} height={6} fill="currentColor" /></>,
  demiPause: <><Line /><rect x={26} y={6} width={12} height={6} fill="currentColor" /></>,
  soupir: <path d="M29 4 L36 14 Q30 19 35 27 M35 27 Q25 22 31 34" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />,
  demiSoupir: <><circle cx={28} cy={12} r={3} fill="currentColor" /><path d="M28 14 Q35 15 38 9 L31 33" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" /></>,
  tenue: <><Digit x={18} /><Digit x={46} text="(5)" /><path d="M20 21 Q32 29 44 21" fill="none" stroke="currentColor" strokeWidth={1.6} /><Stem x={18} /><Stem x={46} /></>,
  etouffee: <><Digit x={32} text="x" /><Stem x={32} /></>,
  liee: <><path d="M20 21 Q32 29 44 21" fill="none" stroke="currentColor" strokeWidth={1.6} /><Digit x={18} text="5" /><Digit x={46} text="7" /><Stem x={18} /><Stem x={46} /><Beam from={18} to={46} /></>,
  glisse: <><Digit x={16} text="5" /><Digit x={48} text="7" /><line x1={23} y1={17} x2={41} y2={7} stroke="currentColor" strokeWidth={1.4} /><Stem x={16} /><Stem x={48} /></>,
};

/** Les signes de rythme de la partition affichée. S'ouvre tout seul quand un signe est nouveau. */
export function RhythmLegend({ signs, fresh, open = fresh.length > 0 }: { signs: Sign[]; fresh: Sign[]; open?: boolean }) {
  if (signs.length === 0) return null;
  return (
    <details className="text-base text-muted open:basis-full" open={open}>
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Lire les signes</summary>
      <ul className="flex flex-wrap gap-2 pb-3">
        {signs.map((s) => (
          <li key={s} className={`flex items-center gap-2 rounded-xl bg-raised py-1.5 pl-1 pr-4 ${fresh.includes(s) ? 'ring-1 ring-accent-ink' : ''}`}>
            <svg viewBox="0 -2 64 62" className="h-14 w-14 shrink-0 text-white" aria-hidden="true">{DRAWINGS[s]}</svg>
            <span className="leading-snug">
              <span className="block font-semibold text-white">{SIGNS[s].nom}{fresh.includes(s) && <span className="ml-2 text-sm font-normal text-accent-ink">nouveau</span>}</span>
              <span className="block text-sm text-ink">{SIGNS[s].texte}</span>
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
