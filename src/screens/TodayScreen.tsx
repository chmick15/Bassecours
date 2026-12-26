import { readObjectifs } from '../features/pedagogy/objectifs';
import { Check, ChevronRight, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ReplayList } from '../components/ReplayList';
import { WeekPath } from '../components/WeekPath';
import { Gallu } from '../features/gallu/Gallu';
import { galluGreeting, galluTip } from '../features/gallu/galluLines';
import type { CourseDataset, PracticePath } from '../features/pedagogy/courseModel';
import { daysPlayedThisWeek, type CourseProgressState } from '../features/pedagogy/courseProgressStore';
import { closeComeback, comeback, fragileItems, songToReplay, type ReplayItem } from '../features/pedagogy/replay';
import { adviceOf } from '../features/pedagogy/songPlaces';
import { starterDone } from '../features/pedagogy/StarterGuide';
import { buildSessionSteps, dayLabel, dayTitle, loadStep, nextSession } from '../features/pedagogy/sessionSteps';
import type { LibrarySong } from '../lib/libraryStore';
import { ownedSong } from '../lib/songMatch';

interface TodayScreenProps {
  songs: LibrarySong[];
  dataset: CourseDataset;
  progress: CourseProgressState;
  onStart: (sessionId: string) => void;
  onReplay: (item: ReplayItem) => void;
  onProgramme: () => void;
  onStarter: () => void;
  onPractice: (path: PracticePath['id']) => void;
}

