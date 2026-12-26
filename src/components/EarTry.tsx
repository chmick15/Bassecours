import { Eye } from 'lucide-react';
import { useState } from 'react';
import type { Drawing } from '../features/pedagogy/courseModel';
import { LeftHand } from './GestureGuide';

const OPEN: Record<number, number> = { 1: 43, 2: 38, 3: 33, 4: 28 };
const NAMES = ['Do', 'Do#', 'Ré', 'Ré#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
type Ear = Extract<Drawing, { type: 'oreille' }>;
export const earMidis = (d: Ear): number[] => d.suite.map((i) => OPEN[d.notes[i].corde] + d.notes[i].case);

/** Une petite phrase à trouver : on voit les notes possibles, et la réponse seulement si on la demande. */
export function EarTry({ d }: { d: Ear }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <LeftHand d={{ type: 'manche', notes: d.notes, montre: open ? d.suite : [] }} />
      {open
        ? <p role="status" className="mt-2 text-lead font-bold text-white">Réponse : {earMidis(d).map((m) => NAMES[m % 12]).join(', ')}.</p>
        : <button type="button" className="btn btn-quiet mt-1" onClick={() => setOpen(true)}><Eye className="h-5 w-5" /> Voir la réponse</button>}
    </div>
  );
}
