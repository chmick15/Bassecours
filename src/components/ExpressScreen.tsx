import { ArrowLeft, ArrowRight, Check, Play } from 'lucide-react';
import { useState } from 'react';
import type { Express } from '../features/pedagogy/express';
import { clickCounts } from '../lib/clickGuard';
import { Gallu } from '../features/gallu/Gallu';
import { GestureGuide } from './GestureGuide';
import { FingerBar, type FingerChoice } from './FingerLegend';

/** Une étape à la fois. Écouter, les deux mesures et le passage s'ouvrent dans le lecteur de la chanson. */
export const EXPRESS_STEPS = [
  { nom: 'Écoute', texte: 'Le vrai passage, dans la chanson', minutes: 1 },
  { nom: 'Le geste', texte: 'Où poser chaque doigt', minutes: 2 },
  { nom: 'Les notes seules', texte: 'Lentement, une par temps', minutes: 2 },
  { nom: 'Deux vraies mesures', texte: 'En boucle, au ralenti', minutes: 3 },
  { nom: 'Ton passage', texte: 'Toutes les mesures, avec le groupe', minutes: 2 },
] as const;
export type ExpressStep = 'plan' | 0 | 1 | 2 | 3 | 4 | 'fini' | 'pause';

const bars = (p: { startBar: number; endBar: number }) => `${p.startBar} à ${p.endBar}`;

/** Ce qu'on fait pendant les étapes jouées dans la chanson. */
export function expressText(x: Express, step: ExpressStep): string {
  if (step === 0) return `Joue sans ta basse : écoute, et dis avec elle « ${x.chant.join(' – ')} ».`;
  if (step === 3) return `Mesures ${bars(x.pair)}, les vraies notes, en boucle.${x.rests ? ' Compte les silences dans ta tête.' : ''} Trop rapide ? Baisse la vitesse avec « – ».`;
  if (step === 4) return `Mesures ${bars(x.passage)}. C’est gagné quand tu les joues trois fois de suite sans t’arrêter.`;
  return '';
}