export function TodayScreen({ songs, dataset, progress, onStart, onReplay, onProgramme, onStarter, onPractice }: TodayScreenProps) {
  const [touches, setTouches] = useState(0);
  const next = nextSession(dataset, progress);
  const fragile = useMemo(() => fragileItems(dataset, progress), [dataset, progress]);
  const [closed, setClosed] = useState(false);
  const back = useMemo(() => (closed ? null : comeback(dataset, progress)), [dataset, progress, closed]);
  const oldSong = useMemo(() => songToReplay(dataset, progress, nextSession(dataset, progress) ? 14 : 0), [dataset, progress]);
  const total = dataset.weeks.reduce((n, w) => n + w.seances.length, 0);
  const done = dataset.weeks.reduce((n, w) => n + w.seances.filter((s) => progress.sessions[s.id]?.declared.completed).length, 0);

  const practice = (
    <section className="mt-8">
      <h2 className="text-section font-bold text-white">Envie d’autre chose ?</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-secondary" onClick={() => onPractice('rythme')}>Du rythme</button>
        <button type="button" className="btn btn-secondary" onClick={() => onPractice('gammes')}>Une gamme</button>
        <button type="button" className="btn btn-secondary" onClick={() => onPractice('morceaux')}>Un morceau</button>
      </div>
    </section>
  );

  if (!next) {
    const objectifs = readObjectifs().filter((x) => x.trim());
    return (
      <div className="mx-auto max-w-read pb-10 pt-10 text-center">
        <Gallu className="mx-auto w-52" />
        <h1 className="mt-6 text-page font-bold text-white">Tu as terminé les 26 semaines</h1>
        <p className="mx-auto mt-3 max-w-[520px] text-base leading-relaxed text-muted">Bravo. Maintenant, on entretient : un morceau de ton répertoire, un exercice qui résiste, et tes chansons à toi.</p>
        {objectifs.length > 0 && (
          <section className="mx-auto mt-6 max-w-[520px] rounded-xl bg-raised px-5 py-4 text-left">
            <h2 className="text-lead font-semibold text-white">Tes objectifs</h2>
            <ol className="mt-1 list-inside list-decimal space-y-1 text-base leading-relaxed text-ink">{objectifs.map((x, i) => <li key={i}>{x}</li>)}</ol>
          </section>
        )}
        <div className="mt-6 flex flex-col items-center gap-2">
          {oldSong ? (
            <>
              <button type="button" className="btn btn-primary" onClick={() => onReplay(oldSong)}><Play className="h-5 w-5" /> Rejouer « {oldSong.title} »</button>
              <p className="text-sm text-muted">{oldSong.detail}</p>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => onPractice('morceaux')}><Play className="h-5 w-5" /> Jouer un morceau</button>
          )}
          <button type="button" className="btn btn-quiet" onClick={onProgramme}>Rejouer une semaine du programme</button>
        </div>
        <ReplayList title="Pour ne rien perdre" items={fragile.due.slice(0, 3)} all={fragile.all} onOpen={onReplay} />
        <div className="text-left">{practice}</div>
      </div>
    );
  }

  const { week, session } = next;
  const todo = back?.items.find((x) => !x.done);
  const steps = buildSessionSteps(week, session);
  const step = Math.min(loadStep(session.id), steps.length - 1);
  const days = daysPlayedThisWeek(progress);
  const advice = adviceOf(week);
  const starter = done === 0 && step === 0 && !starterDone();
  const line = touches > 0 ? galluTip(touches) : galluGreeting({ progress, day: session.id.split('-')[1], step, beginner: starter, daysThisWeek: days, weekSong: advice && ownedSong(songs, { title: advice.titre, artist: advice.artiste }) });

  return (
    <div className="mx-auto max-w-read pb-10 pt-4 sm:pt-8">
      <div className="flex items-center gap-1 sm:gap-3">
        <Gallu className="-ml-2 w-32 sm:w-52" speech={line} onTouch={() => setTouches((n) => n + 1)} />
        <p aria-live="polite" className="relative rounded-2xl bg-raised px-4 py-3 text-base leading-relaxed text-white sm:px-5 sm:py-4 sm:text-lead">
          <span aria-hidden="true" className="absolute -left-1.5 top-7 h-3.5 w-3.5 rotate-45 bg-raised sm:top-9" />
          {line}
        </p>
      </div>
      <p className="mt-3 text-base text-muted">Semaine {week.semaine} · {dayLabel(session.id)}</p>
      <h1 className="mt-1 text-title font-bold leading-tight text-white sm:text-page">{dayTitle(session.id)}</h1>
      <p className="mt-2 text-base leading-relaxed text-muted">
        {week.titre}. {session.objectif}.
      </p>

      {back && (
        <section className="card mt-6" aria-label="Reprise">
          <h2 className="text-section font-bold text-white">Reprise en douceur, 15 minutes</h2>
          <p className="mt-1 text-base leading-relaxed text-ink">
            {todo ? `Ça fait ${back.days} jours. Retrouve d’abord ce que tu connais, puis reprends ta séance.` : 'Tes mains se souviennent. À toi la séance !'}
          </p>
          <ol className="mt-3 divide-y divide-line">
            {back.items.map((item) => (
              <li key={item.key} className="flex min-h-11 items-center gap-3 py-2 text-base text-ink">
                <span className="min-w-0 flex-1">{item.title}</span>
                {item.done ? <span className="inline-flex shrink-0 items-center gap-1 text-sm text-success"><Check className="h-4 w-4" /> fait</span> : <span className="shrink-0 text-sm text-muted">5 min</span>}
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            {todo && <button type="button" className="btn btn-primary" onClick={() => onReplay(todo)}>{back.items.some((x) => x.done) ? 'Continuer' : 'Commencer la reprise'} <ChevronRight className="h-5 w-5 shrink-0" /></button>}
            <button type="button" className="btn btn-quiet" onClick={() => { closeComeback(); setClosed(true); }}>{todo ? 'Non merci' : 'Fermer'}</button>
          </div>
        </section>
      )}

      {starter && (
        <section className="card mt-6">
          <h2 className="text-section font-bold text-white">Tu n’as jamais joué ?</h2>
          <p className="mt-1 text-base leading-relaxed text-ink">Tenir la basse, l’accorder, poser tes mains et lire une tablature : environ 20 minutes, à faire une seule fois.</p>
          <button type="button" className="btn btn-primary mt-4 w-full sm:w-auto" onClick={onStarter}>Faire mes premiers pas <ChevronRight className="shrink-0 h-5 w-5" /></button>
        </section>
      )}

      <section className="card mt-6">
        <button type="button" className={`btn ${starter || todo ? 'btn-secondary' : 'btn-primary'} w-full sm:w-auto`} onClick={() => onStart(session.id)}>
          {step > 0 ? `Reprendre à l’étape ${step + 1}` : `Commencer ma séance (${session.dureeMin} min)`}
          <ChevronRight className="shrink-0 h-5 w-5" />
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

      <section className="mt-8" aria-label="Ma semaine">
        <h2 className="text-section font-bold text-white">Ton chemin de la semaine</h2>
        <WeekPath week={week} progress={progress} currentId={session.id} onOpen={onStart} />
        <p className="mt-3 text-sm text-muted">
          {days > 0 && `${days} jour${days > 1 ? 's' : ''} joué${days > 1 ? 's' : ''} cette semaine · `}{done} séance{done > 1 ? 's' : ''} terminée{done > 1 ? 's' : ''} sur {total}
        </p>
      </section>

      {practice}

      <ReplayList title="Si tu as 5 minutes de plus" items={[...fragile.due.slice(0, 3), ...(oldSong ? [oldSong] : [])]} all={fragile.all} onOpen={onReplay} />
    </div>
  );
}
