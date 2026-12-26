import { Check, ChevronDown, Music2, Play, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CourseSession, CourseWeek } from '../features/pedagogy/courseModel';
import { SongWorkshop, type SongWorkshopProps } from '../features/pedagogy/SongWorkshop';
import { playBassReferenceMidi } from '../lib/bassTonePlayer';
import type { LibrarySong } from '../lib/libraryStore';
import { findPassage } from '../lib/songCoach';
import { ownedSong } from '../lib/songMatch';

interface RealSongProps extends Pick<SongWorkshopProps, 'onLaunch' | 'onPlaySong' | 'onImport'> {
  song: NonNullable<CourseSession['guidee']>['chanson'];
  week: CourseWeek;
  songs: LibrarySong[];
}

/** Rouvert au retour d'un passage : la séance démonte cette partie pendant qu'on joue. */
let openFor = '';

/** Une vraie chanson à accompagner : ce qu'il faut, puis quoi faire. Facultatif, donc sous le morceau du jour. */
export function RealSong({ song, week, songs, onLaunch, onPlaySong, onImport }: RealSongProps) {
  const mine = useMemo(() => ownedSong(songs, { title: song.titre, artist: song.artiste }), [songs, song]);
  const passage = useMemo(() => (mine ? findPassage(mine, week.semaine) : null), [mine, week.semaine]);
  const key = mine ? `${week.semaine}:${mine.id}` : '';
  const [bars, setBars] = useState(() => Boolean(key) && openFor === key);
  const toggle = () => { openFor = bars ? '' : key; setBars(!bars); };
  return (
    <section className="mt-6 rounded-xl bg-raised p-5" aria-label="Une vraie chanson">
      <p className="text-sm text-muted">Envie d’une vraie chanson ? C’est facultatif.</p>
      <div className="mt-2 flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-accent text-white"><Music2 className="h-7 w-7" /></span>
        <div className="min-w-0">
          <h2 className="text-section font-bold leading-tight text-white">{song.titre}</h2>
          <p className="text-base text-ink">{song.artiste} · {song.vitesse}</p>
          {mine && <p className="flex items-center gap-1 text-sm text-success"><Check className="h-4 w-4 shrink-0" /> Dans tes chansons</p>}
        </div>
      </div>
      {mine && (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => onPlaySong(mine)}><Play className="h-5 w-5" /> Jouer la chanson</button>
            {passage && (
              <button type="button" className="btn btn-secondary" aria-expanded={bars} onClick={toggle}>4 mesures pour ta semaine <ChevronDown className={`h-5 w-5 transition-transform ${bars ? 'rotate-180' : ''}`} /></button>
            )}
          </div>
          {bars && passage && <div className="mt-5 border-t border-line pt-5"><SongWorkshop week={week} songs={[mine]} bare onLaunch={onLaunch} onPlaySong={onPlaySong} onImport={onImport} /></div>}
          {!passage && <p className="mt-3 text-sm leading-relaxed text-muted">Pour en tirer des exercices, il faut le fichier Songsterr de cette chanson.</p>}
          <h3 className="mt-6 text-lead font-semibold text-white">Ou l’accompagner simplement</h3>
        </>
      )}
      <p className={`${mine ? 'mt-1' : 'mt-3'} text-base leading-relaxed text-white`}>{song.accroche}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Tes notes">
        <span className="w-full text-base text-muted sm:mr-1 sm:w-auto">Tes notes :</span>
        {song.notes.map((n) => <button key={n.nom} type="button" className="btn bg-bg text-white" aria-label={`Écouter ${n.nom}`} onClick={() => playBassReferenceMidi(n.midi, 1.8, 0.45)}><Volume2 className="h-5 w-5 text-accent-ink" /> {n.nom}</button>)}
      </div>
      <ol className="mt-4 space-y-2">
        {song.etapes.map((e, i) => (
          <li key={e} className="flex gap-3 text-base leading-relaxed text-ink">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-bg text-sm font-bold text-white">{i + 1}</span>{e}
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm leading-relaxed text-muted">{song.limite}</p>
      {!mine && <button type="button" className="mt-1 inline-flex min-h-11 items-center text-left text-base font-semibold text-accent-ink" onClick={onImport}>J’ai déjà son fichier : l’importer</button>}
    </section>
  );
}
