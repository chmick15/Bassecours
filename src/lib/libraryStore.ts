export type SongDifficulty = 'Débutant' | 'Intermédiaire' | 'Confirmé';
export type SongMastery = 'nouveau' | 'en_cours' | 'maitrise';
export type SongSourceType = 'har' | 'local';
export type SongContentFormat = 'musicxml' | 'alphatex' | 'binary-base64';

export interface LibraryFolder {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
}

export interface LibrarySong {
  id: string;
  title: string;
  artist: string;
  style: string;
  folderId: string;
  difficulty: SongDifficulty;
  mastery: SongMastery;
  favorite: boolean;
  tempoBpm: number;
  tuningLabel: string;
  measureCount: number;
  trackCount: number;
  hasBassTrack: boolean;
  source: SongSourceType;
  fileFormat: SongContentFormat;
  fileName: string;
  songsterrSongId?: number;
  tags?: string[];
  hasLyrics?: boolean;
  youtubeVideos?: import('./songsterrJson').SongYoutubeVideo[];
  selectedYoutubeVideoId?: string;
  youtubeOffsetSec?: number;
  youtubeOffsetByVideoId?: Record<string, number>;
  youtubeSyncPoints?: Record<string, import('./songsterrJson').SongVideoSyncPoint[]>;
  contentHash?: string;
  /** Raw text (MusicXML, JSON, AlphaTex) or base64 for binary GP files */
  payload: string;
  /** Optional Songsterr export JSON kept alongside MusicXML for re-export */
  songsterrJsonPayload?: string;
  createdAt: number;
  lastPlayedAt?: number;
  /** Timestamp set when moved to Trash; undefined/null means active */
  deletedAt?: number;
  /** Optional multi-version grouping key (same song, different arrangements/transcriptions) */
  songGroupId?: string;
  /** Optional label distinguishing versions (ex. "Originale", "Simplifiée", "Drop D") */
  versionLabel?: string;
  /** Completeness status of the transcription */
  completeness?: import('./songTaxonomy').SongCompleteness;
  /** Primary right-hand bass technique for this version */
  bassTechnique?: import('./songTaxonomy').BassTechnique;
  /** Multi-axis difficulty profile (1..5 per dimension) */
  difficultyDimensions?: import('./songTaxonomy').SongDifficultyDimensions;
}

interface LibraryBackupPayload {
  format: 'basscours.library-backup';
  version: 2;
  exportedAt: string;
  folders: LibraryFolder[];
  songs: LibrarySong[];
}

const DB_NAME = 'basscours_pollitos_db';
const DB_VERSION = 2;
const STORE_SONGS = 'songs';
const STORE_FOLDERS = 'folders';
const DEFAULT_FOLDERS: LibraryFolder[] = [
  { id: 'folder-favorites-pollitos', name: 'Morceaux Pollitos', description: 'Mes titres essentiels à la basse', createdAt: 1 },
  { id: 'folder-rock', name: 'Rock & Grunge', description: 'Lignes de basse rock et alternatif', createdAt: 2 },
  { id: 'folder-groove', name: 'Groove & Exercices', description: 'Gammes, walking et exercices rythmiques', createdAt: 3 },
];

function normalizeSongKeyPart(value?: string): string {
  return (value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function computeContentHash(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

export function findDuplicateSong(
  songs: LibrarySong[],
  candidate: {
    title?: string;
    artist?: string;
    songsterrSongId?: number;
    payload?: string;
  }
): LibrarySong | undefined {
  const normTitle = normalizeSongKeyPart(candidate.title);
  const normArtist = normalizeSongKeyPart(candidate.artist);
  const candHash = candidate.payload ? computeContentHash(candidate.payload) : undefined;

  return songs.find((existing) => {
    if (existing.deletedAt) return false;

    if (
      candidate.songsterrSongId !== undefined &&
      existing.songsterrSongId !== undefined &&
      candidate.songsterrSongId === existing.songsterrSongId
    ) {
      return true;
    }

    const exHash = existing.contentHash ?? computeContentHash(existing.payload);
    if (candHash && exHash === candHash) {
      return true;
    }

    if (!normTitle) return false;
    const exTitle = normalizeSongKeyPart(existing.title);
    const exArtist = normalizeSongKeyPart(existing.artist);
    if (exTitle !== normTitle) return false;

    // Exact same title + same non-generic artist = duplicate
    const generic = new Set(['', 'artiste inconnu', 'artiste songsterr', 'unknown']);
    if (!generic.has(normArtist) && exArtist === normArtist) return true;

    // Avoid false positives when content hashes differ and one side has an unknown artist
    return false;
  });
}

let cachedDbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (cachedDbPromise) return cachedDbPromise;

  cachedDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      cachedDbPromise = null;
      reject(new Error('IndexedDB indisponible dans ce navigateur.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SONGS)) {
        db.createObjectStore(STORE_SONGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_FOLDERS)) {
        db.createObjectStore(STORE_FOLDERS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        cachedDbPromise = null;
      };
      db.onclose = () => {
        cachedDbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      cachedDbPromise = null;
      reject(req.error ?? new Error("Erreur d'ouverture IndexedDB."));
    };
  });

  return cachedDbPromise;
}

function txGetAll<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

function txPut<T>(db: IDBDatabase, storeName: string, item: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    // Stockage plein : le navigateur annule sans passer par l'erreur.
    tx.onabort = () => reject(tx.error);
  });
}