function StepCount({ step }: { step: number }) {
  return (
    <div>
      <p className="text-sm text-muted">Express · {step + 1} sur {EXPRESS_STEPS.length}</p>
      <div className="mt-1 flex max-w-60 gap-1" aria-hidden="true">{EXPRESS_STEPS.map((s, i) => <span key={s.nom} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-accent-ink' : 'bg-raised'}`} />)}</div>
    </div>
  );
}

/** Au-dessus de la partition, dans la chanson : la consigne et la suite. */
export function ExpressBar({ x, step, onStep, onDone }: { x: Express; step: 0 | 3 | 4; onStep: (step: ExpressStep) => void; onDone: (ok: boolean) => void }) {
  const click = (run: () => void) => () => { if (clickCounts()) run(); };
  return (
    <section className="rounded-card bg-surface px-4 py-3 sm:px-5" aria-label="Express">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-72">
          <StepCount step={step} />
          <h2 className="mt-2 text-lead font-semibold text-white">{EXPRESS_STEPS[step].nom}</h2>
          <p className="max-w-read text-base leading-relaxed text-ink">{expressText(x, step)}</p>
        </div>
        {step === 4 ? (
          <div className="flex w-full justify-between gap-2 sm:w-auto">
            <button type="button" className="btn btn-quiet -ml-2 min-w-11 px-2 sm:ml-0" aria-label="Précédent" onClick={click(() => onStep(3))}><ArrowLeft className="h-5 w-5" /> <span className="hidden sm:inline">Précédent</span></button>
            <button type="button" className="btn btn-secondary" onClick={click(() => onDone(false))}>Pas encore</button>
            <button type="button" className="btn btn-primary" onClick={click(() => onDone(true))}><Check className="h-5 w-5" /> J’y arrive</button>
          </div>
        ) : (
          <div className="flex w-full justify-between gap-2 sm:w-auto">
            <button type="button" className="btn btn-quiet -ml-2 min-w-11 px-2 sm:ml-0" aria-label="Précédent" onClick={click(() => onStep(step === 0 ? 'plan' : 2))}><ArrowLeft className="h-5 w-5" /> <span className="hidden sm:inline">Précédent</span></button>
            <button type="button" className="btn btn-primary" onClick={click(() => onStep(step === 0 ? 1 : 4))}>Étape suivante <ArrowRight className="h-5 w-5" /></button>
          </div>
        )}
      </div>
    </section>
  );
}

/** Au-dessus du lecteur d'exercice, pour les notes seules. */
export function ExpressExercise({ x, title, fingers, onStep, onBack }: { x: Express; title: string; fingers: FingerChoice; onStep: (step: ExpressStep) => void; onBack: () => void }) {
  return (
    <>
      <div className="mx-auto max-w-wide pb-4 pt-3">
        <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> {title}</button>
        <StepCount step={2} />
        <h1 className="mt-2 text-section font-bold text-white sm:text-title">Les notes seules</h1>
        <p className="mt-1 max-w-read text-base leading-relaxed text-ink">Les notes de tes deux mesures, une par temps{x.rests ? ', sans les silences' : ''}. Change de corde sans bouger la main. Trois tours propres, puis monte d’une vitesse.</p>
        <FingerBar alphaTex={x.exercice.alphaTex} choice={fingers} />
      </div>
      <Footer onBack={() => onStep(1)} onNext={() => onStep(3)} />
    </>
  );
}

function Footer({ onBack, onNext, next = 'Étape suivante' }: { onBack: () => void; onNext: () => void; next?: string }) {
  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface">
      <div className="mx-auto flex min-h-[72px] max-w-bar items-center justify-between gap-2 px-4 sm:px-6">
        <button type="button" className="btn btn-quiet -ml-2" onClick={onBack} aria-label="Précédent"><ArrowLeft className="h-5 w-5" /> <span className="hidden sm:inline">Précédent</span></button>
        <button type="button" className="btn btn-primary" onClick={() => { if (clickCounts()) onNext(); }}>{next} <ArrowRight className="h-5 w-5" /></button>
      </div>
    </footer>
  );
}

/** Le plan, le geste, puis la fin. */
export function ExpressScreen({ x, step, title, ready, onStep, onPlaySong, onBack }: { x: Express; step: 'plan' | 1 | 'fini' | 'pause'; title: string; /** Les bases du cours sont vues : le passage est ouvert. */ ready: boolean; onStep: (step: ExpressStep) => void; onPlaySong: () => void; onBack: () => void }) {
  const count = x.passage.endBar - x.passage.startBar + 1;
  const [geste, setGeste] = useState(0);
  if (step === 1) {
    // Comme en séance : la barre du bas mène d'un geste au suivant, puis à l'étape d'après.
    const last = geste === x.gestes.length - 1;
    const show = (i: number) => { setGeste(i); window.scrollTo({ top: 0 }); };
    return (
      <div className="mx-auto max-w-read pb-28 pt-3">
        <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> {title}</button>
        <StepCount step={1} />
        <h1 className="mt-2 text-title font-bold leading-tight text-white">Le geste</h1>
        <p className="mb-4 mt-1 text-base leading-relaxed text-ink">Geste {geste + 1} sur {x.gestes.length}.{geste === 0 && ' Prends ta basse et fais-les sans te presser.'}</p>
        <GestureGuide key={x.key} steps={x.gestes} sequence={x.suite} at={geste} />
        <Footer next={last ? undefined : 'Geste suivant'} onBack={() => (geste > 0 ? show(geste - 1) : onStep(0))} onNext={() => (last ? onStep(2) : show(geste + 1))} />
      </div>
    );
  }
  if (step === 'plan') {
    return (
      <div className="mx-auto max-w-read pb-10 pt-3">
        <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> {title}</button>
        <p className="mt-1 text-sm text-muted">Express · environ 10 minutes</p>
        <h1 className="mt-1 text-title font-bold leading-tight text-white">Place {x.but}</h1>
        <p className="mt-3 text-lead leading-relaxed text-ink">À la fin, tu joues {count} mesures de suite de « {title} », avec les vraies notes.</p>
        {!ready && <p className="mt-4 rounded-xl bg-raised px-5 py-3 text-base leading-relaxed text-white">Cet express utilise la main gauche, que le cours t’apprend en semaine 2. Tu peux le découvrir dès maintenant ; il sera plus facile après.</p>}
        <ol className="mt-5 divide-y divide-line rounded-card bg-surface px-5">
          {EXPRESS_STEPS.map((s, i) => (
            <li key={s.nom} className="flex items-center gap-4 py-3">
              <span className="w-5 shrink-0 text-lead text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1"><span className="block text-base font-semibold text-white">{s.nom}</span><span className="block text-sm text-muted">{s.texte}</span></span>
              <span className="shrink-0 text-sm text-muted">{s.minutes} min</span>
            </li>
          ))}
        </ol>
        <button type="button" className="btn btn-primary mt-6" onClick={() => onStep(0)}><Play className="h-5 w-5" /> Commencer</button>
      </div>
    );
  }
  const won = step === 'fini';
  return (
    <div className="mx-auto max-w-read pb-10 pt-6 text-center">
      <Gallu className="mx-auto mb-5 w-44" />
      <h1 className="text-page font-bold text-white">{won ? `${count} mesures sont à toi` : 'Garde-le pour demain'}</h1>
      <p className="mx-auto mt-3 max-w-[520px] text-lead leading-relaxed text-ink">
        {won
          ? ready ? 'Rejoue-les un autre jour : c’est là que tu sauras si elles tiennent. Elles te seront proposées à la fin de tes leçons.' : 'Bravo ! Elles rejoindront « Prêtes » dès que le cours t’aura montré la main gauche, en semaine 2.'
          : 'Dix minutes d’affilée suffisent pour aujourd’hui. Demain, reprends aux deux vraies mesures : le plus dur est fait.'}
      </p>
      <div className="mt-8 flex flex-col items-center gap-2">
        {won ? <button type="button" className="btn btn-primary" onClick={onPlaySong}><Play className="h-5 w-5" /> Rejouer mon passage</button> : <button type="button" className="btn btn-secondary" onClick={() => onStep(3)}>Encore un essai, plus lentement</button>}
        <button type="button" className="btn btn-quiet" onClick={onBack}>Revenir à la chanson</button>
      </div>
    </div>
  );
}
