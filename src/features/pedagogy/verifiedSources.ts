export interface VerifiedPedagogySource {
  id: string;
  title: string;
  author: string;
  focus: string;
  url: string;
}

/**
 * Single registry of verified authoritative music-theory and electric-bass references
 * used across the Rhythm Composer, Open-String Lesson, and Pedagogy panels.
 */
export const VERIFIED_RHYTHM_SOURCES: VerifiedPedagogySource[] = [
  {
    id: 'open-music-theory',
    title: 'Open Music Theory',
    author: 'VIVA Pressbooks (édition libre)',
    focus: 'Mesures simples (1 e & a), mesures composées (6/8, 12/8) et subdivisions rythmiques.',
    url: 'https://viva.pressbooks.pub/openmusictheory/',
  },
  {
    id: 'musictheory-net',
    title: 'musictheory.net — Lessons',
    author: 'musictheory.net',
    focus: 'Durées des notes et silences, points d’augmentation (+50 %), liaisons et signatures rythmiques.',
    url: 'https://www.musictheory.net/lessons',
  },
  {
    id: 'hal-leonard-friedland',
    title: 'Hal Leonard Bass Method & Building Walking Bass Lines',
    author: 'Ed Friedland · Hal Leonard',
    focus: 'Lecture rythmique à la basse, alternance main droite, grooves rock/soul et lignes de basse.',
    url: 'https://www.halleonard.com',
  },
  {
    id: 'carol-kaye',
    title: 'Electric Bass Method & Rhythm Reading',
    author: 'Carol Kaye',
    focus: 'Travail du métronome sur 2 & 4 (backbeat), silences actifs et précision des syncopes.',
    url: 'https://www.carolkaye.com',
  },
];
