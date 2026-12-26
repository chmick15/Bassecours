import type { ReactNode } from 'react';

interface RhythmGlyphProps {
  kind: 'note' | 'rest';
  denom: 1 | 2 | 4 | 8 | 16;
  dotted?: boolean;
  triplet?: boolean;
  muted?: boolean;
  className?: string;
}

const REST: Record<number, ReactNode> = {
  1: <><line x1={8} x2={32} y1={14} y2={14} stroke="currentColor" strokeOpacity={0.5} /><rect x={13} y={14} width={14} height={6} fill="currentColor" /></>,
  2: <><line x1={8} x2={32} y1={22} y2={22} stroke="currentColor" strokeOpacity={0.5} /><rect x={13} y={16} width={14} height={6} fill="currentColor" /></>,
  4: <path d="M17 5 L24 15 Q18 20 23 28 M23 28 Q13 23 19 35" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />,
  8: <><circle cx={16} cy={13} r={3} fill="currentColor" /><path d="M16 15 Q23 16 26 10 L19 34" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" /></>,
  16: <><circle cx={16} cy={11} r={3} fill="currentColor" /><path d="M16 13 Q23 14 26 8 L18 36" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" /><circle cx={13.5} cy={20} r={3} fill="currentColor" /><path d="M13.5 22 Q20 23 23 17" fill="none" stroke="currentColor" strokeWidth={1.8} /></>,
};

/** Figure de rythme dessinée : les caractères musicaux ne s'affichent pas sur tous les ordinateurs. */
export function RhythmGlyph({ kind, denom, dotted, triplet, muted, className = 'h-10 w-10' }: RhythmGlyphProps) {
  const hollow = denom <= 2;
  return (
    <svg viewBox="0 0 40 42" className={className} aria-hidden="true">
      {kind === 'rest' ? REST[denom] : (
        <>
          {muted
            ? <path d="M11 29 L21 37 M21 29 L11 37" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" />
            : <ellipse cx={16} cy={33} rx={6.4} ry={4.5} transform="rotate(-18 16 33)" fill={hollow ? 'none' : 'currentColor'} stroke="currentColor" strokeWidth={hollow ? 2 : 0.5} />}
          {denom > 1 && <line x1={22} x2={22} y1={31.5} y2={6} stroke="currentColor" strokeWidth={1.7} />}
          {denom >= 8 && <path d="M22 6 Q23 13 29 16 Q32 20 28 25" fill="none" stroke="currentColor" strokeWidth={2} />}
          {denom === 16 && <path d="M22 13 Q23 20 29 23 Q31 26 28 30" fill="none" stroke="currentColor" strokeWidth={2} />}
        </>
      )}
      {dotted && <circle cx={32} cy={kind === 'rest' ? 20 : 34} r={2.2} fill="currentColor" />}
      {triplet && <text x={34} y={12} fontSize={13} fontWeight={700} fontStyle="italic" textAnchor="middle" fill="currentColor">3</text>}
    </svg>
  );
}
