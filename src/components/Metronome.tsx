import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { loadMetronomeConfig, playMetronomeClick, preloadMetronomeAudio } from '../lib/customMetronome';
import { IconSwap } from './IconSwap';

/** Métronome simple, à 4 temps, indépendant de la partition. */
export function Metronome({ defaultBpm = 60 }: { defaultBpm?: number }) {
  const [bpm, setBpm] = useState(defaultBpm);
  const [on, setOn] = useState(false);
  const [beat, setBeat] = useState(-1);
  const tempo = useRef(bpm);
  tempo.current = bpm;

  useEffect(() => {
    if (!on) return;
    const config = loadMetronomeConfig();
    let count = 0;
    let next = performance.now() + 60;
    let id = 0;
    // On vise l'heure exacte du prochain temps : les petits retards ne s'additionnent pas.
    const tick = () => {
      playMetronomeClick(config, count % 4 === 0 ? 'downbeat' : 'beat');
      setBeat(count % 4);
      count++;
      next = Math.max(next + 60_000 / tempo.current, performance.now());
      id = window.setTimeout(tick, next - performance.now());
    };
    id = window.setTimeout(tick, 60);
    return () => {
      window.clearTimeout(id);
      setBeat(-1);
    };
  }, [on]);

  const change = (value: number) => setBpm(Math.max(30, Math.min(220, value)));

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Métronome">
      <button type="button" className="btn btn-secondary" aria-pressed={on} onClick={() => { preloadMetronomeAudio(); setOn((v) => !v); }}>
        <IconSwap show={on ? 'pause' : 'jouer'} icons={{ pause: <Pause className="h-5 w-5 fill-current" />, jouer: <Play className="h-5 w-5 fill-current" /> }} />
        {on ? 'Arrêter' : 'Métronome'}
      </button>
      <button type="button" className="btn btn-quiet px-3" onClick={() => change(bpm - 5)} aria-label="Ralentir de 5">−</button>
      <span className="min-w-20 text-center text-base font-semibold tabular-nums text-white">{bpm} BPM</span>
      <button type="button" className="btn btn-quiet px-3" onClick={() => change(bpm + 5)} aria-label="Accélérer de 5">+</button>
      <span className="ml-1 flex gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <span key={i} className={`h-3 w-3 rounded-full ${beat === i ? 'bg-accent-ink' : 'bg-line'}`} />)}
      </span>
    </div>
  );
}
