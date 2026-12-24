import { CheckCircle2, Clock, Compass, Lock, Music2, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  COMPETENCY_DOMAIN_META,
  CompetencyDomain,
  CompetencyStatus,
  evaluateCompetencies,
} from './competencyGraph';
import { CourseDataset } from './courseModel';
import { CourseProgressState } from './courseProgressStore';

interface CompetencyRoadmapPanelProps {
  dataset: CourseDataset;
  progress: CourseProgressState;
  onJumpToWeek: (weekNum: number) => void;
  onOpenSongById?: (songId: number) => void;
}

const STATUS_META: Record<
  CompetencyStatus,
  { label: string; className: string; icon: typeof CheckCircle2 }
> = {
  validee: {
    label: 'Validée',
    className: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    icon: CheckCircle2,
  },
  en_cours: {
    label: 'En cours',
    className: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
    icon: Clock,
  },
  a_reviser: {
    label: 'À réviser',
    className: 'border-amber-500/45 bg-amber-500/15 text-amber-300',
    icon: RotateCcw,
  },
  non_demarree: {
    label: 'À découvrir',
    className: 'border-[#2b253d] bg-[#161320] text-[#9b93b0]',
    icon: Lock,
  },
};

export function CompetencyRoadmapPanel({
  dataset,
  progress,
  onJumpToWeek,
  onOpenSongById,
}: CompetencyRoadmapPanelProps) {
  const [domainFilter, setDomainFilter] = useState<'all' | CompetencyDomain>('all');

  const evaluated = useMemo(
    () => evaluateCompetencies(dataset, progress),
    [dataset, progress]
  );

  const summary = useMemo(() => {
    const validated = evaluated.filter((e) => e.status === 'validee').length;
    const reviewing = evaluated.filter((e) => e.status === 'a_reviser').length;
    const active = evaluated.filter((e) => e.status === 'en_cours').length;
    return { total: evaluated.length, validated, reviewing, active };
  }, [evaluated]);

  const filtered = useMemo(
    () =>
      domainFilter === 'all'
        ? evaluated
        : evaluated.filter((e) => e.competency.domain === domainFilter),
    [evaluated, domainFilter]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#2b253d] bg-[#161320] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Compass className="h-4 w-4 text-[#d7b8f7]" />
              Graphe de compétences indépendant
            </h3>
            <p className="mt-1 text-xs text-[#a39bb8]">
              Les morceaux servent de terrain d’application. Une compétence est validée lorsque les séances associées sont terminées sans exercice marqué « À retravailler » ou « Difficile ».
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] font-medium tabular-nums">
            <span className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 text-emerald-300">
              {summary.validated} / {summary.total} validées
            </span>
            {summary.reviewing > 0 && (
              <span className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-amber-300">
                {summary.reviewing} à réviser
              </span>
            )}
            <span className="rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-1 text-sky-300">
              {summary.active} en cours
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setDomainFilter('all')}
            className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              domainFilter === 'all'
                ? 'border-[#8a4fd1] bg-[#663399]/30 text-white'
                : 'border-[#2b253d] bg-[#0d0b12] text-[#a39bb8] hover:text-white'
            }`}
          >
            Tous les domaines
          </button>
          {(Object.keys(COMPETENCY_DOMAIN_META) as CompetencyDomain[]).map((domain) => {
            const meta = COMPETENCY_DOMAIN_META[domain];
            return (
              <button
                key={domain}
                type="button"
                onClick={() => setDomainFilter(domain)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  domainFilter === domain
                    ? meta.toneClass
                    : 'border-[#2b253d] bg-[#0d0b12] text-[#a39bb8] hover:text-white'
                }`}
              >
                {meta.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map((item) => {
          const { competency } = item;
          const domainMeta = COMPETENCY_DOMAIN_META[competency.domain];
          const statusMeta = STATUS_META[item.status];
          const StatusIcon = statusMeta.icon;

          return (
            <div
              key={competency.id}
              className="flex flex-col justify-between rounded-xl border border-[#2b253d] bg-[#161320] p-4 transition-colors hover:border-[#4a3f66]"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${domainMeta.toneClass}`}>
                    {domainMeta.shortLabel} · Mois {competency.month}
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold ${statusMeta.className}`}>
                    <StatusIcon className="h-3 w-3" />
                    {statusMeta.label}
                  </span>
                </div>

                <h4 className="mt-2.5 text-sm font-semibold text-white">{competency.title}</h4>
                <p className="mt-1 text-xs text-[#b8b0cc]">{competency.description}</p>
                <p className="mt-2 text-[11px] text-[#8f86a8]">
                  <strong className="text-[#cfc6e6]">Critère :</strong> {competency.validationCriteria}
                </p>

                {!item.prerequisitesMet && item.missingPrerequisites.length > 0 && (
                  <p className="mt-2 rounded-md border border-[#2b253d] bg-[#0d0b12] px-2.5 py-1.5 text-[11px] text-[#a39bb8]">
                    Prérequis conseillés : {item.missingPrerequisites.join(', ')}
                  </p>
                )}
              </div>

              <div className="mt-3 border-t border-[#241e33] pt-3">
                <div className="flex items-center justify-between text-[11px] text-[#a39bb8]">
                  <span>Progression liée ({item.completedSessions}/{item.totalSessions} séances)</span>
                  <span className="font-['JetBrains_Mono'] text-white tabular-nums">
                    {item.completionPercent}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#0d0b12]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#663399] to-[#a76cf0] transition-all"
                    style={{ width: `${item.completionPercent}%` }}
                  />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {competency.linkedWeeks.map((wn) => (
                    <button
                      key={wn}
                      type="button"
                      onClick={() => onJumpToWeek(wn)}
                      className="rounded border border-[#2b253d] bg-[#0d0b12] px-2 py-0.5 font-['JetBrains_Mono'] text-[10px] font-medium text-[#d7b8f7] hover:border-[#8a4fd1] hover:text-white"
                    >
                      S{String(wn).padStart(2, '0')}
                    </button>
                  ))}
                  {competency.transferSongs.map((s) =>
                    s.songId && onOpenSongById ? (
                      <button
                        key={`${competency.id}-${s.title}`}
                        type="button"
                        onClick={() => onOpenSongById(s.songId!)}
                        className="inline-flex items-center gap-1 rounded border border-[#2b253d] bg-[#1e1a2b] px-2 py-0.5 text-[10px] text-[#cfc6e6] hover:border-[#8a4fd1] hover:text-white"
                      >
                        <Music2 className="h-2.5 w-2.5 text-[#a76cf0]" />
                        {s.title}
                      </button>
                    ) : (
                      <span
                        key={`${competency.id}-${s.title}`}
                        className="inline-flex items-center gap-1 rounded border border-[#2b253d] bg-[#0d0b12] px-2 py-0.5 text-[10px] text-[#9b93b0]"
                      >
                        {s.title}
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
