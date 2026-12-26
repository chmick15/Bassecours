import { ChevronRight, Music } from 'lucide-react';
import { useState } from 'react';
import type { ReplayItem } from '../features/pedagogy/replay';

/** Quelques lignes à rejouer, et la liste complète sur demande. */
export function ReplayList({ title, items, all, onOpen }: { title: string; items: ReplayItem[]; all: ReplayItem[]; onOpen: (item: ReplayItem) => void }) {
  const [open, setOpen] = useState(false);
  const rest = all.filter((x) => !items.some((y) => y.key === x.key));
  if (items.length === 0 && rest.length === 0) return null;
  return (
    <section className="mt-8 text-left">
      <h2 className="text-section font-bold text-white">{title}</h2>
      <ul className="mt-2 divide-y divide-line">
        {[...items, ...(open ? rest : [])].map((item) => (
          <li key={item.key}>
            <button type="button" onClick={() => onOpen(item)} className="flex min-h-12 w-full items-center gap-3 py-2 text-left text-base text-ink hover:text-white">
              {item.song && <Music aria-label="Morceau" className="h-4 w-4 shrink-0 text-accent-ink" />}
              <span className="min-w-0 flex-1">{item.title}</span>
              <span className={`max-w-[45%] shrink-0 text-right text-sm ${item.detail === 'à revoir' ? 'text-warning' : 'text-muted'}`}>{item.detail}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
            </button>
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <button type="button" className="btn btn-quiet -ml-2 mt-1" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? 'Réduire la liste' : `Voir tout ce qui résiste encore (${rest.length} de plus)`}
        </button>
      )}
    </section>
  );
}
