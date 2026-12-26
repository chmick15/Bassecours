import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BassTunerStrip } from '../components/BassTunerStrip';
import { ExercisePedagogyGuide } from '../components/ExercisePedagogyGuide';
import { Gallu } from '../features/gallu/Gallu';
import { galluReact } from '../features/gallu/galluBus';
import { Metronome } from '../components/Metronome';
import { RatingBar } from '../components/RatingBar';
import { GestureGuide } from '../components/GestureGuide';
import { RhythmFigures } from '../components/RhythmFigures';
import { RhythmGuide } from '../components/RhythmGuide';
import { FingerBar, type FingerChoice } from '../components/FingerLegend';
import { RealSong } from '../components/RealSong';
import { NeckGuide } from '../components/NeckGuide';
import { GridGuide } from '../components/GridGuide';
import { NuanceGuide } from '../components/NuanceGuide';
import { PlanGuide } from '../components/PlanGuide';
import { ShapeGuide } from '../components/ShapeGuide';
import { StepGuide } from '../components/StepGuide';
import { OWN_SONG_KEY, readOwnSong } from '../features/pedagogy/ownSong';
import { Objectifs } from '../components/Objectifs';
import { readRepertoire } from '../features/pedagogy/repertoire';
import { ComposeGuide } from '../components/ComposeGuide';
import { Repertoire, type RepertoireSong } from '../components/Repertoire';
import { StaffHelp } from '../components/StaffHelp';
import { ReplayList } from '../components/ReplayList';
import { RhythmLegend } from '../components/RhythmLegend';
import { songToReplay, type ReplayItem } from '../features/pedagogy/replay';
import { bassOnly, firstSeen, signsOf, withoutFingers } from '../features/pedagogy/rhythmSigns';
import type { ActiveCourseExerciseContext, CourseDataset, PracticePath } from '../features/pedagogy/courseModel';
import {
  dueQuizKeys,
  getSessionProgress,
  recordEarAnswer,
  recordEarScore,
  recordQuizAnswer,
  latestReviews,
  setExerciseOutcome,
  sourceKey,
  toggleCriterionChecked,
  updateSessionDeclared,
  type CourseProgressState,
  type ExerciseOutcome,
} from '../features/pedagogy/courseProgressStore';
import { EarTrainer } from '../features/pedagogy/EarTrainer';
import { FREE_SESSION, saveLastStep } from '../features/pedagogy/practicePaths';
import { LessonQuiz, LessonSteps, quizForDay } from '../features/pedagogy/LessonBoost';
import {
  buildExerciseContext,
  buildSessionSteps,
  dayLabel,
  dayToRedo,
  dayTitle,
  findSession,
  isMonthCheck,
  loadStep,
  memoryKeyOf,
  memoryToRedo,
  playedOnce,
  monthBefore,
  monthCheckBpm,
  monthReport,
  nextSession,
  saveStep,
  shortTitle,
  slowerBpm,
  startingBpm,
  weekChallenge,
  withFragileRecall,
} from '../features/pedagogy/sessionSteps';
import { BuiltInSong, Steps, MonthSong, SongWorkshop } from '../features/pedagogy/SongWorkshop';
import { clickCounts } from '../lib/clickGuard';
import type { LibrarySong } from '../lib/libraryStore';
import type { PassageVersion, SongPassage } from '../lib/songCoach';
import { ownedSong } from '../lib/songMatch';

interface SessionScreenProps {
  dataset: CourseDataset;
  sessionId: string;
  /** Étape demandée par la recherche : on regarde, sans déplacer la reprise de la séance. */
  startStep?: number;
  progress: CourseProgressState;
  onProgressChange: (updater: (prev: CourseProgressState) => CourseProgressState) => void;
  songs: LibrarySong[];
  activeBpm: number;
  fingers: FingerChoice;
  onOpenExercise: (ctx: ActiveCourseExerciseContext, bpm: number) => void;
  onCloseExercise: () => void;
  onPlaySong: (song: LibrarySong, range?: { startBar: number; endBar: number; label?: string }) => void;
  onImport: () => void;
  onQuit: () => void;
  onOpenSession: (sessionId: string) => void;
  onPractice: (path: PracticePath['id']) => void;
  onReplay: (item: ReplayItem) => void;
}

interface OpenSong {
  title: string;
  /** Absent pour le morceau fourni avec l'application. */
  passage?: SongPassage;
  /** Semaine du morceau fourni, quand ce n'est pas celle de la séance. */
  week?: number;
  /** Joué au concert : une seule fois, du début à la fin. */
  concert?: boolean;
  /** Joué pour son répertoire, semaine 24 ; `cache` : de mémoire, partition fermée. */
  repertoire?: { id: string; cache: boolean };
  /** Écouté pour répondre à une question d'oreille : la tablature reste cachée, et rien n'est noté. */
  ecoute?: boolean;
  versions: { id?: string; title: string; description: string; alphaTex: string; paliers: number[] }[];
  index: number;
}

