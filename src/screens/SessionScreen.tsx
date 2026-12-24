import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BassTunerStrip } from '../components/BassTunerStrip';
import { ExercisePedagogyGuide } from '../components/ExercisePedagogyGuide';
import { GalluAvatar } from '../components/GalluGuide';
import { Metronome } from '../components/Metronome';
import { RatingBar } from '../components/RatingBar';
import type { ActiveCourseExerciseContext, CourseDataset } from '../features/pedagogy/courseModel';
import {
  getSessionProgress,
  setExerciseOutcome,
  toggleCriterionChecked,
  updateSessionDeclared,
  type CourseProgressState,
  type ExerciseOutcome,
} from '../features/pedagogy/courseProgressStore';
import { EarAndSightLab } from '../features/pedagogy/EarAndSightLab';
import { FREE_SESSION, saveLastStep } from '../features/pedagogy/practicePaths';
import { HighLowEar } from '../features/pedagogy/HighLowEar';
import { LessonQuiz, LessonSteps, quizForDay } from '../features/pedagogy/LessonBoost';
import {
  buildExerciseContext,
  buildSessionSteps,
  dayLabel,
  dayTitle,
  findSession,
  loadStep,
  nextSession,
  saveStep,
  slowerBpm,
  startingBpm,
} from '../features/pedagogy/sessionSteps';
import { BuiltInSong, MonthSong, SongWorkshop } from '../features/pedagogy/SongWorkshop';
import type { LibrarySong } from '../lib/libraryStore';
import type { PassageVersion, SongPassage } from '../lib/songCoach';

interface SessionScreenProps {
  dataset: CourseDataset;
  sessionId: string;
  progress: CourseProgressState;
  onProgressChange: (updater: (prev: CourseProgressState) => CourseProgressState) => void;
  songs: LibrarySong[];
  activeBpm: number;
  onOpenExercise: (ctx: ActiveCourseExerciseContext, bpm: number) => void;
  onCloseExercise: () => void;
  onPlaySong: (song: LibrarySong, range?: { startBar: number; endBar: number; label?: string }) => void;
  onImport: () => void;
  onQuit: () => void;
  onOpenSession: (sessionId: string) => void;
}

interface OpenSong {
  title: string;
  /** Absent pour le morceau fourni avec l'application. */
  passage?: SongPassage;
  versions: { id?: string; title: string; description: string; alphaTex: string; paliers: number[] }[];
  index: number;
}

/** Temps passé dans l'étape, à titre indicatif : rien ne se bloque quand il est écoulé. */
function StepClock({ minutes }: { minutes: number }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  const left = Math.ceil(minutes - seconds / 60);
  return <span className="text-sm text-muted">{left > 0 ? `encore ${left} min` : 'passe quand tu veux'}</span>;
}

