import { useEffect, useMemo, useState } from 'react';
import type { LibrarySong } from '../../lib/libraryStore';
import type { CourseDataset } from './courseModel';
import type { CourseProgressState } from './courseProgressStore';
import { seenIn, songFits, type SongFit } from './songFit';

/** Bilan de chaque chanson ; null tant que Gallu les regarde. */
export function useSongFits(dataset: CourseDataset | null, progress: CourseProgressState, songs: LibrarySong[]): Map<string, SongFit | null> | null {
  const seen = useMemo(() => dataset && seenIn(dataset, progress), [dataset, progress]);
  const [fits, setFits] = useState<Map<string, SongFit | null> | null>(null);
  useEffect(() => {
    if (!dataset || !seen) return;
    const stop = new AbortController();
    void songFits(dataset, songs.filter((s) => !s.deletedAt), seen, stop.signal).then((found) => { if (!stop.signal.aborted) setFits(found); });
    return () => stop.abort();
  }, [dataset, songs, seen]);
  return fits;
}
