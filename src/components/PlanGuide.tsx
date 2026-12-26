import { useState } from 'react';

/** Une teinte par partie, dans l'ordre où elles arrivent. */
const TONES = ['bg-bg text-ink', 'bg-accent text-white', 'bg-accent/45 text-white'];

/** Le plan d'un morceau : une case par partie. Deux cases de la même couleur se jouent de la même façon. */
export function PlanGuide({ plan }: { plan: { nom: string; texte: string }[] }) {
  const [at, setAt] = useState(0);
  const names = [...new Set(plan.map((p) => p.nom))];
  const first = plan.findIndex((p) => p.nom === plan[at].nom);
  return (
    <section className="rounded-xl bg-raised p-4 sm:p-5" aria-label="Le plan du morceau">
      <h2 className="text-section font-bold text-white">Touche une partie</h2>
      <ol className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {plan.map((p, i) => (
          <li key={i}>
            <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={`flex h-16 w-full flex-col items-center justify-center rounded-lg border-2 ${TONES[names.indexOf(p.nom)]} ${i === at ? 'border-white' : 'border-transparent'}`}>
              <span className="text-section font-bold leading-tight">{'ABC'[names.indexOf(p.nom)]}</span>
              <span className="text-sm">{p.nom}</span>
            </button>
          </li>
        ))}
      </ol>
      <p role="status" className="mt-3 rounded-xl bg-bg px-4 py-3 text-lead leading-relaxed text-ink"><strong className="text-white">{at + 1}. {plan[at].nom}.</strong> {first < at ? `Tu l’as déjà appris : c’est le même que la partie ${first + 1}.` : plan[at].texte}</p>
    </section>
  );
}
