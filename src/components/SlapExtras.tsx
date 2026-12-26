import { ArrowLeft, Check, ChevronRight, Play, Upload } from 'lucide-react';
import type { PathStep } from '../features/pedagogy/courseModel';
import { getSessionProgress, type CourseProgressState } from '../features/pedagogy/courseProgressStore';
import { FREE_SESSION } from '../features/pedagogy/practicePaths';
import { SLAP_LEVELS, SLAP_SONGS, SLAP_WORK, type SlapSong } from '../features/pedagogy/slapSongs';
import type { LibrarySong } from '../lib/libraryStore';
import { mainRiff } from '../lib/songCoach';
import { riffWorkshop } from '../lib/riffWorkshop';
import { Crumbs } from './Crumbs';

type PlaySong = (song: LibrarySong, range?: { startBar: number; endBar: number; label?: string; percent?: number }) => void;
const imported = (s: SlapSong, songs: LibrarySong[]) => songs.find((x) => !x.deletedAt && s.mot.test(x.title));
const goalSong = (songs: LibrarySong[]) => SLAP_SONGS.filter((s) => s.niveau === 6).map((s) => imported(s, songs)).find(Boolean);

/** L'atelier est une étape à part : « riff » pour Men in Black, « riff:… » pour une autre chanson importée. */
export const RIFF_STEP = 'riff';
export const isRiffStep = (id?: string) => Boolean(id && (id === RIFF_STEP || id.startsWith(`${RIFF_STEP}:`)));

const PARTS = [['notes', 'Notes'], ['rythme', 'Rythme'], ['slap', 'Slap']] as const;

interface RiffScreenProps {
  stepId: string; niveau: string; model: PathStep; songs: LibrarySong[]; progress: CourseProgressState; backLabel: string;
  onBack: () => void; onHome: () => void; onList: () => void; onImport: () => void; onPlaySong: PlaySong; onPlay: (step: PathStep, index: number) => void;
}

