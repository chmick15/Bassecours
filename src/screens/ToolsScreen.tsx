import { ArrowLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Crumbs } from '../components/Crumbs';
import { BassTunerStrip } from '../components/BassTunerStrip';
import { Metronome } from '../components/Metronome';
import { VERIFIED_BACKING_TRACKS } from '../features/pedagogy/backingTracksCatalog';
import type { ActiveCourseExerciseContext, PracticePath } from '../features/pedagogy/courseModel';
import { ClefTrainer } from '../features/pedagogy/ClefTrainer';
import { EarTrainer } from '../features/pedagogy/EarTrainer';
import { PracticeScienceGuide } from '../features/pedagogy/PracticeScienceGuide';
import { RhythmComposerLab, type RhythmComposerLabProps } from '../features/pedagogy/RhythmComposerLab';
import { TOOLS, type ToolId } from '../features/pedagogy/tools';
import { StarterGuide } from '../features/pedagogy/StarterGuide';
import { ScalesDidacticLab } from '../features/pedagogy/ScalesDidacticLab';
import { loadLastSteps, pathStatus } from '../features/pedagogy/practicePaths';
import { recordEarAnswer, recordEarScore, type CourseProgressState } from '../features/pedagogy/courseProgressStore';

/** Chaque niveau reprend l'exercice d'oreille d'une semaine du programme. */
const EAR_LEVELS = [
  { week: 1, name: 'Grave ou aigu' },
  { week: 6, name: 'Intervalles' },
  { week: 15, name: 'Tous les intervalles' },
  { week: 12, name: 'Majeur ou mineur' },
  { week: 17, name: 'I, IV ou V' },
  { week: 14, name: 'Rythmes', rhythm: true },
  { week: 20, name: 'Phrases' },
  { week: 24, name: 'Suites d’accords' },
];

function EarTool({ progress, onProgressChange }: Pick<ToolsScreenProps, 'progress' | 'onProgressChange'>) {
  const [week, setWeek] = useState(EAR_LEVELS[0].week);
  const rhythm = EAR_LEVELS.find((l) => l.week === week)?.rhythm;
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Niveau">
        {EAR_LEVELS.map((l) => <button key={l.week} type="button" className="btn btn-secondary" aria-pressed={week === l.week} onClick={() => setWeek(l.week)}>{l.name}</button>)}
      </div>
      <EarTrainer
        key={week} week={week} only={rhythm ? 'rythme' : 'hauteur'} memory={progress.ear}
        onAnswer={(id, ok) => onProgressChange((prev) => recordEarAnswer(prev, id, ok))}
        // Une série de rythmes seuls n'a pas de score de semaine : elle ne remplace pas celui de la séance.
        onScore={(score) => { if (!rhythm) onProgressChange((prev) => recordEarScore(prev, week, score)); }}
      />
    </>
  );
}

interface ToolsScreenProps {
  tool: ToolId | null;
  onChangeTool: (tool: ToolId | null) => void;
  onLaunch: (ctx: ActiveCourseExerciseContext, bpm?: number) => void;
  toolsOpen: boolean;
  onToolsOpen: (open: boolean) => void;
  paths: PracticePath[];
  progress: CourseProgressState;
  onProgressChange: (updater: (prev: CourseProgressState) => CourseProgressState) => void;
  onOpenPath: (id: PracticePath['id']) => void;
  composer: Omit<RhythmComposerLabProps, 'onLaunchExercise'>;
  neck: ReactNode;
  onStarterDone: () => void;
  /** L'accueil de l'onglet, avec les outils visibles. */
  onHome: () => void;
  /** D'où l'outil a été ouvert. */
  backLabel: string;
}

