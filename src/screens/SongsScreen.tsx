import { ArrowLeft, ChevronRight, Folder, FolderPlus, Play, Search, Star, Trash2, Upload } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { REAL_SONG_ROADMAP, type CourseDataset } from '../features/pedagogy/courseModel';
import type { CourseProgressState } from '../features/pedagogy/courseProgressStore';
import { expressFor, type Express } from '../features/pedagogy/express';
import { byFit, seenIn, type SongFit } from '../features/pedagogy/songFit';
import { fitText, passageRange } from '../features/pedagogy/songPlaces';
import { useSongFits } from '../features/pedagogy/useSongFits';
import { SongIdeas } from '../components/SongIdeas';
import { ideasOf } from '../features/pedagogy/songIdeas';
import { SongSheet, type PlayRange } from '../components/SongSheet';
import type { LibraryFolder, LibrarySong } from '../lib/libraryStore';
import { sameSong } from '../lib/songMatch';

interface SongsScreenProps {
  /** Prochain morceau fourni avec l'application. */
  builtIn?: { title: string; total: number };
  onOpenBuiltIn: (list: boolean) => void;
  songs: LibrarySong[];
  folders: LibraryFolder[];
  dataset: CourseDataset | null;
  progress: CourseProgressState;
  /** Semaine du programme où en est l'élève. */
  week: number;
  onPlay: (song: LibrarySong, range?: PlayRange) => void;
  onImport: () => void;
  onUpdate: (songId: string, patch: Partial<Pick<LibrarySong, 'folderId' | 'mastery' | 'favorite'>>) => void;
  onTrash: (songIds: string[]) => void;
  onRestore: (songIds: string[]) => void;
  onDelete: (songIds: string[]) => void;
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onExpress: (express: Express) => void;
  /** Idées à montrer tout de suite, on vient de la recherche : le mois, et la semaine si on la connaît. */
  showIdeas?: { month: number; week?: number };
  /** On vient d'une leçon : y retourner. */
  onLesson?: () => void;
  /** Le bouton retour du navigateur ferme d'abord la fiche ouverte. */
  back: MutableRefObject<(() => void) | null>;
}

type Row = { song: LibrarySong; fit: SongFit | null | undefined };
/** Dans l'ordre où l'on peut jouer. */
const GROUPS: { id: SongFit['group'] | 'sans'; nom: string; texte?: string }[] = [
  { id: 'prete', nom: 'Prêtes', texte: 'Tu as déjà un passage à jouer.' },
  { id: 'proche', nom: 'À une petite chose près' },
  { id: 'tard', nom: 'Plus tard', texte: 'Tu peux quand même toutes les ouvrir.' },
  { id: 'sans', nom: 'Sans bilan', texte: 'Ces fichiers ne disent pas ce que joue la basse. Tu peux les jouer.' },
];
/** Avec moins de chansons, tout se voit d'un coup d'œil : pas de recherche. */
const MANY = 6;
const FIRST = 4;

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

/** Ce qu'on regardait en ouvrant une chanson : on le retrouve au retour. */
let left: { scroll: number; query: string; filter: string; all: string[]; month?: number; sheet?: string } | null = null;

