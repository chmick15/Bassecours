import { Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { playSounds } from '../../lib/playSounds';
import type { EarMemory } from './courseProgressStore';
import { canPreview, earExample, earPlan, earQuestion, oldPlan, previews, rhythmPlan, type EarQuestion, type EarSound } from './earTraining';

const TOTAL = 10;

interface EarTrainerProps {
  week: number;
  memory?: EarMemory;
  onAnswer: (id: string, correct: boolean) => void;
  onScore: (score: number) => void;
  /** Outil libre : une seule sorte de question. En séance, hauteurs et rythmes se suivent. */
  only?: 'rythme' | 'hauteur';
}

/** Dix questions d'oreille, à la mesure de la semaine. Ce que tu manques revient plus souvent. */
export function EarTrainer({ week, memory, onAnswer, onScore, only }: EarTrainerProps) {
  const [n, setN] = useState(0);
  const rhythm = rhythmPlan(week);
  /** Hauteurs et rythmes se suivent dans la même série : une oreille de bassiste a besoin des deux. */
  /** Choisi à l'ouverture : répondre ne doit pas changer la question affichée. */
  const [ancien] = useState(() => oldPlan(week, memory?.misses));
  const debut = rhythm?.first ? rhythm.count : 5;
  const planAt = (k: number) => (!only && ancien && (k === debut || k === debut + 1) ? ancien : rhythm && only !== 'hauteur' && (only === 'rythme' || (rhythm.first ? k < rhythm.count : k >= TOTAL - rhythm.count)) ? rhythm.plan : earPlan(week));
  const plan = planAt(n);
  const opening = n === 0 || plan.title !== planAt(n - 1).title;
  const [score, setScore] = useState(0);
  const [q, setQ] = useState<EarQuestion>(() => earQuestion(plan, memory?.misses));
  const [given, setGiven] = useState<string | null>(null);
  /** Score de la dernière fois, relevé avant qu'on l'écrase. */
  const [before, setBefore] = useState(memory?.scores[week]);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);

  const play = (sounds: EarSound[]) => {
    stop.current();
    stop.current = playSounds(sounds);
  };
  const listen = (x = q) => play(x.sounds);
  const next = (to: number) => {
    const x = earQuestion(planAt(Math.min(to, TOTAL - 1)), memory?.misses);
    setN(to);
    setQ(x);
    setGiven(null);
    if (to < TOTAL) listen(x);
    else onScore(score);
  };
  const restart = () => {
    setBefore(score);
    setScore(0);
    next(0);
  };
  const answer = (id: string) => {
    const ok = id === q.id;
    setGiven(id);
    if (ok) setScore((s) => s + 1);
    // Une phrase inventée au hasard ne revient pas : rien à retenir. Un rythme, lui, revient par le temps qui a trompé.
    if (plan.kind !== 'phrase') onAnswer(q.cle ?? q.id, ok);
  };

  if (n >= TOTAL) {
    return (
      <div className="card" role="status">
        <p className="text-lead font-semibold text-white">{score} bonnes réponses sur {TOTAL}</p>
        {before !== undefined && <p className="mt-1 text-base text-ink">La dernière fois : {before} sur {TOTAL}.</p>}
        <p className="mt-2 text-base leading-relaxed text-muted">
          {score >= 8 ? 'Ton oreille est prête pour la suite.' : score < 6 ? 'C’est encore flou, et c’est normal. Refais une série maintenant ; elle te sera aussi proposée à l’échauffement de demain.' : plan.kind === 'phrase' ? 'Chante chaque phrase avant de répondre : c’est ce qui aide le plus.' : 'Ce que tu as manqué reviendra plus souvent.'}
        </p>
        <button type="button" className="btn btn-secondary mt-4" onClick={restart}>Refaire une série</button>
      </div>
    );
  }

  const good = q.choices.find((c) => c.id === q.id)!;
  return (
    <div className="card">
      {canPreview(plan) && (
        <details className="mb-4" key={plan.title} open={opening && given === null}>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-base font-semibold text-accent-ink">{plan.kind === 'rythme' ? 'Écouter d’abord chaque rythme' : 'Écouter d’abord chaque réponse'}</summary>
          <div className="flex flex-wrap gap-2">
            {previews(plan).map((c) => <button key={c.id} type="button" className="btn btn-quiet max-w-full whitespace-normal text-left" onClick={() => play(earExample(plan, c.id))}><Play className="h-4 w-4" /> {c.label}</button>)}
          </div>
        </details>
      )}
      <p className="text-sm text-muted">Question {n + 1} sur {TOTAL}</p>
      <p className="mt-1 text-lead font-semibold text-white">{plan.title}</p>
      {plan.kind === 'rythme' && <p className="mt-1 text-base leading-relaxed text-muted">4 clics pour prendre le tempo, puis une mesure. Entre parenthèses : aucune note ne commence sur ce temps.</p>}
      <button type="button" className="btn btn-secondary mt-4" onClick={() => listen()}><Play className="h-5 w-5" /> Écouter</button>
      <div className="mt-4 flex flex-wrap gap-2">
        {q.choices.map((c) => (
          <button
            key={c.id} type="button" disabled={given !== null}
            className={`btn btn-secondary ${given !== null && c.id === q.id ? 'btn-right' : ''}`}
            onClick={() => answer(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>
      {given !== null && (
        <div className="mt-4" role="status">
          <p className="text-base leading-relaxed text-ink">{given === q.id ? 'Oui.' : `Non, c’était : ${good.label}. Réécoute.`} {q.tip}</p>
          <button type="button" className="btn btn-primary mt-3" onClick={() => next(n + 1)}>{n + 1 === TOTAL ? 'Voir le résultat' : 'Question suivante'}</button>
        </div>
      )}
    </div>
  );
}
