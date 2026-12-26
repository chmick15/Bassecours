import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { lowerFirst } from '../components/FreePlayer';
import { RhythmFigures } from '../components/RhythmFigures';
import { RhythmGuide } from '../components/RhythmGuide';
import { Crumbs } from '../components/Crumbs';
import { isRiffStep, RIFF_STEP, RiffScreen, SlapExtras } from '../components/SlapExtras';
import { ChordLetters, SongGuide } from '../components/SongGuide';
import { GestureGuide } from '../components/GestureGuide';
import { NeckGuide } from '../components/NeckGuide';
import type { LibrarySong } from '../lib/libraryStore';
import type { PathStep, PracticePath } from '../features/pedagogy/courseModel';
import { getSessionProgress, type CourseProgressState } from '../features/pedagogy/courseProgressStore';
import { FREE_SESSION, isStepDone, loadLastSteps, pathStatus, saveLastStep, stepsOf } from '../features/pedagogy/practicePaths';

interface PathScreenProps {
  path: PracticePath;
  /** Étape ouverte ; absente, on voit la liste. */
  stepId?: string;
  progress: CourseProgressState;
  onOpenStep: (stepId: string | undefined) => void;
  onOpenSong: (week: number) => void;
  onPlay: (step: PathStep, index: number) => void;
  onBack: () => void;
  backLabel: string;
  /** L'onglet qui contient ce parcours. */
  onHome: () => void;
  onImport: () => void;
  songs: LibrarySong[];
  onPlaySong: (song: LibrarySong, range?: { startBar: number; endBar: number; label?: string; percent?: number }) => void;
}

