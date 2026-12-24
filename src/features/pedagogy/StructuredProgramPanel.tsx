import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Grid,
  Hand,
  Library,
  Lock,
  Music2,
  Play,
  ShieldCheck,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { LibrarySong } from '../../lib/libraryStore';
import {
  buildLearnerPlayabilityProfile,
  computeSongPlayability,
  getPlayabilityTone,
  LEARNED_TECHNIQUE_OPTIONS,
  LearnedTechniqueKey,
  loadManualLearnedTechniques,
  saveManualLearnedTechniques,
} from '../../lib/songPlayability';
import { ExercisePedagogyGuide } from '../../components/ExercisePedagogyGuide';
import { EarAndSightLab } from './EarAndSightLab';
import { PlayLibrarySongRange, RhythmTheoryLab } from './RhythmTheoryLab';
import { ScalesDidacticLab } from './ScalesDidacticLab';
import {
  arePrerequisitesMet,
  AUTONOMY_COMPETENCIES,
  computeNotionCoverageMatrix,
  computePedagogicalAudit,
  computePilotSongAutoStatus,
  getReachedMonthLevel,
  getRecommendationsForNotion,
  getValidatedNotionIds,
  matchLibrarySongsForNotion,
  RHYTHM_SUBDIVISION_LABELS,
  RIFF_ROLE_LABELS,
  SOURCE_KIND_LABELS,
  STANDARD_SESSION_STRUCTURE,
  STRUCTURED_EXERCISES,
  STRUCTURED_LESSONS,
  STRUCTURED_MONTHS,
  STRUCTURED_NOTIONS,
  STRUCTURED_SONGS,
  StructuredExercise,
  StructuredNotion,
  StructuredSong,
  WEEKLY_CADENCE_NOTE,
} from './structuredCurriculum';
import {
  AutonomyCode,
  getNotionEntry,
  getSongEntry,
  loadStructuredProgress,
  NotionStatus,
  saveStructuredProgress,
  setAutonomyNote,
  setNotionBestBpm,
  setNotionStatus,
  setSongProgressStatus,
  SongMasteryStatus,
  StructuredProgressState,
  toggleAutonomyValidated,
  toggleSongConfirmedOk,
} from './structuredProgressStore';

interface StructuredProgramPanelProps {
  librarySongs?: LibrarySong[];
  onPlayLibrarySong?: (song: LibrarySong, range?: PlayLibrarySongRange) => void;
  onOpenCourseHarSong: (songId: number) => void;
  onJumpToWeek: (weekNum: number) => void;
  onLaunchExercise: (exercise: StructuredExercise, notion: StructuredNotion) => void;
  onClose?: () => void;
}

const NOTION_STATUS_META: Record<NotionStatus, { label: string; cls: string }> = {
  non_vu: {
    label: 'À voir',
    cls: 'border-[#3a3154] bg-[#1e1a2b] text-[#b8b0cc]',
  },
  en_cours: {
    label: 'En cours',
    cls: 'border-amber-500/45 bg-amber-500/15 text-amber-200',
  },
  valide: {
    label: 'Validée',
    cls: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200',
  },
};

const SONG_STATUS_META: Record<SongMasteryStatus, { label: string; cls: string }> = {
  inabordable: {
    label: 'Inabordable',
    cls: 'border-rose-500/35 bg-rose-500/10 text-rose-200',
  },
  partiel: {
    label: 'Partiel',
    cls: 'border-amber-500/35 bg-amber-500/10 text-amber-200',
  },
  jouable: {
    label: 'Jouable',
    cls: 'border-sky-500/35 bg-sky-500/10 text-sky-200',
  },
  maitrise: {
    label: 'Maîtrisé',
    cls: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200',
  },
};

