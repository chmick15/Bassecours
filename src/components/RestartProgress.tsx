import { useState } from 'react';
import { canUndoReset, resetProgress, undoReset } from '../features/pedagogy/courseProgressStore';

/** « Recommencer du début », avec confirmation et retour en arrière. */
export function RestartProgress() {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState(false);
  const undoable = canUndoReset();
  // La page se recharge : aucun écran ne garde alors l'ancienne progression en mémoire.
  const run = (action: () => boolean) => (action() ? window.location.reload() : setError(true));

  return (
    <section className="mt-10 border-t border-line pt-6" aria-label="Recommencer">
      {asking ? (
        <div className="card" role="alertdialog" aria-labelledby="recommencer-titre">
          <h2 id="recommencer-titre" className="text-section font-bold text-white">Recommencer du début ?</h2>
          <p className="mt-2 text-base leading-relaxed text-ink">Tu reviens à la semaine 1, jour 1. Tes séances, tes niveaux, tes vitesses et tes rappels repartent de zéro.</p>
          <p className="mt-2 text-base leading-relaxed text-ink"><strong className="text-white">Tes chansons importées restent.</strong> Et si tu changes d’avis, un bouton « Retrouver ma progression d’avant » t’attendra ici.</p>
          {undoable && <p className="mt-2 text-base leading-relaxed text-warning">Attention : tu as déjà recommencé une fois. La progression mise de côté ce jour-là sera remplacée par celle d’aujourd’hui.</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" autoFocus onClick={() => setAsking(false)}>Garder ma progression</button>
            <button type="button" className="btn btn-secondary" onClick={() => run(resetProgress)}>Recommencer du début</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-secondary" onClick={() => setAsking(true)}>Recommencer du début</button>
          {undoable && <button type="button" className="btn btn-quiet" onClick={() => run(undoReset)}>Retrouver ma progression d’avant</button>}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-base text-danger">Le navigateur a refusé. Rien n’a été effacé.</p>}
    </section>
  );
}
