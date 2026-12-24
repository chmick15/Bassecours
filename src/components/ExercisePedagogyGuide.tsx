import { Activity, CheckCircle2, Music2, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  analyzeAlphaTexForPedagogy,
  OPEN_STRING_OPTIONS,
  OpenStringNum,
} from '../features/pedagogy/alphaTexPedagogy';

interface ExercisePedagogyGuideProps {
  alphaTex: string;
  targetBpm?: number;
  onPracticeOpenString?: (openAlphaTex: string, slowBpm: number) => void;
  onRestoreOriginal?: () => void;
  isOpenStringActive?: boolean;
  compact?: boolean;
}

export function ExercisePedagogyGuide({
  alphaTex,
  targetBpm,
  onPracticeOpenString,
  onRestoreOriginal,
  isOpenStringActive = false,
  compact = false,
}: ExercisePedagogyGuideProps) {
  const analysis = useMemo(
    () => analyzeAlphaTexForPedagogy(alphaTex, targetBpm),
    [alphaTex, targetBpm]
  );
  const [selectedBarIdx, setSelectedBarIdx] = useState(0);
  const [selectedString, setSelectedString] = useState<OpenStringNum>(4);

  if (!analysis || analysis.bars.length === 0) return null;

  const safeIdx = Math.min(selectedBarIdx, analysis.bars.length - 1);
  const activeBar = analysis.bars[safeIdx];
  const activeStringMeta =
    OPEN_STRING_OPTIONS.find((o) => o.stringNum === selectedString) ?? OPEN_STRING_OPTIONS[0];

  return (
    <div className="space-y-3 rounded-xl border border-[#2b253d] bg-[#120f1a] p-3.5 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 font-['Outfit'] text-xs font-semibold text-white">
            <Activity className="h-3.5 w-3.5 shrink-0 text-[#e3c28d]" />
            <span>Comprendre le rythme & jouer au métronome</span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#a59cb8]">
            Analyse exacte de la tablature : <span className="text-[#e3d1f7]">{analysis.rhythmHeadline}</span>
          </p>
        </div>

        {onPracticeOpenString && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-md border border-[#2b253d] bg-[#0d0b12] p-0.5 font-['JetBrains_Mono'] text-[10px]">
              {OPEN_STRING_OPTIONS.map((opt) => (
                <button
                  key={opt.stringNum}
                  type="button"
                  onClick={() => {
                    setSelectedString(opt.stringNum);
                    if (isOpenStringActive) {
                      onPracticeOpenString(
                        analysis.buildOpenStringAlphaTex(opt.stringNum),
                        analysis.slowBpm
                      );
                    }
                  }}
                  className={`rounded px-1.5 py-0.5 font-semibold transition-colors ${
                    selectedString === opt.stringNum
                      ? 'bg-[#663399] text-white'
                      : 'text-[#8f86a8] hover:text-white'
                  }`}
                  title={`Corde à vide ${opt.label}`}
                >
                  {opt.noteFr}
                </button>
              ))}
            </div>
            {isOpenStringActive && onRestoreOriginal ? (
              <button
                type="button"
                onClick={onRestoreOriginal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25 whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                Revenir aux vraies notes
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onPracticeOpenString(
                    analysis.buildOpenStringAlphaTex(selectedString),
                    analysis.slowBpm
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#663399]/60 bg-[#663399]/25 px-2.5 py-1.5 text-[11px] font-semibold text-[#e3d1f7] hover:bg-[#663399]/40 whitespace-nowrap"
              >
                <Music2 className="h-3 w-3 text-[#e3c28d]" />
                Corde à vide {activeStringMeta.noteFr} ({analysis.slowBpm} BPM)
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bar selector when multiple bars exist */}
      {analysis.bars.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[#8f86a8]">Mesure :</span>
          {analysis.bars.slice(0, 8).map((b, idx) => (
            <button
              key={b.barIndex}
              type="button"
              onClick={() => setSelectedBarIdx(idx)}
              className={`rounded-md border px-2 py-0.5 font-['JetBrains_Mono'] text-[10px] font-semibold transition-colors ${
                safeIdx === idx
                  ? 'border-[#8a4fd1] bg-[#663399]/35 text-white'
                  : 'border-[#2b253d] bg-[#161320] text-[#9b92b2] hover:border-[#5a4b80] hover:text-white'
              }`}
            >
              m.{b.barIndex}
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
                ? 'border-[#e3c28d]/70 bg-[#e3c28d]/20 text-[#fff3d6]'
                : slot.kind === 'attack'
                ? 'border-[#8a4fd1]/70 bg-[#663399]/35 text-white'
                : slot.kind === 'sustain'
                ? 'border-[#4b3c70] bg-[#2a2140]/60 text-[#cbb8ec]'
                : slot.kind === 'ghost'
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                : 'border-[#2b253d] bg-[#0d0b12]/80 text-[#6e6685]';
            return (
              <div
                key={`${activeBar.barIndex}-${idx}`}
                className={`flex flex-col items-center justify-center rounded-md border px-1 py-1.5 text-center ${tone}`}
              >
                <span className="font-['JetBrains_Mono'] text-[11px] font-bold leading-none">
                  {slot.label}
                </span>
                <span className="mt-1 text-[9px] leading-none opacity-90">{slot.subLabel}</span>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] leading-relaxed text-[#cfc8df]">
          <span className="font-semibold text-[#e3c28d]">Comptage m.{activeBar.barIndex} : </span>
          {activeBar.countingPhrase}
        </p>
      </div>

      {/* Concrete metronome steps */}
      <div className={compact ? 'space-y-1 border-t border-[#2b253d] pt-2.5' : 'grid gap-1.5 border-t border-[#2b253d] pt-2.5'}>
        <div className="text-[11px] font-semibold text-white">
          Méthode autonome au métronome (sans musique)
        </div>
        {analysis.metronomeSteps.map((step, i) => (
          <div key={i} className="flex items-start gap-1.5 text-[11px] leading-relaxed text-[#c2b9d8]">
            <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
            <span>{step}</span>
          </div>
        ))}
      </div>

      {/* Real score-derived technical points */}
      {analysis.techniquePoints.length > 0 && (
        <details className="border-t border-[#2b253d] pt-2 text-[11px] text-[#b8b0cc]" open={!compact}>
          <summary className="cursor-pointer font-medium text-[#c9a7eb] hover:text-white">
            Repères techniques détectés sur cet exercice
          </summary>
          <ul className="mt-1.5 space-y-1 pl-4 list-disc text-[#b8b0cc]">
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
