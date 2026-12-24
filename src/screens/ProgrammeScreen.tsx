import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import type { CourseDataset } from '../features/pedagogy/courseModel';
import type { CourseProgressState } from '../features/pedagogy/courseProgressStore';
import { dayLabel, dayTitle, findSession, nextSession } from '../features/pedagogy/sessionSteps';

const MONTHS = ['Pulsation et fondamentales', 'Gammes, silences, blues', 'Accords et ternaire', 'Styles', 'Oreille et transposition', 'Autonomie'];

interface ProgrammeScreenProps {
  dataset: CourseDataset;
  progress: CourseProgressState;
  /** Dernière séance ouverte d'ici : on retrouve sa semaine au retour. */
  lastSessionId: string;
  onOpenSession: (sessionId: string) => void;
}

export function ProgrammeScreen({ dataset, progress, lastSessionId, onOpenSession }: ProgrammeScreenProps) {
  const current = nextSession(dataset, progress)?.week ?? dataset.weeks.at(-1)!;
  const shown = findSession(dataset, lastSessionId)?.week ?? current;
  const [openMonth, setOpenMonth] = useState<number | null>(shown.mois);
  const [openWeek, setOpenWeek] = useState<number | null>(shown.semaine);
  const isDone = (id: string) => Boolean(progress.sessions[id]?.declared.completed);

  return (
    <div className="mx-auto max-w-[880px] pb-10 pt-4 sm:pt-8">
      <h1 className="text-[30px] font-bold text-white">Programme</h1>
      <p className="mt-1 text-base text-muted">6 mois, 45 minutes par jour. Tu es à la semaine {current.semaine} sur {dataset.weeks.length}.</p>

      <div className="mt-6 space-y-2">
        {MONTHS.map((title, index) => {
          const month = index + 1;
          const weeks = dataset.weeks.filter((w) => w.mois === month);
          const open = openMonth === month;
          const finished = weeks.filter((w) => w.seances.every((s) => isDone(s.id))).length;
          return (
            <section key={month} className="rounded-[14px] bg-surface">
              <h2>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenMonth(open ? null : month)}
                  className="flex min-h-16 w-full items-center gap-3 px-5 text-left"
                >
                  <span className="min-w-0 flex-1 text-[18px] font-semibold text-white">Mois {month} · {title}</span>
                  <span className="shrink-0 text-sm text-muted">{finished} / {weeks.length}</span>
                  <ChevronDown className={`h-5 w-5 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
              </h2>
              {open && (
                <ul className="divide-y divide-line px-5 pb-3">
                  {weeks.map((week) => {
                    const count = week.seances.filter((s) => isDone(s.id)).length;
                    const expanded = openWeek === week.semaine;
                    const status = count === week.seances.length ? 'Terminée' : count > 0 || week === current ? 'En cours' : '';
                    return (
                      <li key={week.semaine}>
                        <button
                          type="button"
                          aria-expanded={expanded}
                          onClick={() => setOpenWeek(expanded ? null : week.semaine)}
                          className="flex min-h-14 w-full items-center gap-3 py-2 text-left"
                        >
                          <span className="w-6 shrink-0 text-base text-muted">{week.semaine}</span>
                          <span className="min-w-0 flex-1 text-base text-ink">{week.titre}</span>
                          {status && <span className={`shrink-0 text-sm ${status === 'Terminée' ? 'text-success' : 'text-warning'}`}>{status}</span>}
                          <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`} />
                        </button>
                        {expanded && (
                          <div className="pb-4 sm:pl-9">
                            <p className="text-base leading-relaxed text-muted">{week.theme}</p>
                            <ul className="mt-2">
                              {[...week.seances, ...(week.seanceFacultative ? [week.seanceFacultative] : [])].map((s) => (
                                <li key={s.id}>
                                  <button
                                    type="button"
                                    onClick={() => onOpenSession(s.id)}
                                    className="flex min-h-12 w-full items-center gap-3 rounded-lg px-2 text-left text-base text-ink hover:bg-raised"
                                  >
                                    <span className="w-24 shrink-0 text-sm text-muted">{dayLabel(s.id)}</span>
                                    <span className="min-w-0 flex-1">{dayTitle(s.id)}</span>
                                    {isDone(s.id) ? <Check aria-label="Terminé" className="h-5 w-5 text-success" /> : <span className="text-sm text-muted">{s.dureeMin} min</span>}
                                    <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
