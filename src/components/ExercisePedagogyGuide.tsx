import { CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { analyzeAlphaTexForPedagogy } from '../features/pedagogy/alphaTexPedagogy';

interface ExercisePedagogyGuideProps {
  alphaTex: string;
  targetBpm?: number;
  compact?: boolean;
}

export function ExercisePedagogyGuide({
  alphaTex,
  targetBpm,
  compact = false,
}: ExercisePedagogyGuideProps) {
  const analysis = useMemo(
    () => analyzeAlphaTexForPedagogy(alphaTex, targetBpm),
    [alphaTex, targetBpm]
  );
  const [selectedBarIdx, setSelectedBarIdx] = useState(0);

  if (!analysis || analysis.bars.length === 0) return null;

  const safeIdx = Math.min(selectedBarIdx, analysis.bars.length - 1);
  const activeBar = analysis.bars[safeIdx];

  return (
    <div className="space-y-3 rounded-card bg-surface p-4 text-base">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-lead font-semibold text-white">
            <span>Le rythme, temps par temps</span>
          </div>
          <p className="mt-0.5 text-base text-muted">
            Dans cette ligne : <span className="text-accent-ink">{analysis.rhythmHeadline}</span>
          </p>
        </div>
      </div>

      {/* Bar selector when multiple bars exist */}
      {analysis.bars.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-base text-muted">Mesure :</span>
          {analysis.bars.slice(0, 8).map((b, idx) => (
            <button
              key={b.barIndex}
              type="button"
              aria-pressed={safeIdx === idx}
              onClick={() => setSelectedBarIdx(idx)}
              className="btn btn-secondary min-w-11 px-3"
            >
              {b.barIndex}
            </button>
          ))}
        </div>
      )}

      {/* Exact visual beat grid */}
      <div className="space-y-1.5">
        <div
          className={`grid gap-1 ${
            activeBar.gridResolution === 16 ? 'grid-cols-8 sm:grid-cols-16' : 'grid-cols-8'
          }`}
        >
          {activeBar.slots.map((slot, idx) => {
            const tone =
              slot.kind === 'accent'
                ? 'border-warning/70 bg-warning/20 text-warning'
                : slot.kind === 'attack'
                ? 'border-accent-ink/70 bg-accent/35 text-white'
                : slot.kind === 'sustain'
                ? 'border-line bg-raised/60 text-accent-ink'
                : slot.kind === 'ghost'
                ? 'border-accent-ink/50 bg-accent-ink/15 text-accent-ink'
                : 'border-line bg-bg/80 text-muted';
            return (
              <div
                key={`${activeBar.barIndex}-${idx}`}
                className={`flex flex-col items-center justify-center rounded-md border px-1 py-1.5 text-center ${tone}`}
              >
                <span className="tabular-nums text-base font-bold leading-none">
                  {slot.label}
                </span>
                <span className="mt-1 text-sm leading-none opacity-90">{slot.subLabel}</span>
              </div>
            );
          })}
        </div>
        <p className="text-base leading-relaxed text-ink">
          <span className="font-semibold text-white">Mesure {activeBar.barIndex} : </span>
          {activeBar.countingPhrase}
        </p>
      </div>

      {/* Concrete metronome steps */}
      <div className={compact ? 'space-y-1 border-t border-line pt-2.5' : 'grid gap-1.5 border-t border-line pt-2.5'}>
        <div className="text-base font-semibold text-white">
          En 4 étapes, avec le métronome
        </div>
        {analysis.metronomeSteps.map((step, i) => (
          <div key={i} className="flex items-start gap-1.5 text-base leading-relaxed text-ink">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
            <span>{step}</span>
          </div>
        ))}
      </div>

      {/* Real score-derived technical points */}
      {analysis.techniquePoints.length > 0 && (
        <details className="border-t border-line pt-2 text-base text-muted" open={!compact}>
          <summary className="cursor-pointer font-medium text-accent-ink hover:text-white">
            Pour tes mains
          </summary>
          <ul className="mt-1.5 space-y-1 pl-4 list-disc text-muted">
            {analysis.techniquePoints.map((pt, i) => (
              <li key={i} className="leading-relaxed">
                {pt}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
