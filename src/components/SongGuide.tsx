import { useState } from 'react';
import type { SongPlan } from '../features/pedagogy/courseModel';
import { GestureGuide } from './GestureGuide';

/** Une teinte par partie : deux cases de la même couleur se jouent de la même façon. */
const TONES = ['bg-bg text-ink', 'bg-accent text-white', 'bg-accent/45 text-white', 'bg-surface text-ink'];

/** Le plan du morceau. On touche une partie, on voit ce qu'on y joue. */
export function SongGuide({ plan }: { plan: SongPlan }) {
  const [at, setAt] = useState(0);
  const ids = plan.parties.map((p) => p.id);
  const part = plan.parties[ids.indexOf(plan.forme[at])];
  const first = plan.forme.indexOf(part.id);
  const changed = first !== at && plan.change?.id === part.id;
  const again = first === at ? '' : `Tu connais déjà cette partie : c’est la même que la ${first + 1}${changed ? ', sauf les mesures 4 et 8' : ''}.`;
  return (
    <section aria-label="Le plan du morceau">
      <h2 className="text-section font-bold text-white">Le plan du morceau</h2>
      <p className="mt-1 text-base leading-relaxed text-muted">Touche une partie pour voir ce que tu y joues. {plan.depart}</p>
      <ol className="mb-3 mt-3 flex flex-wrap gap-2">
        {plan.forme.map((id, i) => (
          <li key={i} className="min-w-[96px] flex-1">
            <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={`min-h-12 w-full rounded-lg border-2 px-2 py-1 text-sm font-semibold ${TONES[ids.indexOf(id)]} ${i === at ? 'border-white' : 'border-line'}`}>{i + 1}. {plan.parties[ids.indexOf(id)].nom}</button>
          </li>
        ))}
      </ol>
      <GestureGuide key={at} at={0} steps={[{ titre: part.nom, texte: first === at ? part.texte : again, dessin: { type: 'suite' } }]} sequence={changed ? plan.change!.suite : part.suite} />
    </section>
  );
}

/** Les lettres écrites au-dessus de la tablature. */
export function ChordLetters() {
  return (
    <details className="mt-2 text-base">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Que veulent dire les lettres au-dessus de la tablature ?</summary>
      <p className="leading-relaxed text-ink">Elles donnent le nom de l’accord que joue le groupe. C = Do, D = Ré, E = Mi, F = Fa, G = Sol, A = La, B = Si. Un petit m veut dire « mineur » : un accord plus sombre. Tu peux jouer sans les lire.</p>
    </details>
  );
}
