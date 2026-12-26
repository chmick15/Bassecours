import { Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { playSounds } from '../lib/playSounds';
import { ScoreStrip } from './ScoreStrip';

/** Les accords d'une grille : nom, degré, et où jouer la fondamentale en bas du manche. */
const CHORDS: Record<string, { nom: string; degre: string; midi: number; corde: number; case: number; ou: string }> = {
  E: { nom: 'Mi', degre: 'I', midi: 28, corde: 4, case: 0, ou: 'corde de Mi à vide' },
  A: { nom: 'La', degre: 'IV', midi: 33, corde: 3, case: 0, ou: 'corde de La à vide' },
  D: { nom: 'Ré', degre: 'IV', midi: 38, corde: 3, case: 5, ou: 'case 5, corde de La' },
  B: { nom: 'Si', degre: 'V', midi: 35, corde: 3, case: 2, ou: 'majeur case 2, corde de La' },
  C: { nom: 'Do', degre: '', midi: 36, corde: 3, case: 3, ou: 'case 3, corde de La' },
  G: { nom: 'Sol', degre: '', midi: 31, corde: 4, case: 3, ou: 'case 3, corde de Mi' },
  Em: { nom: 'Mim', degre: '', midi: 28, corde: 4, case: 0, ou: 'corde de Mi à vide' },
  Am: { nom: 'Lam', degre: '', midi: 33, corde: 3, case: 0, ou: 'corde de La à vide' },
};
export const gridMidi = (chord: string): number => CHORDS[chord].midi;
/** Une teinte par accord, dans l'ordre où ils arrivent : le 1, le 4, puis le 5. */
const TONES = ['bg-bg text-ink', 'bg-accent/45 text-white', 'bg-accent text-white', 'bg-accent/25 text-white', 'bg-accent/70 text-white'];

/** Une case par mesure, quatre par ligne. */
export function GridCells({ grille, active, numeros, onPick }: { grille: string[]; active: number[]; numeros?: string[]; onPick?: (bar: number) => void }) {
  const order = [...new Set(grille)];
  return (
    <ol className="grid max-w-[360px] grid-cols-4 gap-1.5" aria-label="La grille, mesure par mesure">
      {grille.map((c, i) => {
        const on = active.includes(i);
        const look = `flex h-12 w-full items-center justify-center rounded-lg border-2 text-base font-bold ${TONES[order.indexOf(c)]} ${on ? 'border-white' : 'border-transparent'} ${on || onPick ? '' : 'opacity-60'}`;
        const inside = <><span className="mr-1.5 text-xs font-normal opacity-80">{numeros?.[i] ?? i + 1}</span>{CHORDS[c].nom}</>;
        return <li key={i}>{onPick ? <button type="button" className={look} aria-pressed={on} aria-label={`Mesure ${i + 1} : ${CHORDS[c].nom}`} onClick={() => onPick(i)}>{inside}</button> : <span className={look}>{inside}</span>}</li>;
      })}
    </ol>
  );
}

/** La grille à parcourir : on touche une mesure, on l'entend et on la voit écrite. */
export function GridGuide({ grille }: { grille: string[] }) {
  const [at, setAt] = useState(0);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  const chord = CHORDS[grille[at]];
  const beats = (bar: number, from: number) => [0, 1, 2, 3].map((k) => ({ midis: [CHORDS[grille[bar]].midi], at: from + k * 0.55, seconds: 0.5 }));
  const show = (bar: number) => { stop.current(); setAt(bar); stop.current = playSounds(beats(bar, 0)); };
  const all = () => { stop.current(); stop.current = playSounds(grille.flatMap((_, i) => beats(i, i * 2.2)), (k) => setAt(Math.floor(k / 4))); };
  const before = grille[at - 1];
  const say = at === 0 ? 'C’est le départ.' : grille[at] === before ? `On reste sur ${chord.nom}.` : at === grille.length - 1 ? 'Il ramène au début de la grille.' : grille.indexOf(grille[at]) === at && grille[at] === 'A' ? 'Le premier changement : c’est ton repère.' : `On quitte ${CHORDS[before].nom}.`;
  return (
    <section className="rounded-xl bg-raised p-4 sm:p-5" aria-label="La grille">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-section font-bold text-white">Touche une mesure</h2>
        <button type="button" className="btn btn-quiet" onClick={all}><Volume2 className="h-5 w-5" /> Tout écouter</button>
      </div>
      <div className="mt-2 grid items-center gap-x-6 gap-y-3 sm:grid-cols-2">
        <GridCells grille={grille} active={[at]} onPick={show} />
        <div>
          <ScoreStrip notes={[0, 1, 2, 3].map(() => ({ valeur: 1, midi: chord.midi, corde: chord.corde, case: chord.case }))} beats={[1, 1, 1, 1]} at={[0.125, 0.375, 0.625, 0.875]} active={[]} tab width={300} />
          <p role="status" className="mt-2 rounded-xl bg-bg px-4 py-3 text-lead leading-relaxed text-ink"><strong className="text-white">Mesure {at + 1} : {chord.nom}</strong> ({chord.degre}), {chord.ou}. {say}</p>
        </div>
      </div>
    </section>
  );
}
