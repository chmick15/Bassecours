import { Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { playBassReferenceMidi } from '../../lib/bassTonePlayer';

const TOTAL = 10;
const ANSWERS = ['Plus grave', 'Identique', 'Plus aiguë'] as const;

/** L'écart se réduit au fil des questions : 8 à 12 demi-tons au début, 1 à 3 à la fin. */
function draw(n: number) {
  const dir = Math.floor(Math.random() * 3) - 1;
  const [min, max] = n < 4 ? [8, 12] : n < 7 ? [4, 7] : [1, 3];
  const first = 40 + Math.floor(Math.random() * 6);
  return { first, second: first + dir * (min + Math.floor(Math.random() * (max - min + 1))), answer: dir + 1 };
}

/** Premier travail de l'oreille : la deuxième note est-elle plus grave ou plus aiguë ? */
export function HighLowEar() {
  const [n, setN] = useState(0);
  const [score, setScore] = useState(0);
  const [q, setQ] = useState(() => draw(0));
  const [given, setGiven] = useState<number | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const listen = (x = q) => {
    window.clearTimeout(timer.current);
    playBassReferenceMidi(x.first, 0.85, 0.7);
    timer.current = window.setTimeout(() => playBassReferenceMidi(x.second, 0.85, 0.7), 950);
  };
  const next = (to: number) => {
    const x = draw(to);
    setN(to);
    setQ(x);
    setGiven(null);
    if (to === 0) setScore(0);
    if (to < TOTAL) listen(x);
  };

  if (n >= TOTAL) {
    return (
      <div className="card">
        <p className="text-[18px] font-semibold text-white">{score} bonnes réponses sur {TOTAL}</p>
        <button type="button" className="btn btn-secondary mt-4" onClick={() => next(0)}>Recommencer</button>
      </div>
    );
  }

  return (
    <div className="card">
      <p className="text-sm text-muted">Question {n + 1} sur {TOTAL}</p>
      <p className="mt-1 text-[18px] font-semibold text-white">La deuxième note est…</p>
      <button type="button" className="btn btn-secondary mt-4" onClick={() => listen()}><Play className="h-5 w-5" /> Écouter les deux notes</button>
      <div className="mt-4 flex flex-wrap gap-2">
        {ANSWERS.map((label, i) => (
          <button
            key={label} type="button" disabled={given !== null}
            className={`btn btn-secondary ${given !== null && i === q.answer ? 'border-success text-success' : ''}`}
            onClick={() => { setGiven(i); if (i === q.answer) setScore((s) => s + 1); }}
          >
            {label}
          </button>
        ))}
      </div>
      {given !== null && (
        <div className="mt-4" role="status">
          <p className="text-base text-ink">{given === q.answer ? 'Oui.' : `Non : elle était ${ANSWERS[q.answer].toLowerCase()}. Réécoute, puis continue.`}</p>
          <button type="button" className="btn btn-primary mt-3" onClick={() => next(n + 1)}>{n + 1 === TOTAL ? 'Voir le résultat' : 'Question suivante'}</button>
        </div>
      )}
    </div>
  );
}
