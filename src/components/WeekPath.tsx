import { Check, Flag } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CourseWeek } from '../features/pedagogy/courseModel';
import type { CourseProgressState } from '../features/pedagogy/courseProgressStore';
import { dayLabel, dayTitle, weekChallenge, weekSpeed } from '../features/pedagogy/sessionSteps';

interface WeekPathProps {
  week: CourseWeek;
  progress: CourseProgressState;
  /** Séance à faire maintenant. */
  currentId?: string;
  onOpen: (sessionId: string) => void;
}

/** Les jours déjà vus réussis depuis l'ouverture de l'application : seul un jour tout juste terminé trace sa ligne. */
let seen: Set<string> | null = null;

/** Le chemin de la semaine : un but par jour, et le défi au bout, visible dès le premier jour. */
export function WeekPath({ week, progress, currentId, onOpen }: WeekPathProps) {
  const days = [...week.seances, ...(week.seanceFacultative ? [week.seanceFacultative] : [])];
  const doneIds = Object.keys(progress.sessions).filter((id) => progress.sessions[id].declared.completed).join(' ');
  const [fresh] = useState(() => (seen ? doneIds.split(' ').filter((id) => id && !seen!.has(id)) : []));
  useEffect(() => { seen = new Set(doneIds.split(' ')); }, [doneIds]);
  const challenge = weekChallenge(week);
  const speed = weekSpeed(progress, week);
  return (
    <>
      <ol className="mt-3">
        {days.map((s, i) => {
          const done = Boolean(progress.sessions[s.id]?.declared.completed);
          const current = s.id === currentId;
          const isChallenge = s.id.endsWith('-J6');
          const free = s.id.endsWith('-F');
          return (
            <li key={s.id} className="relative">
              {i < days.length - 1 && <span aria-hidden="true" className="absolute bottom-[-14px] left-[25px] top-[42px] w-0.5 bg-line">{done && <span className={`block h-full bg-success ${fresh.includes(s.id) ? 'trace' : ''}`} />}</span>}
              <button
                type="button"
                onClick={() => onOpen(s.id)}
                aria-current={current ? 'step' : undefined}
                className={`flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left ${current ? 'bg-raised' : 'hover:bg-surface'}`}
              >
                <span
                  aria-hidden="true"
                  className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold ${
                    done ? 'border-success bg-success text-bg' : current ? 'border-accent-ink bg-accent text-white' : 'border-control bg-bg text-muted'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : isChallenge ? <Flag className="h-3.5 w-3.5" /> : free ? '♪' : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-base font-semibold ${current ? 'text-white' : 'text-ink'}`}>
                    <span className="sr-only">{free ? '' : `${dayLabel(s.id)} : `}{done ? 'terminé, ' : ''}</span>
                    {free ? 'Jour libre' : dayTitle(s.id)}
                  </span>
                  <span className="block text-sm leading-relaxed text-muted">
                    {isChallenge && challenge ? `${challenge.nom.replace('Défi · ', '')} · de ${challenge.paliers[0]} à ${challenge.paliers.at(-1)} BPM` : s.objectif}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {speed && (
        <p className="mt-3 rounded-xl bg-raised px-4 py-3 text-base text-ink">
          Ta vitesse sur « {speed.name} » : <strong className="text-white">{speed.from} → {speed.to} BPM</strong>
        </p>
      )}
    </>
  );
}
