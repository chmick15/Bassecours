import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Headphones,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  VERIFIED_BACKING_TRACKS,
  VERIFIED_COMPLEMENTARY_RESOURCES,
} from './backingTracksCatalog';
import { CourseDataset } from './courseModel';
import {
  CourseProgressState,
  DueReviewItem,
  ExerciseOutcome,
  getDueReviewQueue,
} from './courseProgressStore';
import { resolveInAppCourseExplanation } from './inAppCourseExplanations';

interface BackingTracksAndReviewsPanelProps {
  dataset: CourseDataset;
  progress: CourseProgressState;
  activeWeekNum?: number;
  onJumpToSession: (weekNum: number, sessionId: string) => void;
  onRateReviewItem: (item: DueReviewItem, outcome: ExerciseOutcome) => void;
}

const OUTCOME_BADGE: Record<ExerciseOutcome, { label: string; className: string }> = {
  difficile: {
    label: 'Difficile',
    className: 'border-rose-500/45 bg-rose-500/15 text-rose-300',
  },
  a_retravailler: {
    label: 'À retravailler',
    className: 'border-amber-500/45 bg-amber-500/15 text-amber-300',
  },
  reussi: {
    label: 'Réussi',
    className: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
  },
};

export function BackingTracksAndReviewsPanel({
  dataset,
  progress,
  activeWeekNum,
  onJumpToSession,
  onRateReviewItem,
}: BackingTracksAndReviewsPanelProps) {
  const [expandedResId, setExpandedResId] = useState<string | null>(null);
  const dueQueue = useMemo(
    () => getDueReviewQueue(dataset, progress),
    [dataset, progress]
  );

  return (
    <div className="space-y-6">
      {/* Spaced-repetition review queue */}
      <section className="rounded-xl border border-[#2b253d] bg-[#161320] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <CalendarClock className="h-4 w-4 text-amber-300" />
              File de révision espacée
            </h3>
            <p className="mt-1 text-xs text-[#a39bb8]">
              Tous les exercices marqués « Difficile » ou « À retravailler » remontent ici automatiquement selon leur date de révision conseillée.
            </p>
          </div>
          <span className="rounded-md border border-[#2b253d] bg-[#0d0b12] px-2.5 py-1 font-['JetBrains_Mono'] text-xs text-white tabular-nums">
            {dueQueue.length} élément{dueQueue.length > 1 ? 's' : ''}
          </span>
        </div>

        {dueQueue.length === 0 ? (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              Aucune révision en attente. Évalue tes exercices dans une séance (« Réussi / À retravailler / Difficile ») pour alimenter ton planificateur adaptatif.
            </span>
          </div>
        ) : (
          <div className="mt-3 divide-y divide-[#241e33]">
            {dueQueue.slice(0, 12).map((item) => {
              const badge = OUTCOME_BADGE[item.outcome];
              return (
                <div
                  key={`${item.sessionId}-${item.exerciseKey}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded border border-[#2b253d] bg-[#0d0b12] px-1.5 py-0.5 font-['JetBrains_Mono'] text-[10px] text-[#d7b8f7]">
                        S{String(item.weekNum).padStart(2, '0')} · {item.sessionId}
                      </span>
                      <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.className}`}>
                        {badge.label}
                      </span>
                      {item.isOverdue && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-300">
                          <AlertTriangle className="h-3 w-3" />À revoir
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs font-medium text-white">
                      {item.exerciseName}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onJumpToSession(item.weekNum, item.sessionId)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#2b253d] bg-[#0d0b12] px-2.5 py-1 text-[11px] font-medium text-[#e3d1f7] hover:border-[#8a4fd1] hover:text-white"
                    >
                      <Play className="h-3 w-3" />
                      Ouvrir
                    </button>
                    <button
                      type="button"
                      onClick={() => onRateReviewItem(item, 'reussi')}
                      className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25"
                    >
                      Réussi
                    </button>
                    <button
                      type="button"
                      onClick={() => onRateReviewItem(item, 'a_retravailler')}
                      className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 6 verified YouTube improvisation backing tracks */}
      <section className="rounded-xl border border-[#2b253d] bg-[#161320] p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Headphones className="h-4 w-4 text-[#d7b8f7]" />
          Studio d’improvisation — 6 backing tracks vérifiés
        </h3>
        <p className="mt-1 text-xs text-[#a39bb8]">
          Pistes YouTube sans basse issues du registre vérifié de{' '}
          <span className="font-['JetBrains_Mono'] text-[#cfc6e6]">chmick15/bass</span>{' '}
          (oEmbed vérifié) pour transformer chaque notion théorique en jeu libre.
        </p>

        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {VERIFIED_BACKING_TRACKS.map((track) => {
            const isLinkedNow = activeWeekNum ? track.linkedWeeks.includes(activeWeekNum) : false;
            return (
              <div
                key={track.id}
                className={`flex flex-col justify-between rounded-lg border p-3.5 transition-colors ${
                  isLinkedNow
                    ? 'border-[#8a4fd1]/70 bg-[#663399]/15'
                    : 'border-[#2b253d] bg-[#0d0b12]'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded border border-[#2b253d] bg-[#161320] px-2 py-0.5 text-[10px] font-semibold text-[#d7b8f7]">
                      {track.style} · {track.keySignature}
                    </span>
                    <span className="font-['JetBrains_Mono'] text-[10px] text-[#8f86a8]">
                      {track.linkedWeeks.map((w) => `S${String(w).padStart(2, '0')}`).join(', ')}
                    </span>
                  </div>
                  <h4 className="mt-2 text-xs font-semibold text-white">{track.title}</h4>
                  <p className="mt-0.5 text-[11px] text-[#9b93b0]">{track.author}</p>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#cfc6e6]">
                    {track.practicePrompt}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#241e33] pt-2.5">
                  <span className="text-[10px] text-emerald-300/90">Vérifié</span>
                  <a
                    href={track.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md bg-[#663399] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#7b42b5]"
                  >
                    Ouvrir YouTube
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7 complementary verified references with inline explanations */}
      <section className="rounded-xl border border-[#2b253d] bg-[#161320] p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <BookOpen className="h-4 w-4 text-sky-300" />
          Références complémentaires & fiches intégrées ({VERIFIED_COMPLEMENTARY_RESOURCES.length})
        </h3>
        <p className="mt-1 text-xs text-[#a39bb8]">
          Lis la synthèse directement ici sans quitter l’application ; le site externe reste proposé en option.
        </p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {VERIFIED_COMPLEMENTARY_RESOURCES.map((res) => {
            const isExpanded = expandedResId === res.id;
            const inlineExp = resolveInAppCourseExplanation(res.url, `${res.title} ${res.practicePrompt}`);
            return (
              <div
                key={res.id}
                className="flex flex-col justify-between rounded-lg border border-[#2b253d] bg-[#0d0b12] p-3 transition-colors hover:border-[#4b3c6b]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold text-white">
                      {res.title}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[#8f86a8]">
                      {res.linkedWeeks.map((w) => `S${String(w).padStart(2, '0')}`).join(', ')}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#9b93b0]">{res.practicePrompt}</p>

                  {isExpanded && (
                    <div className="mt-2.5 space-y-2 rounded-lg border border-[#3a3154] bg-[#151120] p-2.5 text-[11px] text-[#d6cfe6]">
                      <div className="font-semibold text-[#e3d1f7]">{inlineExp.title}</div>
                      <p className="text-emerald-200/90">{inlineExp.keyTakeaway}</p>
                      {inlineExp.explanationParagraphs.map((p, idx) => (
                        <p key={idx} className="leading-relaxed text-[#c6bed8]">{p}</p>
                      ))}
                      {inlineExp.visualFormula && (
                        <div className="rounded border border-[#2b253d] bg-[#0d0b12] px-2 py-1 font-mono text-[10px] text-emerald-300">
                          {inlineExp.visualFormula}
                        </div>
                      )}
                      <ul className="list-disc space-y-0.5 pl-4 text-[#b8b0cc]">
                        {inlineExp.howToReadOrApply.map((line, idx) => (
                          <li key={idx}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#241e33] pt-2 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setExpandedResId(isExpanded ? null : res.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#8a4fd1]/45 bg-[#663399]/20 px-2 py-1 font-semibold text-[#e3d1f7] hover:bg-[#663399]/35"
                  >
                    <BookOpen className="h-3 w-3" />
                    {isExpanded ? 'Masquer la fiche' : 'Lire dans l’appli'}
                  </button>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#8f86a8] hover:text-white"
                  >
                    {res.author} (externe)
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
