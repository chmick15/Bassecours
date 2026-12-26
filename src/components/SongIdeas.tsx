import { Check, ExternalLink } from 'lucide-react';
import { songsterrSearch, type SongIdea } from '../features/pedagogy/songIdeas';
import type { LibrarySong } from '../lib/libraryStore';
import { ownedSong } from '../lib/songMatch';

/** Des chansons connues à importer : ce qu'elles travaillent, puis où les chercher. Celle que tu as déjà s'ouvre d'ici. */
export function SongIdeas({ ideas, songs, onOpen }: { ideas: SongIdea[]; songs: LibrarySong[]; onOpen: (song: LibrarySong) => void }) {
  return (
    <>
      <ul className="divide-y divide-line">
        {ideas.map((s) => {
          const mine = ownedSong(songs, s);
          return (
            <li key={s.title} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-white">{s.title}</p>
                <p className="text-sm text-muted">{s.artist} · {s.course ? <span className="text-accent-ink">{s.style}</span> : s.style}</p>
                <p className="mt-1 text-base leading-relaxed text-ink">{s.work}.</p>
                {(s.care || s.french) && <p className="text-sm leading-relaxed text-muted">{[s.care, s.french === 'facile' && 'Annoncée facile à la basse.', s.french === 'arrangement' && 'Une version facile existe ; ta partition peut être plus dure.'].filter(Boolean).join(' ')}</p>}
              </div>
              {mine ? (
                <div className="flex shrink-0 items-center gap-3">
                  <span className="inline-flex items-center gap-1 text-sm text-success"><Check className="h-4 w-4" /> importée</span>
                  <button type="button" className="btn btn-secondary" aria-label={`Ouvrir ${s.title}`} onClick={() => onOpen(mine)}>Ouvrir</button>
                </div>
              ) : (
                <a href={songsterrSearch(s)} target="_blank" rel="noreferrer" aria-label={`Chercher ${s.title} sur Songsterr`} className="btn btn-quiet -ml-2 shrink-0 self-start sm:ml-0 sm:self-center">
                  Chercher sur Songsterr <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-sm leading-relaxed text-muted">Le niveau est une estimation. Une fois la chanson importée, l’application te dit ce que tu peux déjà en jouer.</p>
    </>
  );
}
