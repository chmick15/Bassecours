import { ArrowLeft, ArrowRight, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PathStep, RhythmBeat } from '../features/pedagogy/courseModel';
import { ScoreStrip, SCORE_MARGIN } from './ScoreStrip';
import { playSounds, toc, type TimedSound } from '../lib/playSounds';

type Rhythm = NonNullable<PathStep['rythme']>;
const E1 = 40;
const total = (bar: RhythmBeat[]) => bar.reduce((s, b) => s + b.duree, 0);

/** Ce qu'il y a à faire pendant un temps, en une phrase. */
export function beatText(beat: RhythmBeat): string {
  const notes = beat.cases.filter((c) => c.etat === 'note');
  const first = beat.cases[0];
  if (!notes.length) return beat.cases.some((c) => c.etat === 'tenue') ? 'Rien à rejouer : la note d’avant continue de sonner.' : 'Silence. Compte dans ta tête, sans jouer.';
  const words = notes.map((c) => `« ${c.mot} »`);
  const where = words.length === 1 ? words[0] : `${words.slice(0, -1).join(', ')} et ${words.at(-1)}`;
  const start = first.etat === 'silence' ? ' Attention, le début du temps est vide.' : first.etat === 'tenue' ? ' Au début du temps, la note d’avant sonne encore.' : '';
  return `${notes.length === 1 ? 'Une note, sur' : `${['', '', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six'][notes.length]} notes, sur`} ${where}.${start}`;
}

/** Centre de chaque note écrite, au-dessus de la case où elle commence. */
export function centers(bar: RhythmBeat[], notes: Rhythm['notes'][number]): number[] {
  const total = bar.reduce((s, b) => s + b.duree, 0);
  let t = 0;
  return notes.map((n) => {
    let from = 0;
    const beat = bar.find((b) => (t < from + b.duree - 0.001 ? true : ((from += b.duree), false)))!;
    const slot = beat.duree / beat.cases.length;
    const x = (from + (Math.floor((t - from) / slot + 0.001) + 0.5) * slot) / total;
    t += n.valeur * (n.point ? 1.5 : 1) * (n.triolet ? 2 / 3 : 1);
    return x;
  });
}

/** Un temps joué seul, ou tout le rythme après une mesure de clics. */
export function soundsOf(beats: RhythmBeat[], quarter: number, countIn: number): { sounds: TimedSound[]; beat: (number | null)[] } {
  const sounds: TimedSound[] = []; const beat: (number | null)[] = [];
  let at = 0;
  for (const b of beats.slice(0, countIn)) { sounds.push({ midis: [], at, seconds: 0.05, clic: true }); beat.push(null); at += b.duree * quarter; }
  const cells = beats.flatMap((b, i) => b.cases.map((c) => ({ ...c, i, long: (b.duree * quarter) / b.cases.length })));
  cells.forEach((c, k) => {
    if (k === 0 || cells[k - 1].i !== c.i) { sounds.push({ midis: [], at, seconds: 0.05, clic: true }); beat.push(c.i); }
    if (c.etat === 'note') {
      let long = c.long;
      for (let j = k + 1; j < cells.length && cells[j].etat === 'tenue'; j++) long += cells[j].long;
      sounds.push(c.toc ? toc(at) : { midis: [E1], at, seconds: Math.max(0.16, long * 0.92) }); beat.push(c.i);
    }
    at += c.long;
  });
  return { sounds, beat };
}

/** Une seule mesure, à regarder : la partition, et dessous les mots à compter. */
export function RhythmStrip({ bar, notes }: { bar: RhythmBeat[]; notes: Rhythm['notes'][number] }) {
  return (
    <div className="max-w-[360px]" role="img" aria-label={bar.map((b, i) => `Temps ${i + 1} : ${beatText(b)}`).join(' ')}>
      <ScoreStrip notes={notes} at={centers(bar, notes)} beats={bar.map((b) => b.duree)} active={[]} width={300} />
      <div className="flex gap-1" style={{ paddingLeft: `${(SCORE_MARGIN / 300) * 100}%` }}>
        {bar.map((b, k) => (
          <span key={k} style={{ flex: b.duree }} className="flex min-w-0 overflow-hidden rounded-lg bg-bg">
            {b.cases.map((c, j) => <span key={j} className={`flex h-10 min-w-0 flex-1 items-center justify-center ${b.cases.length > 3 ? 'text-sm' : 'text-base'} ${c.etat === 'note' ? `${c.toc ? 'rounded-md border-2 border-dashed border-white' : 'bg-accent'} font-bold text-white` : c.etat === 'tenue' ? 'bg-accent/35 text-ink' : 'text-muted'}`}>{c.mot}</span>)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Le rythme dessiné temps par temps : plein, tu joues ; clair, la note dure ; vide, tu te tais. */
export function RhythmGuide({ rhythm }: { rhythm: Rhythm }) {
  const beats = rhythm.mesures.flat();
  const perBar = rhythm.mesures[0].length;
  const [at, setAt] = useState(0);
  /** Clics de départ déjà entendus ; 0 quand le rythme est lancé. */
  const [ready, setReady] = useState(0);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);

  const play = (from: RhythmBeat[], first: number, countIn: number) => {
    stop.current();
    setReady(0);
    const { sounds, beat } = soundsOf(from, rhythm.noire, countIn);
    stop.current = playSounds(sounds, (i) => { const b = beat[i]; setReady(b === null ? i + 1 : 0); if (b !== null) setAt(first + b); });
  };
  const show = (i: number) => { setAt(i); play([beats[i]], i, 0); };
  const last = at === beats.length - 1;

  return (
    <section className="rounded-xl bg-raised p-4 sm:p-5" aria-label="Le rythme, temps par temps">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-section font-bold text-white">Puis temps par temps</h2>
        <button type="button" className="btn btn-quiet" onClick={() => play(beats, 0, perBar)}><Volume2 className="h-5 w-5" /> Tout écouter</button>
      </div>
      <div className={`mt-3 grid gap-x-5 gap-y-3 ${rhythm.mesures.length > 1 ? 'sm:grid-cols-2' : 'max-w-[520px]'}`}>
        {rhythm.mesures.map((bar, m) => (
          <div key={m}>
            {rhythm.mesures.length > 1 && <p className="mb-1 text-sm text-muted">Mesure {m + 1}</p>}
            <ScoreStrip
              notes={rhythm.notes[m]} at={centers(bar, rhythm.notes[m])} beats={bar.map((b) => b.duree)} signature={m === 0 ? rhythm.signature : undefined} last={m === rhythm.mesures.length - 1}
              band={Math.floor(at / perBar) === m ? [bar.slice(0, at % perBar).reduce((s, b) => s + b.duree, 0) / total(bar), bar.slice(0, (at % perBar) + 1).reduce((s, b) => s + b.duree, 0) / total(bar)] : undefined} active={[]} beside={rhythm.notes.flat()}
            />
            <div className="flex gap-1" style={{ paddingLeft: `${(SCORE_MARGIN / 360) * 100}%` }}>
              {bar.map((b, k) => {
                const i = m * perBar + k;
                return (
                  <button key={k} type="button" aria-pressed={i === at} aria-label={`Mesure ${m + 1}, temps ${k + 1} : ${beatText(b)}`} onClick={() => show(i)} style={{ flex: b.duree }} className={`flex min-w-0 overflow-hidden rounded-lg border-2 bg-bg ${i === at ? 'border-white' : 'border-line'}`}>
                    {b.cases.map((c, j) => (
                      <span key={j} className={`flex h-11 min-w-0 flex-1 items-center justify-center text-base ${c.etat === 'note' ? 'rounded-l-md border-l-2 border-white/60 bg-accent font-bold text-white' : c.etat === 'tenue' ? 'bg-accent/35 text-ink' : 'text-muted'}`}>{c.mot}</span>
                    ))}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">En haut, la partition. Juste dessous, la même chose en cases à compter : chaque note est au-dessus de la case où elle commence.</p>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink">
        <li className="flex items-center gap-2"><span className="h-4 w-4 rounded bg-accent" /> tu joues</li>
        <li className="flex items-center gap-2"><span className="h-4 w-4 rounded bg-accent/35" /> la note dure</li>
        <li className="flex items-center gap-2"><span className="h-4 w-4 rounded border-2 border-line bg-bg" /> silence</li>
      </ul>
      <div className="mt-3 rounded-xl bg-bg px-4 py-3" role="status">
        <p className="text-sm text-muted">{rhythm.mesures.length > 1 ? `Mesure ${Math.floor(at / perBar) + 1}, temps` : 'Temps'} {(at % perBar) + 1} sur {perBar}</p>
        <p className="mt-1 text-lead leading-relaxed text-white">{ready > 0 ? `Prépare-toi, écoute les clics : ${ready}…` : beatText(beats[at])}</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-quiet" disabled={at === 0} onClick={() => show(at - 1)}><ArrowLeft className="h-5 w-5" /> Temps d’avant</button>
        <button type="button" className="btn btn-primary" onClick={() => show(last ? 0 : at + 1)}>{last ? 'Recommencer' : 'Temps suivant'} <ArrowRight className="h-5 w-5" /></button>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">Dis les mots à voix haute en tapant du pied au début de chaque bloc. Tu joues seulement sur les cases pleines.</p>
    </section>
  );
}
