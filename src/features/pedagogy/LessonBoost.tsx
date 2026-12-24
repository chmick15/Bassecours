import { Check, X } from 'lucide-react';
import { useState } from 'react';
import type { CourseQuizQuestion, CourseWeek } from './courseModel';

/** Comprendre pas à pas : affiché le jour 1. */
export function LessonSteps({ week }: { week: CourseWeek }) {
  if (!week.lecon) return null;
  return (
    <section className="card">
      <h2 className="text-[18px] font-semibold text-white">Pas à pas, basse en main</h2>
      <ol className="mt-3 space-y-3">
        {week.lecon.etapes.map((step, i) => (
          <li key={step} className="flex gap-3 text-base leading-relaxed text-ink">
            <span className="shrink-0 text-muted">{i + 1}.</span>
            {step}
          </li>
        ))}
      </ol>
      <p className="mt-4 text-base leading-relaxed text-muted">
        <strong className="text-white">Exemple : </strong>
        {week.lecon.exemple}
      </p>
    </section>
  );
}

function Question({ item }: { item: CourseQuizQuestion }) {
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  return (
    <div className="card">
      <p className="text-[18px] font-semibold text-white">{item.question}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {item.choix.map((choice, i) => {
          const good = done && i === item.bonne;
          const bad = done && i === picked && i !== item.bonne;
          return (
            <button
              key={choice}
              type="button"
              disabled={done}
              onClick={() => setPicked(i)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-4 py-2 text-left text-base transition-colors ${
                good
                  ? 'border-success text-success'
                  : bad
                  ? 'border-danger text-danger'
                  : done
                  ? 'border-line text-muted'
                  : 'border-control text-ink hover:bg-raised'
              }`}
            >
              {good && <Check className="h-4 w-4" />}
              {bad && <X className="h-4 w-4" />}
              {choice}
            </button>
          );
        })}
      </div>
      {done && (
        <p role="status" className="mt-3 text-base leading-relaxed text-ink">
          <strong className={picked === item.bonne ? 'text-success' : 'text-warning'}>
            {picked === item.bonne ? 'Juste. ' : 'Pas encore. '}
          </strong>
          {item.pourquoi}
        </p>
      )}
    </div>
  );
}

/** Questions à répondre de mémoire : celles de la semaine, puis celles d'une semaine passée. */
export function LessonQuiz({ title, hint, questions }: { title: string; hint: string; questions: CourseQuizQuestion[] }) {
  if (questions.length === 0) return null;
  return (
    <section>
      <h1 className="text-[26px] font-bold text-white">{title}</h1>
      <p className="mt-2 text-base text-muted">{hint}</p>
      <div className="mt-5 space-y-3">
        {questions.map((q) => (
          <Question key={q.question} item={q} />
        ))}
      </div>
    </section>
  );
}

/** Quelles questions montrer selon le jour. */
export function quizForDay(weeks: CourseWeek[], week: CourseWeek, sessionId: string) {
  const of = (n: number) => weeks.find((w) => w.semaine === n)?.lecon?.quiz ?? [];
  const n = week.semaine;
  if (sessionId.endsWith('-J1')) {
    return { title: 'As-tu compris ?', hint: 'Trois questions sur la notion du jour.', questions: of(n) };
  }
  if (sessionId.endsWith('-J3') && n > 1) {
    return { title: `Tu t’en souviens ? · semaine ${n - 1}`, hint: 'Réponds de mémoire, sans rouvrir la leçon.', questions: of(n - 1) };
  }
  if (sessionId.endsWith('-J6')) {
    const old = n > 4 ? of(n - 4).slice(0, 1) : [];
    return { title: 'Questions du bilan', hint: 'De mémoire. Une question peut venir d’une semaine plus ancienne.', questions: [...of(n).slice(0, 3 - old.length), ...old] };
  }
  return null;
}
