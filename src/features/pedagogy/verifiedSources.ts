interface VerifiedPedagogySource {
  id: string;
  title: string;
  author: string;
  focus: string;
  url: string;
}

/**
 * Reference sites opened and checked; texts and exercises in the app are original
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
    id: 'studybass',
    title: 'StudyBass — leçons de basse',
    author: 'Andrew Pouska',
    focus: 'Pulsation, technique des deux mains, gammes, accords et blues (en anglais).',
    url: 'https://www.studybass.com/study-guide/',
  },
];
