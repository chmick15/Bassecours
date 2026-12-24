import { Clock } from 'lucide-react';
import {
  buildAdaptiveSessionPlan,
  CourseSession,
  SessionDurationMode,
} from './courseModel';

interface SessionDurationSelectorProps {
  session: CourseSession;
  mode: SessionDurationMode;
  onChangeMode: (mode: SessionDurationMode) => void;
}

const MODES: SessionDurationMode[] = [20, 30, 45];

export function SessionDurationSelector({
  session,
  mode,
  onChangeMode,
}: SessionDurationSelectorProps) {
  const plan = buildAdaptiveSessionPlan(session, mode);

  return (
    <div className="rounded-xl border border-[#2b253d] bg-[#161320] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Clock className="h-3.5 w-3.5 text-[#d7b8f7]" />
          <span>Adapter la durée de séance</span>
        </div>
        <div className="inline-flex rounded-lg border border-[#2b253d] bg-[#0d0b12] p-0.5">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeMode(m)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                mode === m
                  ? 'bg-[#663399] text-white'
                  : 'text-[#a39bb8] hover:text-white'
              }`}
            >
              {m} min
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2.5 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {plan.blocks.map((block) => (
          <div
            key={block.label}
            className="rounded-lg border border-[#241e33] bg-[#0d0b12] px-2.5 py-2"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-semibold text-[#ede9f5]">
                {block.label}
              </span>
              <span className="shrink-0 font-['JetBrains_Mono'] text-[10px] text-[#d7b8f7] tabular-nums">
                {block.minutes}m
              </span>
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-[#8f86a8]">{block.focus}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-[#9b93b0]">{plan.note}</p>
    </div>
  );
}
