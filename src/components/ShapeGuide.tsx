import { Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LeftHand } from './GestureGuide';
import { ScoreStrip } from './ScoreStrip';
import { playSounds } from '../lib/playSounds';

const OPEN: Record<number, number> = { 1: 43, 2: 38, 3: 33, 4: 28 };
const STRING: Record<number, string> = { 1: 'Sol', 2: 'Ré', 3: 'La', 4: 'Mi' };
const NAMES: Record<number, string> = { 0: 'Do', 2: 'Ré', 4: 'Mi', 5: 'Fa', 7: 'Sol', 9: 'La', 11: 'Si' };

/** Fondamentale, quinte, octave : une seule forme de main, à découvrir note par note, puis à poser ailleurs. */
export function ShapeGuide({ starts }: { starts: { corde: number; case: number }[] }) {
  const [which, setWhich] = useState(0);
  const [at, setAt] = useState(0);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);

  const shape = (i: number) => {
    const { corde, case: f } = starts[i];
    return [{ corde, case: f, doigt: 1 }, { corde: corde - 1, case: f + 2, doigt: 3 }, { corde: corde - 2, case: f + 2, doigt: 4 }];
  };
  const midi = (n: { corde: number; case: number }) => OPEN[n.corde] + n.case;
  const name = (n: { corde: number; case: number }) => NAMES[midi(n) % 12];
  const notes = shape(which);
  const note = notes[at];
  const show = (i: number) => { stop.current(); setAt(i); stop.current = playSounds([{ midis: [midi(notes[i])], at: 0, seconds: 1.1 }]); };
  const all = (i: number) => {
    stop.current(); setWhich(i); setAt(0);
    stop.current = playSounds(shape(i).map((n, k) => ({ midis: [midi(n)], at: k * 0.75, seconds: 0.7 })), setAt);
  };

  return (
    <section className="rounded-xl bg-raised p-4 sm:p-5" aria-label="Une seule forme de main">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-section font-bold text-white">Une seule forme de main</h2>
        <button type="button" className="btn btn-quiet" onClick={() => all(which)}><Volume2 className="h-5 w-5" /> Tout écouter</button>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2" role="group" aria-label="Note de départ">
        <span className="text-base text-muted">Pars de :</span>
        {starts.map((s, i) => <button key={i} type="button" className="btn btn-secondary" aria-pressed={i === which} onClick={() => all(i)}>{name(s)}</button>)}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Les trois notes">
        {['Fondamentale', 'Quinte', 'Octave'].map((n, i) => <button key={i} type="button" aria-pressed={i === at} onClick={() => show(i)} className={`min-h-11 min-w-11 rounded-lg px-3 text-base font-semibold ${i === at ? 'bg-accent text-white' : 'bg-bg text-ink hover:text-white'}`}>{n}</button>)}
      </div>
      <div className="mt-3 grid items-center gap-x-6 gap-y-3 sm:grid-cols-2">
        <LeftHand d={{ type: 'manche', notes, montre: [at] }} />
        <ScoreStrip notes={notes.map((n) => ({ valeur: 1, midi: midi(n), corde: n.corde, case: n.case }))} beats={[1, 1, 1]} at={[0.17, 0.5, 0.83]} active={[at]} tab width={270} />
      </div>
      <div className="mt-3 rounded-xl bg-bg px-4 py-3" role="status">
        <p className="mt-1 text-lead leading-relaxed text-white">
          {at === 0 && <><strong>{name(note)}</strong>, la fondamentale : index case {note.case}, corde de {STRING[note.corde]}. C’est la note de départ.</>}
          {at === 1 && <><strong>{name(note)}</strong>, la quinte : la corde suivante, deux cases plus loin, avec l’annulaire.</>}
          {at === 2 && <><strong>{name(note)}</strong> plus aigu, l’octave : encore la corde suivante, même case, avec le petit doigt.</>}
        </p>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">Sur le dessin, le chiffre est le doigt : 1 index, 3 annulaire, 4 petit doigt. Change la note de départ : la forme se déplace, tes doigts ne changent pas.</p>
    </section>
  );
}
