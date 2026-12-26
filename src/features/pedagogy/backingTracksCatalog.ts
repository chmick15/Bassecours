interface VerifiedExternalResource {
  id: string;
  kind: 'backing_track' | 'tutorial_video' | 'theory_page' | 'tool';
  title: string;
  author: string;
  url: string;
  youtubeVideoId?: string;
  keySignature?: string;
  style?: string;
  linkedWeeks: number[];
  practicePrompt: string;
  verifiedNote: string;
  sourceRef: string;
}

/**
 * Links sourced from https://github.com/chmick15/bass/blob/main/data/ressources.json
 * (pages checked on 2026-12-16 and again on 2026-12-24).
 */
export const VERIFIED_BACKING_TRACKS: VerifiedExternalResource[] = [
  {
    id: 'bt-samurai-am-funk',
    kind: 'backing_track',
    title: 'Backing track funk en La mineur',
    author: 'Samurai Jam Tracks',
    url: 'https://www.youtube.com/watch?v=myWN5ycM1NA',
    youtubeVideoId: 'myWN5ycM1NA',
    keySignature: 'La mineur (Am)',
    style: 'Funk',
    linkedWeeks: [5, 14, 25],
    practicePrompt: 'Joue La (case 5, corde de Mi) en même temps que la grosse caisse, puis ajoute la quinte, l’octave et une note d’approche.',
    verifiedNote: 'oEmbed YouTube vérifié le 2026-12-16 (titre et auteur confirmés)',
    sourceRef: 'github.com/chmick15/bass',
  },
  {
    id: 'bt-quist-dm-blues',
    kind: 'backing_track',
    title: 'Backing track blues en Ré mineur',
    author: 'Quist',
    url: 'https://www.youtube.com/watch?v=zXGE7u59eP0',
    youtubeVideoId: 'zXGE7u59eP0',
    keySignature: 'Ré mineur (Dm)',
    style: 'Blues',
    linkedWeeks: [5, 9],
    practicePrompt: 'Travaille la pentatonique mineure de Ré avec de longs silences entre chaque phrase (3 notes suffisent).',
    verifiedNote: 'oEmbed YouTube vérifié le 2026-12-16 (titre et auteur confirmés)',
    sourceRef: 'github.com/chmick15/bass',
  },
  {
    id: 'bt-quist-d-dorian',
    kind: 'backing_track',
    title: 'Jazz Funk Backing Track (D Dorian)',
    author: 'Quist',
    url: 'https://www.youtube.com/watch?v=UuRjSlEpa5c',
    youtubeVideoId: 'UuRjSlEpa5c',
    keySignature: 'Ré dorien (D Dorian)',
    style: 'Jazz-Funk',
    linkedWeeks: [25],
    practicePrompt: 'Alterne la fondamentale, le 6e degré (Si) et des notes fantômes, en doubles croches détendues.',
    verifiedNote: 'oEmbed YouTube vérifié le 2026-12-16 (titre et auteur confirmés)',
    sourceRef: 'github.com/chmick15/bass',
  },
  {
    id: 'bt-quist-em-groove',
    kind: 'backing_track',
    title: 'E Minor Dusty Groove (backing track)',
    author: 'Quist',
    url: 'https://www.youtube.com/watch?v=FjOkOudrvWM',
    youtubeVideoId: 'FjOkOudrvWM',
    keySignature: 'Mi mineur (Em)',
    style: 'Groove / Soul',
    linkedWeeks: [10, 18],
    practicePrompt: 'Crée un motif de 2 mesures répétable avec un léger vibrato sur les notes longues.',
    verifiedNote: 'oEmbed YouTube vérifié le 2026-12-16 (titre et auteur confirmés)',
    sourceRef: 'github.com/chmick15/bass',
  },
  {
    id: 'bt-fuzzville-shuffle-blues',
    kind: 'backing_track',
    title: 'Bassless Shuffle Blues backing track (avec tab)',
    author: 'Fuzzville',
    url: 'https://www.youtube.com/watch?v=gYCWqEv8prs',
    youtubeVideoId: 'gYCWqEv8prs',
    keySignature: 'Blues 12 mesures',
    style: 'Shuffle Blues',
    linkedWeeks: [13],
    practicePrompt: 'Joue une grille de blues de 12 mesures en shuffle. Vise les changements d’accord : I, IV, puis V.',
    verifiedNote: 'oEmbed YouTube vérifié le 2026-12-16 (titre et auteur confirmés)',
    sourceRef: 'github.com/chmick15/bass',
  },
  {
    id: 'bt-jack-salsa-tumbao',
    kind: 'backing_track',
    title: 'Backing track salsa tumbao en Sol majeur',
    author: 'Jack Marcin Wisniewski',
    url: 'https://www.youtube.com/watch?v=V3yuBPaPeKw',
    youtubeVideoId: 'V3yuBPaPeKw',
    keySignature: 'Sol majeur (G)',
    style: 'Salsa / Tumbao',
    linkedWeeks: [24],
    practicePrompt: 'Travaille la syncope anticipée du tumbao (le « et » du 2, puis le 4), d’abord lentement avec le métronome.',
    verifiedNote: 'oEmbed YouTube vérifié le 2026-12-16 (titre et auteur confirmés)',
    sourceRef: 'github.com/chmick15/bass',
  },
];
