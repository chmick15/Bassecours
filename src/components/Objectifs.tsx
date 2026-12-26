import { useState } from 'react';
import { readObjectifs, saveObjectifs } from '../features/pedagogy/objectifs';

const EXEMPLES = ['Jouer « Funk à plumes » en entier à 72 BPM', 'Apprendre une nouvelle chanson chaque mois', 'Jouer avec quelqu’un d’autre'];

/** Trois objectifs précis pour la suite. */
export function Objectifs() {
  const [list, setList] = useState(readObjectifs);
  const change = (i: number, text: string) => { const next = list.map((x, k) => (k === i ? text : x)); setList(next); saveObjectifs(next); };
  return (
    <section className="mt-6" aria-label="Mes trois objectifs">
      <h2 className="text-section font-bold text-white">Tes trois objectifs pour la suite</h2>
      <p className="mt-1 text-base leading-relaxed text-ink">Un bon objectif est précis : un morceau, une vitesse, une date. Tu les retrouveras sur l’accueil.</p>
      <ol className="mt-3 space-y-2">
        {list.map((text, i) => (
          <li key={i} className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold text-white">{i + 1}</span>
            <input type="text" value={text} maxLength={120} aria-label={`Objectif ${i + 1}`} placeholder={`Par exemple : ${EXEMPLES[i]}`} onChange={(e) => change(i, e.target.value)} className="min-h-12 w-full min-w-0 rounded-xl border border-control bg-surface px-4 text-base text-white placeholder:text-muted" />
          </li>
        ))}
      </ol>
    </section>
  );
}
