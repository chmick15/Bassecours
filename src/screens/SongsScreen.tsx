import { Check, ChevronRight, Download, Ellipsis, ExternalLink, Folder, FolderPlus, Play, Search, Star, Trash2, Upload } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { REAL_SONG_ROADMAP, type CourseDataset } from '../features/pedagogy/courseModel';
import { advisedWeeks, placesText, songPlaces } from '../features/pedagogy/songPlaces';
import galluHead from '../assets/images/gallu-tete.webp';
import { downloadSong, type LibraryFolder, type LibrarySong, type SongMastery } from '../lib/libraryStore';
import { songLevel } from '../lib/songCoach';
import { ownedSong, sameSong } from '../lib/songMatch';

interface SongsScreenProps {
  /** Prochain morceau fourni avec l'application. */
  builtIn?: { title: string; total: number };
  onOpenBuiltIn: (list: boolean) => void;
  songs: LibrarySong[];
  folders: LibraryFolder[];
  dataset: CourseDataset | null;
  /** Semaine du programme où en est l'élève. */
  week: number;
  onPlay: (song: LibrarySong) => void;
  onImport: () => void;
  onUpdate: (songId: string, patch: Partial<Pick<LibrarySong, 'folderId' | 'mastery' | 'favorite'>>) => void;
  onTrash: (songIds: string[]) => void;
  onRestore: (songIds: string[]) => void;
  onDelete: (songIds: string[]) => void;
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  /** Mois des idées à montrer tout de suite : on vient de la recherche. */
  showIdeas?: number;
}

type Sort = 'recent' | 'title' | 'easy';
const LEVELS = ['Facile', 'Moyen', 'Rapide'] as const;
const LEVEL_CLS = ['text-success', 'text-ink', 'text-warning'];
const MASTERY: [SongMastery, string][] = [['nouveau', 'À découvrir'], ['en_cours', 'En travail'], ['maitrise', 'Je la joue']];
/** Avec moins de chansons, tout se voit d'un coup d'œil : ni recherche, ni tri. */
const MANY = 6;
const FIRST = 8;

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;
const fold = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe');
function ago(at: number): string {
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000);
  return days <= 0 ? 'aujourd’hui' : days === 1 ? 'hier' : `il y a ${days} jours`;
}

/** Une question avant ce qui ne se rattrape pas : le bouton sûr d'abord. */
function Confirm({ text, yes, onYes, onNo }: { text: string; yes: string; onYes: () => void; onNo: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollIntoView({ block: 'nearest' }); }, []);
  return (
    <div ref={box} className="my-2 scroll-mb-28 rounded-xl bg-raised p-4" role="alertdialog" aria-label={text} onKeyDown={(e) => { if (e.key === 'Escape') onNo(); }}>
      <p className="text-base leading-relaxed text-white">{text}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" autoFocus onClick={onNo}>Garder</button>
        <button type="button" className="btn btn-secondary text-danger" onClick={onYes}>{yes}</button>
      </div>
    </div>
  );
}