export function PathScreen({ path, stepId, progress, onOpenStep, onOpenSong, onPlay, onBack, backLabel, onHome, onImport, songs, onPlaySong }: PathScreenProps) {
  const steps = stepsOf(path);
  const step = steps.find((s) => s.id === stepId);
  const status = pathStatus(path, progress, loadLastSteps()[path.id]);
  const [open, setOpen] = useState<number | null>(path.niveaux.findIndex((n) => n.etapes.includes(status.next)));
  const isSongs = path.id === 'morceaux';

  const level = step ? path.niveaux.findIndex((n) => n.etapes.includes(step)) : -1;
  const lastStep = loadLastSteps()[path.id];

  useEffect(() => {
    if (!step) return;
    saveLastStep(path.id, step.id);
    // En revenant à la liste, on retrouve son niveau déjà ouvert.
    setOpen(level);
  }, [path.id, step, level]);

  if (path.id === 'slap' && isRiffStep(stepId)) {
    const at = path.niveaux.findIndex((n) => n.etapes.some((s) => s.id === 'l18'));
    return <RiffScreen stepId={stepId!} niveau={stepId === RIFF_STEP ? `Niveau ${at + 1} sur ${path.niveaux.length} : ${path.niveaux[at].nom}` : 'Vrais morceaux'} model={steps.find((s) => s.id === 'l18')!} songs={songs} progress={progress} backLabel={backLabel} onBack={onBack} onHome={onHome} onList={() => onOpenStep(undefined)} onImport={onImport} onPlaySong={onPlaySong} onPlay={onPlay} />;
  }

  if (!step) {
    return (
      <div className="mx-auto max-w-read pb-10 pt-3">
        <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> {backLabel}</button>
        <h1 className="mt-1 text-page font-bold text-white">{isSongs ? `Les ${steps.length} morceaux` : path.nom}</h1>
        <p className="mt-1 text-base leading-relaxed text-muted">{path.texte}</p>
        <p className="mt-3 text-base text-ink">{isSongs ? `${status.done} morceau${status.done > 1 ? 'x réussis' : ' réussi'} sur ${status.total}` : `Niveau ${status.level} sur ${status.levels} · ${status.done} sur ${status.total} étapes`}</p>
        <button type="button" className="btn btn-primary mt-4 w-full whitespace-normal py-2 text-left sm:w-auto" onClick={() => onOpenStep(status.next.id)}>
          {status.done === 0 ? 'Commencer' : 'Continuer'} : {status.next.nom} <ChevronRight className="h-5 w-5" />
        </button>
        {!isSongs && <p className="mt-6 text-sm text-muted">Rien n’est bloqué : tu peux ouvrir ce que tu veux.</p>}
        <div className={`${isSongs ? 'mt-6' : 'mt-2'} space-y-3`}>
          {path.niveaux.map((n, i) => {
            const done = n.etapes.filter((s) => isStepDone(s, progress)).length;
            return (
              <section key={n.nom} className="rounded-card bg-surface">
                <h2>
                  <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex min-h-16 w-full items-center gap-3 px-5 text-left">
                    <span className="min-w-0 flex-1 py-2 text-lead font-semibold text-white">{isSongs ? n.nom : `${i + 1}. ${n.nom}`}{n.texte && <span className="block text-sm font-normal text-muted">{n.texte}</span>}</span>
                    <span className="shrink-0 text-sm text-muted">{done} / {n.etapes.length}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-muted transition-transform ${open === i ? 'rotate-180' : ''}`} />
                  </button>
                </h2>
                {open === i && (
                  <ul className="divide-y divide-line px-5 pb-2">
                    {n.etapes.map((s) => (
                      <li key={s.id}>
                        <button type="button" onClick={() => onOpenStep(s.id)} className="flex min-h-12 w-full items-center gap-3 text-left text-base text-ink hover:text-white">
                          <span className="min-w-0 flex-1 py-2">{s.nom}{isSongs && <span className="block text-sm text-muted">{s.infos[0].texte}</span>}</span>
                          {s.id === lastStep && <span className="shrink-0 text-sm text-accent-ink">tu étais ici</span>}
                          {isStepDone(s, progress) ? <span className="inline-flex shrink-0 items-center gap-1 text-sm text-success"><Check className="h-4 w-4" /> réussi</span> : <ChevronRight className="h-4 w-4 shrink-0 text-muted" />}
                        </button>
                      </li>
                    ))}
                    {n.etapes.some((s) => s.id === 'l18') && (
                      <li>
                        <button type="button" onClick={() => onOpenStep(RIFF_STEP)} className="flex min-h-12 w-full items-center gap-3 text-left text-base font-semibold text-white">
                          <span className="min-w-0 flex-1 py-2">Le vrai riff de Men in Black<span className="block text-sm font-normal text-muted">Notes, rythme, slap et vitesse, depuis ta tablature</span></span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                        </button>
                      </li>
                    )}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
        {path.id === 'slap' && <SlapExtras niveaux={path.niveaux.map((n) => n.nom)} songs={songs} onImport={onImport} onOpenRiff={onOpenStep} />}
      </div>
    );
  }

  const declared = getSessionProgress(progress, FREE_SESSION).declared;
  const done = isStepDone(step, progress);
  const following = steps[steps.indexOf(step) + 1];
  // D'abord ce qui n'a jamais été joué, puis ce qui manque encore pour réussir l'étape.
  const unplayed = step.exercices.findIndex((e) => !declared.exerciseReviews[e.id]);
  const nextExercise = Math.max(0, unplayed >= 0 ? unplayed : step.exercices.findIndex((e) => step.valide.includes(e.id) && !declared.exercisesCompleted[e.id]));
  const state = (id: string) => {
    if (!declared.exercisesCompleted[id]) return declared.exerciseReviews[id] ? 'à revoir' : '';
    const best = declared.exerciseSpeedsDone[id]?.at(-1);
    return best ? `réussi à ${best}` : 'réussi';
  };

  // Un morceau : la prochaine version à réussir, puis le morceau suivant.
  const toLearn = step.plan ? step.exercices.findIndex((e) => !declared.exercisesCompleted[e.id]) : nextExercise;
  const finished = step.plan ? toLearn < 0 : done;
  const actions = (
      <div className="mt-6 flex flex-wrap gap-2">
        {finished && step.id === 'l18' ? (
          <button type="button" className="btn btn-primary whitespace-normal py-2 text-left" onClick={() => onOpenStep(RIFF_STEP)}>Suivant : le vrai riff de Men in Black <ArrowRight className="h-5 w-5" /></button>
        ) : finished && following ? (
          <button type="button" className="btn btn-primary whitespace-normal py-2 text-left" onClick={() => onOpenStep(following.id)}>Suivant : {following.nom} <ArrowRight className="h-5 w-5" /></button>
        ) : (
          <>
            <button type="button" className="btn btn-primary whitespace-normal py-2 text-left" onClick={() => onPlay(step, Math.max(0, toLearn))}><Play className="h-5 w-5 shrink-0" /> {step.exercices[Math.max(0, toLearn)].nom}</button>
            {step.id === 'l18' ? <button type="button" className="btn btn-secondary" onClick={() => onOpenStep(RIFF_STEP)}>Le vrai riff</button> : following && <button type="button" className="btn btn-quiet" onClick={() => onOpenStep(following.id)}>{step.plan ? 'Morceau suivant' : 'Passer'}</button>}
          </>
        )}
      </div>
  );
  const conseils = (
    <>
        <p className="mt-4 text-base leading-relaxed text-ink"><span className="text-muted">Le piège : </span>{step.plan ? lowerFirst(step.erreur) : step.erreur}{step.erreur.endsWith('.') ? '' : '.'} {step.remede}</p>
        <p className="mt-1 text-base leading-relaxed text-ink"><span className="text-muted">Réussi quand : </span>{lowerFirst(step.critere)}</p>
      {step.plan && <p className="mt-1 text-base leading-relaxed text-ink"><span className="text-muted">Si tu te trompes : </span>continue. Attends le prochain « 1 » et repars.</p>}
      {step.plan && <ChordLetters />}
      {path.id === 'slap' && <p className="mt-1 text-base leading-relaxed text-ink"><span className="text-muted">Si ça fait mal : </span>arrête-toi. Une douleur n’est pas un manque d’entraînement.</p>}
      {step.explication && (
        <details className="mt-2 text-base">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">En savoir plus sur cette gamme</summary>
          <p className="leading-relaxed text-ink">{step.explication}</p>
        </details>
      )}
    </>
  );

  return (
    <div className="mx-auto max-w-read pb-10 pt-3">
      <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> {backLabel}</button>
      <Crumbs items={[{ nom: isSongs ? 'Morceaux' : 'S’entraîner', ouvrir: onHome }, { nom: isSongs ? `Les ${steps.length} morceaux` : path.nom, ouvrir: () => onOpenStep(undefined) }, { nom: isSongs ? path.niveaux[level].nom : `Niveau ${level + 1} sur ${path.niveaux.length} : ${path.niveaux[level].nom}` }]} />
      <p className="text-sm text-muted">{isSongs ? 'Morceau' : 'Étape'} {steps.indexOf(step) + 1} sur {steps.length}{step.plan && ` · ${step.infos[0].texte}`}</p>
      <h1 className="mt-1 text-title font-bold leading-tight text-white">{step.nom}</h1>
      {step.bref ? (
        <>
          <p className="mt-3 text-lead leading-relaxed text-ink">{step.bref}</p>
          {step.chanson && <p className="mt-4 rounded-xl bg-raised px-5 py-3 text-base leading-relaxed text-white"><strong>Dans la chanson : </strong>{step.chanson}</p>}
          {step.plan && actions}
          <div className={step.plan ? 'mt-8' : 'mt-5'}>{step.plan ? <SongGuide key={step.id} plan={step.plan} /> : step.gestes ? <GestureGuide key={step.id} steps={step.gestes} sequence={step.suite!} /> : step.rythme ? <div key={step.id} className="space-y-4"><RhythmFigures figures={step.rythme.figures} quarter={step.rythme.noire} /><RhythmGuide rhythm={step.rythme} /></div> : <NeckGuide key={step.id} shapes={step.formes!} />}</div>
          <h2 className="mt-8 text-section font-bold text-white">{step.gestes || step.plan ? 'À toi de jouer' : step.rythme ? 'Joue-le' : 'Joue-la'}</h2>
          <p className="mt-1 text-base leading-relaxed text-muted">{step.plan ? 'Commence par la version simple. Apprends ensuite chaque partie, puis joue tout.' : 'Dans l’ordre, un par jour si tu veux. Le premier suffit pour commencer.'}</p>
        </>
      ) : (
      <dl className="mt-4 space-y-2 rounded-xl bg-raised px-5 py-4">
        {step.infos.map((x) => (
          <div key={x.label} className="sm:flex sm:gap-3">
            <dt className="shrink-0 text-sm text-muted sm:w-24 sm:pt-0.5">{x.label}</dt>
            <dd className={`leading-relaxed text-white ${x.label === 'Compte' || x.label === 'Degrés' ? 'text-lead font-semibold' : 'text-base'}`}>{x.texte}</dd>
          </div>
        ))}
      </dl>

      )}
      {!step.bref && conseils}
      <ol className="mt-5 divide-y divide-line rounded-card bg-surface px-5">
        {step.exercices.map((e, i) => (
          <li key={e.id}>
            <button type="button" onClick={() => onPlay(step, i)} className="flex min-h-[72px] w-full items-center gap-4 py-3 text-left">
              <Play className="h-5 w-5 shrink-0 text-accent-ink" />
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-white">{step.bref ? `${i + 1}. ` : ''}{e.nom}</span>
                <span className="block text-sm leading-relaxed text-muted">{e.description}</span>
              </span>
              {state(e.id) && <span className={`shrink-0 text-sm ${declared.exercisesCompleted[e.id] ? 'text-success' : 'text-warning'}`}>{state(e.id)}</span>}
            </button>
          </li>
        ))}
        {step.morceau && (
          <li>
            <button type="button" onClick={() => onOpenSong(step.morceau!)} className="flex min-h-[72px] w-full items-center gap-4 py-3 text-left">
              <ChevronRight className="h-5 w-5 shrink-0 text-accent-ink" />
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-white">Dans un morceau entier</span>
                <span className="block text-sm leading-relaxed text-muted">{path.id === 'gammes' ? 'Retrouve ces notes dans un morceau du programme, avec couplet et refrain.' : path.id === 'technique' ? 'Utilise ce geste dans un morceau du programme, avec couplet et refrain.' : 'Retrouve ce rythme dans une vraie musique.'}</span>
              </span>
            </button>
          </li>
        )}
      </ol>

      {step.bref && conseils}

      {!step.plan && actions}
    </div>
  );
}
