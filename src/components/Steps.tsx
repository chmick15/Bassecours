import { Check, ChevronRight } from 'lucide-react';

export interface StepRow { title: string; text: string; run: () => void; done?: string }

export function Steps({ rows }: { rows: StepRow[] }) {
  return (
    <ol className="mt-5 divide-y divide-line rounded-card bg-surface px-5">
      {rows.map((r, i) => (
        <li key={r.title}>
          <button type="button" onClick={r.run} className="flex min-h-[72px] w-full items-center gap-4 py-3 text-left">
            <span className="w-5 shrink-0 text-lead text-muted">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold text-white">{r.title}</span>
              <span className="block text-sm leading-relaxed text-muted">{r.text}</span>
            </span>
            {r.done ? <span className="inline-flex shrink-0 items-center gap-1 text-sm text-success"><Check className="h-4 w-4" /> {r.done}</span> : <ChevronRight className="h-5 w-5 shrink-0 text-muted" />}
          </button>
        </li>
      ))}
    </ol>
  );
}
