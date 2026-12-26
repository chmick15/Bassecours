import { ArrowLeft, ArrowRight, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FingerLegend } from './FingerLegend';
import { ScoreStrip } from './ScoreStrip';
import type { NeckShape } from '../features/pedagogy/courseModel';
import { fingerColor, FINGERS } from '../lib/fingers';
import { playBassReferenceMidi } from '../lib/bassTonePlayer';

const OPEN: Record<number, number> = { 1: 43, 2: 38, 3: 33, 4: 28 };
const STRINGS: Record<number, [name: string, hint: string]> = { 4: ['Mi', 'la plus grosse'], 3: ['La', ''], 2: ['Ré', ''], 1: ['Sol', 'la plus fine'] };
const LETTERS: [name: string, semis: number][] = [['Do', 0], ['Ré', 2], ['Mi', 4], ['Fa', 5], ['Sol', 7], ['La', 9], ['Si', 11]];

type Note = NeckShape['notes'][number];
const midi = (n: Note) => OPEN[n.corde] + n.case;

/** Le vrai nom de chaque note : le ♭3 de La est Do, son ♭5 est Mib et non Ré#. */
export function noteNames(shape: NeckShape): string[] {
  const start = shape.notes.find((n) => n.degre === '1')!;
  const root = LETTERS.findIndex(([, s]) => s === midi(start) % 12);
  return shape.notes.map((n) => {
    const [name, semis] = LETTERS[(root + Number(n.degre.replace('♭', '')) - 1) % 7];
    const gap = (midi(n) - semis + 126) % 12 - 6;
    return name + (gap === 1 ? '#' : gap === -1 ? 'b' : '');
  });
}

