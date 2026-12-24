import { ArrowLeft, ChevronRight, ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import { BassTunerStrip } from '../components/BassTunerStrip';
import { Metronome } from '../components/Metronome';
import { UnifiedBackupControls } from '../components/UnifiedBackupControls';
import { VERIFIED_BACKING_TRACKS } from '../features/pedagogy/backingTracksCatalog';
import type { ActiveCourseExerciseContext, CourseBonus, PracticePath } from '../features/pedagogy/courseModel';
import { EarAndSightLab } from '../features/pedagogy/EarAndSightLab';
import { PracticeScienceGuide } from '../features/pedagogy/PracticeScienceGuide';
import { RhythmComposerLab, type RhythmComposerLabProps } from '../features/pedagogy/RhythmComposerLab';
import { StarterGuide } from '../features/pedagogy/StarterGuide';
import { ScalesDidacticLab } from '../features/pedagogy/ScalesDidacticLab';
import { loadLastSteps, pathStatus } from '../features/pedagogy/practicePaths';
import type { CourseProgressState } from '../features/pedagogy/courseProgressStore';

export type ToolId = 'depart' | 'slap' | 'accordeur' | 'metronome' | 'manche' | 'gammes' | 'oreille' | 'accompagnements' | 'ecrire' | 'methode' | 'sauvegarde';

const TOOLS: Array<{ title: string; items: Array<{ id: ToolId; name: string; text: string }> }> = [
  {
    title: 'Avant de jouer',
    items: [
      { id: 'depart', name: 'Premiers pas', text: 'Tenir la basse, s’accorder, lire une tablature' },
      { id: 'accordeur', name: 'Accordeur', text: 'Accorder ta basse avec le micro' },
      { id: 'metronome', name: 'Métronome', text: 'Un clic régulier, à la vitesse que tu veux' },
      { id: 'manche', name: 'Manche', text: 'Cliquer sur les cases pour entendre les notes' },
    ],
  },
  {
    title: 'Pour aller plus loin',
    items: [
      { id: 'gammes', name: 'Dessin des gammes', text: 'Voir 7 gammes sur le manche, à partir de n’importe quelle note' },
      { id: 'oreille', name: 'Oreille et clé de fa', text: 'Reconnaître des intervalles, lire des notes' },
      { id: 'accompagnements', name: 'Accompagnements', text: 'Improviser sur des pistes sans basse' },
      { id: 'slap', name: 'Slap', text: 'Facultatif, à partir du mois 4 : pouce et index' },
      { id: 'ecrire', name: 'Écrire un rythme', text: 'Composer un rythme et le jouer' },
    ],
  },
  {
    title: 'Comprendre',
    items: [
      { id: 'methode', name: 'Bien travailler', text: 'Les conseils et leurs sources' },
    ],
  },
  { title: 'Application', items: [{ id: 'sauvegarde', name: 'Sauvegarde', text: 'Garder une copie de tes chansons et de tes progrès' }] },
];

function Bonus({ bonus, onLaunch }: { bonus?: CourseBonus; onLaunch: (ctx: ActiveCourseExerciseContext, bpm?: number) => void }) {
  if (!bonus) return <p className="text-base text-muted">Le contenu n’est pas encore chargé. Reviens dans un instant.</p>;
  return (
    <div className="max-w-[760px] space-y-5 text-base leading-relaxed text-ink">
      <p>{bonus.explication}</p>
      <ol className="list-inside list-decimal space-y-2">{bonus.etapes.map((e) => <li key={e}>{e}</li>)}</ol>
      <p><strong className="text-white">Tes mains : </strong>{bonus.mains}</p>
      <ul className="space-y-1">{bonus.erreurs.map((e) => <li key={e.erreur}><strong className="text-white">{e.erreur} : </strong>{e.solution}</li>)}</ul>
      <div className="divide-y divide-line">
        {bonus.exercices.map((ex) => (
          <button
            key={ex.id} type="button" className="flex min-h-16 w-full items-center gap-3 text-left"
            onClick={() => onLaunch({
              weekNum: 0, sessionId: `OUTIL-${bonus.id}`, exerciseName: ex.nom, description: `${ex.description} ${ex.noteTab}.`,
              paliers: ex.paliers, activeBpm: ex.paliers[0], alphaTex: ex.alphaTex ?? '',
            }, ex.paliers[0])}
          >
            <span className="min-w-0 flex-1"><span className="block font-semibold text-white">{ex.nom}</span><span className="block text-sm text-muted">{ex.description}</span></span>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
          </button>
        ))}
      </div>
    </div>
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
  onOpenPath: (id: PracticePath['id']) => void;
  composer: Omit<RhythmComposerLabProps, 'onLaunchExercise' | 'defaultOpen'>;
  neck: ReactNode;
  onStarterDone: () => void;
  bonus?: CourseBonus[];
}

export function ToolsScreen({ tool, onChangeTool, onLaunch, toolsOpen, onToolsOpen, paths, progress, onOpenPath, composer, neck, onStarterDone, bonus }: ToolsScreenProps) {

  if (!tool) {
    const last = loadLastSteps();
    return (
      <div className="mx-auto max-w-[880px] pb-10 pt-4 sm:pt-8">
        <h1 className="text-[30px] font-bold text-white">S’entraîner</h1>
        <p className="mt-1 text-base text-muted">Choisis ce que tu veux travailler. Ta séance t’attend.</p>
        <ul className="mt-5 space-y-3">
          {paths.map((p) => {
            const s = pathStatus(p, progress, last[p.id]);
            return (
              <li key={p.id}>
                <button type="button" onClick={() => onOpenPath(p.id)} className="flex min-h-20 w-full items-center gap-4 rounded-[14px] bg-surface px-5 py-4 text-left hover:bg-raised">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[20px] font-semibold text-white">{p.nom}</span>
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
            <h2 className="text-[18px] font-semibold text-white">{group.title}</h2>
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
        <div className="mx-auto max-w-[760px]"><button type="button" className="btn btn-quiet -ml-2" onClick={() => onChangeTool(null)}><ArrowLeft className="h-5 w-5" /> S’entraîner</button></div>
        <StarterGuide lastLabel="Revenir à aujourd’hui" onDone={onStarterDone} />
      </div>
    );
  }

  const info = TOOLS.flatMap((g) => g.items).find((t) => t.id === tool)!;
  return (
    <div className="mx-auto max-w-[1000px] pb-10 pt-3">
      <button type="button" className="btn btn-quiet -ml-2" onClick={() => onChangeTool(null)}><ArrowLeft className="h-5 w-5" /> S’entraîner</button>
      <h1 className="mt-1 text-[30px] font-bold text-white">{info.name}</h1>
      <p className="mb-5 mt-1 text-base text-muted">{info.text}.</p>
      <div className="readable">
        {tool === 'accordeur' && <BassTunerStrip open expectedNote={null} isRest={false} />}
        {tool === 'metronome' && <Metronome />}
        {tool === 'manche' && neck}
        {tool === 'gammes' && <ScalesDidacticLab onLaunchExercise={onLaunch} />}
        {tool === 'oreille' && <EarAndSightLab />}
        {tool === 'slap' && <Bonus bonus={bonus?.find((b) => b.id === 'slap')} onLaunch={onLaunch} />}
        {tool === 'ecrire' && <RhythmComposerLab defaultOpen onLaunchExercise={onLaunch} {...composer} />}
        {tool === 'methode' && <PracticeScienceGuide />}
        {tool === 'sauvegarde' && <UnifiedBackupControls onRestored={() => window.location.reload()} />}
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
