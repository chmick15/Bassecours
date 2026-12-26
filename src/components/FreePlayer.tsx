import { ArrowLeft } from 'lucide-react';
import type { ExerciseOutcome } from '../features/pedagogy/courseProgressStore';
import { Gallu } from '../features/gallu/Gallu';
import type { PathStep } from '../features/pedagogy/courseModel';
import { signsOf } from '../features/pedagogy/rhythmSigns';
import { RhythmGuide } from './RhythmGuide';
import { FingerBar, type FingerChoice } from './FingerLegend';
import { GestureGuide } from './GestureGuide';
import { NeckGuide } from './NeckGuide';
import { RatingBar } from './RatingBar';
import { RhythmLegend } from './RhythmLegend';


interface FreePlayerProps {
  title: string;
  /** « Technique, niveau 5 : Notes liées et étouffées ». */
  where: string;
  text: string;
  step: PathStep;
  index: number;
  /** Les premières fois, les signes de rythme sont expliqués sans qu'on le demande. */
  explainSigns: boolean;
  fingers: FingerChoice;
  slowedTo: number | null;
  onRate: (outcome: ExerciseOutcome) => void;
  onBack: () => void;
}

export const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** En-tête et barre d'évaluation d'un exercice libre. La partition est affichée dessous par App. */
export function FreePlayer({ title, where, text, step, index, explainSigns, fingers, slowedTo, onRate, onBack }: FreePlayerProps) {
  const exercise = step.exercices[index];
  // « À toi d'inventer » : les conseils et les notes permises restent sous les yeux.
  const invent = Boolean(exercise.libre);
  return (
    <>
      <div className="mx-auto max-w-wide pb-4 pt-3">
        <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> Retour</button>
        <Gallu className="float-right ml-2 w-24 md:w-40" />
        <p className="text-sm text-muted">{where}</p>
        <h1 className="text-section sm:text-title font-bold leading-tight text-white">{title}</h1>
        <p className="mt-1 max-w-read text-base leading-relaxed text-ink">{text}</p>
        {slowedTo !== null && (
          <p role="status" className="mt-3 max-w-read rounded-xl bg-raised px-4 py-3 text-base leading-relaxed text-white">
            On ralentit à {slowedTo} BPM. Si c’est une douleur et non une difficulté, arrête-toi.
          </p>
        )}
        <p className="mt-1 max-w-read text-base text-muted">Réussi quand : {lowerFirst(exercise.critere ?? step.critere)}</p>
        <div className="mt-1 max-w-read"><FingerBar alphaTex={exercise.alphaTex} choice={fingers} /></div>
        {invent && (
          <ol className="mt-3 max-w-read list-decimal space-y-1 rounded-xl bg-raised py-3 pl-9 pr-4 text-base leading-relaxed text-white" aria-label="Conseils pour inventer">
            {step.conseils!.map((c) => <li key={c}>{c}</li>)}
          </ol>
        )}
        <div className="mt-1 flex flex-wrap items-start gap-x-6">
          <RhythmLegend key={exercise.id} signs={signsOf(exercise.alphaTex)} fresh={[]} open={explainSigns && !invent} />
          {step.gestes && (
            <details className="text-base open:basis-full">
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Revoir le geste</summary>
              <div className="max-w-read pb-3"><GestureGuide steps={step.gestes} sequence={step.suite!} /></div>
            </details>
          )}
          {step.rythme && (
            <details className="text-base open:basis-full">
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Le rythme, temps par temps</summary>
              <div className="max-w-read pb-3"><RhythmGuide rhythm={step.rythme} /></div>
            </details>
          )}
          {step.formes && step.formes.length > 0 && (
            <details className="text-base open:basis-full" open={invent}>
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Les notes sur le manche</summary>
              <div className="max-w-read pb-3"><NeckGuide shapes={step.formes} /></div>
            </details>
          )}
        </div>
      </div>
      <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface">
        <div className="mx-auto flex min-h-[72px] max-w-bar items-center justify-end px-4 sm:px-6"><RatingBar onRate={onRate} /></div>
      </footer>
    </>
  );
}
