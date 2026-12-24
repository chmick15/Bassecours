export type NotionStatus = 'non_vu' | 'en_cours' | 'valide';
export type SongMasteryStatus = 'inabordable' | 'partiel' | 'jouable' | 'maitrise';
export type AutonomyCode = 'A' | 'B' | 'C' | 'D';

export interface NotionProgressEntry {
  status: NotionStatus;
  date: string | null;
  bestBpm: number | null;
}

export interface SongProgressEntry {
  status: SongMasteryStatus;
  userConfirmedOk: boolean;
  updatedAt: string;
}

export interface AutonomyProgressEntry {
  validated: boolean;
  note: string;
  updatedAt: string | null;
}

export interface StructuredProgressState {
  version: 1;
  notions: Record<string, NotionProgressEntry>;
  songs: Record<string, SongProgressEntry>;
  autonomy: Record<AutonomyCode, AutonomyProgressEntry>;
}

const STORAGE_KEY = 'basscours_structured_6m_progress_v1';

export function createEmptyAutonomyMap(): Record<AutonomyCode, AutonomyProgressEntry> {
  return {
    A: { validated: false, note: '', updatedAt: null },
    B: { validated: false, note: '', updatedAt: null },
    C: { validated: false, note: '', updatedAt: null },
    D: { validated: false, note: '', updatedAt: null },
  };
}

export function createEmptyStructuredProgress(): StructuredProgressState {
  return {
    version: 1,
    notions: {},
    songs: {},
    autonomy: createEmptyAutonomyMap(),
  };
}

export function loadStructuredProgress(): StructuredProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyStructuredProgress();
    const parsed = JSON.parse(raw) as Partial<StructuredProgressState>;
    if (!parsed || typeof parsed !== 'object') {
      return createEmptyStructuredProgress();
    }
    const baseAutonomy = createEmptyAutonomyMap();
    const rawAutonomy = parsed.autonomy;
    if (rawAutonomy && typeof rawAutonomy === 'object') {
      for (const code of ['A', 'B', 'C', 'D'] as AutonomyCode[]) {
        const entry = rawAutonomy[code];
        if (entry && typeof entry === 'object') {
          baseAutonomy[code] = {
            validated: Boolean(entry.validated),
            note: typeof entry.note === 'string' ? entry.note : '',
            updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : null,
          };
        }
      }
    }
    return {
      version: 1,
      notions:
        parsed.notions && typeof parsed.notions === 'object' ? parsed.notions : {},
      songs: parsed.songs && typeof parsed.songs === 'object' ? parsed.songs : {},
      autonomy: baseAutonomy,
    };
  } catch {
    return createEmptyStructuredProgress();
  }
}

export function saveStructuredProgress(state: StructuredProgressState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or private-mode errors
  }
}

export function getNotionEntry(
  state: StructuredProgressState,
  notionId: string
): NotionProgressEntry {
  return state.notions[notionId] ?? { status: 'non_vu', date: null, bestBpm: null };
}

export function setNotionStatus(
  state: StructuredProgressState,
  notionId: string,
  status: NotionStatus
): StructuredProgressState {
  const prev = getNotionEntry(state, notionId);
  return {
    ...state,
    notions: {
      ...state.notions,
      [notionId]: {
        ...prev,
        status,
        date: status === 'non_vu' ? prev.date : new Date().toISOString().slice(0, 10),
      },
    },
  };
}

export function setNotionBestBpm(
  state: StructuredProgressState,
  notionId: string,
  bestBpm: number | null
): StructuredProgressState {
  const prev = getNotionEntry(state, notionId);
  const clamped =
    bestBpm === null || !Number.isFinite(bestBpm)
      ? null
      : Math.max(30, Math.min(240, Math.round(bestBpm)));
  return {
    ...state,
    notions: {
      ...state.notions,
      [notionId]: {
        ...prev,
        bestBpm: clamped,
      },
    },
  };
}

export function getSongEntry(
  state: StructuredProgressState,
  songKey: string
): SongProgressEntry | null {
  return state.songs[songKey] ?? null;
}

export function setSongProgressStatus(
  state: StructuredProgressState,
  songKey: string,
  status: SongMasteryStatus,
  userConfirmedOk?: boolean
): StructuredProgressState {
  const prev = state.songs[songKey];
  return {
    ...state,
    songs: {
      ...state.songs,
      [songKey]: {
        status,
        userConfirmedOk:
          typeof userConfirmedOk === 'boolean'
            ? userConfirmedOk
            : status === 'maitrise'
            ? prev?.userConfirmedOk ?? true
            : false,
        updatedAt: new Date().toISOString(),
      },
    },
  };
}

export function toggleSongConfirmedOk(
  state: StructuredProgressState,
  songKey: string,
  fallbackStatus: SongMasteryStatus = 'jouable'
): StructuredProgressState {
  const prev = state.songs[songKey];
  const nextOk = !(prev?.userConfirmedOk ?? false);
  const nextStatus: SongMasteryStatus = nextOk
    ? 'maitrise'
    : prev?.status === 'maitrise'
    ? 'jouable'
    : prev?.status ?? fallbackStatus;
  return {
    ...state,
    songs: {
      ...state.songs,
      [songKey]: {
        status: nextStatus,
        userConfirmedOk: nextOk,
        updatedAt: new Date().toISOString(),
      },
    },
  };
}

export function toggleAutonomyValidated(
  state: StructuredProgressState,
  code: AutonomyCode
): StructuredProgressState {
  const prev = state.autonomy?.[code] ?? { validated: false, note: '', updatedAt: null };
  return {
    ...state,
    autonomy: {
      ...state.autonomy,
      [code]: {
        ...prev,
        validated: !prev.validated,
        updatedAt: new Date().toISOString(),
      },
    },
  };
}

export function setAutonomyNote(
  state: StructuredProgressState,
  code: AutonomyCode,
  note: string
): StructuredProgressState {
  const prev = state.autonomy?.[code] ?? { validated: false, note: '', updatedAt: null };
  return {
    ...state,
    autonomy: {
      ...state.autonomy,
      [code]: {
        ...prev,
        note,
        updatedAt: new Date().toISOString(),
      },
    },
  };
}
