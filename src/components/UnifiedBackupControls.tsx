import { Download, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { loadCourseProgress } from '../features/pedagogy/courseProgressStore';
import {
  exportUnifiedBackupJson,
  getUnifiedBackupStats,
  lastBackupAt,
  markBackupDone,
  mergeLibraryBackup,
  parseUnifiedBackupJson,
  restoreUnifiedBackup,
  triggerJsonDownload,
  type UnifiedBackupPayload,
} from '../lib/unifiedBackup';

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

function lastLabel(at: number | null): string {
  if (at === null) return 'Tu n’as pas encore fait de copie depuis ce navigateur.';
  const days = Math.floor((Date.now() - at) / 86_400_000);
  return days === 0 ? 'Dernière copie : aujourd’hui.' : days === 1 ? 'Dernière copie : hier.' : `Dernière copie : il y a ${days} jours.`;
}

/** Garder une copie de tout, ou la reprendre. Reprendre remplace la progression : on montre d'abord ce qui va changer. */
export function UnifiedBackupControls({ onRestored }: { onRestored: () => void }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(lastBackupAt);
  const [pending, setPending] = useState<UnifiedBackupPayload | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const { json, stats } = await exportUnifiedBackupJson();
      triggerJsonDownload(json, `basscours-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`);
      markBackupDone();
      setLast(lastBackupAt());
      setFeedback({ ok: true, text: `Copie envoyée dans tes téléchargements : ${plural(stats.songsCount, 'chanson')}, ${plural(stats.sessionsWithProgressCount, 'séance')}.` });
    } catch {
      setFeedback({ ok: false, text: 'La copie n’a pas pu être faite. Réessaie.' });
    } finally {
      setBusy(false);
    }
  };

  const read = async (file: File | undefined) => {
    if (!file) return;
    setFeedback(null);
    try {
      const text = await file.text();
      if (/^\s*\{\s*"format":\s*"basscours\.library-backup"/.test(text)) {
        const added = await mergeLibraryBackup(text);
        if (added > 0) {
          setFeedback({ ok: true, text: `${plural(added, 'chanson')} en plus dans « Morceaux ».` });
          window.setTimeout(onRestored, 1800);
        } else setFeedback({ ok: true, text: 'Tu as déjà toutes les chansons de cette copie, ici ou dans la corbeille.' });
        return;
      }
      const { payload, error } = parseUnifiedBackupJson(text);
      if (payload) setPending(payload);
      else setFeedback({ ok: false, text: error ?? 'Ce fichier n’est pas une copie de Bass Cours.' });
    } catch {
      setFeedback({ ok: false, text: 'Ce fichier n’a pas pu être lu.' });
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const restore = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await restoreUnifiedBackup(pending);
      onRestored();
    } catch {
      setFeedback({ ok: false, text: 'La copie n’a pas pu être reprise.' });
      setPending(null);
      setBusy(false);
    }
  };

  const there = pending && getUnifiedBackupStats(pending);
  const here = pending ? Object.keys(loadCourseProgress().sessions).filter((id) => id !== 'LIBRE').length : 0;

  return (
    <div>
      {pending && there ? (
        <div role="alertdialog" aria-label="Reprendre cette copie ?">
          <p className="text-base leading-relaxed text-ink">
            Dans la copie du {new Date(pending.exportedAt).toLocaleDateString('fr-FR')} : <strong className="text-white">{plural(there.sessionsWithProgressCount, 'séance')}</strong> et {plural(there.songsCount, 'chanson')}. Ici, aujourd’hui : <strong className="text-white">{plural(here, 'séance')}</strong>.
          </p>
          <p className="mt-1 text-base leading-relaxed text-warning">Ta progression d’ici sera remplacée par celle de la copie. Tes chansons s’ajoutent.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" autoFocus onClick={() => setPending(null)}>Garder ce que j’ai ici</button>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void restore()}>Reprendre la copie</button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-base text-muted">{lastLabel(last)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void save()}><Download className="h-5 w-5" /> Enregistrer une copie</button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => inputRef.current?.click()}><Upload className="h-5 w-5" /> Reprendre une copie</button>
          </div>
        </>
      )}
      <input ref={inputRef} type="file" accept="application/json,.json" className="hidden" aria-label="Fichier de copie" onChange={(e) => void read(e.target.files?.[0])} />
      {feedback && <p role="status" className={`mt-3 text-base ${feedback.ok ? 'text-success' : 'text-danger'}`}>{feedback.text}</p>}
    </div>
  );
}