function Drawer({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 text-base [&::-webkit-details-marker]:hidden">
        <span className="flex-1 font-semibold text-white">{title}</span>
        <span className="text-sm text-muted">{hint}</span>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-90" />
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}

/** Où cette chanson sert dans le cours, cherché seulement quand on ouvre ses réglages. */
function InCourse({ song, dataset, week }: { song: LibrarySong; dataset: CourseDataset; week: number }) {
  const [lines, setLines] = useState<string[] | null>(null);
  const { id, title, artist } = song;
  const latest = useRef(song);
  latest.current = song;
  useEffect(() => {
    const stop = new AbortController();
    setLines(null);
    songPlaces(dataset, latest.current, week, stop.signal).then((p) => { if (p && !stop.signal.aborted) setLines(placesText(p, week)); }, () => { if (!stop.signal.aborted) setLines([]); });
    return () => stop.abort();
  }, [dataset, id, title, artist, week]);
  if (lines?.length === 0) return null;
  return (
    <div className="flex items-start gap-3" role="status">
      <img src={galluHead} alt="" className="h-10 w-10 shrink-0" />
      <div>
        <p className="text-sm text-muted">Dans ton cours</p>
        {lines ? lines.map((t) => <p key={t} className="text-base leading-relaxed text-ink">{t}</p>) : <p className="shimmer text-base">Gallu cherche…</p>}
      </div>
    </div>
  );
}

/** Ce qu'on regardait en ouvrant une chanson : on le retrouve au retour. */
let left: { scroll: number; query: string; sort: Sort; filter: string; all: boolean; month?: number } | null = null;

export function SongsScreen({ builtIn, onOpenBuiltIn, songs, folders, dataset, week, onPlay, onImport, onUpdate, onTrash, onRestore, onDelete, onCreateFolder, onDeleteFolder, showIdeas }: SongsScreenProps) {
  const ideas = useRef<HTMLElement>(null);
  const [was] = useState(() => (showIdeas ? null : left));
  useEffect(() => {
    if (showIdeas) ideas.current?.scrollIntoView({ block: 'start' });
    else if (was) window.scrollTo({ top: was.scroll });
    left = null;
  }, [showIdeas, was]);
  const [query, setQuery] = useState(was?.query ?? '');
  const [sort, setSort] = useState<Sort>(was?.sort ?? 'recent');
  const [filter, setFilter] = useState(was?.filter ?? 'all');
  const [all, setAll] = useState(was?.all ?? false);
  /** Chanson dont les réglages sont ouverts. */
  const [open, setOpen] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ ids: string[]; text: string } | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const [folderName, setFolderName] = useState('');
  const [ideaMonth, setIdeaMonth] = useState<number | undefined>(showIdeas ?? was?.month);

  const rows = useMemo(() => songs.filter((s) => !s.deletedAt).map((song) => ({ song, level: songLevel(song), advised: dataset ? advisedWeeks(dataset, song) : [] })), [songs, dataset]);
  const month = dataset?.weeks.find((w) => w.semaine === week)?.mois ?? 1;
  const trash = useMemo(() => songs.filter((s) => s.deletedAt).sort((a, b) => b.deletedAt! - a.deletedAt!), [songs]);
  const inFolder = (id: string) => rows.filter(({ song }) => song.folderId === id).length;
  const twin = folders.some((f) => fold(f.name.trim()) === fold(folderName.trim()));
  const used = folders.filter((f) => inFolder(f.id) > 0);
  const stars = rows.filter(({ song }) => song.favorite).length;
  // Un filtre qui montrerait tout, ou rien, n'est pas proposé.
  const filters = [
    ...(stars > 0 && stars < rows.length ? [{ id: 'stars', label: 'Favoris', count: stars }] : []),
    ...(used.length > 1 ? used.map((f) => ({ id: f.id, label: f.name, count: inFolder(f.id) })) : []),
  ];
  const active = filters.some((f) => f.id === filter) ? filter : 'all';
  const many = rows.length >= MANY;
  const search = many ? fold(query.trim()) : '';
  const matching = rows
    .filter(({ song }) => (active === 'all' || (active === 'stars' ? song.favorite : song.folderId === active)) && search.split(/\s+/).every((w) => fold(`${song.title} ${song.artist}`).includes(w)))
    .sort((a, b) =>
      many && sort === 'title' ? a.song.title.localeCompare(b.song.title, 'fr')
      : many && sort === 'easy' ? (a.level ?? 9) - (b.level ?? 9)
      : (b.song.lastPlayedAt ?? b.song.createdAt) - (a.song.lastPlayedAt ?? a.song.createdAt));
  const shown = all || search ? matching : matching.slice(0, FIRST);
  const phase = REAL_SONG_ROADMAP.find((p) => p.month === (ideaMonth ?? month)) ?? REAL_SONG_ROADMAP[0];

  // Une question qui se ferme rend la main au bouton qui l'a posée, ou au titre du bloc.
  const page = useRef<HTMLDivElement>(null);
  const asked = useRef<string | null>(null);
  useEffect(() => {
    if (ask) { asked.current = ask; return; }
    if (!asked.current) return;
    const back = page.current?.querySelector<HTMLElement>(`[data-ask="${CSS.escape(asked.current)}"]`) ?? page.current?.querySelector<HTMLElement>('#ranger');
    asked.current = null;
    back?.focus({ preventScroll: true });
  }, [ask]);
  const undoButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!undo) return;
    undoButton.current?.focus({ preventScroll: true });
    // Ensuite, la corbeille permet toujours de la remettre.
    const timer = window.setTimeout(() => setUndo(null), 10_000);
    return () => window.clearTimeout(timer);
  }, [undo]);
  const focusOn = (id: string) => page.current?.querySelector<HTMLElement>(id)?.focus({ preventScroll: true });

  const play = (song: LibrarySong) => {
    left = { scroll: window.scrollY, query, sort, filter, all, month: ideaMonth };
    onPlay(song);
  };
  const throwAway = (list: LibrarySong[]) => {
    setOpen(null);
    setAsk(null);
    onTrash(list.map((s) => s.id));
    setUndo({ ids: list.map((s) => s.id), text: list.length === 1 ? `« ${list[0].title} » est dans la corbeille.` : `${list.length} chansons sont dans la corbeille.` });
  };

  return (
    <div ref={page} className="mx-auto max-w-read pb-10 pt-4 sm:pt-8">
      <h1 className="text-page font-bold text-white">Morceaux</h1>
      {builtIn && (
        <section className="card mt-5">
          <h2 className="text-section font-bold text-white">Les morceaux de l’application</h2>
          <p className="mt-1 text-base leading-relaxed text-ink">{builtIn.total} morceaux à jouer avec un groupe. Chacun a une version simple : tu peux commencer aujourd’hui.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => onOpenBuiltIn(false)}>Ouvrir « {builtIn.title} »</button>
            <button type="button" className="btn btn-quiet" onClick={() => onOpenBuiltIn(true)}>Voir les {builtIn.total} morceaux</button>
          </div>
        </section>
      )}

      <section className="mt-10" aria-labelledby="mes-chansons">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mes-chansons" tabIndex={-1} className="outline-none text-section font-bold text-white">Mes chansons</h2>
          <button type="button" className="btn btn-secondary" onClick={onImport}><Upload className="h-5 w-5" /> Importer une chanson</button>
        </div>

        {rows.length === 0 && (
          <p className="mt-4 text-base leading-relaxed text-ink">
            Ajoute la tablature d’une chanson que tu aimes : tu la joueras ici, à ta vitesse. Le bouton « Importer une chanson » t’explique comment l’obtenir.
          </p>
        )}
        {many && (
          <div className="mt-4 flex flex-wrap gap-2">
            <label className="relative min-w-52 flex-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-muted" />
              <input type="search" aria-label="Chercher une chanson" placeholder="Chercher" value={query} onChange={(e) => setQuery(e.target.value)} className="field w-full pl-11" />
            </label>
            <select aria-label="Trier" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field">
              <option value="recent">Récentes d’abord</option>
              <option value="easy">Faciles d’abord</option>
              <option value="title">Par titre</option>
            </select>
          </div>
        )}
        {filters.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Montrer">
            {[{ id: 'all', label: 'Toutes', count: rows.length }, ...filters].map((f) => (
              <button key={f.id} type="button" className="btn btn-secondary max-w-60" aria-pressed={active === f.id} onClick={() => setFilter(f.id)}>
                <span className="truncate">{f.label}</span> <span className="tabular-nums text-muted">{f.count}</span>
              </button>
            ))}
          </div>
        )}

        {shown.length > 0 && (
          <ul className="mt-3 divide-y divide-line">
            {shown.map(({ song, level, advised }) => {
              const state = MASTERY.find(([id]) => id === song.mastery);
              return (
                <li key={song.id}>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => play(song)} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-base font-semibold text-white">
                          <span className="line-clamp-2">{song.title}</span>
                          {song.favorite && <Star className="h-4 w-4 shrink-0 fill-current text-accent-ink" aria-label="favori" />}
                        </span>
                        <span className="block truncate text-sm text-muted">
                          {song.artist} · {Math.round(song.tempoBpm)} BPM{state && state[0] !== 'nouveau' && <> · <span className={state[0] === 'maitrise' ? 'text-success' : 'text-ink'}>{state[1].toLowerCase()}</span></>}
                        </span>
                        {advised.includes(week) && <span className="block text-sm text-accent-ink">Chanson de ta semaine</span>}
                      </span>
                      {level !== null && <span className={`shrink-0 text-sm ${LEVEL_CLS[level]}`}>{LEVELS[level]}</span>}
                    </button>
                    <button type="button" className="btn btn-quiet min-w-11 px-0" aria-expanded={open === song.id} aria-label={`Ranger ${song.title}`} onClick={() => setOpen(open === song.id ? null : song.id)}><Ellipsis className="h-5 w-5" /></button>
                  </div>
                  {open === song.id && (
                    <div className="mb-4 space-y-4 rounded-xl bg-surface p-4">
                      {dataset && <InCourse song={song} dataset={dataset} week={week} />}
                      <div>
                        <p className="text-sm text-muted">Où en es-tu ?</p>
                        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={`Où en es-tu avec ${song.title} ?`}>
                          {MASTERY.map(([id, label]) => <button key={id} type="button" className="btn btn-secondary" aria-pressed={song.mastery === id} onClick={() => onUpdate(song.id, { mastery: id })}>{label}</button>)}
                        </div>
                      </div>
                      {folders.length > 1 && (
                        <label className="block text-sm text-muted">
                          Dossier
                          <select className="field mt-2 block w-full text-white sm:w-72" value={song.folderId} onChange={(e) => onUpdate(song.id, { folderId: e.target.value })}>
                            {!folders.some((f) => f.id === song.folderId) && <option value={song.folderId}>Aucun</option>}
                            {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                          </select>
                        </label>
                      )}
                      <div className="flex flex-wrap gap-x-1 gap-y-2 border-t border-line pt-3">
                        <button type="button" className="btn btn-quiet" aria-pressed={song.favorite} onClick={() => onUpdate(song.id, { favorite: !song.favorite })}><Star className={`h-5 w-5 ${song.favorite ? 'fill-current' : ''}`} /> Favori</button>
                        <button type="button" className="btn btn-quiet" onClick={() => downloadSong(song)}><Download className="h-5 w-5" /> Télécharger</button>
                        <button type="button" className="btn btn-quiet" onClick={() => throwAway([song])}><Trash2 className="h-5 w-5" /> Mettre à la corbeille</button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {shown.length < matching.length && <button type="button" className="btn btn-quiet -ml-2 mt-2" onClick={() => setAll(true)}>Voir mes {matching.length} chansons</button>}
        {rows.length > 0 && matching.length === 0 && <p className="mt-5 text-base text-muted">Aucune chanson ne correspond à « {query} »{active !== 'all' && <> dans ce filtre. <button type="button" className="btn btn-quiet" onClick={() => setFilter('all')}>Chercher dans toutes</button></>}</p>}
      </section>

      <section className="mt-12 scroll-mt-4" aria-labelledby="idees" ref={ideas}>
        <h2 id="idees" className="text-section font-bold text-white">Des idées de chansons</h2>
        <p className="mt-1 text-base leading-relaxed text-ink">Chaque mois du programme a les siennes. Trouve la tablature sur Songsterr, puis importe-la ici.</p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Mois du programme">
          {REAL_SONG_ROADMAP.map((p) => (
            <button key={p.month} type="button" className="btn btn-secondary" aria-pressed={phase.month === p.month} onClick={() => setIdeaMonth(p.month)}>Mois {p.month}</button>
          ))}
        </div>
        {phase.month === month && <p className="mt-3 text-sm text-muted">C’est le mois où tu en es.</p>}
        {phase.note && <p className="mt-3 text-base leading-relaxed text-ink">{phase.note}</p>}
        {phase.songs.length > 0 && (
          <ul className="mt-2 divide-y divide-line">
            {phase.songs.map((s) => {
              const mine = ownedSong(songs, s);
              return (
                <li key={s.title} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold text-white">{s.title}</p>
                    <p className="text-sm text-muted">{s.artist}</p>
                    <p className="mt-1 text-base leading-relaxed text-ink">{s.focus}.</p>
                    {s.again && <p className="text-sm leading-relaxed text-muted">Tu y reviens au mois {s.again.month} : {s.again.text}.</p>}
                  </div>
                  {mine ? (
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-sm text-success"><Check className="h-4 w-4" /> importée</span>
                      <button type="button" className="btn btn-secondary" aria-label={`Jouer ${s.title}`} onClick={() => play(mine)}><Play className="h-5 w-5" /> Jouer</button>
                    </div>
                  ) : (
                    <a href={`https://www.songsterr.com/?pattern=${encodeURIComponent(`${s.title} ${s.artist}`)}`} target="_blank" rel="noreferrer" aria-label={`Chercher ${s.title} sur Songsterr`} className="btn btn-quiet -ml-2 shrink-0 self-start sm:ml-0 sm:self-center">
                      Chercher sur Songsterr <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {songs.length > 0 && (
        <section className="mt-12" aria-labelledby="ranger">
          <h2 id="ranger" tabIndex={-1} className="outline-none text-section font-bold text-white">Ranger</h2>
          <div className="mt-2 divide-y divide-line">
            <Drawer title="Dossiers" hint={folders.length > 0 ? String(folders.length) : 'aucun'}>
              <p className="text-base leading-relaxed text-muted">Pour mettre une chanson dans un dossier, touche « … » à côté de son titre. Tu peux supprimer un dossier vide.</p>
              <ul className="mt-2">
                {folders.map((f) => {
                  const n = inFolder(f.id);
                  return (
                    <li key={f.id}>
                      {ask === f.id ? (
                        <Confirm text={`Supprimer le dossier « ${f.name} » ? Il est vide.`} yes="Supprimer" onNo={() => setAsk(null)} onYes={() => { setAsk(null); onDeleteFolder(f.id); }} />
                      ) : (
                        <div className="flex min-h-12 items-center gap-3 text-base">
                          <Folder className="h-5 w-5 shrink-0 text-accent-ink" />
                          <span className="min-w-0 flex-1 truncate text-ink">{f.name}</span>
                          <span className="text-sm text-muted">{n === 0 ? 'vide' : plural(n, 'chanson')}</span>
                          <span className="flex w-11 justify-center">
                            {n === 0 && folders.length > 1 && <button type="button" className="btn btn-quiet min-w-11 px-0" aria-label={`Supprimer le dossier ${f.name}`} data-ask={f.id} onClick={() => setAsk(f.id)}><Trash2 className="h-5 w-5" /></button>}
                          </span>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const name = folderName.trim(); if (name && !twin) { onCreateFolder(name); setFolderName(''); } }}>
                <input aria-label="Nom du nouveau dossier" placeholder="Nouveau dossier" value={folderName} onChange={(e) => setFolderName(e.target.value)} className="field min-w-0 flex-1" />
                <button type="submit" className="btn btn-secondary" disabled={!folderName.trim() || twin}><FolderPlus className="h-5 w-5" /> Créer</button>
              </form>
              {twin && <p role="status" className="mt-2 text-sm text-warning">Tu as déjà un dossier de ce nom.</p>}
            </Drawer>

            <Drawer title="Corbeille" hint={trash.length > 0 ? plural(trash.length, 'chanson') : 'vide'}>
              {trash.length === 0 ? (
                <p className="text-base leading-relaxed text-muted">Une chanson supprimée attend ici : tu peux la remettre quand tu veux.</p>
              ) : (
                <>
                  <p className="text-base leading-relaxed text-muted">Ces chansons restent ici tant que tu ne vides pas la corbeille.</p>
                  <ul className="mt-2 divide-y divide-line">
                    {trash.map((s) => (
                      <li key={s.id}>
                        {ask === s.id ? (
                          <Confirm text={`Supprimer « ${s.title} » pour toujours ?`} yes="Supprimer" onNo={() => setAsk(null)} onYes={() => { setAsk(null); setUndo(null); onDelete([s.id]); }} />
                        ) : (
                          <div className="flex min-h-16 items-center gap-1">
                            <span className="min-w-0 flex-1">
                              <span className="line-clamp-2 text-base text-white">{s.title}</span>
                              <span className="block text-sm text-muted">Jetée {ago(s.deletedAt!)}{rows.some(({ song }) => sameSong(song, s)) ? ' · déjà dans tes chansons' : ''}</span>
                            </span>
                            <button type="button" className="btn btn-quiet" aria-label={`Remettre ${s.title}`} onClick={() => { setUndo(null); onRestore([s.id]); focusOn('#ranger'); }}>Remettre</button>
                            <button type="button" className="btn btn-quiet min-w-11 px-0" aria-label={`Supprimer ${s.title} pour toujours`} data-ask={s.id} onClick={() => setAsk(s.id)}><Trash2 className="h-5 w-5" /></button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                  {trash.length > 1 && (ask === 'trash' ? (
                    <Confirm text={`Supprimer ces ${trash.length} chansons pour toujours ?`} yes="Tout supprimer" onNo={() => setAsk(null)} onYes={() => { setAsk(null); setUndo(null); onDelete(trash.map((s) => s.id)); }} />
                  ) : (
                    <button type="button" className="btn btn-secondary mt-3 text-danger" data-ask="trash" onClick={() => setAsk('trash')}>Vider la corbeille</button>
                  ))}
                </>
              )}
              {rows.length > 1 && (ask === 'all' ? (
                <Confirm text={`Mettre tes ${rows.length} chansons à la corbeille ? Tu pourras les remettre.`} yes="Tout mettre à la corbeille" onNo={() => setAsk(null)} onYes={() => throwAway(rows.map(({ song }) => song))} />
              ) : (
                <button type="button" className="btn btn-quiet -ml-2 mt-3 block" data-ask="all" onClick={() => setAsk('all')}>Mettre toutes mes chansons à la corbeille</button>
              ))}
            </Drawer>
          </div>
        </section>
      )}
      {/* Toujours à l'écran, au-dessus du menu du téléphone : on vient de jeter une chanson, où que l'on soit dans la page. */}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-30 mx-auto max-w-[560px] md:bottom-6">
        {undo && (
          <p className="pointer-events-auto flex items-center gap-3 rounded-xl border border-edge bg-raised py-1 pl-4 pr-2 text-base text-white shadow-lg">
            <span className="min-w-0 flex-1 py-2">{undo.text}</span>
            <button ref={undoButton} type="button" className="btn btn-quiet" onClick={() => { onRestore(undo.ids); setUndo(null); focusOn('#mes-chansons'); }}>Annuler</button>
          </p>
        )}
      </div>
    </div>
  );
}