export function ToolsScreen({ tool, onChangeTool, onLaunch, toolsOpen, onToolsOpen, paths, progress, onProgressChange, onOpenPath, composer, neck, onStarterDone, backLabel, onHome }: ToolsScreenProps) {

  if (!tool) {
    const last = loadLastSteps();
    return (
      <div className="mx-auto max-w-read pb-10 pt-4 sm:pt-8">
        <h1 className="text-page font-bold text-white">S’entraîner</h1>
        <p className="mt-1 text-base text-muted">Choisis ce que tu veux travailler. Ta séance t’attend.</p>
        <ul className="mt-5 space-y-3">
          {paths.map((p) => {
            const s = pathStatus(p, progress, last[p.id]);
            return (
              <li key={p.id}>
                <button type="button" onClick={() => onOpenPath(p.id)} className="flex min-h-20 w-full items-center gap-4 rounded-card bg-surface px-5 py-4 text-left hover:bg-raised">
                  <span className="min-w-0 flex-1">
                    <span className="block text-section font-semibold text-white">{p.nom}</span>
                    <span className="block text-base text-muted">Niveau {s.level} sur {s.levels} · {s.next.nom}</span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
                </button>
              </li>
            );
          })}
        </ul>
        <details className="mt-8" open={toolsOpen} onToggle={(e) => onToolsOpen(e.currentTarget.open)}>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-base font-semibold text-accent-ink">Accordeur, métronome et autres outils</summary>
        {TOOLS.map((group) => (
          <section key={group.title} className="mt-7">
            <h2 className="text-section font-bold text-white">{group.title}</h2>
            <ul className="mt-1 divide-y divide-line">
              {group.items.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => onChangeTool(t.id)} className="flex min-h-16 w-full items-center gap-3 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-semibold text-ink">{t.name}</span>
                      <span className="block text-sm text-muted">{t.text}</span>
                    </span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        </details>
      </div>
    );
  }

  if (tool === 'depart') {
    return (
      <div className="pt-3">
        <div className="mx-auto max-w-read"><button type="button" className="btn btn-quiet -ml-2" onClick={() => onChangeTool(null)}><ArrowLeft className="h-5 w-5" /> {backLabel}</button><Crumbs items={[{ nom: 'S’entraîner', ouvrir: onHome }, { nom: 'Outils' }, { nom: 'Avant de jouer' }]} /></div>
        <StarterGuide lastLabel="Revenir à aujourd’hui" onDone={onStarterDone} />
      </div>
    );
  }

  const group = TOOLS.find((g) => g.items.some((t) => t.id === tool))!;
  const info = group.items.find((t) => t.id === tool)!;
  return (
    <div className="mx-auto max-w-wide pb-10 pt-3">
      <button type="button" className="btn btn-quiet -ml-2" onClick={() => onChangeTool(null)}><ArrowLeft className="h-5 w-5" /> {backLabel}</button>
      <Crumbs items={[{ nom: 'S’entraîner', ouvrir: onHome }, { nom: 'Outils' }, { nom: group.title }]} />
      <h1 className="mt-1 text-page font-bold text-white">{info.name}</h1>
      <p className="mb-5 mt-1 text-base text-muted">{info.text}.</p>
      <div>
        {tool === 'accordeur' && <BassTunerStrip open expectedNote={null} isRest={false} />}
        {tool === 'metronome' && <Metronome />}
        {tool === 'manche' && neck}
        {tool === 'gammes' && <ScalesDidacticLab onLaunchExercise={onLaunch} />}
        {tool === 'oreille' && <EarTool progress={progress} onProgressChange={onProgressChange} />}
        {tool === 'clef' && <ClefTrainer />}
        {tool === 'ecrire' && <RhythmComposerLab onLaunchExercise={onLaunch} {...composer} />}
        {tool === 'methode' && <PracticeScienceGuide />}
        {tool === 'accompagnements' && (
          <ul className="divide-y divide-line">
            {VERIFIED_BACKING_TRACKS.map((t) => (
              <li key={t.id} className="py-4">
                <a href={t.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-base font-semibold text-accent-ink underline">
                  {t.title} <ExternalLink className="h-4 w-4" />
                </a>
                <p className="text-sm text-muted">{t.author} · {t.keySignature}</p>
                <p className="mt-1 text-base text-ink">{t.practicePrompt}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