/** La gamme sur le manche, à découvrir une note à la fois : où, avec quel doigt, et quel son. */
export function NeckGuide({ shapes, seance = false }: { shapes: NeckShape[]; /** En séance, les seuls boutons « suivant » sont ceux du bas de l'écran : ici, on touche une note. */ seance?: boolean }) {
  const [which, setWhich] = useState(0);
  const [at, setAt] = useState(0);
  const timers = useRef<number[]>([]);
  const stop = () => timers.current.forEach((t) => window.clearTimeout(t));
  useEffect(() => stop, []);

  const shape = shapes[which];
  const names = noteNames(shape);
  const note = shape.notes[at];
  // La leçon des accords 1, 4 et 5 : ce sont les numéros qu'on retient, pas les noms.
  const accords = ['1,4,5', '1,♭3,4'].includes(shape.notes.map((n) => n.degre).join());
  const show = (i: number) => {
    stop();
    setAt(i);
    playBassReferenceMidi(midi(shape.notes[i]), 0.9, 0.45);
  };
  const listen = () => {
    stop();
    timers.current = shape.notes.map((n, i) => window.setTimeout(() => { setAt(i); playBassReferenceMidi(midi(n), 0.6, 0.45); }, i * 520));
  };

  const frets = shape.notes.map((n) => n.case);
  const low = Math.min(...frets);
  const count = Math.max(4, Math.max(...frets) - low + 1);
  const cell = count > 8 ? 46 : 58;
  const x = (fret: number) => 40 + (fret - low + 0.5) * cell;
  const y = (corde: number) => 20 + (corde - 1) * 35;
  const width = 40 + count * cell + 6;
  const wide = count > 6;
  const [string, hint] = STRINGS[note.corde];

  return (
    <section className="rounded-xl bg-raised p-4 sm:p-5" aria-label="Pose tes doigts">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-section font-bold text-white">Pose tes doigts</h2>
        <button type="button" className="btn btn-quiet" onClick={listen}><Volume2 className="h-5 w-5" /> Tout écouter</button>
      </div>
      {shapes.length > 1 && (
        <div className="mb-2 mt-1 flex flex-wrap gap-2" role="group" aria-label="Forme">
          {shapes.map((s, i) => <button key={s.titre} type="button" className="btn btn-secondary" aria-pressed={i === which} onClick={() => { stop(); setWhich(i); setAt(0); }}>{s.titre}</button>)}
        </div>
      )}
      <div className={wide ? '' : 'sm:flex sm:items-center sm:gap-5'}>
      <svg viewBox={`0 0 ${width} 160`} className="mt-2 w-full shrink-0 text-white" style={{ maxWidth: width * 1.05 }} role="img" aria-label={shape.notes.map((n, i) => `${names[i]} : corde de ${STRINGS[n.corde][0]}, case ${n.case}${n.doigt ? `, doigt ${n.doigt}` : ''}`).join(' ; ')}>
        {[1, 2, 3, 4].map((c) => (
          <g key={c}>
            <text x={2} y={y(c) + 5} fontSize={13} fill="currentColor" opacity={c === note.corde ? 1 : 0.65} fontWeight={c === note.corde ? 700 : 400}>{STRINGS[c][0]}</text>
            <line x1={40} x2={width - 6} y1={y(c)} y2={y(c)} stroke="currentColor" strokeOpacity={0.45} strokeWidth={0.8 + c * 0.6} />
          </g>
        ))}
        {Array.from({ length: count + 1 }, (_, i) => (
          <g key={i}>
            <line x1={40 + i * cell} x2={40 + i * cell} y1={y(1)} y2={y(4)} stroke="currentColor" strokeOpacity={0.3} />
            {i < count && <text x={x(low + i)} y={157} fontSize={12} textAnchor="middle" fill="currentColor" opacity={low + i === note.case ? 1 : 0.65} fontWeight={low + i === note.case ? 700 : 400}>{cell < 50 ? low + i : `case ${low + i}`}</text>}
          </g>
        ))}
        {shape.notes.map((n, i) => (
          <g key={`${n.corde}-${n.case}`} onClick={() => show(i)} className="cursor-pointer">
            <circle cx={x(n.case)} cy={y(n.corde)} r={15.5} className={i === at ? 'fill-accent' : 'fill-bg'} stroke={fingerColor(n.doigt)} strokeWidth={i === at ? 4 : 2.5} />
            <text x={x(n.case)} y={y(n.corde) + 5} fontSize={13} fontWeight={700} textAnchor="middle" fill="currentColor">{names[i]}</text>
          </g>
        ))}
      </svg>
      <div className="min-w-0 flex-1">
      {seance && <ScoreStrip notes={shape.notes.map((n, i) => ({ valeur: 1, midi: midi(n), corde: n.corde, case: n.case, ...(names[i].endsWith('b') ? { bemol: true } : {}) }))} beats={shape.notes.map(() => 1)} at={shape.notes.map((_, i) => (i + 0.5) / shape.notes.length)} active={[at]} tab width={300} />}
      <div className="mt-3 rounded-xl bg-bg px-4 py-3" role="status">
        {!seance && <p className="text-sm text-muted">Note {at + 1} sur {shape.notes.length}</p>}
        <p className="mt-1 text-lead leading-relaxed text-white">
          <strong>{names[at]}{at > 0 && note.degre === '1' || note.degre === '8' ? ' (plus aigu)' : ''}</strong> : corde de {string}{hint ? ` (${hint})` : ''}, <strong>case {note.case}</strong>, avec <strong style={{ color: fingerColor(note.doigt) }}>{FINGERS.find((f) => f.n === note.doigt)?.avec}</strong>.
        </p>
      </div>
      </div>
      </div>
      {seance ? (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Les notes, dans l’ordre">
          {names.map((n, i) => <button key={i} type="button" aria-pressed={i === at} onClick={() => show(i)} className={`min-h-11 min-w-11 rounded-lg px-3 text-base font-semibold ${i === at ? 'bg-accent text-white' : 'bg-bg text-ink hover:text-white'}`}>{accords ? `${shape.notes[i].degre} · ${n}` : n}</button>)}
        </div>
      ) : <div className="mt-3 flex gap-2">
        <button type="button" className="btn btn-quiet" disabled={at === 0} onClick={() => show(at - 1)}><ArrowLeft className="h-5 w-5" /> Précédente</button>
        <button type="button" className="btn btn-primary" onClick={() => show(at === shape.notes.length - 1 ? 0 : at + 1)}>{at === shape.notes.length - 1 ? 'Recommencer' : 'Note suivante'} <ArrowRight className="h-5 w-5" /></button>
      </div>}
      <div className="mt-3"><FingerLegend used={shape.notes.map((n) => n.doigt ?? 0)} /></div>
      <p className="mt-3 text-sm leading-relaxed text-muted">Comme dans la tablature, la corde la plus grosse est en bas. Tu peux aussi toucher une note du dessin.</p>
      <details className="mt-1 text-base">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Pourquoi des chiffres, comme ♭3 ?</summary>
        <p className="leading-relaxed text-ink">Les musiciens comptent les notes à partir de la première : on appelle ces numéros les degrés. 1 est la note de départ. Le signe ♭ (bémol) veut dire « une case plus bas ». Si tu pars d’une autre note, les noms changent, mais les chiffres et tes doigts restent les mêmes.</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {shape.notes.map((n, i) => <li key={`${n.corde}-${n.case}`} className="rounded-lg bg-bg px-3 py-1.5 text-white"><strong>{n.degre}</strong> = {names[i]}</li>)}
        </ul>
      </details>
    </section>
  );
}
