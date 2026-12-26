import { Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Nuance } from '../features/pedagogy/courseModel';
import { playSounds } from '../lib/playSounds';
import { ScoreStrip } from './ScoreStrip';

/** Du plus doux au plus fort. `force` : volume du son joué, `haut` : hauteur du dessin. */
export const NUANCES: { code: Nuance; nom: string; force: number; haut: number; geste: string }[] = [
  { code: 'p', nom: 'doux', force: 0.25, haut: 25, geste: 'Effleure la corde du bout du doigt.' },
  { code: 'mp', nom: 'assez doux', force: 0.5, haut: 50, geste: 'Pousse un tout petit peu plus.' },
  { code: 'mf', nom: 'assez fort', force: 0.8, haut: 75, geste: 'C’est ta force habituelle.' },
  { code: 'f', nom: 'fort', force: 1.25, haut: 100, geste: 'Pousse franchement, sans tirer la corde : elle ne doit pas claquer.' },
];
export const forceOf = (n?: Nuance): number => NUANCES.find((x) => x.code === n)?.force ?? 1;
export const nameOf = (n: Nuance): string => NUANCES.find((x) => x.code === n)!.nom;

/** Quatre marches : plus la barre est haute, plus tu joues fort. */
export function NuanceSteps({ active, onPick }: { active: number[]; onPick?: (i: number) => void }) {
  return (
    <ol className="grid max-w-[340px] grid-cols-4 gap-2" aria-label="Du plus doux au plus fort">
      {NUANCES.map((n, i) => {
        const on = active.includes(i);
        const inside = (
          <>
            <span className="flex h-20 w-full items-end rounded-md bg-bg"><span className={`block w-full rounded-md ${on ? 'bg-accent' : 'bg-accent/35'}`} style={{ height: `${n.haut}%` }} /></span>
            <span className="mt-1 block font-serif text-section font-bold italic leading-tight text-white">{n.code}</span>
            <span className="block text-sm leading-tight text-muted">{n.nom}</span>
          </>
        );
        const look = `block w-full rounded-lg border-2 p-1.5 text-center ${on ? 'border-white' : 'border-transparent'}`;
        return <li key={n.code}>{onPick ? <button type="button" className={look} aria-pressed={on} aria-label={`${n.code} : ${n.nom}`} onClick={() => onPick(i)}>{inside}</button> : <span className={look}>{inside}</span>}</li>;
      })}
    </ol>
  );
}

/** La même note, quatre forces : on touche, on entend, et on voit comment cela s'écrit. */
export function NuanceGuide() {
  const [at, setAt] = useState(0);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  const beats = (i: number, from: number) => [0, 1, 2, 3].map((k) => ({ midis: [33], at: from + k * 0.6, seconds: 0.55, force: NUANCES[i].force }));
  const show = (i: number) => { stop.current(); setAt(i); stop.current = playSounds(beats(i, 0)); };
  const all = () => { stop.current(); stop.current = playSounds(NUANCES.flatMap((_, i) => beats(i, i * 2.4)), (k) => setAt(Math.floor(k / 4))); };
  const n = NUANCES[at];
  return (
    <section className="rounded-xl bg-raised p-4 sm:p-5" aria-label="Les nuances">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-section font-bold text-white">Quatre forces, une seule note</h2>
        <button type="button" className="btn btn-quiet" onClick={all}><Volume2 className="h-5 w-5" /> Écouter le crescendo</button>
      </div>
      <div className="mt-2 grid items-center gap-x-6 gap-y-3 sm:grid-cols-2">
        <NuanceSteps active={[at]} onPick={show} />
        <div>
          <ScoreStrip notes={[0, 1, 2, 3].map(() => ({ valeur: 1, midi: 33, corde: 4, case: 5, nuance: n.code }))} beats={[1, 1, 1, 1]} at={[0.125, 0.375, 0.625, 0.875]} active={[]} tab width={300} />
          <p role="status" className="mt-2 rounded-xl bg-bg px-4 py-3 text-lead leading-relaxed text-ink"><strong className="text-white">{n.code} : {n.nom}.</strong> {n.geste}</p>
        </div>
      </div>
    </section>
  );
}
