export type SoundFontProfileId = 'fast' | 'studio_hd' | 'custom';

export interface SoundFontMeta {
  id: SoundFontProfileId;
  label: string;
  sizeBytes: number;
  updatedAt: number;
}

export function formatMegabytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} Mo`;
}
