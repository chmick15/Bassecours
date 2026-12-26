import { Check } from 'lucide-react';
import type { MouseEvent } from 'react';
import { galluReact } from '../features/gallu/galluBus';
import type { ExerciseOutcome } from '../features/pedagogy/courseProgressStore';
import { clickCounts } from '../lib/clickGuard';

/** « Comment c'était ? » : la même barre dans les séances, les révisions et l'entraînement libre. */
export function RatingBar({ onRate }: { onRate: (outcome: ExerciseOutcome) => void }) {
  // Le bouton rend le focus : sinon la barre Espace noterait l'exercice suivant au lieu de le lancer.
  const rate = (outcome: ExerciseOutcome) => (e: MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    if (!clickCounts()) return;
    galluReact(outcome === 'reussi' ? 'bravo' : 'courage');
    onRate(outcome);
  };
  return (
    <div className="flex items-center gap-2" role="group" aria-label="Comment c’était ?">
      <span className="mr-1 hidden text-base text-muted md:inline">Quand tu as fini, c’était…</span>
      <button type="button" className="btn btn-secondary px-3 max-[359px]:px-2 sm:px-4" onClick={rate('difficile')}>Trop dur</button>
      <button type="button" className="btn btn-secondary px-3 max-[359px]:px-2 sm:px-4" onClick={rate('a_retravailler')}>Presque</button>
      <button type="button" className="btn btn-secondary px-3 max-[359px]:px-2 sm:px-4" onClick={rate('reussi')}><Check className="h-5 w-5 max-[359px]:hidden" /> Réussi</button>
    </div>
  );
}