const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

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
  dataset, sessionId, startStep, progress, onProgressChange, songs, activeBpm, fingers,
  onOpenExercise, onCloseExercise, onPlaySong, onImport, onQuit, onOpenSession, onPractice, onReplay,
}: SessionScreenProps) {
  const found = useMemo(() => {
    const base = findSession(dataset, sessionId);
    // Choisi à l'ouverture de la séance : répondre ne doit pas changer l'exercice en cours.
    return base && { week: base.week, session: withFragileRecall(dataset, progress, base.week, base.session) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, sessionId]);
  const steps = useMemo(() => (found ? buildSessionSteps(found.week, found.session) : []), [found]);
  const [index, setIndex] = useState(() => Math.min(startStep ?? loadStep(sessionId), Math.max(0, steps.length - 1)));
  const [openSong, setOpenSong] = useState<OpenSong | null>(null);
  const [helpTex, setHelpTex] = useState(false);
  const [slowed, setSlowed] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  /** Vitesse de la dernière fois et vitesse proposée, relevées à l'ouverture de l'exercice. */
  const [speed, setSpeed] = useState<{ before?: number; now: number; check?: boolean } | null>(null);
  const [menu, setMenu] = useState(false);
  /** Le geste est à l'écran ; le lecteur n'arrive qu'après. */
  const [showing, setShowing] = useState(false);
  /** Le geste à l'écran, quand on le regarde. */
  const [seen, setSeen] = useState({ at: '', i: 0 });
  const place = `${sessionId}/${index}`;
  // Rattaché à son étape : en changeant d'exercice, on repart toujours du premier geste, dès le premier affichage.
  const gesture = seen.at === place ? seen.i : 0;
  /** Morceaux déjà joués à ce concert. */
  const [played, setPlayed] = useState<number[]>([]);
  /** Versions du morceau jouées pendant cette séance. */
  const [playedToday, setPlayedToday] = useState<string[]>([]);
  const seenFirst = useMemo(() => firstSeen(dataset), [dataset]);
  const [earAtStart] = useState(() => progress.ear?.scores[Number(sessionId.slice(1, 3))] ?? 10);
  const step = steps[index];
  const exercise = step?.kind === 'exercise' ? found?.session.exercices[step.exerciseIndex!] : undefined;

  // Les fonctions du lecteur changent à chaque rendu : on garde la dernière version sans relancer l'exercice.
  const player = useRef({ onOpenExercise, onCloseExercise, progress });
  player.current = { onOpenExercise, onCloseExercise, progress };

  useEffect(() => {
    if (!finished && startStep === undefined) saveStep(sessionId, index);
    setOpenSong(null);
    setHelpTex(false);
    setSlowed(null);
    setMenu(false);
    window.scrollTo({ top: 0 });
    if (found && exercise) {
      const saved = player.current.progress;
      const check = isMonthCheck(found.week, exercise.id);
      const bpm = check ? monthCheckBpm(saved, exercise) : startingBpm(saved, sessionId, exercise);
      setSpeed({ before: check ? monthBefore(saved, found.week) ?? undefined : latestReviews(saved).get(sourceKey(sessionId, exercise.id))?.bpm, now: bpm, check });
      setShowing(Boolean(exercise.guide));
      if (exercise.guide) player.current.onCloseExercise();
      else player.current.onOpenExercise(buildExerciseContext(found.week, found.session, exercise, bpm), bpm);
    } else {
      setShowing(false);
      player.current.onCloseExercise();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, sessionId, finished]);

  if (!found || !step) {
    return (
      <div className="mx-auto max-w-read pt-10 text-center">
        <p className="text-base text-muted">Cette séance n’existe pas.</p>
        <button type="button" className="btn btn-primary mt-4" onClick={onQuit}>Revenir à aujourd’hui</button>
      </div>
    );
  }

  const { week, session } = found;
  const declared = getSessionProgress(progress, sessionId).declared;
  const go = (to: number) => setIndex(Math.max(0, Math.min(steps.length - 1, to)));

  /** Du geste au lecteur, et retour. */
  const startPlaying = () => {
    const bpm = speed?.now ?? exercise!.paliers[0];
    setShowing(false);
    window.scrollTo({ top: 0 });
    onOpenExercise(buildExerciseContext(week, session, exercise!, bpm), bpm);
  };
  const seeGesture = (i: number) => { if (!showing) onCloseExercise(); setShowing(true); setSeen({ at: place, i }); window.scrollTo({ top: 0 }); };
  const closeSong = () => { setOpenSong(null); onCloseExercise(); window.scrollTo({ top: 0 }); };
  const gestures = exercise?.guide?.gestes ?? [];
  /** Un seul « Précédent » : le geste d'avant, la page du morceau, puis l'étape d'avant. */
  const back = () => {
    if (openSong) closeSong();
    else if (gestures.length && !showing) seeGesture(gestures.length - 1);
    else if (showing && gesture > 0) seeGesture(gesture - 1);
    else go(index - 1);
  };

  const songId = (n: number) => `m${String(n).padStart(2, '0')}`;
  const miniId = songId(week.semaine);

  const launchSong = (song: OpenSong) => {
    const v = song.versions[song.index];
    // Le morceau fourni retient ta vitesse, comme les exercices. Un passage importé n'est pas noté : il part du plus lent.
    const key = song.passage ? null : `${songId(song.week ?? week.semaine)}-${v.id}`;
    const bpm = key ? startingBpm(progress, FREE_SESSION, { id: key, paliers: v.paliers }) : v.paliers[0];
    const last = key ? latestReviews(progress).get(sourceKey(FREE_SESSION, key))?.bpm : undefined;
    setOpenSong(song);
    setSpeed({ before: last, now: bpm });
    window.scrollTo({ top: 0 });
    onOpenExercise(
      {
        weekNum: week.semaine, sessionId, exerciseName: `${song.title} · ${v.title}`, description: v.description,
        paliers: v.paliers.includes(bpm) ? v.paliers : [...v.paliers, bpm].sort((a, b) => a - b), activeBpm: bpm, alphaTex: v.alphaTex, once: song.concert || song.ecoute || Boolean(song.repertoire), hidden: song.ecoute || song.repertoire?.cache,
      },
      bpm
    );
  };

  const rate = (outcome: ExerciseOutcome) => {
    const ctx = buildExerciseContext(week, session, exercise!);
    onProgressChange((prev) => setExerciseOutcome(prev, exercise!.origine ?? sessionId, ctx.exerciseKey!, outcome, ctx.exerciseName, activeBpm));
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
  const advice = session.guidee?.chanson;
  const weekSong = useMemo(() => advice && ownedSong(songs, { title: advice.titre, artist: advice.artiste }), [songs, advice]);
  const oldSong = step.kind === 'free' ? songToReplay(dataset, progress) : null;
  const monthDay = week.mois > 1 && (/-J[56]$/.test(sessionId) || Boolean(session.chanson));
  const launchMini = (i: number) => launchSong({ title: mini!.titre, versions: mini!.versions, index: i });
  // Un morceau joué en séance compte aussi dans l'onglet Morceaux.
  const freeDone = getSessionProgress(progress, FREE_SESSION).declared;
  const rateMini = (outcome: ExerciseOutcome) => {
    const v = openSong!.versions[openSong!.index];
    const songWeek = openSong!.week ?? week.semaine;
    onProgressChange((prev) => setExerciseOutcome(prev, FREE_SESSION, `${songId(songWeek)}-${v.id}`, outcome, v.title, activeBpm));
    if (openSong!.repertoire) setPlayedRepertoire((list) => [...list, openSong!.repertoire!.id]);
    else if (openSong!.concert) setPlayed((list) => [...list.filter((n) => n !== songWeek), songWeek]);
    else { saveLastStep('morceaux', miniId); setPlayedToday((list) => [...list.filter((id) => id !== v.id), v.id!]); }
    setOpenSong(null);
    onCloseExercise();
    window.scrollTo({ top: 0 });
  };
  const day = sessionId.split('-').pop() ?? '';
  const sectionNames = (mini?.versions ?? []).filter((v) => v.id.startsWith('section')).map((v) => lowerFirst(v.title.split(',')[0]));
  const songTask: Record<string, string> = {
    J1: 'le morceau entier, version simple.',
    J2: `${sectionNames[0] ?? 'la première partie'}, version complète.`,
    J3: `${sectionNames[1] ?? sectionNames[0] ?? 'la partie suivante'}, version complète.`,
    J4: 'la partie qui te résiste le plus, lentement.',
    J5: 'la version simple (4 min), chaque partie en boucle (8 min), puis le morceau entier (6 min). S’il reste 5 minutes : une chanson à toi.',
    J6: 'le morceau entier, version complète, sans t’arrêter.',
  };
  /** Dans l'ordre choisi pour la séance : en semaine 20, on cherche sans la basse avant de vérifier. */
  const todayVersions = (session.guidee?.versions ?? []).flatMap((id) => (mini?.versions ?? []).map((v, i) => ({ ...v, i })).filter((v) => v.id === id));
  /** « Jouer le pont », « Jouer la grille 1 » : le vrai nom de la partie, tel qu'il est écrit dans le morceau. */
  const [ownSong, setOwnSong] = useState(() => readOwnSong());
  const chooseOwnSong = (own: boolean) => {
    setOwnSong(own);
    // Le choix vaut pour les six jours.
    try { window.localStorage.setItem(OWN_SONG_KEY, own ? '1' : '0'); } catch { /* le choix reste valable pour cette visite */ }
  };
  /** Semaines 24 et 25 : deux parties, une seule à l'écran. Vrai : la seconde. */
  const [newSong, setNewSong] = useState(false);
  const [playedRepertoire, setPlayedRepertoire] = useState<string[]>([]);
  const repertoireSongs = (): RepertoireSong[] => [
    ...dataset.weeks.filter((w) => w.semaine <= week.semaine && w.morceauIntegre).map((w): RepertoireSong => {
      const { titre, style, versions } = w.morceauIntegre!;
      const id = songId(w.semaine);
      // La version complète si elle est déjà réussie ; sinon la simple.
      const i = Math.max(0, versions.findIndex((v) => v.id === 'entier' && freeDone.exercisesCompleted[`${id}-${v.id}`]));
      return { id, titre, style, detail: versions[i].id === 'entier' ? 'version complète' : 'version simple', play: () => launchSong({ title: titre, versions, index: i, week: w.semaine, repertoire: { id, cache: day !== 'J1' } }) };
    }),
    ...songs.filter((s) => !s.deletedAt).map((s): RepertoireSong => ({ id: `s:${s.id}`, titre: s.title, style: 'une chanson à toi', detail: 'la vraie ligne', play: () => { setPlayedRepertoire((list) => [...list, `s:${s.id}`]); onPlaySong(s); } })),
  ];
  /** Le concert : les morceaux du mois ; à la toute fin, le répertoire choisi en semaine 24, puis le dernier morceau. */
  const finale = week.semaine === 26;
  const kept = finale ? readRepertoire() : [];
  const keptWeeks = kept.flatMap((id) => dataset.weeks.filter((w) => w !== week && songId(w.semaine) === id));
  const concertWeeks = (keptWeeks.length ? [...keptWeeks, week] : month).filter((w) => w.morceauIntegre);
  const concertSongs = kept.some((id) => id.startsWith('s:')) ? repertoireSongs().filter((s) => s.id.startsWith('s:') && kept.includes(s.id)) : [];
  const songButton = (v: { id?: string; title: string }) => {
    const part = lowerFirst(v.title.split(',')[0]);
    return v.id?.startsWith('section') ? `Jouer ${/^(grille|montée|pause)/.test(part) ? 'la' : 'le'} ${part}` : 'Jouer le morceau entier';
  };
  const today = session.chanson ? 'seulement s’il te reste du temps après ta chanson.' : songTask[day];
  /** Les versions du jour ont leurs numéros en haut, et « Précédent » ramène à la liste. */
  const severalVersions = Boolean(openSong && !openSong.passage && !openSong.concert && !openSong.ecoute && !openSong.repertoire && session.guidee && todayVersions.length > 1);
  const launchPassage = (passage: SongPassage, versions: PassageVersion[], i: number) => launchSong({ title: passage.song.title, passage, versions, index: i });
  /** Reprendre un seul jour, puis retenter le défi. */
  const redoDay = (id: string) => {
    onProgressChange((prev) => [id, sessionId].reduce((p, x) => updateSessionDeclared(p, x, { completed: false, criteriaChecked: {} }), prev));
    saveStep(id, 0);
    onOpenSession(id);
  };

  const finish = () => {
    onProgressChange((prev) => updateSessionDeclared(prev, sessionId, { completed: true, completedAt: new Date().toISOString() }));
    saveStep(sessionId, 0);
    setFinished(true);
    galluReact('bravo');
  };

  if (finished) {
    const next = nextSession(dataset, progress);
    const free = sessionId.endsWith('-J6') ? week.seanceFacultative : null;
    const redo = free ? dayToRedo(progress, week) : null;
    const report = free ? monthReport(progress, week) : null;
    return (
      <div className="mx-auto max-w-read px-4 pb-16 pt-16 text-center">
        <Gallu className="mx-auto w-56" />
        <h1 className="mt-6 text-page font-bold text-white">{finale && free ? 'Six mois. Bravo !' : 'Séance terminée'}</h1>
        <p className="mt-3 text-base leading-relaxed text-muted">
          {free && finale
            ? 'Tu as commencé avec quatre cordes à vide. Tu viens de donner un concert. La suite est à toi. Si tu as écrit tes objectifs, ils t’attendent sur l’accueil.'
            : free
            ? `Demain : jour libre. Repose-toi, ou joue ce qui te plaît. Tu le retrouves dans « Programme », semaine ${week.semaine}.`
            : next
            ? `La prochaine : semaine ${next.week.semaine}, ${dayLabel(next.session.id).toLowerCase()} — ${dayTitle(next.session.id)}.`
            : 'Tu as terminé tout le programme.'}
        </p>
        {report && (
          <section className="mx-auto mt-6 max-w-[520px] rounded-xl bg-raised px-5 py-4">
            <h2 className="text-lead font-semibold text-white">Ton mois {report.month}</h2>
            <p className="mt-1 text-base leading-relaxed text-ink">« {report.name} »</p>
            <p className="mt-1 text-section font-bold text-white">{report.before ? `${report.before} → ${report.now} BPM` : `Réussi à ${report.now} BPM`}</p>
            {!report.before && <p className="mt-1 text-base text-muted">La première fois, tu ne l’avais pas encore réussi.</p>}
          </section>
        )}
        {redo && (
          <p className="mx-auto mt-4 max-w-[520px] text-base leading-relaxed text-ink">
            Le défi résiste encore, c’est normal. {redo.reason} Tu peux reprendre un seul jour, puis le retenter, ou continuer : c’est toi qui choisis.
          </p>
        )}
        <div className="mt-8 flex flex-col items-center gap-2">
          {redo && <button type="button" className="btn btn-secondary" onClick={() => redoDay(redo.sessionId)}>Reprendre le {dayLabel(redo.sessionId).toLowerCase()}</button>}
          <button type="button" className="btn btn-primary" onClick={onQuit}>Terminer pour aujourd’hui</button>
          {next && !free && (
            <button type="button" className="btn btn-quiet" onClick={() => onOpenSession(next.session.id)}>Enchaîner sur la prochaine séance</button>
          )}
        </div>
      </div>
    );
  }

  const memoryKey = memoryKeyOf(week.semaine);
  const oldMemory = day === 'J3' && step.kind === 'memory' ? memoryToRedo(dataset, progress, week.semaine) : null;
  const memoryBefore = day === 'J5' ? getSessionProgress(progress, `${sessionId.slice(0, 3)}-J3`).declared.exerciseOutcomes[memoryKey] : undefined;
  const rateMemory = (outcome: ExerciseOutcome) => {
    onProgressChange((prev) => setExerciseOutcome(prev, sessionId, memoryKey, outcome, 'Sans tablature'));
    go(index + 1);
  };
  // Ce que tu avais noté à la fin de ta dernière séance.
  const lastDone = dataset.weeks.flatMap((w) => w.seances).map((x) => progress.sessions[x.id]?.declared).filter((d) => d?.completed && d !== declared).sort((a, b) => Date.parse(b!.completedAt ?? '') - Date.parse(a!.completedAt ?? ''))[0];
  // Sans note écrite, on reprend une case laissée vide, si le bilan a été rempli.
  const checked = lastDone?.criteriaChecked ?? {};
  const lastSession = lastDone && dataset.weeks.flatMap((w) => w.seances).find((x) => progress.sessions[x.id]?.declared === lastDone);
  const lastUnchecked = Object.values(checked).some(Boolean) ? lastSession?.criteresReussite.find((c) => !checked[c]) : undefined;
  const toRedo = lastDone?.notes.trim() || lastUnchecked;
  // Une lecture à vue ou un défi se joue une fois ; le reste se répète.
  const once = Boolean(exercise && playedOnce(exercise));
  // « Au moins 3 réponses sur 4 » : on compte les réponses, pas les boucles.
  const counted = /^Au moins \d/.test(exercise?.critereReussite ?? '');
  const isReading = Boolean(exercise?.id.endsWith('-lecture')) && week.semaine >= 3;
  const earToRedo = /-J[56]$/.test(sessionId) && earAtStart < 6;
  const isChallenge = Boolean(exercise?.id.endsWith('defi'));
  const challenge = weekChallenge(week);
  const quiz = step.kind === 'quiz' ? quizForDay(dataset.weeks, week, sessionId, dueQuizKeys(progress)) : null;
  const midExercise = steps.filter((s) => s.kind === 'exercise')[1]?.id === step.id;
  const last = index === steps.length - 1;
  const songVersion = openSong?.versions[openSong.index];

  return (
    <>
      <div className="sticky top-0 z-30 -mx-4 bg-bg px-4 pb-3 pt-3 sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-wide items-center gap-3">
          <button type="button" className="btn btn-quiet -ml-2" onClick={onQuit}>
            <X className="h-5 w-5" /> Quitter
          </button>
          <button type="button" aria-expanded={menu} aria-label={`Étape ${index + 1} sur ${steps.length} : ${step.title}. Voir toutes les étapes`} onClick={() => setMenu((v) => !v)} className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 text-sm text-muted hover:text-white">
            <span className="truncate"><span className="text-ink"><span className="sm:hidden">Sem. {week.semaine}, {dayLabel(sessionId).toLowerCase()}</span><span className="hidden sm:inline">Semaine {week.semaine}, {dayLabel(sessionId).toLowerCase()}</span></span> · étape {index + 1} sur {steps.length}<span className="hidden sm:inline"> · {step.title}</span></span>
            <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${menu ? 'rotate-180' : ''}`} />
          </button>
          <StepClock key={step.id} minutes={step.minutes} />
        </div>
        <nav className="mx-auto -mb-2 flex max-w-wide gap-1" aria-label="Aller à une étape">
          {steps.map((s, i) => (
            <button key={s.id} type="button" title={s.title} aria-label={`Étape ${i + 1} : ${s.title}`} aria-current={i === index ? 'step' : undefined} onClick={() => (i === index ? openSong && closeSong() : go(i))} className={`group min-h-11 min-w-0 flex-1 text-sm hover:text-white ${i === index ? 'font-bold text-white' : 'text-muted'}`}>
              <span className={`mb-1.5 block h-1 rounded-full ${i <= index ? 'bg-accent-ink' : 'bg-line group-hover:bg-muted'}`} />
              <span className="md:hidden">{i + 1}</span>
              <span className="hidden truncate md:block">{shortTitle(steps, i)}</span>
            </button>
          ))}
        </nav>
        {menu && (
          <ol className="mx-auto mt-2 max-h-[70vh] max-w-[560px] overflow-auto rounded-xl bg-raised p-2" aria-label="Étapes de la séance">
            {steps.map((s, i) => (
              <li key={s.id}>
                <button type="button" aria-current={i === index ? 'step' : undefined} onClick={() => (i === index ? setMenu(false) : go(i))} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-base ${i === index ? 'bg-accent text-white' : 'text-ink hover:bg-surface'}`}>
                  <span className="w-5 shrink-0 text-sm">{i + 1}</span>
                  <span className="min-w-0 flex-1 py-1">{s.title}</span>
                  <span className="shrink-0 text-sm">{s.minutes} min</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className={`mx-auto ${showing ? 'pt-1' : 'pt-4'} ${(step.kind === 'exercise' && !showing) || openSong ? 'max-w-wide pb-4' : 'max-w-read pb-32'}`}>
        {gestures.length > 0 && (
          <nav className="mb-2 flex flex-wrap items-center gap-1.5 sm:gap-2" aria-label="Dans cet exercice">
            <span className="mr-1 text-base text-muted">{exercise!.guide!.suite.portee ? 'Portée' : 'Geste'}</span>
            {gestures.map((g, i) => (
              <button key={i} type="button" title={g.titre} aria-label={`${exercise!.guide!.suite.portee ? 'Étape' : 'Geste'} ${i + 1} : ${g.titre}`} aria-current={showing && i === gesture ? 'step' : undefined} onClick={() => seeGesture(i)} className={`min-h-11 min-w-11 rounded-lg text-base font-semibold ${showing && i === gesture ? 'bg-accent text-white' : 'bg-raised text-ink hover:text-white'}`}>{i + 1}</button>
            ))}
            <button type="button" aria-current={showing ? undefined : 'step'} onClick={() => showing && startPlaying()} className={`min-h-11 rounded-lg px-3 text-base font-semibold sm:px-4 ${showing ? 'bg-raised text-ink hover:text-white' : 'bg-accent text-white'}`}>Jouer</button>
          </nav>
        )}

        {openSong && severalVersions && (
          <nav className="mb-3 flex flex-wrap items-center gap-2" aria-label="Dans ce morceau">
            <span className="mr-1 text-base text-muted">Version</span>
            {todayVersions.map((v, k) => (
              <button key={v.i} type="button" title={v.title} aria-label={`Version ${k + 1} : ${v.title}${playedToday.includes(v.id!) ? ', jouée' : ''}`} aria-current={v.i === openSong.index ? 'step' : undefined} onClick={() => v.i !== openSong.index && launchMini(v.i)} className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg px-3 text-base font-semibold ${v.i === openSong.index ? 'bg-accent text-white' : 'bg-raised text-ink hover:text-white'}`}>{k + 1}{playedToday.includes(v.id!) && <Check className="h-4 w-4" />}</button>
            ))}
          </nav>
        )}

        {step.kind === 'warmup' && (
          <>
            <section className="mb-7 rounded-xl bg-raised px-5 py-4">
              <h2 className="text-lead font-semibold text-white">Aujourd’hui</h2>
              <p className="mt-1 text-base leading-relaxed text-ink">{session.guidee?.aujourdhui ?? (steps.some((s) => s.kind === 'learn') ? `${session.objectif}.` : session.explication)}</p>
              {toRedo && <p className="mt-3 text-base leading-relaxed text-white"><strong>{lastDone?.notes.trim() ? 'Tu voulais reprendre : ' : 'Pas encore coché la dernière fois : '}</strong>{toRedo}</p>}
              {session.galluTip && <p className="mt-2 text-base leading-relaxed text-muted">{session.galluTip}</p>}
            </section>
            {challenge && sessionId.endsWith('-J1') && (
              <p className="-mt-3 mb-7 px-5 text-base leading-relaxed text-muted">Dans 5 jours, tu joueras le défi de la semaine : « {challenge.nom.replace('Défi · ', '')} ». Chaque jour t’en rapproche.</p>
            )}
            <h1 className="text-title font-bold text-white">Échauffement</h1>
            <ol className="mt-4 space-y-4 text-base leading-relaxed text-ink">
              {session.echauffement.map((w, i) => (
                <li key={w.nom} className="flex gap-3">
                  <span className="text-muted">{i + 1}.</span>
                  <span><strong className="text-white">{w.nom}</strong> ({w.duree}). {w.contenu}
                    {w.reponse && (
                      <details>
                        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Vérifier</summary>
                        <span className="block pb-2">{w.reponse}</span>
                      </details>
                    )}
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-5">
              <BassTunerStrip open expectedNote={null} isRest={false} />
            </div>
            {earToRedo && (
              <details className="mt-5 text-base">
                <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Ton oreille : refais une série, 3 minutes</summary>
                <EarTrainer key={`reprise-${sessionId}`} week={week.semaine} memory={progress.ear} onAnswer={(id, ok) => onProgressChange((prev) => recordEarAnswer(prev, id, ok))} onScore={(score) => onProgressChange((prev) => recordEarScore(prev, week.semaine, score))} />
              </details>
            )}
            {session.rappelSecurite && <p className="mt-5 text-base leading-relaxed text-muted">{session.rappelSecurite}</p>}
          </>
        )}

        {step.kind === 'learn' && session.guidee?.comprendre && (
          <>
            <h1 className="text-title font-bold text-white">{session.guidee.comprendre.nom ?? week.theoryBridge?.conceptTitle ?? week.titre}</h1>
            <p className="mb-5 mt-3 text-lead leading-relaxed text-ink">{session.guidee.comprendre.texte}</p>
            {session.guidee.comprendre.rythme && (({ rythme }) => (<>
            <div className="space-y-4">
              <RhythmFigures figures={rythme.figures} quarter={rythme.noire} title={session.guidee!.comprendre!.titre} intro={session.guidee!.comprendre!.intro} />
              <RhythmGuide rhythm={rythme} />
            </div>
            <p className="mt-3 text-base leading-relaxed text-muted">{session.guidee!.comprendre!.remarque}</p>
            </>))({ rythme: session.guidee.comprendre.rythme })}
            {session.guidee.comprendre.pas && <StepGuide strings={session.guidee.comprendre.pas} />}
            {session.guidee.comprendre.grille && <><GridGuide grille={session.guidee.comprendre.grille} /><p className="mt-3 text-base leading-relaxed text-muted">{session.guidee.comprendre.remarque}</p></>}
            {session.guidee.comprendre.nuances && <><NuanceGuide /><p className="mt-3 text-base leading-relaxed text-muted">{session.guidee.comprendre.remarque}</p></>}
            {session.guidee.comprendre.compose && <><ComposeGuide /><p className="mt-3 text-base leading-relaxed text-muted">{session.guidee.comprendre.remarque}</p></>}
            {session.guidee.comprendre.plan && <><PlanGuide plan={session.guidee.comprendre.plan} /><p className="mt-3 text-base leading-relaxed text-muted">{session.guidee.comprendre.remarque}</p></>}
            {session.guidee.comprendre.gestes && <><GestureGuide steps={session.guidee.comprendre.gestes} sequence={{ noire: 1, mesures: [] }} /><p className="mt-3 text-base leading-relaxed text-muted">{session.guidee.comprendre.remarque}</p></>}
            {session.guidee.comprendre.formes && <><NeckGuide shapes={session.guidee.comprendre.formes} seance />{session.guidee.comprendre.remarque && <p className="mt-3 text-base leading-relaxed text-muted">{session.guidee.comprendre.remarque}</p>}</>}
            {session.guidee.comprendre.departs && <ShapeGuide starts={session.guidee.comprendre.departs} />}
            <p className="mt-4 rounded-xl bg-raised px-4 py-3 text-base font-semibold text-white"><span className="mb-1 block text-sm font-normal text-muted">À retenir. Lis, cache avec ta main, puis dis-le à voix haute.</span>{session.guidee.comprendre.retenir ?? week.theoryBridge?.formula}</p>
            <details className="mt-3 text-base text-muted">
              <summary className="min-h-11 cursor-pointer py-2 font-semibold text-accent-ink">En savoir plus</summary>
              <p className="leading-relaxed">{session.explication}</p>
              <p className="mt-3 leading-relaxed">{week.theoryBridge?.whyItMatters}</p>
            </details>
          </>
        )}

        {step.kind === 'learn' && !session.guidee?.comprendre && (
          <>
            <h1 className="text-title font-bold text-white">{week.theoryBridge?.conceptTitle ?? week.titre}</h1>
            <p className="mt-3 text-lead leading-relaxed text-ink">{session.explication}</p>
            {week.theoryBridge && (
              <p className="mt-4 rounded-xl bg-raised px-4 py-3 text-base font-semibold text-white"><span className="mb-1 block text-sm font-normal text-muted">La règle de la semaine. Lis-la, cache-la, puis dis-la à voix haute.</span>{week.theoryBridge.formula}</p>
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

        {step.kind === 'quiz' && quiz && <LessonQuiz key={`${sessionId}-${step.id}`} {...quiz} title={step.title} onAnswer={(key, ok) => onProgressChange((prev) => recordQuizAnswer(prev, key, ok))} />}

        {exercise?.guide && showing && (
          <div className="mx-auto max-w-read">
            {/* Le nom est déjà en haut de l'écran : après le premier geste, la place va à la partition. */}
            <h1 className={`text-section sm:text-title font-bold leading-tight text-white ${gesture > 0 ? 'sr-only' : ''}`}>{exercise.nom}</h1>
            {/* La consigne suffit une fois : ensuite, la place va à la partition. */}
            {gesture === 0 && <p className="mt-1 text-base leading-relaxed text-ink">{exercise.guide.suite.portee ? 'Repère d’abord chaque note sur la portée. Tu joueras juste après.' : `${midExercise ? 'Repose tes mains une minute. Puis regarde' : 'Regarde'} le geste et essaie-le sur ta basse, sans te presser. Tu joueras juste après.`}</p>}
            <div className={gesture > 0 ? '' : 'mt-4'}><GestureGuide key={exercise.id} steps={exercise.guide.gestes} sequence={exercise.guide.suite} at={gesture} /></div>
          </div>
        )}

        {exercise && session.guidee && !showing && (
          <>
            <Gallu className="float-right -mt-2 ml-2 w-16 md:w-28" />
            <h1 className="text-section font-bold leading-tight text-white sm:text-title">{exercise.nom}</h1>
            <p className="mt-1 max-w-read text-base leading-relaxed text-ink">{exercise.description}</p>
            {slowed && (
              <p role="status" className="mt-3 max-w-read rounded-xl bg-raised px-4 py-3 text-base leading-relaxed text-white">
                On ralentit à {slowed} BPM. Joue seulement les 2 premières mesures, trois fois : pour les répéter, glisse dessus sur la partition. Si c’est une douleur et non une difficulté, arrête-toi.
              </p>
            )}
            <p className="mt-1 max-w-read text-base text-muted"><span className="text-ink">Réussi quand : </span>{lowerFirst(exercise.critereReussite)}</p>
            {speed?.before && !slowed && (speed.check || speed.before !== speed.now) && <p className="mt-1 max-w-read text-base text-muted"><span className="text-ink">Ta vitesse : </span>{speed.check ? `${speed.before} BPM la première fois, vise ${speed.now} aujourd’hui.` : `${speed.before} BPM la dernière fois, ${speed.now} aujourd’hui.`}</p>}
            <FingerBar alphaTex={exercise.alphaTex!} choice={fingers} />
            <div className="flex flex-wrap items-start gap-x-6">
              <details className="text-base text-muted open:basis-full">
                <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">J’ai besoin d’aide</summary>
                <ul className="max-w-read space-y-2 pb-3 leading-relaxed">
                  <li><strong className="text-ink">Plus facile : </strong>{exercise.facile}</li>
                  {(exercise.aide?.erreurs ?? session.erreursFrequentes).map((e) => <li key={e.erreur}><strong className="text-ink">{e.erreur} : </strong>{e.solution}</li>)}
                  <li><strong className="text-ink">Trop facile ? </strong>{exercise.difficile}</li>
                  <li><strong className="text-ink">Pour te noter : </strong>« Réussi » si tu y arrives {once ? 'sans t’arrêter' : '3 fois de suite'}, « Presque » si tu arrives au bout avec des erreurs, « Trop dur » si tu t’arrêtes en route. L’application ralentit aussitôt.</li>
                </ul>
              </details>
              {isReading && <StaffHelp key={`portee-${exercise.id}`} alphaTex={bassOnly(exercise.alphaTex!)} open={false} />}
              <button type="button" className="inline-flex min-h-11 items-center gap-1 text-base font-semibold text-accent-ink" onClick={() => { if (clickCounts()) go(index + 1); }}>Passer <ArrowRight className="h-5 w-5" /></button>
            </div>
          </>
        )}

        {exercise && !session.guidee && (
          <>
            <Gallu className="float-right -mt-2 ml-2 w-20 md:w-40" />
            <h1 className="text-section font-bold leading-tight text-white sm:text-title">{exercise.nom}</h1>
            <p className="mt-1 max-w-read text-base leading-relaxed text-ink">
              {midExercise && !slowed && 'Repose tes mains une minute avant de commencer. '}
              {exercise.description}
            </p>
            {slowed && (
              <p role="status" className="mt-3 max-w-read rounded-xl bg-raised px-4 py-3 text-base leading-relaxed text-white">
                On ralentit à {slowed} BPM. Joue seulement les 2 premières mesures, trois fois : pour les répéter, glisse dessus sur la partition. Si c’est une douleur et non une difficulté, arrête-toi.
              </p>
            )}
            {speed?.before && !slowed && (
              <p className="mt-1 max-w-read text-base text-ink">
                <span className="text-muted">Ta vitesse : </span>{speed.check ? `${speed.before} BPM la première fois, vise ${speed.now} aujourd’hui` : speed.before === speed.now ? `${speed.now} BPM, comme la dernière fois` : `${speed.before} BPM la dernière fois, ${speed.now} aujourd’hui`}
              </p>
            )}
            {exercise.noteTab && <p className="mt-1 max-w-read text-base text-ink"><span className="text-muted">Repère : </span>{exercise.noteTab}</p>}
            <p className="mt-1 max-w-read text-base text-muted"><span className="text-ink">Objectif. </span>{exercise.critereReussite} {counted ? '' : once ? 'Une seule fois suffit.' : 'À réussir 3 fois de suite.'}{isChallenge && once ? ' Commence par 5 minutes par petits bouts, 2 mesures à la fois : glisse dessus sur la partition pour les répéter. Puis joue tout, sans t’arrêter. Il reste du temps ? Essaie la vitesse suivante.' : once ? ' Reprends ensuite, lentement, les mesures où tu as hésité.' : ' Il reste du temps ? Compte à voix haute, puis joue sans regarder, puis essaie la vitesse suivante.'}</p>
            <FingerBar alphaTex={exercise.alphaTex!} choice={fingers} />
            <div className="flex flex-wrap items-start gap-x-5 sm:mt-1 sm:gap-x-6">
            {/-J[12]$/.test(sessionId) && steps.find((s) => s.kind === 'exercise' && !s.title.startsWith('Rappel')) === step && (
              <details className="text-base text-ink open:basis-full" open={sessionId.endsWith('-J1')}>
                <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Mes mains</summary>
                <p className="max-w-read pb-2 leading-relaxed">{session.positionMains}</p>
              </details>
            )}
            {isReading && <StaffHelp key={`portee-${exercise.id}`} alphaTex={exercise.alphaTex!} open={week.semaine <= 4 && !exercise.nom.startsWith('Rappel')} />}
            {/* En lecture, les durées se lisent sur la tête des notes : « Lire la portée » s'en charge. */}
            <RhythmLegend key={exercise.id} signs={signsOf(exercise.alphaTex!).filter((x) => !isReading || !['ronde', 'blanche', 'noire'].includes(x))} fresh={signsOf(exercise.alphaTex!).filter((s) => seenFirst.get(s) === exercise.id)} />
            <details className="text-base text-muted open:basis-full">
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Me noter</summary>
              <ul className="max-w-read space-y-1 pb-3 leading-relaxed">
                <li><strong className="text-ink">Réussi : </strong>{counted ? 'tu atteins ce nombre de réponses justes.' : once ? 'du début à la fin, sans t’arrêter.' : '3 fois de suite sans erreur.'}</li>
                <li><strong className="text-ink">Presque : </strong>{counted ? 'il t’en manque une.' : once ? 'tu arrives au bout, avec une ou deux erreurs.' : 'tu arrives au bout, mais pas encore 3 fois de suite.'}</li>
                <li><strong className="text-ink">Trop dur : </strong>{counted ? 'il t’en manque plusieurs.' : 'tu t’arrêtes en route.'} L’application ralentit aussitôt.</li>
              </ul>
            </details>
            <details className="text-base text-muted open:basis-full" onToggle={(e) => setHelpTex(e.currentTarget.open)}>
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Je bloque</summary>
              <ul className="max-w-read space-y-2 pb-3 leading-relaxed">
                <li><strong className="text-ink">Plus facile : </strong>{exercise.facile ?? session.variantes.facile}</li>
                {(exercise.aide?.erreurs ?? session.erreursFrequentes).map((e) => (
                  <li key={e.erreur}><strong className="text-ink">{e.erreur} : </strong>{e.solution}</li>
                ))}
                <li><strong className="text-ink">Tes mains : </strong>{exercise.aide?.mains ?? session.positionMains}</li>
                <li><strong className="text-ink">Trop facile ? </strong>{exercise.difficile ?? session.variantes.difficile}</li>
              </ul>
              {helpTex && !/tu 3|\\[tk]s|\{[^}]*\b(h|sl)\b|-\.\d/.test(bassOnly(exercise.alphaTex!)) && <div><ExercisePedagogyGuide alphaTex={withoutFingers(bassOnly(exercise.alphaTex!))} targetBpm={exercise.paliers.at(-1)} compact /></div>}
            </details>
            <button type="button" className="inline-flex min-h-11 items-center gap-1 text-base font-semibold text-accent-ink" onClick={() => { if (clickCounts()) go(index + 1); }}>Passer <span className="hidden sm:inline">sans me noter</span> <ArrowRight className="h-5 w-5" /></button>
            </div>
          </>
        )}

        {step.kind === 'memory' && (
          <>
            <h1 className="text-title font-bold text-white">Sans tablature</h1>
            {oldMemory && (
              <section className="mt-4 rounded-xl bg-raised px-5 py-4">
                <h2 className="text-lead font-semibold text-white">D’abord, 2 minutes sur la semaine {oldMemory.semaine}</h2>
                <p className="mt-1 text-base leading-relaxed text-ink">{oldMemory.theoryBridge?.independenceDrill}</p>
                <details className="text-base">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Vérifier</summary>
                  <p className="leading-relaxed text-ink">{oldMemory.theoryBridge?.solution}</p>
                </details>
                <button type="button" className="btn btn-secondary mt-1" onClick={() => onProgressChange((prev) => setExerciseOutcome(prev, `S${String(oldMemory.semaine).padStart(2, '0')}-J5`, memoryKeyOf(oldMemory.semaine), 'reussi', 'Sans tablature'))}><Check className="h-5 w-5" /> Cette fois, je l’ai</button>
              </section>
            )}
            <p className="mt-4 text-lead leading-relaxed text-ink">{week.theoryBridge?.independenceDrill}</p>
            <p className="mt-4 text-base leading-relaxed text-muted">
              {memoryBefore === 'reussi' ? 'Tu avais trouvé au jour 3. Est-ce que c’est resté ?' : memoryBefore ? 'Au jour 3, c’était difficile. Réessaie : c’est ce deuxième essai qui ancre.' : 'Cherche sur ta basse, de mémoire. Si tu bloques, ce n’est pas grave : tu y reviens au jour 5.'}
            </p>
            <details className="mt-3 text-base">
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Vérifier</summary>
              <p className="rounded-xl bg-raised px-4 py-3 leading-relaxed text-ink">{week.theoryBridge?.solution}</p>
            </details>
            <p className="mt-4 text-base leading-relaxed text-muted">{/^Pas de réponse unique/.test(week.theoryBridge?.solution ?? '') ? 'Réussi : ton idée tient jusqu’au bout, au même tempo. Presque : un tour diffère. Trop dur : tu la perds en route.' : 'Réponds d’abord, puis ouvre toujours « Vérifier ». Réussi : tout était juste. Presque : une ou deux notes à corriger. Trop dur : il t’a fallu la réponse pour commencer.'}</p>
            <div className="mt-5"><Metronome /></div>
          </>
        )}

        {step.kind === 'ear' && !openSong && (
          <>
            <h1 className="text-title font-bold text-white">Oreille</h1>
            <p className="mt-3 text-lead leading-relaxed text-ink">{week.theoryBridge?.earFocus}</p>
            {week.theoryBridge?.earAnswer && mini && (
              <div className="mt-3">
                <button type="button" className="btn btn-secondary" onClick={() => launchSong({ title: mini.titre, versions: mini.versions, index: mini.versions.findIndex((v) => v.id === 'entier'), ecoute: true })}>Écouter « {mini.titre} »</button>
                <details className="mt-1 text-base">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Vérifier</summary>
                  <p className="leading-relaxed text-ink">{week.theoryBridge.earAnswer}</p>
                </details>
              </div>
            )}
            <p className="mt-2 text-base text-muted">Ensuite, réponds aux 10 questions ci-dessous. Chante ce que tu entends avant de choisir.</p>
            <div className="mt-5">
              <EarTrainer
                key={sessionId} week={week.semaine} memory={progress.ear}
                onAnswer={(id, ok) => onProgressChange((prev) => recordEarAnswer(prev, id, ok))}
                onScore={(score) => onProgressChange((prev) => recordEarScore(prev, week.semaine, score))}
              />
            </div>
          </>
        )}

        {step.kind === 'song' && !openSong && (
          <>
            {session.defi && (
              <section className="mb-8">
                <h1 className="text-title font-bold leading-tight text-white">{finale ? 'Ton concert final' : `Ton concert du mois ${week.mois}`}</h1>
                <p className="mt-2 text-base leading-relaxed text-ink">{finale ? 'Ton répertoire, puis « Le dernier bal ». Debout, si tu peux, et devant quelqu’un, si tu en as envie.' : session.defi} Chaque morceau se joue une seule fois, du début à la fin.</p>
                <ol className="mt-4 divide-y divide-line rounded-card bg-surface px-5">
                  {concertWeeks.map((w) => {
                    const versions = w.morceauIntegre!.versions;
                    const id = songId(w.semaine);
                    // La version complète si tu l'as déjà réussie ; sinon la simple.
                    const full = versions.findIndex((v) => v.id === 'entier' && freeDone.exercisesCompleted[`${id}-${v.id}`]);
                    const i = Math.max(0, full);
                    const best = freeDone.exerciseSpeedsDone[`${id}-${versions[i].id}`]?.at(-1);
                    return (
                      <li key={w.semaine}>
                        <button type="button" onClick={() => launchSong({ title: w.morceauIntegre!.titre, versions, index: i, week: w.semaine, concert: true })} className="flex min-h-[64px] w-full items-center gap-4 py-3 text-left">
                          <span className="min-w-0 flex-1">
                            <span className="block text-base font-semibold text-white">{w.morceauIntegre!.titre}</span>
                            <span className="block text-sm text-muted">{full >= 0 ? 'Version complète' : 'Version simple'}{best ? `, réussie à ${best}` : ''}</span>
                          </span>
                          {played.includes(w.semaine) ? <span className="inline-flex shrink-0 items-center gap-1 text-sm text-success"><Check className="h-4 w-4" /> joué</span> : <ChevronRight className="h-5 w-5 shrink-0 text-muted" />}
                        </button>
                      </li>
                    );
                  })}
                  {concertSongs.map((s) => (
                    <li key={s.id}>
                      <button type="button" onClick={s.play} className="flex min-h-[64px] w-full items-center gap-4 py-3 text-left">
                        <span className="min-w-0 flex-1"><span className="block text-base font-semibold text-white">{s.titre}</span><span className="block text-sm text-muted">{s.style}</span></span>
                        {playedRepertoire.includes(s.id) ? <span className="inline-flex shrink-0 items-center gap-1 text-sm text-success"><Check className="h-4 w-4" /> joué</span> : <ChevronRight className="h-5 w-5 shrink-0 text-muted" />}
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {/* Jour de concert : rien d'autre à l'écran. Le morceau de la semaine est déjà dans la liste. */}
            {day === 'J5' && <p className="mb-5 text-base leading-relaxed text-muted">Repose tes mains une minute avant de commencer, puis une minute entre deux versions.</p>}
            {session.guidee?.repertoire && (
              <>
                <h1 className="text-title font-bold leading-tight text-white">Joue tes morceaux</h1>
                <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Les deux parties">
                  <button type="button" className="btn btn-secondary" aria-pressed={!newSong} onClick={() => setNewSong(false)}>1. Mon répertoire</button>
                  <button type="button" className="btn btn-secondary" aria-pressed={newSong} onClick={() => setNewSong(true)}>2. « {mini?.titre} »</button>
                </div>
                {newSong ? <div className="h-6" /> : (
                  <>
                    <p className="mt-4 text-lead leading-relaxed text-ink">{session.guidee.repertoire}</p>
                    <Repertoire songs={repertoireSongs()} day={day} played={playedRepertoire} />
                  </>
                )}
              </>
            )}
            {session.guidee?.composer && (
              <>
                <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Les deux parties">
                  <button type="button" className="btn btn-secondary" aria-pressed={!newSong} onClick={() => setNewSong(false)}>1. « {mini?.titre} »</button>
                  <button type="button" className="btn btn-secondary" aria-pressed={newSong} onClick={() => setNewSong(true)}>2. Ma ligne</button>
                </div>
                {newSong && (
                  <>
                    <h1 className="text-title font-bold leading-tight text-white">Ma ligne</h1>
                    <p className="mb-5 mt-3 text-lead leading-relaxed text-ink">{session.guidee.composer}</p>
                    <ComposeGuide />
                  </>
                )}
              </>
            )}
            {session.chanson && session.guidee && (
              <>
                <h1 className="text-title font-bold leading-tight text-white">Ta chanson de la semaine</h1>
                <p className="mt-3 text-lead leading-relaxed text-ink">{session.chanson}</p>
                {/* Une seule chanson à la fois à l'écran : celle de l'application, ou une à soi. */}
                <div className="mb-6 mt-4 flex flex-wrap gap-2" role="group" aria-label="Ta chanson">
                  <button type="button" className="btn btn-secondary" aria-pressed={!ownSong} onClick={() => chooseOwnSong(false)}>« {mini?.titre} »</button>
                  <button type="button" className="btn btn-secondary" aria-pressed={ownSong} onClick={() => chooseOwnSong(true)}>Une chanson à moi</button>
                </div>
                {ownSong && (
                  <>
                    <MonthSong week={week} songs={songs} rank={month.indexOf(week)} weeksInMonth={month.length} onPlaySong={onPlaySong} onImport={onImport} onLaunch={launchPassage} />
                    <details className="mt-3 text-base">
                      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Je cherche une idée</summary>
                      <RealSong song={session.guidee.chanson} week={week} songs={songs} onLaunch={launchPassage} onPlaySong={onPlaySong} onImport={onImport} />
                    </details>
                  </>
                )}
              </>
            )}
            {session.chanson && !session.guidee && (
              <section className="mb-10">
                <h1 className="text-title font-bold leading-tight text-white">Ta nouvelle chanson</h1>
                <p className="mb-5 mt-3 text-lead leading-relaxed text-ink">{session.chanson}</p>
                <MonthSong week={week} songs={songs} rank={month.indexOf(week)} weeksInMonth={month.length} onPlaySong={onPlaySong} onImport={onImport} onLaunch={launchPassage} />
                <p className="mt-5 text-base leading-relaxed text-muted">Pas de chanson importée ? Fais la même étape sur le morceau ci-dessous.</p>
              </section>
            )}
            {mini && session.guidee && !session.defi && !(session.chanson && ownSong) && !(session.guidee.repertoire && !newSong) && !(session.guidee.composer && newSong) && (
              <>
                {session.chanson || session.guidee.repertoire ? <h2 className="text-section font-bold leading-tight text-white">{mini.titre}</h2> : <h1 className="text-title font-bold leading-tight text-white">{mini.titre}</h1>}
                <p className="mt-3 text-lead leading-relaxed text-ink">{session.guidee.morceau}</p>
                {todayVersions.length === 1 ? (
                  <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <button type="button" className="btn btn-primary" onClick={() => launchMini(todayVersions[0].i)}>{songButton(todayVersions[0])}</button>
                    {playedToday.includes(todayVersions[0].id!) && <span className="inline-flex items-center gap-1 text-base text-success"><Check className="h-5 w-5" /> joué</span>}
                  </div>
                ) : (
                  <Steps rows={todayVersions.map((v) => ({ title: v.title, text: `${v.paliers[0]} BPM pour commencer`, done: playedToday.includes(v.id!) ? 'joué' : undefined, run: () => launchMini(v.i) }))} />
                )}
                <details className="mt-3 text-base">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Que veulent dire les lettres au-dessus des notes ?</summary>
                  <p className="leading-relaxed text-ink">Ce sont les accords qui t’accompagnent. Un petit « m » veut dire mineur. Tu n’as pas besoin de les connaître pour jouer.</p>
                  <ul className="mt-2 flex flex-wrap gap-2" aria-label="Lettres et noms de notes">
                    {[['C', 'Do'], ['D', 'Ré'], ['E', 'Mi'], ['F', 'Fa'], ['G', 'Sol'], ['A', 'La'], ['B', 'Si']].map(([l, n]) => <li key={l} className="rounded-lg bg-raised px-3 py-1.5 text-white"><strong>{l}</strong> = {n}</li>)}
                  </ul>
                </details>
                {session.chanson ? null : session.guidee.chansonDuJour ? <RealSong song={session.guidee.chanson} week={week} songs={songs} onLaunch={launchPassage} onPlaySong={onPlaySong} onImport={onImport} /> : (
                  <details className="text-base">
                    <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">{weekSong ? `Tu as la chanson de la semaine : « ${weekSong.title} »` : 'Envie d’une vraie chanson ?'}</summary>
                    <RealSong song={session.guidee.chanson} week={week} songs={songs} onLaunch={launchPassage} onPlaySong={onPlaySong} onImport={onImport} />
                  </details>
                )}
                {/* Dès le mois 2, les jours 5 et 6 : la chanson choisie pour le mois. */}
                {monthDay && !session.chanson && (
                  <details className="mt-2 text-base">
                    <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Ta chanson du mois</summary>
                    <MonthSong week={week} songs={songs} rank={month.indexOf(week)} weeksInMonth={month.length} onPlaySong={onPlaySong} onImport={onImport} onLaunch={launchPassage} />
                  </details>
                )}
                {!monthDay && week.semaine > 1 && songs.some((x) => !x.deletedAt) && (
                  <details className="mt-2 text-base">
                    <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Travailler une de tes chansons</summary>
                    <SongWorkshop week={week} songs={songs} second onPlaySong={onPlaySong} onImport={onImport} onLaunch={launchPassage} />
                  </details>
                )}
              </>
            )}
            {mini && !session.defi && !session.guidee && <BuiltInSong mini={mini} today={today} doneAt={(id) => { const key = `${miniId}-${id}`; const best = freeDone.exerciseSpeedsDone[key]?.at(-1); return freeDone.exercisesCompleted[key] ? (best ? `réussi à ${best}` : 'réussi') : undefined; }} onLaunch={launchMini} />}
            {session.defi || session.chanson || session.guidee ? null : (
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
            {!severalVersions && <button type="button" className="btn btn-quiet -ml-2" onClick={closeSong}>
              <ArrowLeft className="h-5 w-5" /> {openSong.concert ? 'Le concert' : openSong.repertoire ? 'Mon répertoire' : openSong.ecoute ? 'La question' : 'Toutes les versions'}
            </button>}
            <Gallu className="float-right ml-2 w-24 md:w-40" />
            <h1 className="text-section sm:text-title font-bold text-white">{openSong.title}{openSong.ecoute ? '' : ` : ${lowerFirst(songVersion.title)}`}</h1>
            <p className="mt-1 max-w-read text-base leading-relaxed text-ink">{openSong.ecoute ? week.theoryBridge?.earFocus : songVersion.description}</p>
            {!openSong.ecoute && <FingerBar alphaTex={songVersion.alphaTex} choice={fingers} />}
            {!openSong.passage && !openSong.ecoute && <RhythmLegend key={songVersion.alphaTex.length} signs={signsOf(songVersion.alphaTex)} fresh={[]} />}
            {!openSong.ecoute && (
              <details className="text-base text-muted">
                <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Je bloque</summary>
                <ul className="max-w-read space-y-2 pb-3 leading-relaxed">
                  <li><strong className="text-ink">Plus facile : </strong>joue seulement la première note de chaque mesure. Ça passe ? Ajoute le reste, 2 mesures à la fois.</li>
                  <li><strong className="text-ink">Trop rapide : </strong>prends la vitesse la plus lente.</li>
                  <li><strong className="text-ink">Tes mains : </strong>{session.positionMains}</li>
                </ul>
              </details>
            )}
            {speed?.before && !openSong.passage && !openSong.ecoute && (
              <p className="mt-1 text-base text-ink">
                <span className="text-muted">Ta vitesse : </span>{speed.before === speed.now ? `${speed.now} BPM, comme la dernière fois` : `${speed.before} BPM la dernière fois, ${speed.now} aujourd’hui`}
              </p>
            )}
          </>
        )}

        {step.kind === 'free' && (
          <>
            <h1 className="text-title font-bold text-white">Jeu libre</h1>
            <p className="mt-4 text-lead leading-relaxed text-ink">{session.explication}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => onPractice('morceaux')}>Un morceau</button>
              <button type="button" className="btn btn-secondary" onClick={() => onPractice('rythme')}>Du rythme</button>
              <button type="button" className="btn btn-secondary" onClick={() => onPractice('gammes')}>Une gamme</button>
            </div>
            {oldSong && <ReplayList title="Tu t’en souviens ?" items={[oldSong]} all={[]} onOpen={onReplay} />}
            {songs.some((s) => !s.deletedAt) && <h2 className="mt-8 text-section font-bold text-white">Tes chansons</h2>}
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
            <h1 className="text-title font-bold text-white">Bilan</h1>
            <p className="mt-2 text-base text-muted">{sessionId.endsWith('-J6') ? 'Coche ce que tu sais faire aujourd’hui.' : 'Coche ce qui est vrai aujourd’hui.'}</p>
            <ul className="mt-4 space-y-1">
              {session.criteresReussite.map((c) => (
                <li key={c}>
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base text-ink">
                    <input type="checkbox" className="h-5 w-5 shrink-0 accent-accent-ink" checked={Boolean(declared.criteriaChecked[c])} onChange={() => onProgressChange((prev) => toggleCriterionChecked(prev, sessionId, c))} />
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
            {finale && sessionId.endsWith('-J6') ? <Objectifs /> : sessionId.endsWith('-J6') && <p className="mt-4 text-base leading-relaxed text-muted">{session.application}</p>}
          </>
        )}
      </div>

      <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface">
        <div className="mx-auto flex min-h-[72px] max-w-bar items-center justify-between gap-2 px-4 sm:px-6">
          <button type="button" className="btn btn-quiet -ml-2" disabled={index === 0 && !openSong} onClick={back} aria-label="Précédent">
            <ArrowLeft className="h-5 w-5" />
            <span className="hidden sm:inline">Précédent</span>
          </button>
          {step.kind === 'memory' ? (
            <RatingBar onRate={rateMemory} />
          ) : exercise && showing ? (
            <button type="button" className="btn btn-primary" onClick={() => { if (clickCounts()) (gesture < gestures.length - 1 ? () => seeGesture(gesture + 1) : startPlaying)(); }}>{gesture < gestures.length - 1 ? (exercise.guide!.suite.portee ? 'Étape d’après' : 'Geste suivant') : 'Je joue'} <ArrowRight className="h-5 w-5" /></button>
          ) : exercise ? (
            <RatingBar onRate={rate} />
          ) : openSong ? (
            openSong.ecoute ? (
              <button type="button" className="btn btn-primary" onClick={closeSong}>J’ai ma réponse <ArrowRight className="h-5 w-5" /></button>
            ) : !openSong.passage ? (
              <RatingBar onRate={rateMini} />
            ) : openSong.index < openSong.versions.length - 1 ? (
              <button type="button" className="btn btn-primary" onClick={(e) => { e.currentTarget.blur(); if (clickCounts()) launchSong({ ...openSong, index: openSong.index + 1 }); }}>
                Version suivante <ArrowRight className="h-5 w-5" />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => onPlaySong(openSong.passage!.song, { startBar: openSong.passage!.startBar, endBar: openSong.passage!.endBar })}>
                Avec la musique <ArrowRight className="h-5 w-5" />
              </button>
            )
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => { if (clickCounts()) (last ? finish : () => go(index + 1))(); }}>
              {last ? 'Terminer la séance' : 'Étape suivante'}
              {!last && <ArrowRight className="h-5 w-5" />}
            </button>
          )}
        </div>
      </footer>
    </>
  );
}
