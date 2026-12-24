import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileAudio2,
  FolderPlus,
  Music,
  Play,
  Radio,
  ShieldCheck,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  findDuplicateSong,
  LibraryFolder,
  LibrarySong,
  SongDifficulty,
  STYLE_PRESETS,
} from '../lib/libraryStore';
import {
  formatTuningLabel,
  generateSongsterrHarRecorderScript,
  ParsedHarSongCandidate,
  parseMultipleSongsterrFiles,
} from '../lib/songsterrHarParser';
import { auditVideoSyncPoints } from '../lib/songsterrJson';

interface SongsterrHarModalProps {
  open: boolean;
  folders: LibraryFolder[];
  existingSongs: LibrarySong[];
  initialCandidates?: ParsedHarSongCandidate[] | null;
  initialFileName?: string;
  onClose: () => void;
  onPlayExistingSong: (song: LibrarySong) => void;
  onPlayConverted: (song: {
    title: string;
    artist: string;
    musicXml: string;
    songJsonText: string;
    fileName: string;
    librarySongId?: string | null;
    songsterrSongId?: number;
  }) => Promise<void>;
  onSaveToLibrary: (
    song: Omit<LibrarySong, 'id' | 'createdAt'>,
    newFolderName?: string
  ) => Promise<LibrarySong>;
  onImportLocalFiles?: (files: File[]) => Promise<void>;
}

const LOCAL_SCORE_EXT_RE = /\.(gp3|gp4|gp5|gpx|gp|gp7|gp8|musicxml|xml|mxl|capx|atx)$/i;

