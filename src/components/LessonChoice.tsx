import { Check, ChevronRight, ExternalLink, Music2, Upload, Volume2 } from 'lucide-react';
import type { CourseWeek } from '../features/pedagogy/courseModel';
import { adviceOf, barsText, fitText, passageRange, type LessonPick } from '../features/pedagogy/songPlaces';
import { ideasOf, songsterrSearch } from '../features/pedagogy/songIdeas';
import { SongIdeas } from './SongIdeas';
import type { SongFit } from '../features/pedagogy/songFit';
import { playBassReferenceMidi } from '../lib/bassTonePlayer';
import type { LibrarySong } from '../lib/libraryStore';
import { ownedSong } from '../lib/songMatch';

type PlaySong = (song: LibrarySong, range?: { startBar: number; endBar: number; label?: string; percent?: number }) => void;

/** Deux autres morceaux, sous celui de la leçon : un seul suffit, c'est l'élève qui choisit. */
export function LessonChoice({ picks, played, onPick, onAll }: { picks: LessonPick[] | null; played: string[]; onPick: (pick: LessonPick) => void; onAll: () => void }) {
  return (
    <section className="mt-8" aria-label="Ou un autre morceau">
      <h2 className="text-section font-bold text-white">Ou un autre morceau</h2>
      <p className="mt-1 text-base text-muted">Un seul suffit : choisis celui qui te fait envie.</p>
      {!picks && <p className="shimmer mt-3 text-base" role="status">Gallu cherche…</p>}
      {picks && (
        <ul className="mt-3 divide-y divide-line rounded-card bg-surface px-5">
          {picks.map((p) => (
            <li key={p.key}>
              <button type="button" onClick={() => onPick(p)} className="flex min-h-[72px] w-full items-center gap-4 py-3 text-left">
                <Music2 className="h-6 w-6 shrink-0 text-accent-ink" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold text-white">{p.title}</span>
                  <span className="block text-sm leading-relaxed text-muted">{p.style} · {p.detail}</span>
                </span>
                {played.includes(p.key) ? <span className="inline-flex shrink-0 items-center gap-1 text-sm text-success"><Check className="h-4 w-4" /> joué</span> : <ChevronRight className="h-5 w-5 shrink-0 text-muted" />}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="btn btn-quiet -ml-2 mt-2" onClick={onAll}>Voir tous les morceaux</button>
    </section>
  );
}

/** La chanson que le programme conseille cette semaine : à télécharger, ou déjà là. Les autres idées sont repliées dessous. */
export function WeekSongs({ week, songs, onPlay, onImport }: { week: CourseWeek; songs: LibrarySong[]; onPlay: PlaySong; onImport?: () => void }) {
  const advice = adviceOf(week);
  const ideas = ideasOf(week);
  const wanted = ideas.find((s) => s.course);
  const mine = wanted && ownedSong(songs, wanted);
  return (
    <>
    {wanted && (
      <section className="card mt-8" aria-labelledby="chanson-semaine">
        <h2 id="chanson-semaine" className="text-section font-bold text-white">{mine ? 'La chanson de la semaine' : 'À télécharger cette semaine'}</h2>
        <p className="mt-2 text-lead font-semibold text-white">{wanted.title} <span className="font-normal text-muted">{wanted.artist}</span></p>
        <p className="mt-1 text-base leading-relaxed text-ink">{wanted.work}.{!mine && ' Ouvre-la sur Songsterr avec le script de capture, puis importe le fichier ici.'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {mine ? <button type="button" className="btn btn-secondary" onClick={() => onPlay(mine)}>Ouvrir la chanson</button> : (
            <>
              <a href={songsterrSearch(wanted)} target="_blank" rel="noreferrer" className="btn btn-secondary">Chercher sur Songsterr <ExternalLink className="h-4 w-4" /></a>
              {onImport && <button type="button" className="btn btn-quiet" onClick={onImport}><Upload className="h-5 w-5" /> Importer le fichier</button>}
            </>
          )}
        </div>
      </section>
    )}
    <details className="mt-3 text-base">
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-left font-semibold text-accent-ink">{wanted ? 'D’autres chansons pour cette semaine' : 'Des chansons connues pour cette semaine'}</summary>
      <div className="mt-2 rounded-xl bg-raised px-5 pb-5 pt-1">
        <SongIdeas ideas={ideas.filter((s) => !s.course)} songs={songs} onOpen={(song) => onPlay(song)} />
        {onImport && <button type="button" className="btn btn-quiet -ml-2 mt-2" onClick={onImport}><Upload className="h-5 w-5" /> Importer une chanson</button>}
        {advice && (
          <details className="mt-2 border-t border-line pt-2">
            <summary className="inline-flex min-h-11 cursor-pointer items-center text-left font-semibold text-accent-ink">Accompagner « {advice.titre} » sans rien importer</summary>
            <p className="mt-1 leading-relaxed text-ink">{advice.accroche}</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Tes notes">
              {advice.notes.map((n) => <button key={n.nom} type="button" className="btn bg-bg text-white" aria-label={`Écouter ${n.nom}`} onClick={() => playBassReferenceMidi(n.midi, 1.8, 0.45)}><Volume2 className="h-5 w-5 text-accent-ink" /> {n.nom}</button>)}
            </div>
            <ol className="mt-3 list-decimal space-y-1 pl-5 leading-relaxed text-ink">{advice.etapes.map((e) => <li key={e}>{e}</li>)}</ol>
            <p className="mt-3 text-sm leading-relaxed text-muted">{advice.limite}</p>
          </details>
        )}
      </div>
    </details>
    </>
  );
}

/** Tes chansons, pour la semaine où l'on en apprend une par soi-même. */
export function OwnSongs({ songs, fits, onPlay, onImport }: { songs: LibrarySong[]; fits: Map<string, SongFit | null> | null; onPlay: PlaySong; onImport: () => void }) {
  const mine = songs.filter((s) => !s.deletedAt);
  return (
    <section className="mt-5" aria-label="Mes chansons">
      {mine.length === 0 && <p className="text-base leading-relaxed text-ink">Importe la chanson que tu veux apprendre.</p>}
      {mine.length > 0 && (
        <ul className="max-h-[28rem] divide-y divide-line overflow-auto rounded-card bg-surface px-5">
          {mine.map((s) => {
            const passage = fits?.get(s.id)?.passages[0];
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-3">
                <span className="min-w-40 flex-1"><span className="block text-base font-semibold text-white">{s.title}</span><span className="block text-sm text-muted">{fits ? fitText(fits.get(s.id)) : s.artist}</span></span>
                {passage && <button type="button" className="btn btn-secondary" aria-label={`${barsText(passage)} de ${s.title}`} onClick={() => onPlay(s, passageRange(passage))}>Un passage</button>}
                <button type="button" className="btn btn-secondary" aria-label={`Toute la chanson ${s.title}`} onClick={() => onPlay(s)}>Toute la chanson</button>
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" className="btn btn-quiet -ml-2 mt-2" onClick={onImport}><Upload className="h-5 w-5" /> Importer une chanson</button>
    </section>
  );
}
