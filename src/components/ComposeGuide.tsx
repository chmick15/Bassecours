import { Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ACCORDS, conseil, ecrire, garderMaLigne, lireMaLigne, RYTHMES, type Choix, type MaLigne } from '../features/pedagogy/maLigne';
import { playSounds, type TimedSound } from '../lib/playSounds';
import { ScoreStrip } from './ScoreStrip';

/** De l'aigu au grave, comme sur la portée. */
const ROWS: [choix: Choix, label: string][] = [['8', '8, l’octave'], ['5', '5, la quinte'], ['3', '3, la tierce'], ['1', '1, la fondamentale'], ['approche', '→, l’approche'], ['silence', 'silence']];
const NOIRE = 0.75;
const long = (n: { valeur: number; point?: boolean }) => n.valeur * (n.point ? 1.5 : 1);

/** Une idée d'une mesure à construire, écrite et jouée aussitôt sur les quatre accords. */
export function ComposeGuide() {
  const [line, setLine] = useState<MaLigne>(lireMaLigne);
  const [cell, setCell] = useState<number | null>(null);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  const change = (next: MaLigne) => { stop.current(); setCell(null); setLine(next); garderMaLigne(next); };
  const bars = ecrire(line);
  const listen = () => {
    stop.current();
    let t = 0;
    const sounds: (TimedSound & { i?: number })[] = bars.flat().map((n, i) => { const s = { midis: n.midi === null ? [] : [n.midi], at: t * NOIRE, seconds: long(n) * NOIRE * 0.92, i }; t += long(n); return s; });
    for (let k = 0; k < 16; k++) sounds.push({ midis: [], at: k * NOIRE, seconds: 0.05, clic: true });
    stop.current = playSounds(sounds, (k) => { const i = sounds[k].i; if (i !== undefined) setCell(i); });
  };
  let first = 0;
  return (
    <section className="rounded-xl bg-raised p-4 sm:p-5" aria-label="Compose ta ligne">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-section font-bold text-white">Compose ta mesure</h2>
        <button type="button" className="btn btn-quiet" onClick={listen}><Volume2 className="h-5 w-5" /> Écouter ma ligne</button>
      </div>
      <div className="mt-1 flex flex-wrap gap-2" role="group" aria-label="Le rythme">
        {RYTHMES.map((r, i) => <button key={r.nom} type="button" className="btn btn-secondary" aria-pressed={i === line.rythme} onClick={() => change({ ...line, rythme: i })}>{r.nom}</button>)}
      </div>
      <div className="mt-3 grid items-start gap-x-5 gap-y-3 sm:grid-cols-[320px_1fr]">
        <div role="group" aria-label="Les quatre notes" className="space-y-1">
          {ROWS.map(([choix, label]) => (
            <div key={choix} className="flex items-center gap-1">
              <span className="w-[72px] shrink-0 text-sm text-muted">{{ 8: 'octave', 5: 'quinte', 3: 'tierce', 1: 'départ', approche: 'approche', silence: 'silence' }[choix]}</span>
              {line.notes.map((n, k) => {
                // L'approche n'a de sens qu'à la fin : elle annonce l'accord suivant.
                if (choix === 'approche' && k < 3) return <span key={k} className="h-9 flex-1" />;
                const on = n === choix;
                return <button key={k} type="button" aria-pressed={on} aria-label={`Note ${k + 1} : ${label}`} onClick={() => change({ ...line, notes: line.notes.map((x, j) => (j === k ? choix : x)) })} className={`h-9 flex-1 rounded-lg text-base font-bold ${on ? (choix === 'silence' ? 'bg-ink text-bg' : 'bg-accent text-white') : 'bg-bg text-muted hover:text-white'}`}>{choix === 'approche' ? '→' : choix === 'silence' ? '–' : choix}</button>;
              })}
            </div>
          ))}
        </div>
        <p role="status" className="rounded-xl bg-bg px-4 py-3 text-lead leading-relaxed text-ink">{conseil(line)}</p>
      </div>
      <p className="mt-4 text-base text-ink">Ton idée, sur les quatre accords :</p>
      <div className="mt-1 grid gap-x-5 gap-y-3 sm:grid-cols-2">
        {bars.map((bar, m) => {
          const from = first; first += bar.length;
          let t = 0;
          const at = bar.map((n) => { const x = (t + Math.min(long(n), 0.5) / 2) / 4; t += long(n); return x; });
          return <div key={m}><p className="mb-1 text-sm text-muted">Mesure {m + 1} : {ACCORDS[m].nom}</p><ScoreStrip notes={bar} at={at} beats={[1, 1, 1, 1]} active={cell === null ? [] : [cell - from]} signature={m === 0 ? [4, 4] : undefined} tab beside={bars.flat()} last={m === 3} /></div>;
        })}
      </div>
    </section>
  );
}