function txPutBatch<T>(db: IDBDatabase, storeName: string, items: T[]): Promise<void> {
  if (items.length === 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    // Stockage plein : le navigateur annule sans passer par l'erreur.
    tx.onabort = () => reject(tx.error);
  });
}

function txDelete(db: IDBDatabase, storeName: string, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    // Stockage plein : le navigateur annule sans passer par l'erreur.
    tx.onabort = () => reject(tx.error);
  });
}

function txDeleteBatch(db: IDBDatabase, storeName: string, keys: string[]): Promise<void> {
  if (keys.length === 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const k of keys) {
      store.delete(k);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    // Stockage plein : le navigateur annule sans passer par l'erreur.
    tx.onabort = () => reject(tx.error);
  });
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function base64ToUint8(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function initializeAndLoadLibrary(_baseUrl: string): Promise<{
  folders: LibraryFolder[];
  songs: LibrarySong[];
}> {
  const db = await openDb();
  let [folders, songs] = await Promise.all([
    txGetAll<LibraryFolder>(db, STORE_FOLDERS),
    txGetAll<LibrarySong>(db, STORE_SONGS),
  ]);

  if (folders.length === 0) {
    for (const f of DEFAULT_FOLDERS) {
      await txPut(db, STORE_FOLDERS, f);
    }
    folders = [...DEFAULT_FOLDERS];
  }

  folders.sort((a, b) => a.createdAt - b.createdAt);
  songs.sort((a, b) => b.createdAt - a.createdAt);
  return { folders, songs };
}

export async function saveLibraryFolder(folder: LibraryFolder): Promise<void> {
  const db = await openDb();
  await txPut(db, STORE_FOLDERS, folder);
}

export async function deleteLibraryFolder(folderId: string): Promise<void> {
  const db = await openDb();
  await txDelete(db, STORE_FOLDERS, folderId);
}

export async function saveLibrarySong(song: LibrarySong): Promise<void> {
  const db = await openDb();
  const withHash: LibrarySong = {
    ...song,
    contentHash: song.contentHash ?? computeContentHash(song.payload),
  };
  await txPut(db, STORE_SONGS, withHash);
}

export async function deleteLibrarySongsBatch(songIds: string[]): Promise<void> {
  const db = await openDb();
  await txDeleteBatch(db, STORE_SONGS, songIds);
}

export async function saveLibraryBatch(
  folders: LibraryFolder[],
  songs: LibrarySong[]
): Promise<void> {
  const db = await openDb();
  await txPutBatch(db, STORE_FOLDERS, folders);
  const hashed = songs.map((s) => ({
    ...s,
    contentHash: s.contentHash ?? computeContentHash(s.payload),
  }));
  await txPutBatch(db, STORE_SONGS, hashed);
}

export function parseLibraryBackupJson(rawText: string): LibraryBackupPayload {
  const parsed = JSON.parse(rawText) as Partial<LibraryBackupPayload>;
  if (
    parsed?.format !== 'basscours.library-backup' ||
    !Array.isArray(parsed.folders) ||
    !Array.isArray(parsed.songs)
  ) {
    throw new Error('Fichier de sauvegarde invalide (format basscours.library-backup attendu).');
  }

  const validFolders = parsed.folders.filter(
    (f): f is LibraryFolder =>
      Boolean(f) && typeof f.id === 'string' && typeof f.name === 'string'
  );
  const validSongs = parsed.songs.filter(
    (s): s is LibrarySong =>
      Boolean(s) &&
      typeof s.id === 'string' &&
      typeof s.title === 'string' &&
      typeof s.payload === 'string'
  );

  return {
    format: 'basscours.library-backup',
    version: 2,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    folders: validFolders,
    songs: validSongs,
  };
}

/** La tablature telle qu'elle a été importée, pour la garder ou l'ouvrir ailleurs. */
export function downloadSong(song: LibrarySong): void {
  const slug = `${song.title}-${song.artist}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'chanson';
  const blob = song.songsterrJsonPayload
    ? new Blob([song.songsterrJsonPayload], { type: 'application/json' })
    : song.fileFormat === 'binary-base64' ? new Blob([base64ToUint8(song.payload) as BlobPart]) : new Blob([song.payload], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = song.songsterrJsonPayload ? `${slug}.basscours.json` : song.fileName;
  a.click();
  URL.revokeObjectURL(url);
}
