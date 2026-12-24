import type { LibrarySong } from './libraryStore';

export type SongCompleteness =
  | 'full_original'
  | 'full_simplified'
  | 'excerpt_only'
  | 'future_goal';

export type BassTechnique =
  | 'fingerstyle'
  | 'pick'
  | 'slap'
  | 'fretless'
  | 'tapping'
  | 'mixed'
  | 'unknown';

export interface SongDifficultyDimensions {
  /** 1..5 */
  rhythm: number;
  /** 1..5 */
  tempo: number;
  /** 1..5 */
  shifting: number;
  /** 1..5 */
  technique: number;
  /** 1..5 */
  endurance: number;
}

export const SONG_COMPLETENESS_META: Record<
  SongCompleteness,
  { label: string; shortLabel: string; toneClass: string }
> = {
  full_original: {
    label: 'Intégrale originale',
    shortLabel: 'Intégrale',
    toneClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  },
  full_simplified: {
    label: 'Intégrale simplifiée',
    shortLabel: 'Simplifiée',
    toneClass: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  excerpt_only: {
    label: 'Extrait / Riff',
    shortLabel: 'Extrait',
    toneClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  },
  future_goal: {
    label: 'Objectif futur',
    shortLabel: 'Objectif',
    toneClass: 'border-[#8a4fd1]/45 bg-[#663399]/20 text-[#d7b8f7]',
  },
};

export const BASS_TECHNIQUE_META: Record<
  BassTechnique,
  { label: string; toneClass: string }
> = {
  fingerstyle: { label: 'Doigts', toneClass: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300' },
  pick: { label: 'Médiator', toneClass: 'border-sky-500/35 bg-sky-500/10 text-sky-300' },
  slap: { label: 'Slap / Pop', toneClass: 'border-rose-500/35 bg-rose-500/10 text-rose-300' },
  fretless: { label: 'Fretless', toneClass: 'border-fuchsia-500/35 bg-fuchsia-500/10 text-fuchsia-300' },
  tapping: { label: 'Tapping', toneClass: 'border-amber-500/35 bg-amber-500/10 text-amber-300' },
  mixed: { label: 'Mixte', toneClass: 'border-[#8a4fd1]/40 bg-[#663399]/20 text-[#d7b8f7]' },
  unknown: { label: 'Non précisée', toneClass: 'border-[#2b253d] bg-[#161320] text-[#9b93b0]' },
};

const KNOWN_TECHNIQUE_BY_SONGSTERR_ID: Record<number, BassTechnique> = {
  23836: 'slap', // Higher Ground
  12: 'slap', // Can't Stop
  11430: 'fingerstyle', // Hysteria (can also be played pick, fingerstyle reference)
  371: 'fingerstyle', // Another One Bites the Dust (NOT slap!)
  29553: 'fingerstyle', // Superstition
  10586: 'fingerstyle', // Billie Jean
  8711: 'pick', // With Or Without You (Adam Clayton plays with pick)
  14: 'pick', // Come As You Are (Krist Novoselic pick, legacy)
  531236: 'pick', // Come As You Are (Standard Tunings, synced HAR)
  2760202: 'fingerstyle', // Seven Nation Army
  8716: 'fingerstyle', // Starlight
  445706: 'fingerstyle', // Sir Duke
  391454: 'fingerstyle', // Virtual Insanity
  4942: 'fingerstyle', // Good Times
  15761: 'pick', // Money (Roger Waters)
  438: 'fingerstyle', // Every Breath You Take
  439: 'fingerstyle', // Californication
  23785: 'pick', // Otherside
};

function normalizeKey(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function inferSongGroupId(song: Pick<LibrarySong, 'songGroupId' | 'title' | 'artist'>): string {
  if (song.songGroupId && song.songGroupId.trim().length > 0) {
    return song.songGroupId.trim();
  }
  return `${normalizeKey(song.artist || 'unknown')}::${normalizeKey(song.title || 'untitled')}`;
}

export function inferSongCompleteness(song: Pick<LibrarySong, 'completeness' | 'measureCount' | 'tags'>): SongCompleteness {
  if (song.completeness) return song.completeness;
  const tagText = (song.tags ?? []).join(' ').toLowerCase();
  if (tagText.includes('objectif') || tagText.includes('future')) return 'future_goal';
  if (tagText.includes('simplif')) return 'full_simplified';
  if (song.measureCount > 0 && song.measureCount < 24) return 'excerpt_only';
  return 'full_original';
}

export function inferBassTechnique(
  song: Pick<LibrarySong, 'bassTechnique' | 'songsterrSongId' | 'title' | 'tags'>
): BassTechnique {
  if (song.bassTechnique && song.bassTechnique !== 'unknown') return song.bassTechnique;
  if (song.songsterrSongId && KNOWN_TECHNIQUE_BY_SONGSTERR_ID[song.songsterrSongId]) {
    return KNOWN_TECHNIQUE_BY_SONGSTERR_ID[song.songsterrSongId];
  }
  const blob = `${song.title} ${(song.tags ?? []).join(' ')}`.toLowerCase();
  if (blob.includes('slap')) return 'slap';
  if (blob.includes('fretless')) return 'fretless';
  if (blob.includes('pick') || blob.includes('mediator') || blob.includes('médiator')) return 'pick';
  if (blob.includes('tap')) return 'tapping';
  if (blob.includes('finger')) return 'fingerstyle';
  return 'unknown';
}

export function inferDifficultyDimensions(
  song: Pick<LibrarySong, 'difficultyDimensions' | 'difficulty' | 'tempoBpm' | 'measureCount' | 'style' | 'songsterrSongId' | 'bassTechnique' | 'tags' | 'title'>
): SongDifficultyDimensions {
  if (song.difficultyDimensions) return song.difficultyDimensions;
  const base =
    song.difficulty === 'Confirmé' ? 4 : song.difficulty === 'Intermédiaire' ? 3 : 1.5;
  const tech = inferBassTechnique(song);
  const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));

  const bpm = song.tempoBpm || 100;
  const tempoScore = bpm >= 135 ? 5 : bpm >= 120 ? 4 : bpm >= 105 ? 3 : bpm >= 90 ? 2 : 1;
  const isFunk = /funk|soul|jazz/i.test(song.style);
  const rhythmScore = isFunk ? base + 0.8 : base;
  const techniqueScore = tech === 'slap' ? Math.max(base, 4) : tech === 'tapping' ? 5 : base;
  const enduranceScore =
    song.measureCount >= 110 ? Math.max(base, 4) : song.measureCount >= 70 ? base + 0.4 : Math.max(1, base - 0.5);

  return {
    rhythm: clamp(rhythmScore),
    tempo: clamp(tempoScore),
    shifting: clamp(base),
    technique: clamp(techniqueScore),
    endurance: clamp(enduranceScore),
  };
}