export function SessionScreen({
  dataset, sessionId, progress, onProgressChange, songs, activeBpm,
  onOpenExercise, onCloseExercise, onPlaySong, onImport, onQuit, onOpenSession,
}: SessionScreenProps) {
  const found = useMemo(() => findSession(dataset, sessionId), [dataset, sessionId]);
  const steps = useMemo(() => (found ? buildSessionSteps(found.week, found.session) : []), [found]);
  const [index, setIndex] = useState(() => Math.min(loadStep(sessionId), Math.max(0, steps.length - 1)));
  const [openSong, setOpenSong] = useState<OpenSong | null>(null);
  const [helpTex, setHelpTex] = useState(false);
  const [slowed, setSlowed] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const step = steps[index];
  const exercise = step?.kind === 'exercise' ? found?.session.exercices[step.exerciseIndex!] : undefined;

  // Les fonctions du lecteur changent à chaque rendu : on garde la dernière version sans relancer l'exercice.
  const player = useRef({ onOpenExercise, onCloseExercise, progress });
  player.current = { onOpenExercise, onCloseExercise, progress };

  useEffect(() => {
    if (!finished) saveStep(sessionId, index);
    setOpenSong(null);
    setHelpTex(false);
    setSlowed(null);
    window.scrollTo({ top: 0 });
    if (found && exercise) {
      const bpm = startingBpm(player.current.progress, sessionId, exercise);
      player.current.onOpenExercise(buildExerciseContext(found.week, found.session, exercise, bpm), bpm);
    } else {
      player.current.onCloseExercise();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, sessionId, finished]);

  if (!found || !step) {
    return (
      <div className="mx-auto max-w-[720px] pt-10 text-center">
        <p className="text-base text-muted">Cette séance n’existe pas.</p>
        <button type="button" className="btn btn-primary mt-4" onClick={onQuit}>Revenir à aujourd’hui</button>
      </div>
    );
  }

  const { week, session } = found;
  const declared = getSessionProgress(progress, sessionId).declared;
  const go = (to: number) => setIndex(Math.max(0, Math.min(steps.length - 1, to)));

  const launchSong = (song: OpenSong) => {
    const v = song.versions[song.index];
    setOpenSong(song);
    window.scrollTo({ top: 0 });
    onOpenExercise(
      {
        weekNum: week.semaine, sessionId, exerciseName: `${song.title} · ${v.title}`, description: v.description,
        paliers: v.paliers, activeBpm: v.paliers[0], alphaTex: v.alphaTex,
      },
      v.paliers[0]
    );
  };

  const rate = (outcome: ExerciseOutcome) => {
    const ctx = buildExerciseContext(week, session, exercise!);
    onProgressChange((prev) => setExerciseOutcome(prev, sessionId, ctx.exerciseKey!, outcome, ctx.exerciseName, activeBpm));
    // Premier « Trop dur » : on ralentit tout de suite. Au deuxième, on passe à la suite.
    const slower = slowerBpm(exercise!, activeBpm);
    if (outcome === 'difficile' && slowed === null && slower < activeBpm) {
      setSlowed(slower);
      window.scrollTo({ top: 0 });
      onOpenExercise(buildExerciseContext(week, session, exercise!, slower), slower);
      return;
    }
    go(index + 1);
  };

  const mini = week.morceauIntegre;
  const month = dataset.weeks.filter((w) => w.mois === week.mois);
  // Le morceau fourni se joue tous les jours. En dessous : ta chanson du mois (jours 5 et 6), ou la notion de la semaine dans une de tes chansons.
  const monthDay = week.mois > 1 && /-J[56]$/.test(sessionId);
  const launchMini = (i: number) => launchSong({ title: mini!.titre, versions: mini!.versions, index: i });
  const miniId = `m${String(week.semaine).padStart(2, '0')}`;
  // Un morceau joué en séance compte aussi dans l'onglet Morceaux.
  const freeDone = getSessionProgress(progress, FREE_SESSION).declared;
  const rateMini = (outcome: ExerciseOutcome) => {
    const v = openSong!.versions[openSong!.index];
    onProgressChange((prev) => setExerciseOutcome(prev, FREE_SESSION, `${miniId}-${v.id}`, outcome, v.title, activeBpm));
    saveLastStep('morceaux', miniId);
    setOpenSong(null);
    onCloseExercise();
    window.scrollTo({ top: 0 });
  };
  const day = sessionId.split('-').pop() ?? '';
  const sectionNames = (mini?.versions ?? []).filter((v) => v.id.startsWith('section')).map((v) => v.title.split(',')[0].toLowerCase());
  const songTask: Record<string, string> = {
    J1: 'le morceau entier, version simple.',
    J2: `${sectionNames[0] ?? 'la première partie'}, version complète.`,
    J3: `${sectionNames[1] ?? sectionNames[0] ?? 'la partie suivante'}, version complète.`,
    J4: 'la partie qui te résiste le plus, lentement.',
    J5: 'chaque partie, puis le morceau entier, version complète.',
    J6: 'le morceau entier, version complète, sans t’arrêter.',
  };
  const launchPassage = (passage: SongPassage, versions: PassageVersion[], i: number) => launchSong({ title: passage.song.title, passage, versions, index: i });
  const goalsMet = session.criteresReussite.filter((c) => declared.criteriaChecked[c]).length;
  const redoWeek = () => {
    const days = ['J2', 'J3', 'J5', 'J6'].map((d) => sessionId.replace('J6', d));
    onProgressChange((prev) => days.reduce((p, id) => updateSessionDeclared(p, id, { completed: false, criteriaChecked: {} }), prev));
    onOpenSession(days[0]);
  };

  const finish = () => {
    onProgressChange((prev) => updateSessionDeclared(prev, sessionId, { completed: true, completedAt: new Date().toISOString() }));
    saveStep(sessionId, 0);
    setFinished(true);
  };

  if (finished) {
    const next = nextSession(dataset, progress);
    const free = sessionId.endsWith('-J6') ? week.seanceFacultative : null;
    const redo = Boolean(free) && goalsMet < 2;
    return (
      <div className="mx-auto max-w-[720px] px-4 pb-16 pt-16 text-center">
        <GalluAvatar size="xl" pose="play" className="mx-auto" />
        <h1 className="mt-6 text-[30px] font-bold text-white">Séance terminée</h1>
        <p className="mt-3 text-base leading-relaxed text-muted">
          {free
            ? `Demain : jour libre. Repose-toi, ou joue ce qui te plaît. Tu le retrouves dans « Programme », semaine ${week.semaine}.`
            : next
            ? `La prochaine : semaine ${next.week.semaine}, ${dayLabel(next.session.id).toLowerCase()} — ${dayTitle(next.session.id)}.`
            : 'Tu as terminé tout le programme.'}
        </p>
        {redo && (
          <p className="mx-auto mt-4 max-w-[520px] text-base leading-relaxed text-ink">
            Tu as coché {goalsMet} objectif{goalsMet > 1 ? 's' : ''} sur {session.criteresReussite.length}. Tu peux refaire trois jours de cette semaine, ou continuer : c’est toi qui choisis.
          </p>
        )}
        <div className="mt-8 flex flex-col items-center gap-2">
          {redo && <button type="button" className="btn btn-secondary" onClick={redoWeek}>Refaire les jours 2, 3 et 5</button>}
          <button type="button" className="btn btn-primary" onClick={onQuit}>Terminer pour aujourd’hui</button>
          {next && !free && (
            <button type="button" className="btn btn-quiet" onClick={() => onOpenSession(next.session.id)}>Enchaîner sur la prochaine séance</button>
          )}
        </div>
      </div>
    );
  }

  const quiz = step.kind === 'quiz' ? quizForDay(dataset.weeks, week, sessionId) : null;
  const midExercise = steps.filter((s) => s.kind === 'exercise')[1]?.id === step.id;
  const last = index === steps.length - 1;
  const songVersion = openSong?.versions[openSong.index];

  return (
    <>
      <div className="sticky top-0 z-30 -mx-4 bg-bg px-4 pb-3 pt-3 sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-[1120px] items-center gap-3">
          <button type="button" className="btn btn-quiet -ml-2" onClick={onQuit}>
            <X className="h-5 w-5" /> Quitter
          </button>
          <p className="min-w-0 flex-1 truncate text-center text-sm text-muted">
            Étape {index + 1} sur {steps.length} · {step.title}
          </p>
          <StepClock key={step.id} minutes={step.minutes} />
        </div>
        <div className="mx-auto mt-1 flex max-w-[1120px] gap-1" aria-hidden="true">
          {steps.map((s, i) => (
            <span key={s.id} className={`h-1 rounded-full ${i <= index ? 'bg-accent-ink' : 'bg-line'}`} style={{ flex: s.minutes }} />
          ))}
        </div>
      </div>

      <div className={`mx-auto pt-4 ${step.kind === 'exercise' || openSong ? 'max-w-[1120px] pb-4' : 'max-w-[760px] pb-32'}`}>
        {step.kind === 'warmup' && (
          <>
            <section className="mb-7 rounded-xl bg-raised px-5 py-4">
              <h2 className="text-base font-semibold text-white">Aujourd’hui</h2>
              <p className="mt-1 text-base leading-relaxed text-ink">{steps.some((s) => s.kind === 'learn') ? `${session.objectif}.` : session.explication}</p>
              {session.galluTip && <p className="mt-2 text-base leading-relaxed text-muted">{session.galluTip}</p>}
            </section>
            <h1 className="text-[26px] font-bold text-white">Échauffement</h1>
            <ol className="mt-4 space-y-4 text-base leading-relaxed text-ink">
              {session.echauffement.map((w, i) => (
                <li key={w.nom} className="flex gap-3">
                  <span className="text-muted">{i + 1}.</span>
                  <span><strong className="text-white">{w.nom}</strong> ({w.duree}). {w.contenu}</span>
                </li>
              ))}
            </ol>
            <div className="mt-5">
              <BassTunerStrip open expectedNote={null} isRest={false} />
            </div>
            {session.rappelSecurite && <p className="mt-5 text-base leading-relaxed text-muted">{session.rappelSecurite}</p>}
          </>
        )}

        {step.kind === 'learn' && (
          <>
            <h1 className="text-[26px] font-bold text-white">{week.theoryBridge?.conceptTitle ?? week.titre}</h1>
            <p className="mt-3 text-[18px] leading-relaxed text-ink">{session.explication}</p>
            {week.theoryBridge && (
              <p className="mt-4 rounded-xl bg-raised px-4 py-3 text-base font-semibold text-white">{week.theoryBridge.formula}</p>
            )}
            <div className="mt-6"><LessonSteps week={week} /></div>
            <div className="mt-4"><Metronome /></div>
            <details className="mt-6 text-base text-muted">
              <summary className="min-h-11 cursor-pointer py-2 font-semibold text-accent-ink">En savoir plus</summary>
              <p className="leading-relaxed">{week.theoryBridge?.whyItMatters}</p>
              <p className="mt-3 leading-relaxed"><strong className="text-ink">Tes mains : </strong>{session.positionMains}</p>
              {session.ressource && (
                <p className="mt-3">
                  <a href={session.ressource.url} target="_blank" rel="noreferrer" className="text-accent-ink underline">{session.ressource.titre}</a> (en anglais)
                </p>
              )}
            </details>
          </>
        )}

        {step.kind === 'quiz' && quiz && <LessonQuiz key={sessionId} {...quiz} title={step.title} />}

        {exercise && (
          <>
            <h1 className="text-[24px] font-bold text-white">{exercise.nom}</h1>
            <p className="mt-1 max-w-[760px] text-base leading-relaxed text-ink">
              {midExercise && !slowed && 'Repose tes mains une minute avant de commencer. '}
              {exercise.description}
            </p>
            {sessionId === 'S01-J1' && steps.find((x) => x.kind === 'exercise') === step && !slowed && (
              <p className="mt-3 max-w-[760px] rounded-xl bg-raised px-4 py-3 text-base leading-relaxed text-white">
                « Jouer » lance la ligne en boucle, avec un clic. Écoute, puis joue avec elle. Ligne du bas = corde de Mi ; 0 = corde à vide.
              </p>
            )}
            {slowed && (
              <p role="status" className="mt-3 max-w-[760px] rounded-xl bg-raised px-4 py-3 text-base leading-relaxed text-white">
                On ralentit à {slowed} battements par minute. Joue seulement les 2 premières mesures, trois fois. Si c’est une douleur et non une difficulté, arrête-toi.
              </p>
            )}
            {exercise.noteTab && <p className="mt-1 max-w-[760px] text-base text-ink"><span className="text-muted">Repère : </span>{exercise.noteTab}</p>}
            {/-J[12]$/.test(sessionId) && steps.find((s) => s.kind === 'exercise' && !s.title.startsWith('Rappel')) === step && (
              <details className="mt-1 text-base text-ink">
                <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Comment placer tes mains</summary>
                <p className="max-w-[760px] pb-2 leading-relaxed">{session.positionMains}</p>
              </details>
            )}
            <p className="mt-1 max-w-[760px] text-base text-muted">Réussi quand tu y arrives 3 fois de suite : {exercise.critereReussite}{sessionId === 'S01-J1' && ' Réponds ensuite en bas de l’écran pour passer à la suite.'}</p>
            <details className="mt-1 text-base text-muted" onToggle={(e) => setHelpTex(e.currentTarget.open)}>
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Je bloque</summary>
              <ul className="max-w-[760px] space-y-2 pb-3 leading-relaxed">
                {!exercise.nom.startsWith('Rappel') && session.erreursFrequentes.map((e) => (
                  <li key={e.erreur}><strong className="text-ink">{e.erreur} : </strong>{e.solution}</li>
                ))}
                {!exercise.nom.startsWith('Rappel') && <li><strong className="text-ink">Tes mains : </strong>{session.positionMains}</li>}
                <li><strong className="text-ink">Plus facile : </strong>{session.variantes.facile}</li>
                <li><strong className="text-ink">Trop facile ? </strong>{session.variantes.difficile}</li>
              </ul>
              {helpTex && !/tu 3|\\ts|\{[^}]*\b(h|sl)\b|-\.\d/.test(exercise.alphaTex!) && <div className="readable"><ExercisePedagogyGuide alphaTex={exercise.alphaTex!} targetBpm={exercise.paliers.at(-1)} compact /></div>}
            </details>
          </>
        )}

        {step.kind === 'memory' && (
          <>
            <h1 className="text-[26px] font-bold text-white">Sans tablature</h1>
            <p className="mt-4 text-[18px] leading-relaxed text-ink">{week.theoryBridge?.independenceDrill}</p>
            <p className="mt-4 text-base leading-relaxed text-muted">Cherche sur ta basse, de mémoire. Si tu bloques, passe à l’étape suivante et réessaie demain.</p>
            <div className="mt-5"><Metronome /></div>
          </>
        )}

        {step.kind === 'ear' && (
          <>
            <h1 className="text-[26px] font-bold text-white">Oreille</h1>
            <p className="mt-3 text-[18px] leading-relaxed text-ink">{week.theoryBridge?.earFocus}</p>
            <p className="mt-2 text-base text-muted">{week.semaine < 4 ? 'Ensuite, réponds aux 10 questions ci-dessous.' : 'Ensuite, écoute deux notes et choisis l’écart qui les sépare : c’est un intervalle. Fais-en 10, puis passe à l’étape suivante.'}</p>
            <div className="readable mt-5">{week.semaine < 4 ? <HighLowEar /> : <EarAndSightLab week={week.semaine} />}</div>
          </>
        )}

        {step.kind === 'song' && !openSong && (
          <>
            {session.defi && (
              <section className="mb-7 rounded-xl bg-raised px-5 py-4">
                <h2 className="text-base font-semibold text-white">Défi de fin de mois</h2>
                <p className="mt-1 text-base leading-relaxed text-ink">{session.defi}</p>
              </section>
            )}
            {mini && <BuiltInSong mini={mini} today={songTask[day]} isDone={(id) => Boolean(freeDone.exercisesCompleted[`${miniId}-${id}`])} onLaunch={launchMini} />}
            {week.semaine === 1 ? (
              <p className="mt-8 text-base leading-relaxed text-ink"><strong className="text-white">Et une vraie chanson. </strong>{week.morceau?.nom} : {week.morceau?.note}</p>
            ) : (
              <div className="mt-10">
                {monthDay ? (
                  <MonthSong week={week} songs={songs} rank={month.indexOf(week)} weeksInMonth={month.length} onPlaySong={onPlaySong} onImport={onImport} onLaunch={launchPassage} />
                ) : (
                  <SongWorkshop week={week} songs={songs} second={Boolean(mini)} onPlaySong={onPlaySong} onImport={onImport} onLaunch={launchPassage} />
                )}
              </div>
            )}
          </>
        )}
        {openSong && songVersion && (
          <>
            <button type="button" className="btn btn-quiet -ml-2" onClick={() => { setOpenSong(null); onCloseExercise(); }}>
              <ArrowLeft className="h-5 w-5" /> Toutes les versions
            </button>
            <h1 className="text-[24px] font-bold text-white">{openSong.title} : {songVersion.title.toLowerCase()}</h1>
            <p className="mt-1 max-w-[760px] text-base leading-relaxed text-ink">{songVersion.description}</p>
          </>
        )}

        {step.kind === 'free' && (
          <>
            <h1 className="text-[26px] font-bold text-white">Jeu libre</h1>
            <p className="mt-4 text-[18px] leading-relaxed text-ink">{session.explication}</p>
            {songs.some((s) => !s.deletedAt) && (
              <ul className="mt-5 divide-y divide-line">
                {songs.filter((s) => !s.deletedAt).slice(0, 6).map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => onPlaySong(s)} className="flex min-h-12 w-full items-center text-left text-base text-ink hover:text-white">{s.title}</button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {step.kind === 'review' && (
          <>
            <h1 className="text-[26px] font-bold text-white">Bilan</h1>
            <p className="mt-2 text-base text-muted">{sessionId.endsWith('-J6') ? 'Coche ce que tu sais faire aujourd’hui.' : 'Coche ce qui est vrai aujourd’hui.'}</p>
            <ul className="mt-4 space-y-1">
              {session.criteresReussite.map((c) => (
                <li key={c}>
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base text-ink">
                    <input type="checkbox" className="h-5 w-5 accent-accent" checked={Boolean(declared.criteriaChecked[c])} onChange={() => onProgressChange((prev) => toggleCriterionChecked(prev, sessionId, c))} />
                    {c}
                  </label>
                </li>
              ))}
            </ul>
            <label className="mt-5 block text-base text-ink">
              À reprendre la prochaine fois (facultatif)
              <textarea
                rows={2}
                value={declared.notes}
                onChange={(e) => onProgressChange((prev) => updateSessionDeclared(prev, sessionId, { notes: e.target.value }))}
                className="mt-2 w-full rounded-xl border border-control bg-surface px-4 py-3 text-base text-white"
              />
            </label>
            {sessionId.endsWith('-J6') && <p className="mt-4 text-base leading-relaxed text-muted">{session.application}</p>}
          </>
        )}
      </div>

      <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface">
        <div className="mx-auto flex min-h-[72px] max-w-[1120px] items-center justify-between gap-2 px-4 sm:px-6">
          <button type="button" className="btn btn-quiet -ml-2" disabled={index === 0} onClick={() => go(index - 1)} aria-label="Étape précédente">
            <ArrowLeft className="h-5 w-5" />
            <span className="hidden sm:inline">Précédent</span>
          </button>
          {exercise ? (
            <RatingBar onRate={rate} />
          ) : openSong ? (
            !openSong.passage ? (
              <RatingBar onRate={rateMini} />
            ) : openSong.index < openSong.versions.length - 1 ? (
              <button type="button" className="btn btn-primary" onClick={(e) => { e.currentTarget.blur(); launchSong({ ...openSong, index: openSong.index + 1 }); }}>
                Version suivante <ArrowRight className="h-5 w-5" />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => onPlaySong(openSong.passage!.song, { startBar: openSong.passage!.startBar, endBar: openSong.passage!.endBar })}>
                Avec la musique <ArrowRight className="h-5 w-5" />
              </button>
            )
          ) : (
            <button type="button" className="btn btn-primary" onClick={last ? finish : () => go(index + 1)}>
              {last ? 'Terminer la séance' : 'Étape suivante'}
              {!last && <ArrowRight className="h-5 w-5" />}
            </button>
          )}
        </div>
      </footer>
    </>
  );
}
