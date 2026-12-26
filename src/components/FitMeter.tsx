/** Part de la basse dont toutes les notions sont vues. Une barre fine : c'est un repère, pas une note. */
export function FitMeter({ percent }: { percent: number }) {
  return (
    <div>
      <p className="flex items-baseline justify-between gap-3 text-base text-ink"><span>Notions déjà vues</span><strong className="tabular-nums text-lead text-white">{percent} %</strong></p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-raised" role="img" aria-label={`${percent} % des notions de la basse sont vues`}>
        <div className="h-full rounded-full bg-accent-ink" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
