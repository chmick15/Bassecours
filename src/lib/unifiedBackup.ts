import {
  CourseProgressState,
  loadCourseProgress,
  parseCourseProgressJson,
  saveCourseProgress,
} from '../features/pedagogy/courseProgressStore';
import {
  initializeAndLoadLibrary,
  LibraryFolder,
  LibrarySong,
  saveLibraryBatch,
} from './libraryStore';

interface UnifiedBackupPayload {
  format: 'basscours.full-backup';
  version: 1;
  exportedAt: string;
  library: {
    folders: LibraryFolder[];
    songs: LibrarySong[];
  };
  progress: CourseProgressState;
  /** Petits réglages du navigateur : étapes en cours, chanson du mois… Absent des anciennes copies. */
  local?: Record<string, string>;
}

const LOCAL_KEYS = [
  'basscours_etape_seance_v1', 'basscours_entrainement_v1', 'basscours_premiers_pas_v1', 'basscours_premiers_pas_page_v1',
  'basscours_chanson_mois_v1', 'basscours_chanson_semaine_v1',
];

interface UnifiedBackupStats {
  foldersCount: number;
  songsCount: number;
  syncPointsSongsCount: number;
  sessionsWithProgressCount: number;
}

function getUnifiedBackupStats(payload: UnifiedBackupPayload): UnifiedBackupStats {
  const syncPointsSongsCount = payload.library.songs.filter(
    (s) => s.youtubeSyncPoints && Object.keys(s.youtubeSyncPoints).length > 0
  ).length;
  return {
    foldersCount: payload.library.folders.length,
    songsCount: payload.library.songs.length,
    syncPointsSongsCount,
    sessionsWithProgressCount: Object.keys(payload.progress.sessions ?? {}).filter((id) => id !== 'LIBRE').length,
  };
}

export async function exportUnifiedBackupJson(): Promise<{
  json: string;
  stats: UnifiedBackupStats;
}> {
  const { folders, songs } = await initializeAndLoadLibrary(import.meta.env.BASE_URL);
  const progress = loadCourseProgress();

  const payload: UnifiedBackupPayload = {
    format: 'basscours.full-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    library: { folders, songs },
    progress,
    local: Object.fromEntries(LOCAL_KEYS.flatMap((k) => {
      const value = window.localStorage.getItem(k);
      return value === null ? [] : [[k, value]];
    })),
  };

  return {
    json: JSON.stringify(payload, null, 2),
    stats: getUnifiedBackupStats(payload),
  };
}

export function parseUnifiedBackupJson(rawText: string): {
  payload: UnifiedBackupPayload | null;
  error: string | null;
} {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || parsed.format !== 'basscours.full-backup') {
      return {
        payload: null,
        error: 'Format non reconnu (attendu : sauvegarde globale basscours.full-backup).',
      };
    }

    const lib = parsed.library as Record<string, unknown> | undefined;
    if (!lib || !Array.isArray(lib.folders) || !Array.isArray(lib.songs)) {
      return {
        payload: null,
        error: 'Section bibliothèque absente ou invalide dans la sauvegarde.',
      };
    }

    const validFolders = lib.folders.filter(
      (f): f is LibraryFolder =>
        Boolean(f) && typeof f.id === 'string' && typeof f.name === 'string'
    );
    const validSongs = lib.songs.filter(
      (s): s is LibrarySong =>
        Boolean(s) &&
        typeof s.id === 'string' &&
        typeof s.title === 'string' &&
        typeof s.payload === 'string'
    );

    const parsedProgress = parseCourseProgressJson(JSON.stringify(parsed.progress ?? {}));
    if (!parsedProgress.state) {
      return {
        payload: null,
        error: parsedProgress.error ?? 'Progression pédagogique invalide.',
      };
    }

    return {
      payload: {
        format: 'basscours.full-backup',
        version: 1,
        exportedAt:
          typeof parsed.exportedAt === 'string'
            ? parsed.exportedAt
            : new Date().toISOString(),
        library: { folders: validFolders, songs: validSongs },
        progress: parsedProgress.state,
        local: parsed.local && typeof parsed.local === 'object'
          ? Object.fromEntries(Object.entries(parsed.local as Record<string, unknown>).filter((e): e is [string, string] => LOCAL_KEYS.includes(e[0]) && typeof e[1] === 'string'))
          : undefined,
          },
      error: null,
    };
  } catch {
    return { payload: null, error: 'Impossible de lire ce fichier JSON.' };
  }
}

export async function restoreUnifiedBackup(
  payload: UnifiedBackupPayload
): Promise<UnifiedBackupStats> {
  await saveLibraryBatch(payload.library.folders, payload.library.songs);
  saveCourseProgress(payload.progress);
  for (const [key, value] of Object.entries(payload.local ?? {})) window.localStorage.setItem(key, value);
  return getUnifiedBackupStats(payload);
}

export function triggerJsonDownload(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