/** Le vrai riff de l'élève : chaque mesure en notes, en rythme puis en gestes ; ensuite l'assemblage, la vitesse et la chanson. */
export function RiffScreen({ stepId, niveau, model, songs, progress, backLabel, onBack, onHome, onList, onImport, onPlaySong, onPlay }: RiffScreenProps) {
  const wanted = stepId.slice(RIFF_STEP.length + 1);
  const song = wanted ? songs.find((s) => s.id === wanted && !s.deletedAt) : goalSong(songs);
  const work = song ? riffWorkshop(song) : null;
  const top = (
    <>
      <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> {backLabel}</button>
      <Crumbs items={[{ nom: 'S’entraîner', ouvrir: onHome }, { nom: 'Slap', ouvrir: onList }, { nom: niveau }]} />
      <h1 className="mt-1 text-title font-bold leading-tight text-white">Le vrai riff{song ? ` : ${song.title}` : ' de Men in Black'}</h1>
    </>
  );
  if (!song) {
    return (
      <div className="mx-auto max-w-read pb-10 pt-3">
        {top}
        <p className="mt-3 text-lead leading-relaxed text-ink">Importe la tablature de Men in Black. L’application y trouve le riff toute seule et en tire ton entraînement : les notes, le rythme, les gestes du slap, puis la vitesse.</p>
        <button type="button" className="btn btn-primary mt-5" onClick={onImport}><Upload className="h-5 w-5" /> Importer Men in Black</button>
      </div>
    );
  }
  if (!work) {
    const riff = mainRiff(song);
    return (
      <div className="mx-auto max-w-read pb-10 pt-3">
        {top}
        <p className="mt-3 text-lead leading-relaxed text-ink">{song.songsterrJsonPayload ? 'Le rythme de cette tablature ne se découpe pas en exercices simples.' : 'Pour en tirer des exercices, il faut le fichier Songsterr de cette chanson.'} Tu peux quand même travailler {riff ? 'son riff' : 'la chanson'} dans le lecteur.</p>
        <button type="button" className="btn btn-primary mt-5" onClick={() => onPlaySong(song, riff ? { startBar: riff.startBar, endBar: riff.endBar, label: 'le riff', percent: 0.6 } : undefined)}><Play className="h-5 w-5" /> {riff ? 'Le riff, au ralenti' : 'Ouvrir la chanson'}</button>
      </div>
    );
  }

  const { exercisesCompleted: done, exerciseReviews: reviews, exerciseSpeedsDone: speeds } = getSessionProgress(progress, FREE_SESSION).declared;
  const step: PathStep = { ...model, nom: song.title, gestes: undefined, suite: undefined, exercices: work.exercices, valide: [] };
  const play = (i: number) => onPlay(step, i);
  const order = [...work.mesures.flatMap((m) => [m.notes, m.rythme, m.slap]), ...work.ensemble, ...work.vitesse];
  const next = order.find((i) => !done[work.exercices[i].id]);
  const count = order.filter((i) => done[work.exercices[i].id]).length;
  const row = (i: number) => {
    const e = work.exercices[i];
    const best = speeds[e.id]?.at(-1);
    return (
      <li key={e.id}>
        <button type="button" onClick={() => play(i)} className="flex min-h-[64px] w-full items-center gap-4 py-3 text-left">
          <Play className="h-5 w-5 shrink-0 text-accent-ink" />
          <span className="min-w-0 flex-1"><span className="block text-base font-semibold text-white">{e.nom}</span><span className="block text-sm leading-relaxed text-muted">{e.description}</span></span>
          {done[e.id] ? <span className="shrink-0 text-sm text-success">réussi{best ? ` à ${best}` : ''}</span> : reviews[e.id] && <span className="shrink-0 text-sm text-warning">à revoir</span>}
        </button>
      </li>
    );
  };
  const listen = { startBar: work.startBar, endBar: work.endBar, label: 'le riff' };
  return (
    <div className="mx-auto max-w-read pb-10 pt-3">
      {top}
      <p className="mt-3 text-lead leading-relaxed text-ink">Quatre mesures qui reviennent {work.times} fois : apprends-les, et tu tiens l’essentiel de la chanson. Tout vient de ta tablature.</p>
      <p className="mt-2 text-base text-muted">{count} sur {order.length} réussis</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {next !== undefined
          ? <button type="button" className="btn btn-primary whitespace-normal py-2 text-left" onClick={() => play(next)}><Play className="h-5 w-5 shrink-0" /> {work.exercices[next].nom}</button>
          : <button type="button" className="btn btn-primary" onClick={() => onPlaySong(song)}><Play className="h-5 w-5" /> Jouer la chanson</button>}
        <button type="button" className="btn btn-secondary" onClick={() => onPlaySong(song, listen)}>Écouter le riff</button>
      </div>

      <h2 className="mt-8 text-section font-bold text-white">1. Mesure par mesure</h2>
      <p className="mt-1 text-base leading-relaxed text-muted">Les notes d’abord, puis le rythme sur une seule corde, puis les deux avec les gestes du slap.</p>
      <ol className="mt-3 space-y-2">
        {work.mesures.map((m) => {
          const title = work.exercices[m.notes].nom.split(', ')[0];
          return (
            <li key={title} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card bg-surface px-5 py-3">
              <span className="w-full text-base font-semibold text-white sm:w-24">{title}</span>
              {PARTS.map(([k, label]) => {
                const ok = Boolean(done[work.exercices[m[k]].id]);
                return <button key={k} type="button" className="btn btn-secondary flex-1 px-3" aria-label={`${title}, ${label.toLowerCase()}${ok ? ', réussi' : ''}`} onClick={() => play(m[k])}>{ok && <Check className="h-4 w-4 text-success" />}{label}</button>;
              })}
            </li>
          );
        })}
      </ol>
      {!work.written && <p className="mt-3 text-sm leading-relaxed text-muted">Ta tablature ne dit pas quel geste jouer. S et P suivent la règle du cours : pouce sur les cordes graves, index sur les aiguës, et pouce pour les séries rapides.</p>}

      <h2 className="mt-8 text-section font-bold text-white">2. Assembler</h2>
      <ol className="mt-3 divide-y divide-line rounded-card bg-surface px-5">{work.ensemble.map(row)}</ol>

      <h2 className="mt-8 text-section font-bold text-white">3. La vitesse</h2>
      <ol className="mt-3 divide-y divide-line rounded-card bg-surface px-5">{work.vitesse.map(row)}</ol>

      <h2 className="mt-8 text-section font-bold text-white">4. Avec la chanson</h2>
      <ol className="mt-3 divide-y divide-line rounded-card bg-surface px-5">
        {[
          { nom: 'Le riff au ralenti, avec les instruments', texte: 'Les vraies quatre mesures, en boucle, à 70 % de la vitesse.', go: () => onPlaySong(song, { ...listen, percent: 0.7 }) },
          { nom: 'La chanson entière', texte: 'À la vraie vitesse. Le riff change parfois un détail : garde ta version, et continue.', go: () => onPlaySong(song) },
        ].map((x) => (
          <li key={x.nom}>
            <button type="button" onClick={x.go} className="flex min-h-[64px] w-full items-center gap-4 py-3 text-left">
              <ChevronRight className="h-5 w-5 shrink-0 text-accent-ink" />
              <span className="min-w-0 flex-1"><span className="block text-base font-semibold text-white">{x.nom}</span><span className="block text-sm leading-relaxed text-muted">{x.texte}</span></span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Sous les niveaux : comment travailler, puis les vrais morceaux, du plus simple au plus difficile. */
export function SlapExtras({ niveaux, songs, onImport, onOpenRiff }: { niveaux: string[]; songs: LibrarySong[]; onImport: () => void; onOpenRiff: (stepId: string) => void }) {
  const levels = [...new Set(SLAP_SONGS.map((s) => s.niveau))].sort((a, b) => a - b);
  return (
    <>
      <section className="mt-10" aria-label="Comment travailler">
        <h2 className="text-section font-bold text-white">Comment travailler</h2>
        <dl className="mt-3 space-y-2 text-base leading-relaxed">
          {SLAP_WORK.map((w) => <div key={w.titre} className="sm:flex sm:gap-3"><dt className="shrink-0 text-muted sm:w-24">{w.titre}</dt><dd className="text-ink">{w.texte}</dd></div>)}
        </dl>
      </section>
      <section className="mt-10" aria-label="De vrais morceaux en slap">
        <h2 className="text-section font-bold text-white">De vrais morceaux, du plus simple au plus difficile</h2>
        <p className="mt-1 text-base leading-relaxed text-muted">Importe une de ces chansons : son riff devient un entraînement, comme pour Men in Black.</p>
        {levels.map((n) => (
          <section key={n} className="mt-5" aria-label={`Morceaux du niveau ${n}`}>
            <h3 className="text-lead font-semibold text-white">Niveau {n} réussi : {niveaux[n - 1]}</h3>
            <p className="text-sm text-muted">À ce moment-là, {SLAP_LEVELS[n - 1]}.</p>
            <ul className="mt-2 divide-y divide-line rounded-card bg-surface px-5">
              {SLAP_SONGS.filter((s) => s.niveau === n).map((s) => {
                const mine = imported(s, songs);
                return (
                  <li key={s.titre} className="py-3 text-base">
                    <p className="font-semibold text-white">{s.titre} <span className="font-normal text-muted">{s.artiste}</span>{s.but && <span className="ml-2 rounded-full bg-accent px-3 py-0.5 text-sm text-white">ton objectif</span>}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink">{s.quoi}</p>
                    {(mine || s.but) && <button type="button" className="min-h-11 font-semibold text-accent-ink" onClick={() => onOpenRiff(s.but ? RIFF_STEP : `${RIFF_STEP}:${mine!.id}`)}>Apprendre le riff</button>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <button type="button" className="btn btn-secondary mt-5" onClick={onImport}><Upload className="h-5 w-5" /> Importer une chanson</button>
      </section>
    </>
  );
}
