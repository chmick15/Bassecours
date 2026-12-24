import { ArrowLeft } from 'lucide-react';
import type { ExerciseOutcome } from '../features/pedagogy/courseProgressStore';
import { RatingBar } from './RatingBar';

interface FreePlayerProps {
  title: string;
  text: string;
  criterion: string;
  slowedTo: number | null;
  onRate: (outcome: ExerciseOutcome) => void;
  onBack: () => void;
}

/** En-tête et barre d'évaluation d'un exercice libre. La partition est affichée dessous par App. */
export function FreePlayer({ title, text, criterion, slowedTo, onRate, onBack }: FreePlayerProps) {
  return (
    <>
      <div className="mx-auto max-w-[1120px] pb-4 pt-3">
        <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> Retour</button>
        <h1 className="text-[24px] font-bold leading-tight text-white">{title}</h1>
        <p className="mt-1 max-w-[760px] text-base leading-relaxed text-ink">{text}</p>
        {slowedTo !== null && (
          <p role="status" className="mt-3 max-w-[760px] rounded-xl bg-raised px-4 py-3 text-base leading-relaxed text-white">
            On ralentit à {slowedTo} battements par minute. Si c’est une douleur et non une difficulté, arrête-toi.
          </p>
        )}
        <p className="mt-1 max-w-[760px] text-base text-muted">Réussi quand : {criterion}</p>
      </div>
      <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface">
        <div className="mx-auto flex min-h-[72px] max-w-[1120px] items-center justify-end px-4 sm:px-6"><RatingBar onRate={onRate} /></div>
      </footer>
    </>
  );
}
