import { Check, Copy, Loader2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { LibrarySong } from '../lib/libraryStore';
import { generateSongsterrHarRecorderScript } from '../lib/songsterrHarParser';

export interface ImportReport {
  added: LibrarySong[];
  existing: LibrarySong[];
  warnings: string[];
  failed: Array<{ fileName: string; reason: string }>;
}

interface ImportDialogProps {
  /** Ouvert depuis une séance : on y retourne après l'import. */
  fromSession: boolean;
  onImport: (files: File[]) => Promise<ImportReport>;
  onPlay: (song: LibrarySong) => void;
  onClose: () => void;
}

/** Choisir un fichier suffit : le morceau est lu, ajouté, puis prêt à jouer. */
export function ImportDialog({ fromSession, onImport, onPlay, onClose }: ImportDialogProps) {
  const input = useRef<HTMLInputElement>(null);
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

  const run = async (files: File[]) => {
    if (files.length === 0) return;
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
      await navigator.clipboard.writeText(generateSongsterrHarRecorderScript());
      setCopied(true);
    } catch {
      setError('Le navigateur a bloqué la copie. Clique dans la page, puis réessaie.');
    }
  };

  const songs = report ? [...report.added, ...report.existing] : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Importer une chanson">
      <div className="max-h-[90vh] w-full max-w-[640px] overflow-y-auto rounded-[14px] bg-surface p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[22px] font-semibold text-white">Importer une chanson</h2>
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
            {busy ? 'Lecture du fichier…' : report ? 'Choisir un autre fichier' : 'Choisir un fichier'}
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
            {[...new Set(report.warnings)].map((w) => <p key={w} className="text-base text-warning">{w}</p>)}
            {songs.length > 0 && (
              <>
                <p className="text-base text-ink">
                  {report.added.length > 0 ? `${report.added.length} chanson${report.added.length > 1 ? 's ajoutées' : ' ajoutée'}.` : 'Déjà dans tes chansons.'}
                </p>
                <ul className="mt-1 divide-y divide-line">
                  {songs.map((s) => (
                    <li key={s.id} className="flex min-h-14 items-center gap-3">
                      <span className="min-w-0 flex-1 truncate text-base text-white">{s.title} <span className="text-muted">{s.artist}</span></span>
                      {!fromSession && <button type="button" className="btn btn-quiet" onClick={() => onPlay(s)}>Jouer</button>}
                    </li>
                  ))}
                </ul>
                {fromSession && <button type="button" className="btn btn-primary mt-3" onClick={onClose}>Revenir à ma séance</button>}
              </>
            )}
          </div>
        )}

        <details className="mt-5 text-base text-muted">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Comment obtenir un fichier Songsterr ?</summary>
          <ol className="list-decimal space-y-2 pl-5 leading-relaxed">
            <li>Copie le script avec le bouton ci-dessous.</li>
            <li>Sur songsterr.com, ouvre la console du navigateur (Cmd + Option + J sur Mac, F12 sur Windows), colle le script et valide.</li>
            <li>Cherche et ouvre le morceau voulu. Un bandeau affiche son nom.</li>
            <li>Clique sur « Télécharger (1 fichier) » dans le bandeau, puis choisis ce fichier ici.</li>
          </ol>
          <button type="button" className="btn btn-secondary mt-4" onClick={() => void copyScript()}>
            {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
            {copied ? 'Script copié' : 'Copier le script'}
          </button>
          <p className="mt-3 text-sm leading-relaxed">Le script garde seulement ce que la page charge quand tu ouvres un morceau. Songsterr interdit le téléchargement en masse : réserve-le à ta pratique personnelle.</p>
        </details>
      </div>
    </div>
  );
}
