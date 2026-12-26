import type { ReactNode } from 'react';

/** Une seule place, plusieurs icônes : l'ancienne s'efface pendant que la nouvelle arrive. On voit que le bouton a changé d'état. */
export function IconSwap({ show, icons }: { show: string; icons: Record<string, ReactNode> }) {
  return (
    <span className="icon-swap" aria-hidden="true">
      {Object.entries(icons).map(([name, icon]) => <span key={name} data-on={name === show || undefined}>{icon}</span>)}
    </span>
  );
}
