import { ExternalLink, Search, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { REAL_SONG_ROADMAP } from '../features/pedagogy/courseModel';
import type { LibrarySong } from '../lib/libraryStore';
import { songLevel } from '../lib/songCoach';

interface SongsScreenProps {
  /** Prochain morceau fourni avec l'application. */
  builtIn?: { title: string; total: number };
  onOpenBuiltIn: (list: boolean) => void;
  songs: LibrarySong[];
  onPlay: (song: LibrarySong) => void;
  onImport: () => void;
  onTrash: (songId: string) => void;
  onRestore: (songId: string) => void;
  onEmptyTrash: () => void;
  onAdvanced: () => void;
}

type Sort = 'recent' | 'title' | 'easy';
const LEVELS = ['Facile', 'Moyen', 'Rapide'] as const;
const LEVEL_CLS = ['text-success', 'text-warning', 'text-danger'];

export function SongsScreen({ builtIn, onOpenBuiltIn, songs, onPlay, onImport, onTrash, onRestore, onEmptyTrash, onAdvanced }: SongsScreenProps) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('recent');
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const rows = useMemo(() => songs.filter((s) => !s.deletedAt).map((song) => ({ song, level: songLevel(song) })), [songs]);
  const trash = songs.filter((s) => s.deletedAt);
  const fold = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const shown = rows
    .filter(({ song }) => fold(`${song.title} ${song.artist}`).includes(fold(query.trim())))
    .sort((a, b) =>
      sort === 'title' ? a.song.title.localeCompare(b.song.title, 'fr')
      : sort === 'easy' ? (a.level ?? 9) - (b.level ?? 9)
      : (b.song.lastPlayedAt ?? b.song.createdAt) - (a.song.lastPlayedAt ?? a.song.createdAt));

  return (
    <div className="mx-auto max-w-[880px] pb-10 pt-4 sm:pt-8">
      <h1 className="text-[30px] font-bold text-white">Morceaux</h1>
      {builtIn && (
        <section className="card mt-5">
          <h2 className="text-[18px] font-semibold text-white">À jouer tout de suite</h2>
          <p className="mt-1 text-base leading-relaxed text-ink">{builtIn.total} morceaux entiers, avec batterie et accords. Chacun a une version simple.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => onOpenBuiltIn(false)}>Ouvrir : {builtIn.title}</button>
            <button type="button" className="btn btn-quiet" onClick={() => onOpenBuiltIn(true)}>Voir les {builtIn.total}</button>
          </div>
        </section>
      )}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px] font-bold text-white">Mes chansons</h2>
        <button type="button" className="btn btn-secondary" onClick={onImport}><Upload className="h-5 w-5" /> Importer une chanson</button>
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 text-[18px] leading-relaxed text-muted">
          Tu n’as pas encore de chanson. Importe celles que tu aimes : tu pourras les jouer ici, et ta séance y cherchera des passages à ton niveau.
        </p>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-2">
            <label className="relative min-w-52 flex-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-muted" />
              <input type="search" aria-label="Chercher une chanson" placeholder="Chercher" value={query} onChange={(e) => setQuery(e.target.value)} className="min-h-11 w-full rounded-lg border border-control bg-surface pl-11 pr-3 text-base text-white placeholder:text-muted" />
            </label>
            <select aria-label="Trier" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="min-h-11 rounded-lg border border-control bg-surface px-3 text-base text-white">
              <option value="recent">Récentes d’abord</option>
              <option value="easy">Faciles d’abord</option>
              <option value="title">Par titre</option>
            </select>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {shown.map(({ song, level }) => (
              <li key={song.id} className="flex items-center gap-2">
                <button type="button" onClick={() => onPlay(song)} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-semibold text-white">{song.title}</span>
                    <span className="block truncate text-sm text-muted">{song.artist} · {Math.round(song.tempoBpm)} BPM</span>
                  </span>
                  {level !== null && <span className={`shrink-0 text-sm ${LEVEL_CLS[level]}`}>{LEVELS[level]}</span>}
                </button>
                <button type="button" className="btn btn-quiet" onClick={() => onTrash(song.id)} aria-label={`Mettre ${song.title} à la corbeille`}><Trash2 className="h-5 w-5" /></button>
              </li>
            ))}
          </ul>
          {shown.length === 0 && <p className="mt-6 text-base text-muted">Aucune chanson ne correspond à « {query} ».</p>}
        </>
      )}

      <details className="mt-8 text-base text-muted">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Idées de chansons, mois par mois</summary>
        <div className="mt-2 space-y-5">
          {REAL_SONG_ROADMAP.filter((p) => p.songs.length > 0).map((phase) => (
            <section key={phase.month}>
              <h2 className="text-base font-semibold text-white">Mois {phase.month}</h2>
              <ul className="mt-1 space-y-1">
                {phase.songs.map((s) => (
                  <li key={s.title}>
                    <a href={`https://www.songsterr.com/?pattern=${encodeURIComponent(s.songsterrSearch ?? s.title)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent-ink underline">
                      {s.title}, {s.artist} <ExternalLink className="h-4 w-4" />
                    </a>{' '}
                    <span className="text-sm">{s.focus}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </details>

      {trash.length > 0 && (
        <details className="mt-2 text-base text-muted">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Corbeille ({trash.length})</summary>
          <ul className="divide-y divide-line">
            {trash.map((s) => (
              <li key={s.id} className="flex min-h-12 items-center gap-3">
                <span className="min-w-0 flex-1 truncate text-ink">{s.title}</span>
                <button type="button" className="btn btn-quiet" onClick={() => onRestore(s.id)}>Remettre</button>
              </li>
            ))}
          </ul>
          {confirmEmpty ? (
            <p className="flex flex-wrap items-center gap-2 text-ink">
              Supprimer définitivement {trash.length} chanson{trash.length > 1 ? 's' : ''} ?
              <button type="button" className="btn btn-secondary text-danger" onClick={() => { setConfirmEmpty(false); onEmptyTrash(); }}>Supprimer</button>
              <button type="button" className="btn btn-quiet" onClick={() => setConfirmEmpty(false)}>Annuler</button>
            </p>
          ) : (
            <button type="button" className="btn btn-quiet -ml-2" onClick={() => setConfirmEmpty(true)}>Vider la corbeille</button>
          )}
        </details>
      )}
      {rows.length > 0 && <button type="button" className="btn btn-quiet -ml-2 mt-2" onClick={onAdvanced}>Dossiers, favoris et gestion avancée</button>}
    </div>
  );
}