export function StructuredProgramPanel({
  librarySongs = [],
  onPlayLibrarySong,
  onOpenCourseHarSong,
  onJumpToWeek,
  onLaunchExercise,
  onClose,
}: StructuredProgramPanelProps) {
  const [progress, setProgress] = useState<StructuredProgressState>(() =>
    loadStructuredProgress()
  );
  const [selectedMonth, setSelectedMonth] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [selectedNotionId, setSelectedNotionId] = useState<string>(
    STRUCTURED_NOTIONS[0]?.id ?? ''
  );
  const [showSimplifiedRiffs, setShowSimplifiedRiffs] = useState<Record<string, boolean>>({});
  const [showMatrix, setShowMatrix] = useState(false);
  const [showSessionGuide, setShowSessionGuide] = useState(true);
  const [showAutonomy, setShowAutonomy] = useState(false);
  const [showFullExplanation, setShowFullExplanation] = useState(true);
  const [skillsVersion, setSkillsVersion] = useState(0);
  const [focusedScaleId, setFocusedScaleId] = useState<string | null>(null);
  const [manualTechniques, setManualTechniques] = useState<LearnedTechniqueKey[]>(() =>
    loadManualLearnedTechniques()
  );

  const toggleManualTechnique = (key: LearnedTechniqueKey) => {
    setManualTechniques((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      saveManualLearnedTechniques(next);
      setSkillsVersion((v) => v + 1);
      return next;
    });
  };

  const updateProgress = (
    updater: (prev: StructuredProgressState) => StructuredProgressState
  ) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveStructuredProgress(next);
      return next;
    });
  };

  const validatedIds = useMemo(() => getValidatedNotionIds(progress), [progress]);
  const reachedLevel = useMemo(() => getReachedMonthLevel(progress), [progress]);
  const learnerPlayProfile = useMemo(
    () => buildLearnerPlayabilityProfile(progress),
    [progress, skillsVersion]
  );
  const coverageMatrix = useMemo(() => computeNotionCoverageMatrix(), []);
  const auditChecks = useMemo(() => computePedagogicalAudit(), []);
  const coverageGapsCount = useMemo(
    () => coverageMatrix.filter((row) => row.hasGap).length,
    [coverageMatrix]
  );

  const autonomyValidatedCount = useMemo(
    () =>
      (['A', 'B', 'C', 'D'] as AutonomyCode[]).filter(
        (code) => progress.autonomy?.[code]?.validated
      ).length,
    [progress]
  );

  const monthMeta = useMemo(
    () =>
      STRUCTURED_MONTHS.find((m) => m.month === selectedMonth) ?? STRUCTURED_MONTHS[0],
    [selectedMonth]
  );

  const monthNotions = useMemo(
    () => STRUCTURED_NOTIONS.filter((n) => n.month === selectedMonth),
    [selectedMonth]
  );

  const activeNotion = useMemo(() => {
    return (
      monthNotions.find((n) => n.id === selectedNotionId) ??
      STRUCTURED_NOTIONS.find((n) => n.id === selectedNotionId) ??
      monthNotions[0]
    );
  }, [monthNotions, selectedNotionId]);

  const activeLesson = useMemo(
    () => STRUCTURED_LESSONS.find((l) => l.notion_id === activeNotion?.id) ?? null,
    [activeNotion]
  );

  const activeExercises = useMemo(
    () =>
      activeNotion
        ? STRUCTURED_EXERCISES.filter((ex) => activeNotion.exerciseIds.includes(ex.id))
        : [],
    [activeNotion]
  );

  const pilotRecs = useMemo(
    () => (activeNotion ? getRecommendationsForNotion(activeNotion.id, progress) : []),
    [activeNotion, progress]
  );

  const libraryMatches = useMemo(
    () =>
      activeNotion
        ? matchLibrarySongsForNotion(activeNotion, librarySongs, reachedLevel)
        : [],
    [activeNotion, librarySongs, reachedLevel]
  );

  const autonomousSongs = useMemo(() => {
    const pilots = STRUCTURED_SONGS.filter((song) => {
      const status = computePilotSongAutoStatus(song, progress);
      const saved = getSongEntry(progress, `pilot:${song.id}`);
      return status === 'maitrise' || saved?.userConfirmedOk;
    }).map((s) => ({
      key: `pilot:${s.id}`,
      title: s.title,
      artist: s.artist,
      songId: s.courseHarSongId,
    }));

    const userSongs = librarySongs
      .filter((s) => !s.deletedAt)
      .filter((s) => {
        const saved = getSongEntry(progress, `lib:${s.id}`);
        return saved?.status === 'maitrise' || saved?.userConfirmedOk;
      })
      .map((s) => ({ key: `lib:${s.id}`, title: s.title, artist: s.artist, librarySong: s }));

    return [...pilots, ...userSongs];
  }, [progress, librarySongs]);

  const concertSongs = useMemo(
    () =>
      monthMeta.concertSongIds
        .map((id) => STRUCTURED_SONGS.find((s) => s.id === id))
        .filter((s): s is StructuredSong => Boolean(s)),
    [monthMeta]
  );

  const notionTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const n of STRUCTURED_NOTIONS) map.set(n.id, n.title);
    return map;
  }, []);

  const handleSelectMonth = (month: 1 | 2 | 3 | 4 | 5 | 6) => {
    setSelectedMonth(month);
    const first = STRUCTURED_NOTIONS.find((n) => n.month === month);
    if (first) setSelectedNotionId(first.id);
  };

  return (
    <section className="space-y-4 rounded-xl border border-[#8a4fd1]/40 bg-[#120f1b] p-5">
      {/* Header & KPI Strip */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2b253d] pb-4">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-['Outfit'] text-lg font-bold text-white">
              Programme 6 mois · 24 notions vers l’autonomie
            </h2>
            <span className="rounded border border-[#e3c28d]/45 bg-[#e3c28d]/10 px-2 py-0.5 font-['JetBrains_Mono'] text-[10px] font-semibold text-[#f3dec0]">
              4+1 séances · 45 min
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
              <Hand className="h-2.5 w-2.5" />
              Aux doigts + slap
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#a39bb8]">
            {WEEKLY_CADENCE_NOTE}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-1.5 text-center">
            <div className="font-['JetBrains_Mono'] text-sm font-bold text-emerald-300 tabular-nums">
              {validatedIds.size}/24
            </div>
            <div className="text-[10px] text-[#8f86a8]">Notions validées</div>
          </div>
          <div className="rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-1.5 text-center">
            <div className="font-['JetBrains_Mono'] text-sm font-bold text-[#d7b8f7] tabular-nums">
              Mois {reachedLevel}
            </div>
            <div className="text-[10px] text-[#8f86a8]">Niveau atteint</div>
          </div>
          <div className="rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-1.5 text-center">
            <div className="font-['JetBrains_Mono'] text-sm font-bold text-sky-300 tabular-nums">
              {autonomyValidatedCount}/4
            </div>
            <div className="text-[10px] text-[#8f86a8]">Autonomie A–D</div>
          </div>
          <div className="rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-1.5 text-center">
            <div className="font-['JetBrains_Mono'] text-sm font-bold text-[#f3dec0] tabular-nums">
              {autonomousSongs.length}
            </div>
            <div className="text-[10px] text-[#8f86a8]">Titres OK</div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-2 text-xs text-[#a39bb8] hover:border-[#663399] hover:text-white"
            >
              Fermer
            </button>
          )}
        </div>
      </div>

      {/* In-App Theory -> Targeted 8-bar Drill -> Real 6-12 bar Song Excerpts Lab */}
      <RhythmTheoryLab
        librarySongs={librarySongs}
        onPlayLibrarySong={onPlayLibrarySong}
        onOpenCourseHarSong={onOpenCourseHarSong}
        onLaunchExercise={onLaunchExercise}
        onFocusScale={(scaleId) => setFocusedScaleId(scaleId)}
      />

      {/* Interactive Didactic Scales Lab */}
      <ScalesDidacticLab
        onLaunchExercise={onLaunchExercise}
        onMasteryChange={() => setSkillsVersion((v) => v + 1)}
        externalScaleId={focusedScaleId}
      />

      {/* Interactive Ear Training (Intervals) & Bass Clef Sight-Reading Lab (no tab) */}
      <EarAndSightLab />

      {/* Learned techniques self-declaration feeding the 3-criteria song playability % */}
      <section className="rounded-xl border border-[#2b253d] bg-[#130f1e] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-['Outfit'] text-sm font-bold text-white">
              Techniques déjà apprises (impacte le % jouable des morceaux)
            </h3>
            <p className="text-[11px] text-[#a39bb8]">
              Le % jouable combine : Difficulté (35%) · Tempo (30%) · Techniques & Gammes apprises (35%). Coche les techniques que tu maîtrises déjà :
            </p>
          </div>
          <span className="rounded border border-[#8a4fd1]/45 bg-[#663399]/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#e3d1f7]">
            {learnerPlayProfile.scalesMasteredCount} gamme(s) · {learnerPlayProfile.learnedTechniques.length}/8 techniques
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {LEARNED_TECHNIQUE_OPTIONS.map((opt) => {
            const isAuto = learnerPlayProfile.learnedTechniques.includes(opt.key);
            const isManual = manualTechniques.includes(opt.key);
            const active = isManual || isAuto;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => toggleManualTechnique(opt.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-100'
                    : 'border-[#2b253d] bg-[#0d0b12] text-[#a39bb8] hover:border-[#663399] hover:text-white'
                }`}
                title={
                  isManual
                    ? 'Coché manuellement (cliquer pour retirer)'
                    : isAuto
                    ? 'Acquis via ta progression du parcours'
                    : 'Cliquer pour marquer cette technique comme apprise'
                }
              >
                {active && <Check className="h-3 w-3 text-emerald-300" />}
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 Autonomy Competencies (A, B, C, D) */}
      <div className="rounded-xl border border-[#2b253d] bg-[#161320]/80 p-3">
        <button
          type="button"
          onClick={() => setShowAutonomy((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-[#e3d1f7]"
        >
          <span className="inline-flex items-center gap-2">
            <Award className="h-3.5 w-3.5 text-[#e3c28d]" />
            Les 4 compétences d’autonomie à valider ({autonomyValidatedCount}/4)
          </span>
          {showAutonomy ? (
            <ChevronUp className="h-3.5 w-3.5 text-[#a39bb8]" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-[#a39bb8]" />
          )}
        </button>

        {showAutonomy && (
          <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-4">
            {AUTONOMY_COMPETENCIES.map((comp) => {
              const entry = progress.autonomy?.[comp.code] ?? {
                validated: false,
                note: '',
                updatedAt: null,
              };
              const linkedDone = comp.linkedNotionIds.filter((id) =>
                validatedIds.has(id)
              ).length;
              return (
                <div
                  key={comp.code}
                  className={`flex flex-col rounded-lg border p-3 ${
                    entry.validated
                      ? 'border-emerald-500/45 bg-emerald-500/10'
                      : 'border-[#2b253d] bg-[#0d0b12]/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-['JetBrains_Mono'] text-[10px] font-bold text-[#c9a7eb]">
                        Compétence {comp.code} · {linkedDone}/{comp.linkedNotionIds.length} notions
                      </span>
                      <h4 className="mt-0.5 font-['Outfit'] text-xs font-bold text-white">
                        {comp.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateProgress((prev) => toggleAutonomyValidated(prev, comp.code))
                      }
                      className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                        entry.validated
                          ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                          : 'border-[#3a3154] bg-[#161320] text-[#b8b0cc] hover:border-emerald-500/40'
                      }`}
                    >
                      <Check className="h-2.5 w-2.5" />
                      {entry.validated ? 'Acquise' : 'Valider'}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[10px] leading-relaxed text-[#a39bb8]">
                    {comp.description}
                  </p>
                  <ul className="mt-2 space-y-1 text-[10px] text-[#c8c0dc]">
                    {comp.criteria.map((c) => (
                      <li key={c} className="leading-snug">
                        • {c}
                      </li>
                    ))}
                  </ul>
                  <input
                    type="text"
                    value={entry.note}
                    onChange={(e) =>
                      updateProgress((prev) =>
                        setAutonomyNote(prev, comp.code, e.target.value)
                      )
                    }
                    placeholder="Preuve perso (ex. titre joué, grille improvisée…)"
                    className="mt-2 w-full rounded border border-[#2b253d] bg-[#161320] px-2 py-1 text-[10px] text-white placeholder-[#6f6688] outline-none focus:border-[#8a4fd1]"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 45-min Session Structure Strip */}
      <div className="rounded-xl border border-[#2b253d] bg-[#161320]/80 p-3">
        <button
          type="button"
          onClick={() => setShowSessionGuide((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-[#e3d1f7]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#c9a7eb]" />
            Organisation d’une séance type (~45 min · 4 obligatoires + 1 facultative / semaine)
          </span>
          {showSessionGuide ? (
            <ChevronUp className="h-3.5 w-3.5 text-[#a39bb8]" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-[#a39bb8]" />
          )}
        </button>
        {showSessionGuide && (
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {STANDARD_SESSION_STRUCTURE.map((block) => (
              <div
                key={block.order}
                className="rounded-lg border border-[#2b253d] bg-[#0d0b12]/70 px-3 py-2"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-semibold text-white">
                    {block.order}. {block.label}
                  </span>
                  <span className="shrink-0 font-['JetBrains_Mono'] text-[10px] font-semibold text-[#c9a7eb]">
                    {block.minutesLabel}
                  </span>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-[#a39bb8]">
                  {block.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Month 1–6 Level Selector */}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        {STRUCTURED_MONTHS.map((m) => {
          const mNotions = STRUCTURED_NOTIONS.filter((n) => n.month === m.month);
          const doneCount = mNotions.filter((n) => validatedIds.has(n.id)).length;
          const unlocked = m.month <= reachedLevel;
          const selected = m.month === selectedMonth;

          return (
            <button
              key={m.month}
              type="button"
              onClick={() => handleSelectMonth(m.month)}
              className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                selected
                  ? 'border-[#8a4fd1] bg-[#663399]/25 text-white'
                  : 'border-[#2b253d] bg-[#161320] text-[#c8c0dc] hover:border-[#663399]/70'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-['JetBrains_Mono'] text-[10px] font-bold uppercase tracking-wide text-[#c9a7eb]">
                  Mois {m.month}
                </span>
                {unlocked ? (
                  <Unlock className="h-3 w-3 text-emerald-300" />
                ) : (
                  <Lock className="h-3 w-3 text-[#706788]" />
                )}
              </div>
              <div className="mt-1 line-clamp-1 font-['Outfit'] text-xs font-semibold text-white">
                {m.title.replace(/^Mois \d+\s+—\s+/, '')}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#a39bb8]">
                <span className="font-['JetBrains_Mono'] tabular-nums">
                  {doneCount}/{mNotions.length}
                </span>
                <span
                  className={
                    m.maxRhythmSubdivision === 'sixteenth'
                      ? 'text-emerald-300'
                      : 'text-[#e3c28d]'
                  }
                >
                  {m.maxRhythmSubdivision === 'sixteenth'
                    ? '16es OK'
                    : m.month <= 2
                    ? 'Croches max'
                    : 'Triolets max'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Month Header & Concert Milestone */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="space-y-2 rounded-xl border border-[#2b253d] bg-[#161320] p-4 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-['Outfit'] text-base font-bold text-white">
              {monthMeta.title}
            </h3>
            <span
              className={`rounded border px-2 py-0.5 font-['JetBrains_Mono'] text-[10px] font-semibold ${
                monthMeta.maxRhythmSubdivision === 'sixteenth'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-[#e3c28d]/40 bg-[#e3c28d]/10 text-[#f3dec0]'
              }`}
            >
              {monthMeta.rhythmCapLabel}
            </span>
          </div>
          <p className="text-xs text-[#b8b0cc]">{monthMeta.subtitle}</p>
          <div className="grid grid-cols-1 gap-2 pt-1 text-[11px] sm:grid-cols-2">
            <div className="rounded-lg border border-sky-500/25 bg-sky-500/5 px-2.5 py-1.5 text-sky-100">
              <strong className="text-sky-300">𝄢 Clé de fa :</strong> {monthMeta.bassClefMilestone}
            </div>
            <div className="rounded-lg border border-fuchsia-500/25 bg-fuchsia-500/5 px-2.5 py-1.5 text-fuchsia-100">
              <strong className="text-fuchsia-300">Slap :</strong> {monthMeta.slapMilestone}
            </div>
          </div>
          <p className="text-[11px] text-emerald-200">
            <span className="font-semibold">Objectif du mois :</span> {monthMeta.victoryGoal}
          </p>
        </div>

        <div className="rounded-xl border border-[#e3c28d]/35 bg-[#1a1622] p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f3dec0]">
            <Award className="h-3.5 w-3.5 text-[#e3c28d]" />
            {monthMeta.concertTitle}
          </div>
          <div className="mt-2 space-y-2">
            {concertSongs.map((song) => {
              const entry = getSongEntry(progress, `pilot:${song.id}`);
              const status = computePilotSongAutoStatus(song, progress);
              const isOk = Boolean(entry?.userConfirmedOk);
              return (
                <div
                  key={song.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#2b253d] bg-[#0d0b12]/70 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-semibold text-white">
                      {song.title}
                    </div>
                    <div className="truncate text-[10px] text-[#8f86a8]">
                      {song.artist} · {SONG_STATUS_META[status].label}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateProgress((prev) =>
                          toggleSongConfirmedOk(prev, `pilot:${song.id}`, status)
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                        isOk
                          ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                          : 'border-[#3a3154] bg-[#161320] text-[#b8b0cc] hover:border-emerald-500/40'
                      }`}
                    >
                      <Check className="h-2.5 w-2.5" />
                      OK
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid: 4 Notion Cards + Active Lesson Detail */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: 4 Notions */}
        <div className="space-y-2.5 xl:col-span-5">
          {monthNotions.map((notion, idx) => {
            const entry = getNotionEntry(progress, notion.id);
            const unlocked = arePrerequisitesMet(notion, validatedIds);
            const isSelected = activeNotion?.id === notion.id;
            const statusMeta = NOTION_STATUS_META[entry.status];

            return (
              <div
                key={notion.id}
                onClick={() => setSelectedNotionId(notion.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedNotionId(notion.id);
                  }
                }}
                className={`cursor-pointer rounded-xl border p-3.5 transition-colors ${
                  isSelected
                    ? 'border-[#8a4fd1] bg-[#1e1830]'
                    : 'border-[#2b253d] bg-[#161320] hover:border-[#663399]/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-['JetBrains_Mono'] text-[10px] font-bold text-[#c9a7eb]">
                        M{notion.month}.{idx + 1} · {notion.weekRange}
                      </span>
                      {unlocked ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-300">
                          <Unlock className="h-2.5 w-2.5" />
                          Débloquée
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-[#a39bb8]">
                          <Lock className="h-2.5 w-2.5" />
                          Prérequis
                        </span>
                      )}
                      {notion.includesBassClef && (
                        <span className="rounded border border-sky-500/35 bg-sky-500/10 px-1 py-0.5 text-[9px] text-sky-200">
                          Clé de fa
                        </span>
                      )}
                      {notion.includesSlap && (
                        <span className="rounded border border-fuchsia-500/35 bg-fuchsia-500/10 px-1 py-0.5 text-[9px] text-fuchsia-200">
                          Slap
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1 font-['Outfit'] text-sm font-semibold text-white">
                      {notion.title}
                    </h4>
                  </div>

                  <span
                    className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-semibold ${statusMeta.cls}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                <p className="mt-1.5 text-[11px] leading-relaxed text-[#a39bb8]">
                  {notion.description}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#2b253d]/80 pt-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-['JetBrains_Mono'] text-[10px] text-[#8f86a8]">
                      {RHYTHM_SUBDIVISION_LABELS[notion.maxRhythmSubdivision]}
                    </span>
                    <span className="text-[10px] text-[#6d6487]">·</span>
                    <span className="font-['JetBrains_Mono'] text-[10px] text-[#e3c28d]">
                      {notion.autonomyCodes.join('/')}
                    </span>
                  </div>
                  <div
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {(['non_vu', 'en_cours', 'valide'] as NotionStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          updateProgress((prev) => setNotionStatus(prev, notion.id, st))
                        }
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                          entry.status === st
                            ? NOTION_STATUS_META[st].cls
                            : 'border-[#2b253d] bg-[#0d0b12] text-[#7f7696] hover:text-white'
                        }`}
                      >
                        {st === 'non_vu' ? 'À voir' : st === 'en_cours' ? 'En cours' : 'OK'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Active Lesson (5-Step Flow, Bass Clef Guide, Source Attribution, Exercises, Recommendations) */}
        {activeNotion && activeLesson && (
          <div className="space-y-4 rounded-xl border border-[#2b253d] bg-[#161320] p-4 xl:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#2b253d] pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-['JetBrains_Mono'] text-[10px] font-semibold uppercase tracking-wide text-[#c9a7eb]">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3 w-3" />
                    Leçon en 5 étapes · ~{activeLesson.estimatedMinutes} min
                  </span>
                  <span className="rounded border border-[#3a3154] bg-[#0d0b12] px-1.5 py-0.5 normal-case text-[#b8b0cc]">
                    {SOURCE_KIND_LABELS[activeLesson.sourceAttribution.kind]}
                  </span>
                </div>
                <h3 className="mt-1 font-['Outfit'] text-lg font-bold text-white">
                  {activeNotion.title}
                </h3>
                <p className="mt-0.5 text-[10px] text-[#8f86a8]">
                  Source : {activeLesson.sourceAttribution.reference} — {activeLesson.sourceAttribution.note}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#2b253d] bg-[#0d0b12] px-2.5 py-1 text-[10px] text-[#a39bb8]">
                  Meilleur BPM
                  <input
                    type="number"
                    min={30}
                    max={240}
                    value={getNotionEntry(progress, activeNotion.id).bestBpm ?? ''}
                    placeholder="—"
                    onChange={(e) => {
                      const val = e.target.value ? Number(e.target.value) : null;
                      updateProgress((prev) =>
                        setNotionBestBpm(prev, activeNotion.id, val)
                      );
                    }}
                    className="w-14 rounded bg-[#161320] px-1.5 py-0.5 text-center font-['JetBrains_Mono'] text-[11px] font-bold text-white outline-none focus:ring-1 focus:ring-[#8a4fd1]"
                  />
                </label>
                {activeNotion.linkedWeeks[0] && (
                  <button
                    type="button"
                    onClick={() => onJumpToWeek(activeNotion.linkedWeeks[0])}
                    className="rounded-lg border border-[#3a3154] bg-[#1e1a2b] px-2.5 py-1.5 text-[10px] font-medium text-[#e3d1f7] hover:border-[#8a4fd1] hover:text-white"
                  >
                    Semaine S{activeNotion.linkedWeeks[0]}
                  </button>
                )}
              </div>
            </div>

            {/* Prerequisites */}
            {activeNotion.prerequisites.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[#8f86a8]">Prérequis :</span>
                {activeNotion.prerequisites.map((pid) => {
                  const ok = validatedIds.has(pid);
                  return (
                    <span
                      key={pid}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] ${
                        ok
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                          : 'border-[#3a3154] bg-[#0d0b12] text-[#a39bb8]'
                      }`}
                    >
                      {ok ? (
                        <CheckCircle2 className="h-2.5 w-2.5" />
                      ) : (
                        <Lock className="h-2.5 w-2.5" />
                      )}
                      {notionTitleMap.get(pid) ?? pid}
                    </span>
                  );
                })}
              </div>
            )}

            {/* Mandatory 5-Step Pedagogical Flow */}
            <div className="space-y-2 rounded-xl border border-[#2b253d] bg-[#0d0b12]/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-white">
                  1. Explication complète (comprendre avant de jouer)
                </span>
                <button
                  type="button"
                  onClick={() => setShowFullExplanation((v) => !v)}
                  className="text-[10px] text-[#c9a7eb] hover:underline"
                >
                  {showFullExplanation ? 'Réduire' : 'Déplier'}
                </button>
              </div>
              {showFullExplanation && (
                <div className="grid grid-cols-1 gap-1.5 text-[11px] leading-relaxed text-[#d6cfe6] sm:grid-cols-2">
                  <div>
                    <strong className="text-[#c9a7eb]">Ce que c’est :</strong>{' '}
                    {activeLesson.fiveStepFlow.explanation.what}
                  </div>
                  <div>
                    <strong className="text-[#c9a7eb]">Pourquoi :</strong>{' '}
                    {activeLesson.fiveStepFlow.explanation.why}
                  </div>
                  <div>
                    <strong className="text-[#c9a7eb]">Utilité musicale :</strong>{' '}
                    {activeLesson.fiveStepFlow.explanation.musicalUse}
                  </div>
                  <div>
                    <strong className="text-[#c9a7eb]">Fonctionnement :</strong>{' '}
                    {activeLesson.fiveStepFlow.explanation.howItWorks}
                  </div>
                  <div>
                    <strong className="text-[#c9a7eb]">Comment jouer :</strong>{' '}
                    {activeLesson.fiveStepFlow.explanation.howToPlay}
                  </div>
                  <div>
                    <strong className="text-[#c9a7eb]">Comment reconnaître :</strong>{' '}
                    {activeLesson.fiveStepFlow.explanation.howToRecognize}
                  </div>
                  <div className="sm:col-span-2">
                    <strong className="text-[#c9a7eb]">Comment réutiliser :</strong>{' '}
                    {activeLesson.fiveStepFlow.explanation.howToReuse}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 border-t border-[#2b253d] pt-2 text-[11px] sm:grid-cols-2">
                <div className="rounded-lg bg-[#161320] px-2.5 py-1.5 text-[#d6cfe6]">
                  <strong className="text-sky-300">2. Démonstration :</strong>{' '}
                  {activeLesson.fiveStepFlow.demonstration}
                </div>
                <div className="rounded-lg bg-[#161320] px-2.5 py-1.5 text-[#d6cfe6]">
                  <strong className="text-amber-300">3. Pratique :</strong>{' '}
                  {activeLesson.fiveStepFlow.practice}
                </div>
                <div className="rounded-lg bg-[#161320] px-2.5 py-1.5 text-[#d6cfe6]">
                  <strong className="text-[#e3c28d]">4. Application :</strong>{' '}
                  {activeLesson.fiveStepFlow.application}
                </div>
                <div className="rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-emerald-200">
                  <strong className="text-emerald-300">5. Validation :</strong>{' '}
                  {activeLesson.fiveStepFlow.validation}
                </div>
              </div>
            </div>

            {/* Fretboard / Tab Diagram + Bass Clef Guide side-by-side */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {activeLesson.fretboardDiagram && (
                <div className="rounded-xl border border-[#2b253d] bg-[#0d0b12] p-3">
                  <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#8f86a8]">
                    Diagramme manche / tablature
                  </div>
                  <pre className="overflow-x-auto font-['JetBrains_Mono'] text-[11px] leading-relaxed text-[#e3d1f7]">
                    {activeLesson.fretboardDiagram}
                  </pre>
                </div>
              )}

              <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-sky-300">
                  𝄢 Lecture en clé de fa · Étape {activeLesson.bassClefGuide.stage}/6 — {activeLesson.bassClefGuide.label}
                </div>
                <pre className="overflow-x-auto whitespace-pre-wrap font-['JetBrains_Mono'] text-[10px] leading-relaxed text-sky-100">
                  {activeLesson.bassClefGuide.staffSnippet}
                </pre>
                <div className="mt-1.5 text-[10px] text-[#c8c0dc]">
                  <strong>Manche :</strong> {activeLesson.bassClefGuide.fretboardMapping}
                </div>
                <div className="mt-1 text-[10px] text-sky-200/90">
                  {activeLesson.bassClefGuide.readingTip}
                </div>
              </div>
            </div>

            {activeLesson.slapTip && (
              <div className="rounded-lg border border-fuchsia-500/30 bg-fuchsia-500/10 px-3 py-2 text-[11px] text-fuchsia-100">
                <strong className="text-fuchsia-300">Geste Slap :</strong> {activeLesson.slapTip}
              </div>
            )}

            {/* Playable Metronome Exercises */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#c9a7eb]" />
                Exercice au métronome (lecteur intégré · doigts & slap)
              </div>
              {activeExercises.map((ex) => (
                <div
                  key={ex.id}
                  className="space-y-2.5 rounded-xl border border-[#3a3154] bg-[#120f1b] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-white">{ex.title}</span>
                        <span className="rounded border border-[#2b253d] bg-[#161320] px-1.5 py-0.5 font-['JetBrains_Mono'] text-[10px] text-[#c9a7eb]">
                          {ex.minBpm} → {ex.targetBpm} BPM
                        </span>
                        <span className="rounded border border-[#2b253d] bg-[#161320] px-1.5 py-0.5 text-[10px] text-[#a39bb8]">
                          {ex.type} · {ex.loopBars} mes.
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#a39bb8]">{ex.description}</p>
                      <p className="mt-0.5 text-[10px] text-[#8f86a8]">
                        {ex.repetitions} · {ex.validationHint}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLaunchExercise(ex, activeNotion)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#663399] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7b42b5] whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Jouer
                    </button>
                  </div>
                  <ExercisePedagogyGuide
                    compact
                    alphaTex={ex.alphaTex}
                    targetBpm={ex.targetBpm}
                    onPracticeOpenString={(openAlphaTex, slowBpm) =>
                      onLaunchExercise(
                        {
                          ...ex,
                          title: `${ex.title} — Corde à vide Mi`,
                          alphaTex: openAlphaTex,
                          minBpm: slowBpm,
                          targetBpm: slowBpm,
                        },
                        activeNotion
                      )
                    }
                  />
                </div>
              ))}
            </div>

            {/* "Où pratiquer ça" */}
            <div className="space-y-3 border-t border-[#2b253d] pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Music2 className="h-3.5 w-3.5 text-[#e3c28d]" />
                  Où pratiquer ça ({pilotRecs.length} morceaux pilotes)
                </div>
                <span className="text-[10px] text-[#8f86a8]">
                  Score motif = répétition + signature + saillance
                </span>
              </div>

              <div className="space-y-2.5">
                {pilotRecs.map(({ riff, song, matchMode }) => {
                  const showSimple = Boolean(showSimplifiedRiffs[riff.id]);
                  const autoStatus = computePilotSongAutoStatus(song, progress);
                  const savedEntry = getSongEntry(progress, `pilot:${song.id}`);
                  const isOk = Boolean(savedEntry?.userConfirmedOk);

                  return (
                    <div
                      key={riff.id}
                      className="rounded-xl border border-[#2b253d] bg-[#0d0b12]/80 p-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-semibold text-white">
                              {song.title}
                            </span>
                            <span className="text-[11px] text-[#8f86a8]">· {song.artist}</span>
                            <span className="rounded border border-[#2b253d] bg-[#161320] px-1.5 py-0.5 font-['JetBrains_Mono'] text-[10px] text-[#c9a7eb]">
                              Niv. {song.difficulty} · {song.bpm} BPM · {song.key}
                            </span>
                            <span className="rounded border border-[#3a3154] bg-[#161320] px-1.5 py-0.5 text-[10px] text-[#e3c28d]">
                              {RIFF_ROLE_LABELS[riff.riffRole]}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                                matchMode === 'ready'
                                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                                  : matchMode === 'simplified_ready'
                                  ? 'border-sky-500/40 bg-sky-500/10 text-sky-200'
                                  : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                              }`}
                            >
                              {matchMode === 'ready'
                                ? 'Prêt'
                                : matchMode === 'simplified_ready'
                                ? 'Simplifiée prête'
                                : 'Défi'}
                            </span>
                          </div>
                          <div className="mt-1 text-[10px] text-[#a39bb8]">
                            {riff.label} (mes. {riff.measures.start}–{riff.measures.end}) · Score{' '}
                            <span className="font-['JetBrains_Mono'] font-bold text-[#f3dec0]">
                              {riff.score_total}/100
                            </span>{' '}
                            <span className="text-[#7f7696]">
                              (Rép. {riff.score_repetition} · Sign. {riff.score_signature} · Sail. {riff.score_saillance})
                            </span>
                            {riff.verifiedSource && (
                              <span className="text-[#7f7696]"> · {riff.verifiedSource}</span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <select
                            aria-label={`Statut de ${song.title}`}
                            value={autoStatus}
                            onChange={(e) =>
                              updateProgress((prev) =>
                                setSongProgressStatus(
                                  prev,
                                  `pilot:${song.id}`,
                                  e.target.value as SongMasteryStatus
                                )
                              )
                            }
                            className={`rounded border px-1.5 py-1 text-[10px] font-medium outline-none ${SONG_STATUS_META[autoStatus].cls}`}
                          >
                            <option value="inabordable" className="bg-[#161320] text-white">
                              Inabordable
                            </option>
                            <option value="partiel" className="bg-[#161320] text-white">
                              Partiel
                            </option>
                            <option value="jouable" className="bg-[#161320] text-white">
                              Jouable
                            </option>
                            <option value="maitrise" className="bg-[#161320] text-white">
                              Maîtrisé
                            </option>
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              updateProgress((prev) =>
                                toggleSongConfirmedOk(prev, `pilot:${song.id}`, autoStatus)
                              )
                            }
                            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold ${
                              isOk
                                ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                                : 'border-[#3a3154] bg-[#161320] text-[#b8b0cc] hover:border-emerald-500/40'
                            }`}
                          >
                            <Check className="h-3 w-3" />
                            OK
                          </button>

                          {song.songsterrSearch ? (
                            <a
                              href={`https://www.songsterr.com/?pattern=${encodeURIComponent(song.songsterrSearch)}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Suggestion optionnelle à importer depuis Songsterr"
                              className="inline-flex items-center gap-1 rounded border border-[#3a3154] bg-[#161320] px-2 py-1 text-[10px] text-[#b8b0cc] hover:border-[#8a4fd1] hover:text-white"
                            >
                              Importer (opt.)
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          ) : null}
                        </div>
                      </div>

                      {song.sourceStatus !== 'bundled' && song.sourceNote && (
                        <div className="mt-1.5 text-[10px] text-amber-200/90">
                          {song.sourceNote}
                        </div>
                      )}

                      <div className="mt-2 rounded-lg border border-[#2b253d] bg-[#120f1b] p-2">
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="text-[10px] text-[#8f86a8]">
                            {showSimple
                              ? `Version simplifiée (${riff.simplifiedRule ?? 'réduction rythmique'})`
                              : 'Repère du motif caractéristique'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setShowSimplifiedRiffs((prev) => ({
                                ...prev,
                                [riff.id]: !prev[riff.id],
                              }))
                            }
                            className="rounded border border-[#3a3154] bg-[#161320] px-2 py-0.5 text-[10px] font-medium text-[#d7b8f7] hover:border-[#8a4fd1]"
                          >
                            {showSimple ? 'Voir originale' : 'Voir simplifiée'}
                          </button>
                        </div>
                        <pre className="overflow-x-auto font-['JetBrains_Mono'] text-[10px] leading-relaxed text-[#e3d1f7]">
                          {showSimple ? riff.simplifiedTab : riff.tabNotes}
                        </pre>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Matched songs from User's REAL IndexedDB Library */}
              <div className="rounded-xl border border-[#2b253d] bg-[#120f1b] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e3d1f7]">
                    <Library className="h-3.5 w-3.5 text-[#c9a7eb]" />
                    Dans ta bibliothèque personnelle ({libraryMatches.length})
                  </span>
                  <span className="text-[10px] text-[#8f86a8]">
                    Priorité à tes morceaux importés
                  </span>
                </div>
                {libraryMatches.length === 0 ? (
                  <p className="mt-1.5 text-[11px] text-[#8f86a8]">
                    Aucun morceau de ta bibliothèque personnelle ne correspond encore à cette notion — importe des titres via Songsterr/HAR ou ouvre un morceau pilote ci-dessus.
                  </p>
                ) : (
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {libraryMatches.map(({ song, matchedReason }) => {
                      const saved = getSongEntry(progress, `lib:${song.id}`);
                      const isOk = Boolean(saved?.userConfirmedOk);
                      return (
                        <div
                          key={song.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#2b253d] bg-[#161320] px-2.5 py-2"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-semibold text-white">
                              {song.title}
                            </div>
                            <div className="truncate text-[10px] text-[#8f86a8]">
                              {song.artist} · {matchedReason}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateProgress((prev) =>
                                  toggleSongConfirmedOk(prev, `lib:${song.id}`, 'jouable')
                                )
                              }
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                isOk
                                  ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                                  : 'border-[#3a3154] text-[#a39bb8] hover:text-white'
                              }`}
                            >
                              OK
                            </button>
                            {(() => {
                              const play = computeSongPlayability(song, learnerPlayProfile);
                              const tone = getPlayabilityTone(play.percentPlayable);
                              return (
                                <span
                                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${tone.badgeCls}`}
                                  title={play.basisLabel}
                                >
                                  {play.percentPlayable}% jouable
                                </span>
                              );
                            })()}
                            {onPlayLibrarySong && (
                              <button
                                type="button"
                                onClick={() => onPlayLibrarySong(song)}
                                className="rounded bg-[#663399]/35 px-2 py-0.5 text-[10px] font-semibold text-[#e3d1f7] hover:bg-[#663399] hover:text-white"
                              >
                                Jouer
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Autonomous Songs List */}
      {autonomousSongs.length > 0 && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3">
          <div className="text-xs font-semibold text-emerald-200">
            Morceaux que tu peux faire en entier ({autonomousSongs.length})
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {autonomousSongs.map((item) => (
              <span
                key={item.key}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-[#0d0b12]/70 px-2.5 py-1 text-[11px] text-emerald-100"
              >
                <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                {item.title} · <span className="text-[#8f86a8]">{item.artist}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Pedagogical Audit & 24 × 12 Coverage Matrix */}
      <div className="rounded-xl border border-[#2b253d] bg-[#161320]">
        <button
          type="button"
          onClick={() => setShowMatrix((v) => !v)}
          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold text-white"
        >
          <span className="inline-flex flex-wrap items-center gap-2">
            <Grid className="h-3.5 w-3.5 text-[#c9a7eb]" />
            Audit pédagogique & matrice de couverture (24 notions × 12 morceaux pilotes)
            {coverageGapsCount > 0 ? (
              <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-200">
                <AlertTriangle className="h-2.5 w-2.5" />
                {coverageGapsCount} trou(s) &lt; 2
              </span>
            ) : (
              <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-200">
                100 % couvert (≥ 2 morceaux/notion)
              </span>
            )}
          </span>
          {showMatrix ? (
            <ChevronUp className="h-4 w-4 text-[#a39bb8]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#a39bb8]" />
          )}
        </button>

        {showMatrix && (
          <div className="space-y-4 border-t border-[#2b253d] p-4">
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
              {auditChecks.map((check) => (
                <div
                  key={check.id}
                  className={`rounded-lg border px-3 py-2 text-[11px] ${
                    check.status === 'ok'
                      ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-100'
                      : 'border-amber-500/35 bg-amber-500/10 text-amber-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold">
                    {check.status === 'ok' ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                    )}
                    {check.label}
                  </div>
                  <p className="mt-0.5 text-[10px] opacity-85">{check.detail}</p>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-[10px]">
                <thead>
                  <tr className="border-b border-[#2b253d] text-[#a39bb8]">
                    <th className="sticky left-0 bg-[#161320] py-2 pr-3 font-semibold text-white">
                      Notion
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">Nb</th>
                    {STRUCTURED_SONGS.map((s) => (
                      <th
                        key={s.id}
                        className="max-w-[78px] px-1 py-2 text-center font-medium text-[#b8b0cc]"
                        title={`${s.title} — ${s.artist}`}
                      >
                        <div className="truncate">{s.title}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {coverageMatrix.map((row) => (
                    <tr
                      key={row.notion.id}
                      className={`border-b border-[#2b253d]/60 ${
                        row.hasGap ? 'bg-amber-500/10' : ''
                      }`}
                    >
                      <td className="sticky left-0 bg-[#161320] py-1.5 pr-3 text-[#d6cfe6]">
                        <span className="font-['JetBrains_Mono'] text-[#c9a7eb]">
                          M{row.notion.month}
                        </span>{' '}
                        {row.notion.title}
                      </td>
                      <td
                        className={`px-1.5 py-1.5 text-center font-['JetBrains_Mono'] font-bold ${
                          row.hasGap ? 'text-amber-300' : 'text-emerald-300'
                        }`}
                      >
                        {row.count}
                      </td>
                      {STRUCTURED_SONGS.map((s) => {
                        const covered = row.songIds.includes(s.id);
                        return (
                          <td key={s.id} className="px-1 py-1.5 text-center">
                            {covered ? (
                              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                            ) : (
                              <span className="inline-block h-1.5 w-1.5 rounded-sm bg-[#2b253d]" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
