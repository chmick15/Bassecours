import {
  CourseProgressState,
  loadCourseProgress,
  parseCourseProgressJson,
  saveCourseProgress,
} from '../features/pedagogy/courseProgressStore';
import {
  findDuplicateSong,
  initializeAndLoadLibrary,
  LibraryFolder,
  LibrarySong,
  parseLibraryBackupJson,
  saveLibraryBatch,
} from './libraryStore';

export interface UnifiedBackupPayload {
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
  'basscours_chanson_mois_v1', 'basscours_chanson_a_moi_v1', 'basscours_repertoire_v1', 'basscours_ma_ligne_v1', 'basscours_objectifs_v1', 'basscours_chanson_semaine_v1', 'basscours_mastered_scales_v1', 'basscours_ear_sight_stats_v1',
  'basscours.customRhythms.v1', 'basscours.lyricOffsetTicks.v1',
];

const LAST_KEY = 'basscours_derniere_copie_v1';

/** Date de la dernière copie faite depuis ce navigateur. */
export function lastBackupAt(): number | null {
  try {
    const at = Date.parse(window.localStorage.getItem(LAST_KEY) ?? '');
    return Number.isFinite(at) ? at : null;
  } catch {
    return null;
  }
}

export function markBackupDone(): void {
  try {
    window.localStorage.setItem(LAST_KEY, new Date().toISOString());
  } catch {
    // Stockage bloqué : la date ne s'affichera pas, la copie est faite.
  }
}

interface UnifiedBackupStats {
  foldersCount: number;
  songsCount: number;
  syncPointsSongsCount: number;
  sessionsWithProgressCount: number;
}

export function getUnifiedBackupStats(payload: UnifiedBackupPayload): UnifiedBackupStats {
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
        error: 'Ce fichier n’est pas une copie de Bass Cours.',
      };
    }

    const lib = parsed.library as Record<string, unknown> | undefined;
    if (!lib || !Array.isArray(lib.folders) || !Array.isArray(lib.songs)) {
      return {
        payload: null,
        error: 'Cette copie est abîmée : les chansons y manquent.',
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
    return { payload: null, error: 'Ce fichier n’est pas une copie de Bass Cours.' };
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

/** Les anciennes copies ne contenaient que les chansons : elles s'ajoutent, sans doublon, et la progression ne change pas. */
export async function mergeLibraryBackup(rawText: string): Promise<number> {
  const backup = parseLibraryBackupJson(rawText);
  const { folders, songs } = await initializeAndLoadLibrary(import.meta.env.BASE_URL);
  const added: LibrarySong[] = [];
  for (const s of backup.songs) {
    const here = [...songs, ...added];
    if (!here.some((x) => x.id === s.id) && !findDuplicateSong(here, s)) added.push(s);
  }
  await saveLibraryBatch(backup.folders.filter((f) => !folders.some((x) => x.id === f.id)), added);
  return added.length;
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
