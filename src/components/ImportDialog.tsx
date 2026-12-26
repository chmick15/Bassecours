import { Check, Copy, Loader2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import galluHead from '../assets/images/gallu-tete.webp';
import type { CourseDataset } from '../features/pedagogy/courseModel';
import type { CourseProgressState } from '../features/pedagogy/courseProgressStore';
import { advisedWeeks, placesText } from '../features/pedagogy/songPlaces';
import { useSongFits } from '../features/pedagogy/useSongFits';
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
  /** Le cours et ce qui en est vu : Gallu dit ce qu'on peut déjà jouer de chaque chanson. */
  dataset: CourseDataset | null;
  progress: CourseProgressState;
  onImport: (files: File[]) => Promise<ImportReport>;
  onPlay: (song: LibrarySong) => void;
  onClose: () => void;
}

/** Choisir un fichier suffit : le morceau est lu, ajouté, puis prêt à jouer. */
export function ImportDialog({ fromSession, dataset, progress, onImport, onPlay, onClose }: ImportDialogProps) {
  const input = useRef<HTMLInputElement>(null);
  const script = useRef('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [error, setError] = useState('');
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
  const fits = useSongFits(dataset, progress, songs);
  const looked = songs.every((x) => fits?.has(x.id)) ? fits : null;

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

  const ready = songs.filter((x) => looked?.get(x.id)?.group === 'prete');
  const close = songs.filter((x) => looked?.get(x.id)?.group === 'proche');
  const names = (list: LibrarySong[]) => (list.length === 1 ? `« ${list[0].title} »` : `${list.length} de ces chansons`);
  const galluSays = !looked ? 'Je regarde ce que tu peux déjà jouer…'
    : ready.length > 0 ? `Cocorico ! Tu peux déjà jouer un passage de ${names(ready)}.`
    : close.length > 0 ? `Il te manque une petite chose pour ${names(close)}.`
    : songs.some((x) => looked.get(x.id)) ? 'Je te préviendrai dans « Morceaux » quand un passage sera à ta portée.'
    : 'Tu peux jouer, mais je ne sais pas lire la basse de ce fichier.';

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
                    <span className={looked ? '' : 'shimmer'}>{galluSays}</span>
                  </p>
                )}
                <ul className="mt-1 divide-y divide-line">
                  {songs.map((s) => (
                    <li key={s.id} className="flex min-h-14 items-center gap-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-base text-white">{s.title} <span className="text-muted">{s.artist}</span></p>
                        {dataset && looked && placesText(dataset, s, looked.get(s.id)).map((t) => <p key={t} className="text-sm leading-relaxed text-ink">{t}</p>)}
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
