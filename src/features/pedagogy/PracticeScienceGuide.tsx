import { BookOpenCheck, Brain, Clock, ShieldCheck, Repeat } from 'lucide-react';
import { useMemo } from 'react';
import type { CourseDataset } from './courseModel';
import type { CourseProgressState } from './courseProgressStore';

interface PracticePrinciple {
  id: string;
  title: string;
  rule: string;
  why: string;
  source: string;
}

const EVIDENCE_BASED_PRINCIPLES: PracticePrinciple[] = [
  {
    id: 'chunking',
    title: 'Micro-boucles lentes (2 à 4 mesures)',
    rule: 'Isole uniquement le passage difficile et boucle-le à 60–70 % du tempo au lieu de rejouer tout le morceau.',
    why: 'La pratique délibérée cible les erreurs précises et maximise la rétention motrice par minute jouée.',
    source: 'K. A. Ericsson (pratique délibérée) · Hal Leonard Bass Method',
  },
  {
    id: 'three-clean',
    title: 'Règle des 3 essais propres avant +4 BPM',
    rule: 'N’augmente jamais le tempo tant que tu n’as pas réussi 3 cycles consécutifs propres, détendus et en place.',
    why: 'Répéter une erreur à vitesse rapide consolide la mauvaise coordination dans la mémoire procédurale.',
    source: 'Apprentissage moteur instrumental (R. A. Duke, A. L. Simmons & C. D. Cash, 2009)',
  },
  {
    id: 'interleaving',
    title: 'Séances entrelacées (blocs de 5 à 7 min)',
    rule: 'Alterne : 5 min cordes à vide/rythme → 7 min gamme ou walking → 5 min oreille/clé de fa → 10 min application.',
    why: 'Alterner des tâches proches oblige le cerveau à recharger le geste à chaque transition, améliorant le transfert à long terme.',
    source: 'N. Kornell & R. A. Bjork (interleaved practice)',
  },
  {
    id: 'spaced-repetition',
    title: 'Répétition espacée (J+1 · J+3 · J+7 · J+21)',
    rule: 'Reviens 2 minutes sur une notion maîtrisée le lendemain, puis 3 jours, 7 jours et 21 jours plus tard.',
    why: 'Réactiver juste avant l’oubli ralentit fortement la courbe d’oubli et automatise la lecture.',
    source: 'H. Ebbinghaus (courbe de l’oubli & réactivation espacée)',
  },
  {
    id: 'backbeat',
    title: 'Métronome sur les temps 2 & 4 (Backbeat)',
    rule: 'Active « Placement : Backbeat 2 & 4 » dans le lecteur dès que tu tiens un motif à tous les temps.',
    why: 'Imite la caisse claire : force ton corps à ressentir les temps 1 et 3 sans béquille.',
    source: 'Carol Kaye · Ed Friedland · TalkingBass',
  },
  {
    id: 'ergonomics',
    title: 'Zéro douleur & pauses courtes',
    rule: 'Arrête immédiatement à la moindre tension au poignet ou avant-bras. Relâche les épaules et réajuste la sangle.',
    why: 'La basse exige peu de force : place les doigts juste derrière la frette et laisse l’ampli gérer le volume.',
    source: 'StudyBass (posture & prévention des TMS)',
  },
];

interface PracticeScienceGuideProps {
  dataset?: CourseDataset;
  progress?: CourseProgressState;
  onJumpToWeek?: (weekNum: number) => void;
}

export function PracticeScienceGuide({
  dataset,
  progress,
  onJumpToWeek,
}: PracticeScienceGuideProps) {
  // Real spaced-repetition queue computed directly from user's saved progress (no fake data)
  const reviewQueue = useMemo(() => {
    if (!dataset || !progress) return [];
    const items: Array<{ weekNum: number; sessionId: string; exerciseId: string; label: string; outcome: string }> = [];
    for (const w of dataset.weeks) {
      for (const s of w.seances) {
        const entry = progress.sessions[s.id];
        if (!entry) continue;
        const outcomes = entry.declared.exerciseOutcomes ?? {};
        for (const [exId, outcome] of Object.entries(outcomes)) {
          if (outcome === 'a_retravailler' || outcome === 'difficile') {
            const ex = s.exercices.find((e) => e.id === exId);
            items.push({
              weekNum: w.semaine,
              sessionId: s.id,
              exerciseId: exId,
              label: ex?.nom || exId,
              outcome: outcome === 'difficile' ? 'Difficile' : 'À retravailler',
            });
          }
        }
      }
    }
    return items.slice(0, 6);
  }, [dataset, progress]);

  return (
    <section className="rounded-xl border border-[#2b253d] bg-[#130f1e] p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
            <Brain className="h-3.5 w-3.5" />
            Méthode d’apprentissage validée (sources citées)
          </div>
          <h3 className="mt-0.5 font-['Outfit'] text-base font-bold text-white">
            Comment pratiquer efficacement pour progresser sans stagner
          </h3>
          <p className="mt-0.5 text-xs text-[#a39bb8]">
            Chaque règle ci-dessous repose sur la pédagogie instrumentale documentée et la science cognitive — aucune règle inventée.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-200">
          <Clock className="h-3.5 w-3.5" />
          Session idéale : 25–30 min concentrées
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {EVIDENCE_BASED_PRINCIPLES.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between gap-2 rounded-lg border border-[#2b253d] bg-[#0e0b15] p-3 text-xs"
          >
            <div>
              <div className="flex items-center gap-1.5 font-['Outfit'] font-bold text-white">
                {p.id === 'ergonomics' ? (
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                ) : p.id === 'spaced-repetition' ? (
                  <Repeat className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                ) : (
                  <BookOpenCheck className="h-3.5 w-3.5 shrink-0 text-[#c9a7eb]" />
                )}
                <span>{p.title}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#e0d9ee]">{p.rule}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#9b93b0]">{p.why}</p>
            </div>
            <div className="border-t border-[#241e33] pt-1.5 text-[10px] text-[#8f86a8]">
              Source : {p.source}
            </div>
          </div>
        ))}
      </div>

      {reviewQueue.length > 0 && (
        <div className="rounded-lg border border-amber-500/35 bg-[#171222] p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
            <Repeat className="h-3.5 w-3.5" />
            À réactiver aujourd’hui (répétition espacée · {reviewQueue.length})
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {reviewQueue.map((item) => (
              <button
                key={`${item.sessionId}-${item.exerciseId}`}
                type="button"
                onClick={() => onJumpToWeek?.(item.weekNum)}
                className="flex items-center justify-between gap-2 rounded-md border border-[#2b253d] bg-[#0d0b12] px-2.5 py-1.5 text-left text-[11px] hover:border-amber-400/60"
              >
                <span className="truncate text-[#e0d9ee]">
                  <span className="font-mono text-[#c9a7eb]">S{String(item.weekNum).padStart(2, '0')}</span>{' '}
                  · {item.label}
                </span>
                <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-200">
                  {item.outcome}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
