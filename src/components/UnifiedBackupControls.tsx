import { Download, HardDrive, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  exportUnifiedBackupJson,
  parseUnifiedBackupJson,
  restoreUnifiedBackup,
  triggerJsonDownload,
} from '../lib/unifiedBackup';

interface UnifiedBackupControlsProps {
  onRestored?: (summaryText: string) => void;
}

export function UnifiedBackupControls({ onRestored }: UnifiedBackupControlsProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleExport = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const { json, stats } = await exportUnifiedBackupJson();
      const stamp = new Date().toISOString().slice(0, 10);
      triggerJsonDownload(json, `basscours-sauvegarde-globale-${stamp}.json`);
      setFeedback({
        kind: 'ok',
        text: `Export complet prêt (${stats.songsCount} morceaux, ${stats.sessionsWithProgressCount} séances, ${stats.syncPointsSongsCount} synced YT).`,
      });
    } catch {
      setFeedback({ kind: 'err', text: 'Impossible de générer la sauvegarde globale.' });
    } finally {
      setBusy(false);
    }
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    try {
      const raw = await file.text();
      const { payload, error } = parseUnifiedBackupJson(raw);
      if (!payload) {
        setFeedback({ kind: 'err', text: error ?? 'Sauvegarde globale invalide.' });
        return;
      }
      const stats = await restoreUnifiedBackup(payload);
      const msg = `Restauré : ${stats.songsCount} morceaux, ${stats.sessionsWithProgressCount} séances.`;
      setFeedback({ kind: 'ok', text: msg });
      onRestored?.(msg);
    } catch {
      setFeedback({ kind: 'err', text: 'Échec de lecture du fichier de sauvegarde.' });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleExport()}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#8a4fd1]/45 bg-[#663399]/20 px-3 py-1.5 text-xs font-medium text-[#e3d1f7] transition-colors hover:bg-[#663399]/35 hover:text-white disabled:opacity-50"
        title="Exporter Bibliothèque + Progression + Parcours + Repères YouTube en un seul fichier JSON"
      >
        <HardDrive className="h-3.5 w-3.5" />
        <Download className="h-3 w-3" />
        Sauvegarde globale
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-1.5 text-xs font-medium text-[#cfc6e6] transition-colors hover:border-[#8a4fd1] hover:text-white disabled:opacity-50"
      >
        <Upload className="h-3.5 w-3.5" />
        Restaurer tout
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => void handleImportFile(e.target.files?.[0])}
      />
      {feedback && (
        <span
          className={`text-[11px] font-medium ${
            feedback.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {feedback.text}
        </span>
      )}
    </div>
  );
}
