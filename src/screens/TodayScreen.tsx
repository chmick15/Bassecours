import { Check, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { GalluAvatar } from '../components/GalluGuide';
import type { CourseDataset, PracticePath } from '../features/pedagogy/courseModel';
import { daysPlayedThisWeek, getDueReviewQueue, type CourseProgressState, type DueReviewItem } from '../features/pedagogy/courseProgressStore';
import { starterDone } from '../features/pedagogy/StarterGuide';
import { buildSessionSteps, dayLabel, dayTitle, loadStep, nextSession } from '../features/pedagogy/sessionSteps';

interface TodayScreenProps {
  dataset: CourseDataset;
  progress: CourseProgressState;
  onStart: (sessionId: string) => void;
  onReview: (item: DueReviewItem) => void;
  onStarter: () => void;
  onPractice: (path: PracticePath['id']) => void;
}

export function TodayScreen({ dataset, progress, onStart, onReview, onStarter, onPractice }: TodayScreenProps) {
  const next = nextSession(dataset, progress);
  const reviews = useMemo(() => getDueReviewQueue(dataset, progress).slice(0, 3), [dataset, progress]);
  const total = dataset.weeks.reduce((n, w) => n + w.seances.length, 0);
  const done = dataset.weeks.reduce((n, w) => n + w.seances.filter((s) => progress.sessions[s.id]?.declared.completed).length, 0);

  if (!next) {
    return (
      <div className="mx-auto max-w-[720px] pt-10 text-center">
        <GalluAvatar size="xl" pose="play" />
        <h1 className="mt-6 text-[30px] font-bold text-white">Tu as terminé les 26 semaines</h1>
        <p className="mt-3 text-base text-muted">Continue avec ton répertoire, ou rejoue une semaine depuis le programme.</p>
      </div>
    );
  }

  const { week, session } = next;
  const steps = buildSessionSteps(week, session);
  const step = Math.min(loadStep(session.id), steps.length - 1);
  const free = week.seanceFacultative;
  const days = daysPlayedThisWeek(progress);
  const starter = done === 0 && step === 0 && !starterDone();

  return (
    <div className="mx-auto max-w-[720px] pb-10 pt-4 sm:pt-8">
      <div className="flex items-center gap-3">
        <GalluAvatar size="md" pose="coach" />
        <p className="text-base text-muted">
          Semaine {week.semaine} · {dayLabel(session.id)}
        </p>
      </div>
      <h1 className="mt-4 text-[26px] font-bold leading-tight text-white sm:text-[30px]">{dayTitle(session.id)}</h1>
      <p className="mt-2 text-base leading-relaxed text-muted">
        {week.titre}. {session.objectif}.
      </p>

      {starter && (
        <section className="card mt-6">
          <h2 className="text-[18px] font-semibold text-white">Tu n’as jamais joué ?</h2>
          <p className="mt-1 text-base leading-relaxed text-ink">Tenir la basse, l’accorder, poser tes mains et lire une tablature : environ 20 minutes, à faire une seule fois.</p>
          <button type="button" className="btn btn-primary mt-4 w-full sm:w-auto" onClick={onStarter}>Faire mes premiers pas <ChevronRight className="h-5 w-5" /></button>
        </section>
      )}

      <section className="card mt-6">
        <button type="button" className={`btn ${starter ? 'btn-secondary' : 'btn-primary'} w-full sm:w-auto`} onClick={() => onStart(session.id)}>
          {step > 0 ? `Reprendre à l’étape ${step + 1}` : `Commencer ma séance (${session.dureeMin} min)`}
          <ChevronRight className="h-5 w-5" />
        </button>
        <details className="mt-3">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-base font-semibold text-accent-ink">Voir les étapes</summary>
        <ol className="mt-1 divide-y divide-line">
          {steps.map((s, i) => (
            <li key={s.id} className={`flex min-h-11 items-center gap-3 text-base ${i < step ? 'text-muted' : 'text-ink'}`}>
              <span className="w-6 shrink-0 text-sm text-muted">
                {i < step ? <Check aria-label="Fait" className="h-4 w-4 text-success" /> : i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate">{s.title}</span>
              <span className="shrink-0 text-sm text-muted">{s.minutes} min</span>
            </li>
          ))}
        </ol>
        </details>
      </section>

      <section className="mt-8">
        <h2 className="text-[18px] font-semibold text-white">Envie d’autre chose ?</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-secondary" onClick={() => onPractice('rythme')}>Du rythme</button>
          <button type="button" className="btn btn-secondary" onClick={() => onPractice('gammes')}>Une gamme</button>
          <button type="button" className="btn btn-secondary" onClick={() => onPractice('morceaux')}>Un morceau</button>
        </div>
      </section>

      <section className="mt-8" aria-label="Ma semaine">
        <div className="flex flex-wrap gap-2">
          {[...week.seances, ...(free ? [free] : [])].map((s) => {
            const ok = progress.sessions[s.id]?.declared.completed;
            const current = s.id === session.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onStart(s.id)}
                aria-current={current ? 'step' : undefined}
                className={`flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm ${current ? 'bg-raised font-semibold text-white' : 'text-muted hover:text-white'}`}
              >
                {ok && <Check aria-label="Terminé" className="h-4 w-4 text-success" />}
                {dayLabel(s.id)}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-muted">
          {days > 0 && `${days} jour${days > 1 ? 's' : ''} joué${days > 1 ? 's' : ''} cette semaine · `}{done} séance{done > 1 ? 's' : ''} terminée{done > 1 ? 's' : ''} sur {total}
        </p>
      </section>

      {reviews.length > 0 && (
        <section className="mt-8">
          <h2 className="text-[18px] font-semibold text-white">Si tu as 5 minutes de plus</h2>
          <ul className="mt-2 divide-y divide-line">
            {reviews.map((item) => (
              <li key={`${item.sessionId}-${item.exerciseKey}`}>
                <button type="button" onClick={() => onReview(item)} className="flex min-h-12 w-full items-center gap-3 text-left text-base text-ink hover:text-white">
                  <span className="min-w-0 flex-1 truncate">{item.exerciseName}</span>
                  <span className="shrink-0 text-sm text-warning">à revoir</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