export function SongsScreen({ builtIn, onOpenBuiltIn, songs, folders, dataset, progress, week, onPlay, onImport, onUpdate, onTrash, onRestore, onDelete, onCreateFolder, onDeleteFolder, onExpress, showIdeas, onLesson, back }: SongsScreenProps) {
  const ideas = useRef<HTMLElement>(null);
  const [was] = useState(() => (showIdeas ? null : left));
  useEffect(() => {
    if (showIdeas) ideas.current?.scrollIntoView({ block: 'start' });
    else if (was) window.scrollTo({ top: was.scroll });
    left = null;
  }, [showIdeas, was]);
  const [query, setQuery] = useState(was?.query ?? '');
  const [filter, setFilter] = useState(was?.filter ?? 'all');
  const [all, setAll] = useState<string[]>(was?.all ?? []);
  /** Chanson dont la fiche est ouverte, et l'endroit de la liste où revenir. */
  const [sheet, setSheet] = useState<string | null>(was?.sheet ?? null);
  const from = useRef(was?.scroll ?? 0);
  const fits = useSongFits(dataset, progress, songs);
  const [undo, setUndo] = useState<{ ids: string[]; text: string } | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const [folderName, setFolderName] = useState('');
  const [ideaMonth, setIdeaMonth] = useState<number | undefined>(showIdeas?.month ?? was?.month);

  const rows = useMemo(() => songs.filter((s) => !s.deletedAt).map((song): Row => ({ song, fit: fits?.get(song.id) })), [songs, fits]);
  const seen = useMemo(() => dataset && seenIn(dataset, progress), [dataset, progress]);
  const express = useMemo(() => { const song = songs.find((x) => x.id === sheet); return song && dataset && seen ? expressFor(dataset, song, seen) : null; }, [songs, sheet, dataset, seen]);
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
    .sort((a, b) => (a.fit && b.fit ? byFit(a.fit, b.fit) : 0) || (b.song.lastPlayedAt ?? b.song.createdAt) - (a.song.lastPlayedAt ?? a.song.createdAt));
  const groupOf = ({ fit }: Row) => fit?.group ?? 'sans';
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

  const play = (song: LibrarySong, range?: PlayRange) => {
    left = { scroll: sheet ? from.current : window.scrollY, query, filter, all, month: ideaMonth, sheet: sheet ?? undefined };
    onPlay(song, range);
  };
  const openSheet = (id: string) => { from.current = window.scrollY; setSheet(id); window.scrollTo({ top: 0 }); };
  const closeSheet = () => { setSheet(null); requestAnimationFrame(() => window.scrollTo({ top: from.current })); };
  const throwAway = (list: LibrarySong[]) => {
    setSheet(null);
    setAsk(null);
    onTrash(list.map((s) => s.id));
    setUndo({ ids: list.map((s) => s.id), text: list.length === 1 ? `« ${list[0].title} » est dans la corbeille.` : `${list.length} chansons sont dans la corbeille.` });
  };

  useEffect(() => { back.current = sheet ? closeSheet : null; return () => { back.current = null; }; });
  const opened = rows.find(({ song }) => song.id === sheet);
  if (opened) return <SongSheet express={express} expressDone={Boolean(express && seen?.hands.includes(express.low))} onExpress={() => { left = { scroll: from.current, query, filter, all, month: ideaMonth, sheet: opened.song.id }; onExpress(express!); }} song={opened.song} fit={fits ? opened.fit ?? null : undefined} dataset={dataset} folders={folders} onPlay={play} onUpdate={(patch) => onUpdate(opened.song.id, patch)} onTrash={() => throwAway([opened.song])} onBack={closeSheet} />;

  const appSongs = builtIn && (
    <section className="card mt-5">
      <h2 className="text-section font-bold text-white">Les morceaux de l’application</h2>
      <p className="mt-1 text-base leading-relaxed text-ink">{builtIn.total} morceaux à jouer avec un groupe, dont des airs que tu connais. Tous commencent par une version simple.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={`btn ${rows.length > 0 ? 'btn-secondary' : 'btn-primary'}`} onClick={() => onOpenBuiltIn(false)}>Ouvrir « {builtIn.title} »</button>
        <button type="button" className="btn btn-quiet" onClick={() => onOpenBuiltIn(true)}>Voir les {builtIn.total} morceaux</button>
      </div>
    </section>
  );

  return (
    <div ref={page} className="mx-auto max-w-read pb-10 pt-4 sm:pt-8">
      {onLesson && <button type="button" className="btn btn-quiet -ml-2 mb-1" onClick={onLesson}><ArrowLeft className="h-5 w-5" /> Revenir à ma séance</button>}
      <h1 className="text-page font-bold text-white">Morceaux</h1>
      {rows.length === 0 && appSongs}

      <section className={rows.length > 0 ? 'mt-6' : 'mt-10'} aria-labelledby="mes-chansons">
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

        {rows.length > 0 && !fits && <p className="shimmer mt-5 text-base" role="status">Gallu regarde tes chansons…</p>}
        {fits && GROUPS.map((g) => {
          const list = matching.filter((r) => groupOf(r) === g.id);
          if (list.length === 0) return null;
          const shown = search || all.includes(g.id) ? list : list.slice(0, FIRST);
          return (
            <section key={g.id} className="mt-7" aria-labelledby={`groupe-${g.id}`}>
              <h3 id={`groupe-${g.id}`} className="text-lead font-semibold text-white">{g.nom} <span className="font-normal text-muted">{list.length}</span></h3>
              {g.texte && <p className="text-sm text-muted">{g.texte}</p>}
              <ul className="mt-1 divide-y divide-line">
                {shown.map(({ song, fit }) => (
                  <li key={song.id} className="flex items-center gap-2">
                    <button type="button" data-song={song.id} onClick={() => openSheet(song.id)} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-base font-semibold text-white">
                          <span className="line-clamp-2">{song.title}</span>
                          {song.favorite && <Star className="h-4 w-4 shrink-0 fill-current text-accent-ink" aria-label="favori" />}
                        </span>
                        <span className="block truncate text-sm text-muted">{song.artist}{song.mastery === 'maitrise' && <> · <span className="text-success">je la joue</span></>}{song.mastery === 'en_cours' && ' · en travail'}</span>
                        {fit && <span className="block text-sm leading-relaxed text-ink">{fitText(fit)}</span>}
                      </span>
                      {fit && fit.percent > 0 && <span className="shrink-0 text-sm tabular-nums text-muted" title="Notions déjà vues"><span className="sr-only">Notions déjà vues : </span>{fit.percent} %</span>}
                      <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
                    </button>
                    {fit?.passages[0] && <button type="button" className="btn btn-secondary shrink-0" aria-label={`Jouer mon passage de ${song.title}`} onClick={() => play(song, passageRange(fit.passages[0]))}><Play className="h-5 w-5" /> <span className="hidden sm:inline">Mon passage</span></button>}
                  </li>
                ))}
              </ul>
              {shown.length < list.length && <button type="button" className="btn btn-quiet -ml-2 mt-1" onClick={() => setAll((x) => [...x, g.id])}>Voir les {list.length - shown.length} autres</button>}
            </section>
          );
        })}
        {fits && rows.length > 0 && <p className="mt-4 text-sm leading-relaxed text-muted">Le pourcentage : la part de la basse dont tu as déjà vu les notions au cours. La vitesse n’est pas comptée.</p>}
        {rows.length > 0 && matching.length === 0 && <p className="mt-5 text-base text-muted">Aucune chanson ne correspond à « {query} »{active !== 'all' && <> dans ce filtre. <button type="button" className="btn btn-quiet" onClick={() => setFilter('all')}>Chercher dans toutes</button></>}</p>}
      </section>

      {rows.length > 0 && <div className="mt-10">{appSongs}</div>}

      <section className="mt-12 scroll-mt-4" aria-labelledby="idees" ref={ideas}>
        <h2 id="idees" className="text-section font-bold text-white">Des idées de chansons</h2>
        <p className="mt-1 text-base leading-relaxed text-ink">Des styles différents pour chaque semaine du cours. Trouve la tablature sur Songsterr, puis importe le fichier ici.</p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Mois du programme">
          {REAL_SONG_ROADMAP.map((p) => (
            <button key={p.month} type="button" className="btn btn-secondary" aria-pressed={phase.month === p.month} onClick={() => setIdeaMonth(p.month)}>Mois {p.month}</button>
          ))}
        </div>
        <div className="mt-4 divide-y divide-line">
          {dataset?.weeks.filter((w) => w.mois === phase.month).map((w) => (
            <details key={w.semaine} className="group" open={w.semaine === (showIdeas?.week ?? week) || undefined}>
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 text-base [&::-webkit-details-marker]:hidden">
                <span className="flex-1 font-semibold text-white">Semaine {w.semaine} · {w.titre}</span>
                {w.semaine === week && <span className="shrink-0 text-sm text-accent-ink">tu en es là</span>}
                <ChevronRight className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-90" />
              </summary>
              <div className="pb-5"><SongIdeas ideas={ideasOf(w)} songs={songs} onOpen={(song) => openSheet(song.id)} /></div>
            </details>
          ))}
        </div>
        {phase.note && <p className="mt-3 text-base leading-relaxed text-ink">{phase.note}</p>}
      </section>

      {songs.length > 0 && (
        <section className="mt-12" aria-labelledby="ranger">
          <h2 id="ranger" tabIndex={-1} className="outline-none text-section font-bold text-white">Ranger</h2>
          <div className="mt-2 divide-y divide-line">
            <Drawer title="Dossiers" hint={folders.length > 0 ? String(folders.length) : 'aucun'}>
              <p className="text-base leading-relaxed text-muted">Pour mettre une chanson dans un dossier, ouvre-la : le choix est en bas de sa page. Tu peux supprimer un dossier vide.</p>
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
