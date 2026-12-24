import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PathStep, PracticePath } from '../features/pedagogy/courseModel';
import { getSessionProgress, type CourseProgressState } from '../features/pedagogy/courseProgressStore';
import { FREE_SESSION, isStepDone, loadLastSteps, pathStatus, saveLastStep, stepsOf } from '../features/pedagogy/practicePaths';

interface PathScreenProps {
  path: PracticePath;
  /** Étape ouverte ; absente, on voit la liste. */
  stepId?: string;
  progress: CourseProgressState;
  onOpenStep: (stepId: string | undefined) => void;
  onOpenSong: (week: number) => void;
  onPlay: (step: PathStep, index: number) => void;
  onBack: () => void;
  backLabel: string;
}

export function PathScreen({ path, stepId, progress, onOpenStep, onOpenSong, onPlay, onBack, backLabel }: PathScreenProps) {
  const steps = stepsOf(path);
  const step = steps.find((s) => s.id === stepId);
  const status = pathStatus(path, progress, loadLastSteps()[path.id]);
  const [open, setOpen] = useState<number | null>(path.niveaux.findIndex((n) => n.etapes.includes(status.next)));
  const noun = path.id === 'morceaux' ? 'morceaux' : 'étapes';

  useEffect(() => {
    if (step) saveLastStep(path.id, step.id);
  }, [path.id, step]);

  if (!step) {
    return (
      <div className="mx-auto max-w-[760px] pb-10 pt-3">
        <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> {backLabel}</button>
        <h1 className="mt-1 text-[30px] font-bold text-white">{path.nom}</h1>
        <p className="mt-1 text-base leading-relaxed text-muted">{path.texte}</p>
        <p className="mt-3 text-base text-ink">Niveau {status.level} sur {status.levels} · {status.done} sur {status.total} {noun}</p>
        <button type="button" className="btn btn-primary mt-4 w-full whitespace-normal py-2 text-left sm:w-auto" onClick={() => onOpenStep(status.next.id)}>
          {status.done === 0 ? 'Commencer' : 'Continuer'} : {status.next.nom} <ChevronRight className="h-5 w-5" />
        </button>
        <p className="mt-6 text-sm text-muted">Rien n’est bloqué : tu peux ouvrir ce que tu veux.</p>
        <div className="mt-2 space-y-3">
          {path.niveaux.map((n, i) => {
            const done = n.etapes.filter((s) => isStepDone(s, progress)).length;
            return (
              <section key={n.nom} className="rounded-[14px] bg-surface">
                <h2>
                  <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex min-h-16 w-full items-center gap-3 px-5 text-left">
                    <span className="min-w-0 flex-1 text-[18px] font-semibold text-white">{path.id === 'morceaux' ? n.nom : `${i + 1}. ${n.nom}`}</span>
                    <span className="shrink-0 text-sm text-muted">{done} / {n.etapes.length}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-muted transition-transform ${open === i ? 'rotate-180' : ''}`} />
                  </button>
                </h2>
                {open === i && (
                  <ul className="divide-y divide-line px-5 pb-2">
                    {n.etapes.map((s) => (
                      <li key={s.id}>
                        <button type="button" onClick={() => onOpenStep(s.id)} className="flex min-h-12 w-full items-center gap-3 text-left text-base text-ink hover:text-white">
                          <span className="min-w-0 flex-1">{s.nom}</span>
                          {isStepDone(s, progress) ? <span className="inline-flex shrink-0 items-center gap-1 text-sm text-success"><Check className="h-4 w-4" /> réussi</span> : <ChevronRight className="h-4 w-4 shrink-0 text-muted" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  const declared = getSessionProgress(progress, FREE_SESSION).declared;
  const done = isStepDone(step, progress);
  const following = steps[steps.indexOf(step) + 1];
  // D'abord ce qui n'a jamais été joué, puis ce qui manque encore pour réussir l'étape.
  const unplayed = step.exercices.findIndex((e) => !declared.exerciseReviews[e.id]);
  const nextExercise = Math.max(0, unplayed >= 0 ? unplayed : step.exercices.findIndex((e) => step.valide.includes(e.id) && !declared.exercisesCompleted[e.id]));
  const state = (id: string) => {
    if (!declared.exercisesCompleted[id]) return declared.exerciseReviews[id] ? 'à revoir' : '';
    const best = declared.exerciseSpeedsDone[id]?.at(-1);
    return best ? `réussi à ${best}` : 'réussi';
  };

  return (
    <div className="mx-auto max-w-[760px] pb-10 pt-3">
      <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> {backLabel}</button>
      <p className="mt-1 text-sm text-muted">{path.id === 'morceaux' ? 'Morceau' : 'Étape'} {steps.indexOf(step) + 1} sur {steps.length}</p>
      <h1 className="mt-1 text-[26px] font-bold leading-tight text-white">{step.nom}</h1>
      <dl className="mt-4 space-y-2 rounded-xl bg-raised px-5 py-4">
        {step.infos.map((x) => (
          <div key={x.label} className="sm:flex sm:gap-3">
            <dt className="shrink-0 text-sm text-muted sm:w-24 sm:pt-0.5">{x.label}</dt>
            <dd className={`leading-relaxed text-white ${x.label === 'Compte' || x.label === 'Degrés' ? 'text-[18px] font-semibold' : 'text-base'}`}>{x.texte}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-base leading-relaxed text-ink"><span className="text-muted">Le piège : </span>{step.erreur}</p>
      <p className="mt-1 text-base leading-relaxed text-ink"><span className="text-muted">Réussi quand : </span>{step.critere}</p>

      <ol className="mt-5 divide-y divide-line rounded-[14px] bg-surface px-5">
        {step.exercices.map((e, i) => (
          <li key={e.id}>
            <button type="button" onClick={() => onPlay(step, i)} className="flex min-h-[72px] w-full items-center gap-4 py-3 text-left">
              <Play className="h-5 w-5 shrink-0 text-accent-ink" />
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-white">{e.nom}</span>
                <span className="block text-sm leading-relaxed text-muted">{e.description}</span>
              </span>
              {state(e.id) && <span className={`shrink-0 text-sm ${declared.exercisesCompleted[e.id] ? 'text-success' : 'text-warning'}`}>{state(e.id)}</span>}
            </button>
          </li>
        ))}
        {step.morceau && (
          <li>
            <button type="button" onClick={() => onOpenSong(step.morceau!)} className="flex min-h-[72px] w-full items-center gap-4 py-3 text-left">
              <ChevronRight className="h-5 w-5 shrink-0 text-accent-ink" />
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-white">Dans un morceau entier</span>
                <span className="block text-sm leading-relaxed text-muted">Retrouve ce rythme dans une vraie musique.</span>
              </span>
            </button>
          </li>
        )}
      </ol>

      <div className="mt-6 flex flex-wrap gap-2">
        {done && following ? (
          <button type="button" className="btn btn-primary whitespace-normal py-2 text-left" onClick={() => onOpenStep(following.id)}>Suivant : {following.nom} <ArrowRight className="h-5 w-5" /></button>
        ) : (
          <>
            <button type="button" className="btn btn-primary" onClick={() => onPlay(step, nextExercise)}><Play className="h-5 w-5" /> {step.exercices[nextExercise].nom}</button>
            {following && <button type="button" className="btn btn-quiet" onClick={() => onOpenStep(following.id)}>Passer</button>}
          </>
        )}
      </div>
    </div>
  );
}
