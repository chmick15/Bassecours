import type { LibrarySong } from './libraryStore';

const plain = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\s-\s.*(remaster|live|version|mono|stereo).*$/, ' ').replace(/&/g, ' and ').replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const UNKNOWN = new Set(['', 'artiste inconnu', 'artiste songsterr', 'unknown']);
const words = (text: string) => plain(text).split(' ').filter((w) => w !== 'the' && w !== 'and');

/** La même chanson, malgré « (With Bass) », les apostrophes ou un artiste écrit autrement. */
export function sameSong(a: { title: string; artist: string }, b: { title: string; artist: string }): boolean {
  if (!plain(a.title) || plain(a.title) !== plain(b.title)) return false;
  if (UNKNOWN.has(plain(a.artist)) || UNKNOWN.has(plain(b.artist))) return true;
  // « Bob Marley » et « Bob Marley & The Wailers », mais pas « Stevie Wonder » et « Stevie Ray Vaughan ».
  const [short, long] = [words(a.artist), words(b.artist)].sort((x, y) => x.length - y.length);
  return short.length > 0 && short.every((w) => long.includes(w));
}

/** La chanson importée qui correspond, hors corbeille. */
export const ownedSong = (songs: LibrarySong[], wanted: { title: string; artist: string }): LibrarySong | undefined =>
  songs.find((s) => !s.deletedAt && sameSong(s, wanted));
