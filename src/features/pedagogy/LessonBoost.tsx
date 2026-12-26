import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { NeckShapeView } from '../../components/NeckShapeView';
import type { CourseQuizQuestion, CourseWeek } from './courseModel';

/** `key` : semaine et rang de la question, par exemple « 07-1 ». */
export interface QuizItem extends CourseQuizQuestion { key: string; again?: boolean }

/** Comprendre pas à pas : affiché le jour 1. */
export function LessonSteps({ week }: { week: CourseWeek }) {
  if (!week.lecon) return null;
  return (
    <section className="card">
      <h2 className="text-section font-bold text-white">Pas à pas, basse en main</h2>
      <ol className="mt-3 space-y-3">
        {week.lecon.etapes.map((step, i) => (
          <li key={step} className="flex gap-3 text-base leading-relaxed text-ink">
            <span className="shrink-0 text-muted">{i + 1}.</span>
            {step}
          </li>
        ))}
      </ol>
      {week.lecon.formes && <div className="mt-4 space-y-3">{week.lecon.formes.map((f) => <NeckShapeView key={f.titre} shape={f} />)}</div>}
      <p className="mt-4 text-base leading-relaxed text-muted">
        <strong className="text-white">Exemple : </strong>
        {week.lecon.exemple}
      </p>
    </section>
  );
}

function Question({ item, onAnswer }: { item: QuizItem; onAnswer: (key: string, correct: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  // L'ordre change à chaque fois : on retient la réponse, pas sa place.
  const [order] = useState(() => item.choix.map((_, i) => ({ i, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.i));
  const done = picked !== null;
  return (
    <div className="card">
      {item.again && <p className="mb-1 text-sm text-warning">Tu l’avais manquée</p>}
      <p className="text-lead font-semibold text-white">{item.question}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {order.map((i) => {
          const choice = item.choix[i];
          const good = done && i === item.bonne;
          const bad = done && i === picked && i !== item.bonne;
          return (
            <button
              key={choice}
              type="button"
              disabled={done}
              onClick={() => { setPicked(i); onAnswer(item.key, i === item.bonne); }}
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
export function LessonQuiz({ title, hint, questions: asked, onAnswer }: { title: string; hint: string; questions: QuizItem[]; onAnswer: (key: string, correct: boolean) => void }) {
  // Liste figée à l'ouverture : répondre à une question ne doit pas la faire disparaître.
  const [questions] = useState(asked);
  if (questions.length === 0) return null;
  return (
    <section>
      <h1 className="text-title font-bold text-white">{title}</h1>
      <p className="mt-2 text-base text-muted">{hint}</p>
      <div className="mt-5 space-y-3">
        {questions.map((q) => (
          <Question key={q.key} item={q} onAnswer={onAnswer} />
        ))}
      </div>
    </section>
  );
}

/** Quelles questions montrer selon le jour. `missed` : questions ratées dont c'est le moment de revenir. */
export function quizForDay(weeks: CourseWeek[], week: CourseWeek, sessionId: string, missed: string[] = []) {
  const of = (n: number): QuizItem[] => (weeks.find((w) => w.semaine === n)?.lecon?.quiz ?? []).map((q, i) => ({ ...q, key: `${String(n).padStart(2, '0')}-${i}` }));
  const n = week.semaine;
  const withMissed = (questions: QuizItem[]) => {
    const again = missed.map((key) => of(Number(key.slice(0, 2))).find((q) => q.key === key)).filter((q): q is QuizItem => Boolean(q)).slice(0, 2).map((q) => ({ ...q, again: true }));
    return [...again, ...questions.filter((q) => !again.some((x) => x.key === q.key))];
  };
  if (sessionId.endsWith('-J1')) {
    return { title: 'As-tu compris ?', hint: 'Trois questions sur la notion du jour.', questions: withMissed(of(n)) };
  }
  if (sessionId.endsWith('-J3') && n > 1) {
    return { title: `Tu t’en souviens ? · semaine ${n - 1}`, hint: 'Réponds de mémoire, sans rouvrir la leçon.', questions: withMissed(of(n - 1)) };
  }
  if (sessionId.endsWith('-J6')) {
    // Deux questions de la semaine, une d'il y a un mois, une d'il y a deux mois, une d'il y a trois mois. Le rang tourne : au fil du temps, toutes reviennent.
    const pick = (week: number, shift: number) => { const list = of(week); return list.length ? [list[(n + shift) % list.length]] : []; };
    const skipped = n > 4 ? n % 3 : -1;
    return { title: 'Questions du bilan', hint: 'De mémoire. Certaines viennent de semaines plus anciennes.', questions: withMissed([...of(n).filter((_, i) => i !== skipped), ...pick(n - 4, 0), ...pick(n - 8, 1), ...pick(n - 12, 2)]) };
  }
  return null;
}
