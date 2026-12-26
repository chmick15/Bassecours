import { ChevronRight } from 'lucide-react';
import { Fragment } from 'react';

/** Où l'on est dans l'application, du plus large au plus précis. Chaque niveau s'ouvre, sauf le dernier. */
export function Crumbs({ items }: { items: { nom: string; ouvrir?: () => void }[] }) {
  return (
    <nav aria-label="Où tu es" className="flex flex-wrap items-center text-base text-muted">
      {items.map((x, i) => (
        <Fragment key={x.nom}>
          {i > 0 && <ChevronRight aria-hidden="true" className="mx-1 h-4 w-4 shrink-0" />}
          {x.ouvrir
            ? <button type="button" onClick={x.ouvrir} className="min-h-11 font-semibold text-accent-ink hover:text-white">{x.nom}</button>
            : <span className={i === items.length - 1 ? 'text-ink' : ''}>{x.nom}</span>}
        </Fragment>
      ))}
    </nav>
  );
}
