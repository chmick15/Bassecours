import { Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ScoreStrip } from './ScoreStrip';
import { fingerColor } from '../lib/fingers';
import { playSounds } from '../lib/playSounds';

const OPEN: Record<number, number> = { 1: 43, 2: 38, 3: 33, 4: 28 };
const STRING: Record<number, string> = { 1: 'Sol', 2: 'Ré', 3: 'La', 4: 'Mi' };
const NAMES: Record<number, string> = { 0: 'Do', 2: 'Ré', 4: 'Mi', 5: 'Fa', 7: 'Sol', 9: 'La', 11: 'Si' };

/** D'une note à la suivante : une ou deux cases. Le manche, puis la même chose écrite. */
export function StepGuide({ strings }: { strings: { corde: number; cases: number[] }[] }) {
  const pairs = strings.flatMap((s) => s.cases.slice(1).map((to, i) => ({ corde: s.corde, from: s.cases[i], to })));
  const [at, setAt] = useState(0);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  const { corde, from, to } = pairs[at];
  const cases = strings.find((s) => s.corde === corde)!.cases;
  const midi = (f: number) => OPEN[corde] + f;
  const name = (f: number) => NAMES[midi(f) % 12];
  const listen = (i: number) => {
    const p = pairs[i];
    stop.current();
    stop.current = playSounds([p.from, p.to].map((f, k) => ({ midis: [OPEN[p.corde] + f], at: k * 0.9, seconds: 0.85 })));
  };
  const show = (i: number) => { setAt(i); listen(i); };
  const one = to - from === 1;
  // La corde à vide est à gauche du manche, puis les trois premières cases.
  const x = (f: number) => (f === 0 ? 24 : 48 + (f - 0.5) * 78);
  const mid = (x(from) + x(to)) / 2;
  const note = (f: number) => ({ valeur: 2, midi: midi(f), corde, case: f });

  return (
    <section className="rounded-xl bg-raised p-4 sm:p-5" aria-label="D’une note à la suivante">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-section font-bold text-white">Une case ou deux ?</h2>
        <button type="button" className="btn btn-quiet" onClick={() => listen(at)}><Volume2 className="h-5 w-5" /> Écouter</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="D’une note à la suivante">
        {pairs.map((p, i) => <button key={i} type="button" aria-pressed={i === at} onClick={() => show(i)} className={`min-h-11 min-w-11 rounded-lg px-3 text-base font-semibold ${i === at ? 'bg-accent text-white' : 'bg-bg text-ink hover:text-white'}`}>{NAMES[(OPEN[p.corde] + p.from) % 12]} → {NAMES[(OPEN[p.corde] + p.to) % 12]}</button>)}
      </div>
      <div className="mt-2 grid items-start gap-x-6 gap-y-3 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-sm text-muted">Sur le manche, corde de {STRING[corde]}</p>
          <svg viewBox="0 0 290 118" className="block w-full max-w-[340px] text-white" role="img" aria-label={`Corde de ${STRING[corde]} : ${name(from)}, ${from ? `case ${from}` : 'à vide'}, puis ${name(to)}, case ${to}`}>
            {[0, 1, 2, 3].map((i) => <line key={i} x1={48 + i * 78} x2={48 + i * 78} y1={48} y2={92} stroke="currentColor" strokeOpacity={i === 0 ? 0.9 : 0.35} strokeWidth={i === 0 ? 4 : 1.5} />)}
            <line x1={4} x2={286} y1={70} y2={70} stroke="currentColor" strokeOpacity={0.55} strokeWidth={0.8 + corde * 0.7} />
            {[1, 2, 3].map((f) => <text key={f} x={x(f)} y={112} fontSize={13} textAnchor="middle" fill="currentColor" opacity={0.7}>case {f}</text>)}
            <path d={`M${x(from)} 48 Q${mid} 22 ${x(to)} 48`} fill="none" className="stroke-accent-ink" strokeWidth={2.5} strokeLinecap="round" />
            <text x={mid} y={22} fontSize={15} fontWeight={700} textAnchor="middle" className="fill-accent-ink">{one ? '1 case' : '2 cases'}</text>
            {cases.map((f) => {
              const on = f === from || f === to;
              return (
                <g key={f} opacity={on ? 1 : 0.55}>
                  <circle cx={x(f)} cy={70} r={17} className={on ? 'fill-accent' : 'fill-bg'} stroke={fingerColor(f)} strokeWidth={on ? 4 : 2} />
                  <text x={x(f)} y={75} fontSize={14} fontWeight={700} textAnchor="middle" fill="currentColor">{name(f)}</text>
                </g>
              );
            })}
          </svg>
        </div>
        <div>
          <p className="mb-1 text-sm text-muted">Sur la partition</p>
          <ScoreStrip notes={[note(from), note(to)]} beside={cases.map(note)} beats={[2, 2]} at={[0.25, 0.7]} active={[]} tab />
        </div>
      </div>
      <div className="mt-3 rounded-xl bg-bg px-4 py-3" role="status">
        <p className="mt-1 text-lead leading-relaxed text-white">De <strong>{name(from)}</strong> à <strong>{name(to)}</strong> : {one ? <><strong>une case</strong>, un demi-ton. Les deux sons sont tout proches.</> : <><strong>deux cases</strong>, un ton. Le pas est plus grand.</>}</p>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">Sur la portée, la note monte d’une marche à chaque nouveau nom, que le pas soit d’une ou de deux cases.</p>
    </section>
  );
}