export function SongsterrHarModal({
  open,
  folders,
  existingSongs,
  initialCandidates,
  initialFileName,
  onClose,
  onPlayExistingSong,
  onPlayConverted,
  onSaveToLibrary,
  onImportLocalFiles,
}: SongsterrHarModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<'import' | 'recorder'>('import');
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [candidates, setCandidates] = useState<ParsedHarSongCandidate[]>([]);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const [selectedIdx, setSelectedIdx] = useState(0);

  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [style, setStyle] = useState(STYLE_PRESETS[0]);
  const [difficulty, setDifficulty] = useState<SongDifficulty>('Intermédiaire');
  const [folderId, setFolderId] = useState(folders[0]?.id ?? 'new');
  const [newFolderName, setNewFolderName] = useState('');
  const [copiedScript, setCopiedScript] = useState(false);
  const [busy, setBusy] = useState(false);

  // Hydrate when opened with pre-parsed multi-song HAR candidates from App.tsx
  useEffect(() => {
    if (!open || !initialCandidates || initialCandidates.length === 0) return;
    setActiveTab('import');
    setCandidates(initialCandidates);
    setSelectedIdx(0);
    const first = initialCandidates[0];
    setTitle(first.title);
    setArtist(first.artist);
    setStyle(first.suggestedStyle || STYLE_PRESETS[0]);
    setFolderId(folders[0]?.id ?? 'new');
    setError('');
    setStatusMsg(
      `${initialCandidates.length} morceau(x) Songsterr détecté(s)${
        initialFileName ? ` dans « ${initialFileName} »` : ''
      }. Cochez ceux que vous voulez ajouter à votre bibliothèque.`
    );
    const nextChecked = new Set<string>();
    for (const cand of initialCandidates) {
      const dup = findDuplicateSong(existingSongs, {
        title: cand.title,
        artist: cand.artist,
        songsterrSongId: cand.songId,
        payload: cand.musicXml,
      });
      if (!dup) nextChecked.add(cand.id);
    }
    setCheckedIds(nextChecked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialCandidates, initialFileName]);

  const selected = candidates[selectedIdx] ?? null;

  const duplicateMap = useMemo(() => {
    const map = new Map<string, LibrarySong>();
    for (const cand of candidates) {
      const match = findDuplicateSong(existingSongs, {
        title: cand.id === selected?.id ? title.trim() || cand.title : cand.title,
        artist: cand.id === selected?.id ? artist.trim() || cand.artist : cand.artist,
        songsterrSongId: cand.songId,
        payload: cand.musicXml,
      });
      if (match) map.set(cand.id, match);
    }
    return map;
  }, [candidates, selected, title, artist, existingSongs]);

  const duplicateMatch = selected ? duplicateMap.get(selected.id) : undefined;
  const checkedNewCandidates = useMemo(
    () => candidates.filter((c) => checkedIds.has(c.id) && !duplicateMap.has(c.id)),
    [candidates, checkedIds, duplicateMap]
  );

  if (!open) return null;

  function applyCandidateForm(candidate: ParsedHarSongCandidate) {
    setTitle(candidate.title);
    setArtist(candidate.artist);
    setStyle(candidate.suggestedStyle || STYLE_PRESETS[0]);
    setFolderId(folders[0]?.id ?? 'new');
    setError('');
  }

  function loadCandidatesIntoState(parsed: ParsedHarSongCandidate[], infoText: string) {
    setCandidates(parsed);
    setSelectedIdx(0);
    const nextChecked = new Set<string>();
    for (const cand of parsed) {
      const dup = findDuplicateSong(existingSongs, {
        title: cand.title,
        artist: cand.artist,
        songsterrSongId: cand.songId,
        payload: cand.musicXml,
      });
      if (!dup) nextChecked.add(cand.id);
    }
    setCheckedIds(nextChecked);
    if (parsed[0]) {
      applyCandidateForm(parsed[0]);
      setStatusMsg(infoText);
    }
  }

  async function handleFilesSelect(fileList: FileList | null | undefined) {
    if (!fileList || fileList.length === 0) return;
    const allFiles = Array.from(fileList);
    const localScoreFiles = allFiles.filter((f) => LOCAL_SCORE_EXT_RE.test(f.name));
    const songsterrFiles = allFiles.filter((f) => !LOCAL_SCORE_EXT_RE.test(f.name));

    setError('');
    setStatusMsg('');

    // Import Guitar Pro / MusicXML / AlphaTex files directly via App.tsx handler
    if (localScoreFiles.length > 0 && onImportLocalFiles) {
      setBusy(true);
      try {
        await onImportLocalFiles(localScoreFiles);
        if (songsterrFiles.length === 0) {
          onClose();
          return;
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
      }
    }

    if (songsterrFiles.length === 0) return;

    const payloads = await Promise.all(
      songsterrFiles.map(async (file) => ({ name: file.name, text: await file.text() }))
    );
    const { candidates: parsed, errors } = parseMultipleSongsterrFiles(payloads);

    if (parsed.length > 0) {
      loadCandidatesIntoState(
        parsed,
        `${parsed.length} morceau(x) Songsterr détecté(s) sur ${songsterrFiles.length} fichier(s). Vérifiez et ajoutez à votre bibliothèque.`
      );
    } else {
      setCandidates([]);
      setCheckedIds(new Set());
    }
    if (errors.length > 0) {
      setError(errors.join(' · '));
    }
  }

  function downloadFile(content: string, fileName: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  function toggleCandidateCheck(id: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSaveAndPlay(playNow: boolean) {
    if (!selected) return;
    if (duplicateMatch) {
      if (playNow) {
        onPlayExistingSong(duplicateMatch);
        onClose();
      } else {
        setError(
          `Impossible d'importer deux fois le même morceau : « ${duplicateMatch.title} » est déjà présent.`
        );
      }
      return;
    }

    setBusy(true);
    setError('');
    try {
      const cleanTitle = title.trim() || selected.title;
      const cleanArtist = artist.trim() || selected.artist;
      const songJsonText = JSON.stringify(selected.songJson, null, 2);
      const slug = `${cleanTitle}-${cleanArtist}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');

      const saved = await onSaveToLibrary(
        {
          title: cleanTitle,
          artist: cleanArtist,
          style,
          folderId: folderId === 'new' ? '' : folderId,
          difficulty,
          mastery: 'nouveau',
          favorite: false,
          tempoBpm: selected.tempoBpm,
          tuningLabel: formatTuningLabel(selected.bassTuning),
          measureCount: selected.measureCount,
          trackCount: selected.trackCount,
          hasBassTrack: selected.hasBassTrack,
          source: 'har',
          fileFormat: 'musicxml',
          fileName: `${slug}.musicxml`,
          songsterrSongId: selected.songId,
          tags: selected.tags,
          hasLyrics: selected.hasLyrics,
          youtubeVideos: selected.youtubeVideos,
          selectedYoutubeVideoId: selected.youtubeVideos[0]?.videoId,
          youtubeSyncPoints: selected.videoSyncPoints,
          payload: selected.musicXml,
          songsterrJsonPayload: songJsonText,
        },
        folderId === 'new' ? newFolderName.trim() : undefined
      );

      setCheckedIds((prev) => {
        const next = new Set(prev);
        next.delete(selected.id);
        return next;
      });

      if (playNow) {
        await onPlayConverted({
          title: cleanTitle,
          artist: cleanArtist,
          musicXml: selected.musicXml,
          songJsonText,
          fileName: `${slug}.musicxml`,
          librarySongId: saved.id,
          songsterrSongId: selected.songId,
        });
        onClose();
      } else {
        setStatusMsg(`« ${cleanTitle} » sauvegardé dans votre bibliothèque Bass_Cours.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handlePlayCandidateNow(cand: ParsedHarSongCandidate) {
    setBusy(true);
    setError('');
    try {
      const existing = duplicateMap.get(cand.id);
      if (existing) {
        onPlayExistingSong(existing);
        onClose();
        return;
      }
      const slug = `${cand.title}-${cand.artist}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await onPlayConverted({
        title: cand.title,
        artist: cand.artist,
        musicXml: cand.musicXml,
        songJsonText: JSON.stringify(cand.songJson, null, 2),
        fileName: `${slug}.musicxml`,
        songsterrSongId: cand.songId,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleBatchSaveSelected(playFirstAfter: boolean) {
    const targets = checkedNewCandidates.length > 0 ? checkedNewCandidates : candidates;
    if (targets.length === 0) return;
    setBusy(true);
    setError('');
    let savedCount = 0;
    let skippedCount = 0;
    let pendingFolder = folderId === 'new' ? newFolderName.trim() : undefined;
    let resolvedFolderId = folderId === 'new' ? '' : folderId;
    const knownSongs = [...existingSongs];
    let firstSaved: { cand: ParsedHarSongCandidate; saved: LibrarySong } | null = null;

    try {
      for (const cand of targets) {
        const finalTitle = cand.id === selected?.id ? title.trim() || cand.title : cand.title;
        const finalArtist = cand.id === selected?.id ? artist.trim() || cand.artist : cand.artist;
        const dup = findDuplicateSong(knownSongs, {
          title: finalTitle,
          artist: finalArtist,
          songsterrSongId: cand.songId,
          payload: cand.musicXml,
        });
        if (dup) {
          skippedCount++;
          continue;
        }
        const slug = `${finalTitle}-${finalArtist}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const saved = await onSaveToLibrary(
          {
            title: finalTitle,
            artist: finalArtist,
            style: cand.id === selected?.id ? style : cand.suggestedStyle || style,
            folderId: resolvedFolderId,
            difficulty,
            mastery: 'nouveau',
            favorite: false,
            tempoBpm: cand.tempoBpm,
            tuningLabel: formatTuningLabel(cand.bassTuning),
            measureCount: cand.measureCount,
            trackCount: cand.trackCount,
            hasBassTrack: cand.hasBassTrack,
            source: 'har',
            fileFormat: 'musicxml',
            fileName: `${slug}.musicxml`,
            songsterrSongId: cand.songId,
            tags: cand.tags,
            hasLyrics: cand.hasLyrics,
            youtubeVideos: cand.youtubeVideos,
            selectedYoutubeVideoId: cand.youtubeVideos[0]?.videoId,
            youtubeSyncPoints: cand.videoSyncPoints,
            payload: cand.musicXml,
            songsterrJsonPayload: JSON.stringify(cand.songJson, null, 2),
          },
          pendingFolder
        );
        if (pendingFolder) {
          resolvedFolderId = saved.folderId;
          pendingFolder = undefined;
        }
        knownSongs.push(saved);
        if (!firstSaved) firstSaved = { cand, saved };
        savedCount++;
      }

      setStatusMsg(
        `${savedCount} morceau(x) ajouté(s) à votre bibliothèque${
          skippedCount > 0 ? ` (${skippedCount} doublon(s) ignoré(s))` : ''
        }.`
      );
      setCheckedIds(new Set());

      if (playFirstAfter && firstSaved) {
        const { cand, saved } = firstSaved;
        await onPlayConverted({
          title: saved.title,
          artist: saved.artist,
          musicXml: cand.musicXml,
          songJsonText: JSON.stringify(cand.songJson, null, 2),
          fileName: saved.fileName,
          librarySongId: saved.id,
          songsterrSongId: cand.songId,
        });
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  const recorderScript = generateSongsterrHarRecorderScript();

  async function handleCopyScript() {
    try {
      await navigator.clipboard.writeText(recorderScript);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      setError('Copie automatique bloquée par le navigateur : téléchargez le script .user.js.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0b12]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Capture HAR Songsterr"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#2b253d] bg-[#161320] text-[#ede9f5] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2b253d] px-6 py-4">
          <div className="flex items-center gap-3">
            <Radio className="h-5 w-5 text-[#c9a7eb]" />
            <div>
              <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                Importer un morceau
              </h2>
              <p className="text-xs text-[#8f86a8]">
                Point d’entrée unique : capture Songsterr (.har / .json) ou partition locale (.gp, .musicxml, .atx).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#2b253d] p-2 text-[#a39bb8] hover:bg-[#1e1a2b] hover:text-white"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-[#2b253d] bg-[#0d0b12]/60 px-6 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'import'
                ? 'bg-[#663399] text-white'
                : 'text-[#a39bb8] hover:bg-[#1e1a2b] hover:text-white'
            }`}
          >
            1. Importer fichier(s)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('recorder')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'recorder'
                ? 'bg-[#663399] text-white'
                : 'text-[#a39bb8] hover:bg-[#1e1a2b] hover:text-white'
            }`}
          >
            2. Script Songsterr v3.3
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-900/70 bg-red-950/40 px-4 py-3 text-xs text-red-300">
              {error}
            </div>
          )}
          {statusMsg && (
            <div className="rounded-lg border border-[#663399]/60 bg-[#663399]/15 px-4 py-3 text-xs text-[#e3d1f7]">
              {statusMsg}
            </div>
          )}

          {activeTab === 'import' ? (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  void handleFilesSelect(e.dataTransfer.files);
                }}
                className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                  dragOver
                    ? 'border-[#8a4fd1] bg-[#663399]/15'
                    : 'border-[#2b253d] bg-[#0d0b12]/60 hover:border-[#4d426c]'
                }`}
              >
                <Upload className="mb-2 h-6 w-6 text-[#c9a7eb]" />
                <p className="text-sm font-semibold text-white">
                  Glissez vos fichiers <span className="font-mono text-[#c9a7eb]">.har</span>,{' '}
                  <span className="font-mono text-[#c9a7eb]">.json</span>,{' '}
                  <span className="font-mono text-[#c9a7eb]">.gp</span>,{' '}
                  <span className="font-mono text-[#c9a7eb]">.musicxml</span> ou{' '}
                  <span className="font-mono text-[#c9a7eb]">.atx</span> ici
                </p>
                <p className="mt-1 text-xs text-[#8f86a8]">
                  Les captures Songsterr v3.3 réunissent automatiquement toutes les pistes, paroles, vidéos YouTube et repères de synchro.
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#663399] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7b42b5] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Choisir un ou plusieurs fichiers
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    accept=".har,.txt,.json,.gp3,.gp4,.gp5,.gpx,.gp,.gp7,.gp8,.musicxml,.xml,.mxl,.capx,.atx"
                    onChange={(e) => {
                      void handleFilesSelect(e.target.files);
                      e.currentTarget.value = '';
                    }}
                  />
                </div>
              </div>

              {selected && (
                <div className="rounded-xl border border-[#2b253d] bg-[#0d0b12]/70 p-5 space-y-4">
                  {candidates.length > 1 && (
                    <div className="space-y-2.5 rounded-lg border border-[#663399]/50 bg-[#161320]/90 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#e3d1f7]">
                            {candidates.length} morceaux détectés dans cet import
                          </p>
                          <p className="text-[11px] text-[#8f86a8]">
                            {checkedNewCandidates.length} sélectionné(s) pour ajout dans votre bibliothèque
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busy || checkedNewCandidates.length === 0}
                            onClick={() => void handleBatchSaveSelected(false)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8a4fd1]/60 bg-[#663399]/25 px-3 py-1.5 text-xs font-semibold text-[#e3d1f7] hover:bg-[#663399] hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0"
                          >
                            <FolderPlus className="h-3.5 w-3.5" />
                            Ajouter la sélection ({checkedNewCandidates.length})
                          </button>
                          <button
                            type="button"
                            disabled={busy || checkedNewCandidates.length === 0}
                            onClick={() => void handleBatchSaveSelected(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#663399] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7b42b5] disabled:opacity-40 whitespace-nowrap shrink-0"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            Tout ajouter & Pratiquer
                          </button>
                        </div>
                      </div>

                      <div className="divide-y divide-[#2b253d] rounded-lg border border-[#2b253d] bg-[#0d0b12]/70">
                        {candidates.map((cand, idx) => {
                          const dup = duplicateMap.get(cand.id);
                          const isSelected = idx === selectedIdx;
                          const isChecked = checkedIds.has(cand.id) && !dup;
                          return (
                            <div
                              key={cand.id}
                              className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs transition-colors ${
                                isSelected ? 'bg-[#663399]/20' : 'hover:bg-[#1e1a2b]/60'
                              }`}
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  disabled={Boolean(dup)}
                                  onChange={() => toggleCandidateCheck(cand.id)}
                                  aria-label={`Sélectionner ${cand.title}`}
                                  className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-[#663399] disabled:opacity-40"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedIdx(idx);
                                    applyCandidateForm(cand);
                                  }}
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-semibold text-white">{cand.title}</span>
                                    <span className="text-[#a39bb8]">{cand.artist}</span>
                                    {dup && (
                                      <span className="text-[11px] font-medium text-amber-300">
                                        · Déjà présent
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#8f86a8]">
                                    <span className="font-mono">{cand.tempoBpm} BPM</span>
                                    <span>· {cand.measureCount} mes.</span>
                                    <span>· {cand.trackCount} pistes</span>
                                    {cand.hasLyrics && (
                                      <span className="inline-flex items-center gap-1 text-[#c9a7eb]">
                                        <Music className="h-3 w-3" />
                                        Paroles
                                      </span>
                                    )}
                                    {cand.youtubeVideos.length > 0 && (
                                      <span className="inline-flex items-center gap-1 text-red-300">
                                        <Youtube className="h-3 w-3" />
                                        {cand.youtubeVideos.length} vidéo(s)
                                      </span>
                                    )}
                                  </div>
                                </button>
                              </div>

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handlePlayCandidateNow(cand)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#2b253d] bg-[#161320] px-2.5 py-1 text-[11px] font-medium text-[#ede9f5] hover:bg-[#663399] hover:text-white whitespace-nowrap shrink-0"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                Lire
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {duplicateMatch && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/50 bg-amber-950/30 px-4 py-3 text-xs text-amber-200">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
                        <span>
                          <strong>Déjà importé :</strong> « {duplicateMatch.title} — {duplicateMatch.artist} » existe déjà dans votre bibliothèque.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onPlayExistingSong(duplicateMatch);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#663399] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7b42b5] whitespace-nowrap shrink-0"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Ouvrir ce morceau
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2b253d] pb-3">
                    <div>
                      <h3 className="font-['Outfit'] text-base font-semibold text-white">
                        {selected.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#8f86a8]">
                        {selected.artist} · {selected.tempoBpm} BPM · {selected.measureCount} mesures ·{' '}
                        {selected.trackCount} pistes ·{' '}
                        {selected.hasBassTrack
                          ? `Basse (${formatTuningLabel(selected.bassTuning)})`
                          : 'Sans piste basse dédiée'}
                        {selected.hasLyrics ? ' · Paroles incluses' : ''}
                        {selected.youtubeVideos.length > 0
                          ? ` · ${selected.youtubeVideos.length} vidéo(s) YouTube`
                          : ''}
                      </p>
                      {selected.tags.length > 0 && (
                        <p className="mt-1 text-[11px] text-[#c9a7eb]">
                          Tags : {selected.tags.slice(0, 6).join(', ')}
                        </p>
                      )}
                    </div>

                    {(() => {
                      const primaryVideo =
                        selected.youtubeVideos.find((v) => v.feature === 'official') ??
                        selected.youtubeVideos[0];
                      const syncPts = primaryVideo
                        ? selected.videoSyncPoints?.[primaryVideo.videoId] ?? primaryVideo.syncPoints
                        : undefined;
                      const estDurationSec = Math.round(
                        (selected.measureCount * 4 * 60) / Math.max(40, selected.tempoBpm || 120)
                      );
                      const audit = auditVideoSyncPoints(
                        syncPts,
                        estDurationSec,
                        primaryVideo?.feature
                      );
                      const toneCls =
                        audit.confidence === 'high'
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : audit.confidence === 'medium'
                          ? 'border-sky-500/40 bg-sky-500/10 text-sky-200'
                          : 'border-amber-500/40 bg-amber-500/10 text-amber-200';
                      return (
                        <div className="w-full rounded-lg border border-[#2b253d] bg-[#161320] p-3 text-[11px] space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                              {audit.confidence === 'high' ? (
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                              ) : (
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                              )}
                              Contrôle import : piste basse, vidéo & synchronisation
                            </span>
                            <span className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${toneCls}`}>
                              Synchro : {audit.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#b8b0cc]">
                            <span>
                              Basse :{' '}
                              <strong className={selected.hasBassTrack ? 'text-emerald-300' : 'text-amber-300'}>
                                {selected.hasBassTrack ? 'Détectée' : 'Absente'}
                              </strong>
                            </span>
                            <span>· Repères : <strong className="font-mono text-white">{audit.anchorCount}</strong></span>
                            {audit.anchorCount > 0 && (
                              <>
                                <span>· Décalage initial : <strong className="font-mono text-white">{audit.initialOffsetSec.toFixed(2)}s</strong></span>
                                <span>· Dérive début→fin : <strong className="font-mono text-white">{audit.driftSec >= 0 ? '+' : ''}{audit.driftSec.toFixed(2)}s</strong></span>
                                <span className="inline-flex items-center gap-1">
                                  Zones :
                                  <span className={audit.coveredZones.start ? 'text-emerald-300' : 'text-[#6c6482]'}>Déb</span>
                                  <span className={audit.coveredZones.earlyMotif ? 'text-emerald-300' : 'text-[#6c6482]'}>Motif</span>
                                  <span className={audit.coveredZones.middle ? 'text-emerald-300' : 'text-[#6c6482]'}>Mil</span>
                                  <span className={audit.coveredZones.end ? 'text-emerald-300' : 'text-[#6c6482]'}>Fin</span>
                                </span>
                              </>
                            )}
                          </div>
                          {audit.warnings.length > 0 && (
                            <p className="text-[10px] text-amber-200/90">
                              {audit.warnings.join(' ')}
                            </p>
                          )}
                          <p className="text-[10px] text-[#8f86a8]">
                            Stems audio : cet import exploite les pistes séparées de la tablature multi-instruments. Aucune séparation audio artificielle n’est générée côté navigateur.
                          </p>
                        </div>
                      );
                    })()}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          downloadFile(
                            JSON.stringify(selected.songJson, null, 2),
                            `${selected.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.basscours.json`,
                            'application/json'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-1.5 text-xs text-[#ede9f5] hover:bg-[#1e1a2b] whitespace-nowrap shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                        .basscours.json
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadFile(
                            selected.musicXml,
                            `${selected.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.musicxml`,
                            'application/xml'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-1.5 text-xs text-[#ede9f5] hover:bg-[#1e1a2b] whitespace-nowrap shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                        .musicxml
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {selected.songJson.tracks.map((tr, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-2 text-xs"
                      >
                        <span className="truncate font-medium text-[#ede9f5]">
                          {String(i + 1).padStart(2, '0')} · {tr.name || `Piste ${i + 1}`}
                        </span>
                        <span className="ml-2 shrink-0 font-mono text-[11px] text-[#8f86a8]">
                          {tr.instrument || 'Instrument'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-3 border-t border-[#2b253d] pt-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-[#8f86a8]">Titre</label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-2 text-xs text-white focus:border-[#8a4fd1] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[#8f86a8]">Artiste</label>
                      <input
                        type="text"
                        value={artist}
                        onChange={(e) => setArtist(e.target.value)}
                        className="w-full rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-2 text-xs text-white focus:border-[#8a4fd1] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[#8f86a8]">Style musical</label>
                      <select
                        value={style}
                        onChange={(e) => setStyle(e.target.value)}
                        className="w-full rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-2 text-xs text-white focus:border-[#8a4fd1] focus:outline-none"
                      >
                        {STYLE_PRESETS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[#8f86a8]">Difficulté basse</label>
                      <select
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value as SongDifficulty)}
                        className="w-full rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-2 text-xs text-white focus:border-[#8a4fd1] focus:outline-none"
                      >
                        <option value="Débutant">Débutant (Pollito)</option>
                        <option value="Intermédiaire">Intermédiaire</option>
                        <option value="Confirmé">Confirmé</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[#8f86a8]">Dossier de sauvegarde</label>
                      <select
                        value={folderId}
                        onChange={(e) => setFolderId(e.target.value)}
                        className="w-full rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-2 text-xs text-white focus:border-[#8a4fd1] focus:outline-none"
                      >
                        {folders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                        <option value="new">+ Créer un nouveau dossier…</option>
                      </select>
                    </div>
                    {folderId === 'new' && (
                      <div>
                        <label className="mb-1 block text-[11px] text-[#8f86a8]">Nom du nouveau dossier</label>
                        <input
                          type="text"
                          value={newFolderName}
                          onChange={(e) => setNewFolderName(e.target.value)}
                          placeholder="Ex: Setlist Rock"
                          className="w-full rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-2 text-xs text-white focus:border-[#8a4fd1] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {!duplicateMatch && (
                    <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSaveAndPlay(false)}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#2b253d] bg-[#1e1a2b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2b253d] disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <FolderPlus className="h-3.5 w-3.5 text-[#c9a7eb]" />
                        Sauvegarder ce morceau
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSaveAndPlay(true)}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#663399] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7b42b5] disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Sauvegarder & Pratiquer
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#2b253d] bg-[#0d0b12]/70 p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-['Outfit'] text-sm font-semibold text-white">
                      Script de capture Songsterr v3.3 (nouvelle recherche uniquement)
                    </h3>
                    <p className="mt-1 text-xs text-[#8f86a8]">
                      Démarre vide en Console (ignore la chanson déjà ouverte) et ne capture que la nouvelle recherche / navigation, avec toutes les pistes, paroles et repères de synchro YouTube. Aucun téléchargement automatique.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyScript()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#663399] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#7b42b5] whitespace-nowrap shrink-0"
                    >
                      {copiedScript ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedScript ? 'Script copié !' : 'Copier le script v3.3'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadFile(recorderScript, 'basscours-songsterr-v3.3.user.js', 'text/javascript')
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#2b253d] bg-[#1e1a2b] px-3.5 py-2 text-xs font-medium text-[#ede9f5] hover:bg-[#2b253d] whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Télécharger .user.js
                    </button>
                  </div>
                </div>

                <ol className="space-y-1.5 text-xs text-[#c6bed8] list-decimal pl-4">
                  <li>
                    Collez le script dans DevTools (<span className="font-mono">F12</span> → Console) sur <span className="font-mono text-[#c9a7eb]">songsterr.com</span> : il reste volontairement en attente (<span className="font-mono">En attente d’une nouvelle chanson</span>).
                  </li>
                  <li>
                    Lancez votre nouvelle recherche et ouvrez le morceau voulu : le bandeau affiche son nom, ses pistes, <span className="font-mono">Paroles ✓</span> et <span className="font-mono">Synchro YT ✓</span> (bouton <span className="font-semibold text-white">Vider</span> pour réarmer entre deux titres).
                  </li>
                  <li>
                    Quand vous êtes prêt, cliquez sur <span className="font-semibold text-white">Télécharger (1 fichier)</span> (ou tapez <span className="font-mono text-[#c9a7eb]">bassCoursExport()</span>) et glissez le fichier dans l’onglet 1.
                  </li>
                </ol>

                <pre className="max-h-56 overflow-auto rounded-lg border border-[#2b253d] bg-[#161320] p-3 font-mono text-[11px] leading-relaxed text-[#b8b0cc]">
                  {recorderScript}
                </pre>
              </div>

              <div className="rounded-xl border border-[#2b253d] bg-[#0d0b12]/70 p-5 space-y-2">
                <div className="flex items-center gap-2">
                  <FileAudio2 className="h-4 w-4 text-[#c9a7eb]" />
                  <h3 className="font-['Outfit'] text-sm font-semibold text-white">
                    Export HAR natif Chrome / Brave / Firefox
                  </h3>
                </div>
                <ol className="space-y-1.5 text-xs text-[#c6bed8] list-decimal pl-4">
                  <li>
                    Sur Songsterr, ouvrez <span className="font-mono">F12</span> → onglet <span className="font-semibold text-white">Réseau (Network)</span>.
                  </li>
                  <li>Rechargez la page du morceau puis clic droit → <span className="font-semibold text-white">Save all as HAR with content</span>.</li>
                  <li>Glissez le fichier <span className="font-mono text-[#c9a7eb]">.har</span> dans l’onglet 1.</li>
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
