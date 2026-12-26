import { Check, Copy, Loader2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import galluHead from '../assets/images/gallu-tete.webp';
import type { CourseDataset } from '../features/pedagogy/courseModel';
import { advisedWeeks, placesText, songPlaces, type SongPlaces } from '../features/pedagogy/songPlaces';
import type { LibrarySong } from '../lib/libraryStore';
import { IconSwap } from './IconSwap';

export interface ImportReport {
  added: LibrarySong[];
  existing: LibrarySong[];
  /** Déjà présentes, complétées par ce fichier. */
  updated: LibrarySong[];
  warnings: string[];
  failed: Array<{ fileName: string; reason: string }>;
}

/** Le script de capture : un seul fichier, à coller dans la console ou à installer dans Tampermonkey. */
const SCRIPT_URL = `${import.meta.env.BASE_URL}bass-cours-capture.user.js`;

interface ImportDialogProps {
  /** Ouvert depuis une séance : on y retourne après l'import. */
  fromSession: boolean;
  /** Le cours et la semaine en cours : Gallu y cherche la place de chaque chanson. */
  dataset: CourseDataset | null;
  week: number;
  onImport: (files: File[]) => Promise<ImportReport>;
  onPlay: (song: LibrarySong) => void;
  onClose: () => void;
}

/** Choisir un fichier suffit : le morceau est lu, ajouté, puis prêt à jouer. */
export function ImportDialog({ fromSession, dataset, week, onImport, onPlay, onClose }: ImportDialogProps) {
  const input = useRef<HTMLInputElement>(null);
  const script = useRef('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [error, setError] = useState('');
  const [places, setPlaces] = useState<Map<string, SongPlaces>>(new Map());
  const [searched, setSearched] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Lu d'avance : certains navigateurs refusent de copier après une attente.
  useEffect(() => {
    fetch(SCRIPT_URL).then((r) => (r.ok ? r.text() : '')).then((text) => { script.current = text; }).catch(() => {});
  }, []);

  const songs = useMemo(() => {
    const all = report ? [...report.added, ...report.updated, ...report.existing] : [];
    // Celles du programme en premier : on n'en voit que quelques-unes sans défiler.
    const inCourse = (s: LibrarySong) => Number(Boolean(dataset && advisedWeeks(dataset, s).length));
    return [...new Set(all)].sort((a, b) => inCourse(b) - inCourse(a));
  }, [report, dataset]);
  // Une chanson après l'autre. Fermer la fenêtre ou choisir un autre fichier arrête la recherche ; l'import, lui, est déjà fait.
  useEffect(() => {
    setPlaces(new Map());
    setSearched(0);
    if (!dataset || songs.length === 0) return;
    const stop = new AbortController();
    void (async () => {
      for (const song of songs) {
        try {
          const found = await songPlaces(dataset, song, week, stop.signal);
          if (stop.signal.aborted) return;
          if (found) setPlaces((prev) => new Map(prev).set(song.id, found));
        } catch {
          // Une chanson illisible ne prive pas les autres de leur place.
        }
        if (stop.signal.aborted) return;
        setSearched((n) => n + 1);
      }
    })();
    return () => stop.abort();
  }, [dataset, songs, week]);

  const run = async (files: File[]) => {
    if (files.length === 0 || busy) return;
    setBusy(true);
    setError('');
    try {
      setReport(await onImport(files));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(script.current || (await (await fetch(SCRIPT_URL)).text()));
      setCopied(true);
    } catch {
      setError('Le navigateur a bloqué la copie. Clique dans la page, puis réessaie.');
    }
  };

  const advised = songs.filter((s) => places.get(s.id)?.advised.length);
  const useful = songs.filter((s) => places.get(s.id)?.readable);
  const searching = searched < songs.length;
  const names = (list: LibrarySong[]) => (list.length === 1 ? `« ${list[0].title} »` : `${list.length} de ces chansons`);
  const galluSays = searching
    ? `Je cherche ${songs.length > 1 ? `leur place dans ton cours… ${searched + 1} sur ${songs.length}` : 'sa place dans ton cours…'}`
    : advised.length > 0 ? `Cocorico ! ${names(advised)} ${advised.length > 1 ? 'sont' : 'est'} dans ton programme.`
    : useful.length > 0 ? `${names(useful)} ${useful.length > 1 ? 'peuvent' : 'peut'} servir dans tes séances.`
    : 'Tu peux jouer, mais je ne peux pas en tirer d’exercices.';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Importer une chanson">
      <div className="max-h-[90vh] w-full max-w-[640px] overflow-y-auto rounded-card bg-surface p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-section font-bold text-white">Importer une chanson</h2>
          <button type="button" className="btn btn-quiet -mr-2 -mt-2" onClick={onClose} aria-label="Fermer"><X className="h-5 w-5" /></button>
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void run(Array.from(e.dataTransfer.files));
          }}
          className="mt-4 rounded-xl border border-dashed border-control p-6 text-center"
        >
          <button type="button" className={`btn ${report ? 'btn-secondary' : 'btn-primary'}`} disabled={busy} onClick={() => input.current?.click()}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
            {busy ? <span className="shimmer">Lecture du fichier…</span> : report ? 'Choisir un autre fichier' : 'Choisir un fichier'}
          </button>
          <p className="mt-3 text-sm text-muted">Fichier Songsterr, Guitar Pro ou MusicXML. Tu peux aussi le glisser ici.</p>
          <input
            ref={input} type="file" multiple className="hidden"
            accept=".har,.txt,.json,.gp3,.gp4,.gp5,.gpx,.gp,.gp7,.gp8,.musicxml,.xml,.mxl,.capx,.atx"
            onChange={(e) => {
              void run(Array.from(e.target.files ?? []));
              e.currentTarget.value = '';
            }}
          />
        </div>

        {error && <p role="alert" className="mt-4 text-base text-danger">{error}</p>}

        {report && (
          <div className="mt-5" role="status">
            {report.failed.map((f) => (
              <p key={f.fileName} className="text-base text-danger">{f.fileName} : {f.reason}</p>
            ))}
            {songs.length > 0 && (
              <>
                <p className="text-base text-ink">
                  {report.added.length > 0 ? `${report.added.length} chanson${report.added.length > 1 ? 's ajoutées' : ' ajoutée'}.` : report.updated.length > 0 ? 'Déjà dans tes chansons : mise à jour avec ce fichier.' : 'Déjà dans tes chansons.'}
                </p>
                {dataset && (
                  <p className="mt-3 flex items-center gap-3 rounded-xl bg-raised px-4 py-3 text-base leading-relaxed text-white">
                    <img src={galluHead} alt="Gallu :" className="h-10 w-10 shrink-0" />
                    <span className={searching ? 'shimmer' : ''}>{galluSays}</span>
                  </p>
                )}
                <ul className="mt-1 divide-y divide-line">
                  {songs.map((s) => (
                    <li key={s.id} className="flex min-h-14 items-center gap-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-base text-white">{s.title} <span className="text-muted">{s.artist}</span></p>
                        {places.has(s.id) && placesText(places.get(s.id)!, week).map((t) => <p key={t} className="text-sm leading-relaxed text-ink">{t}</p>)}
                      </div>
                      {!fromSession && <button type="button" className="btn btn-quiet" onClick={() => onPlay(s)}>Jouer</button>}
                    </li>
                  ))}
                </ul>
                {report.warnings.length > 0 && (
                  <div className="mt-3 text-sm leading-relaxed text-muted">
                    <p>À savoir :</p>
                    <ul className="list-disc pl-5">{[...new Set(report.warnings)].map((w) => <li key={w}>{w}</li>)}</ul>
                  </div>
                )}
                {fromSession && <button type="button" className="btn btn-primary mt-3" onClick={onClose}>Revenir à ma séance</button>}
              </>
            )}
          </div>
        )}

        <details className="mt-5 text-base text-muted">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Comment obtenir un fichier Songsterr ?</summary>
          <ol className="list-decimal space-y-2 pl-5 leading-relaxed">
            <li>Copie le script avec le bouton ci-dessous.</li>
            <li>Sur songsterr.com, ouvre la console du navigateur (Cmd + Option + J sur Mac, F12 sur Windows), colle le script et valide.</li>
            <li>Cherche et ouvre le morceau voulu. Un bandeau affiche son nom.</li>
            <li>Clique sur « Télécharger (1 fichier) » dans le bandeau, puis choisis ce fichier ici.</li>
          </ol>
          <button type="button" className="btn btn-secondary mt-4" onClick={() => void copyScript()}>
            <IconSwap show={copied ? 'fait' : 'copier'} icons={{ fait: <Check className="h-5 w-5" />, copier: <Copy className="h-5 w-5" /> }} />
            {copied ? 'Script copié' : 'Copier le script'}
          </button>
          <p className="mt-3 text-sm leading-relaxed">Pour ne le faire qu’une fois : dans l’extension Tampermonkey, choisis « Créer un nouveau script », efface tout, colle, puis enregistre (Cmd + S ou Ctrl + S). Le bandeau sera là à chaque visite de Songsterr.</p>
          <p className="mt-3 text-sm leading-relaxed">Le script garde seulement ce que la page charge quand tu ouvres un morceau. Songsterr interdit le téléchargement en masse : réserve-le à ta pratique personnelle.</p>
        </details>
      </div>
    </div>
  );
}
