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
