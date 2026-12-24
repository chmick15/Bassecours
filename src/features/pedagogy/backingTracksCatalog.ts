export interface VerifiedExternalResource {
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
 * Exact 13 verified non-Songsterr resources sourced from https://github.com/chmick15/bass/blob/main/data/ressources.json
 * (checked HTTP 200 / oEmbed YouTube on 2026-12-16). Zero fabricated URLs.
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
    linkedWeeks: [5, 6, 8],
    practicePrompt: 'Verrouille La (corde E case 5) avec la grosse caisse puis ajoute quinte/octave et 1 note d’approche chromatique.',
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
    linkedWeeks: [14, 15],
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
    linkedWeeks: [17, 18, 25, 26],
    practicePrompt: 'Alterne fondamentales, sixte majeure (Si) et ghost notes en doubles croches détendues.',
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
    linkedWeeks: [19, 20],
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
    linkedWeeks: [21, 22],
    practicePrompt: 'Joue une grille blues 12 mesures en triolets/shuffle en visant le changement I → IV → V.',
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
    linkedWeeks: [23],
    practicePrompt: 'Travaille la syncope anticipée du tumbao (temps 2& et 4) au métronome lent puis au tempo.',
    verifiedNote: 'oEmbed YouTube vérifié le 2026-12-16 (titre et auteur confirmés)',
    sourceRef: 'github.com/chmick15/bass',
  },
];

export const VERIFIED_COMPLEMENTARY_RESOURCES: VerifiedExternalResource[] = [
  {
    id: 'res-thomann-slap-pop',
    kind: 'tutorial_video',
    title: 'Thomann — Slap & pop : technique pour débutants',
    author: 'Thomann',
    url: 'https://www.youtube.com/watch?v=ZihTfk2vYYI',
    youtubeVideoId: 'ZihTfk2vYYI',
    linkedWeeks: [16, 17, 18],
    practicePrompt: 'Geste lent du pouce (rebond, pas frappe écrasée) en alternant Mi grave et octave sur Ré/Sol.',
    verifiedNote: 'oEmbed YouTube vérifié le 2026-12-16 (titre et auteur confirmés)',
    sourceRef: 'github.com/chmick15/bass',
  },
  {
    id: 'res-studybass-12bar-blues',
    kind: 'theory_page',
    title: 'StudyBass — La forme blues 12 mesures',
    author: 'Andrew Pouska',
    url: 'https://www.studybass.com/lessons/blues-bass/the-12-bar-blues-form/',
    linkedWeeks: [21],
    practicePrompt: 'Comprends les degrés I–IV–V de la grille blues avant de jouer sur le backing track shuffle.',
    verifiedNote: 'HTTP 200 vérifié le 2026-12-16',
    sourceRef: 'github.com/chmick15/bass',
  },
  {
    id: 'res-omt-blues',
    kind: 'theory_page',
    title: 'Open Music Theory — La progression blues',
    author: 'Open Music Theory',
    url: 'https://openmusictheory.github.io/popRockHarmony-blues',
    linkedWeeks: [21],
    practicePrompt: 'Repère les cadences et variantes d’accords blues dans les morceaux rock/soul.',
    verifiedNote: 'HTTP 200 vérifié le 2026-12-16',
    sourceRef: 'github.com/chmick15/bass',
  },
  {
    id: 'res-omt-pop-forms',
    kind: 'theory_page',
    title: 'Open Music Theory — Les formes dans la musique pop/rock',
    author: 'Open Music Theory',
    url: 'https://openmusictheory.github.io/popRockForm-containers',
    linkedWeeks: [25, 26],
    practicePrompt: 'Structure couplet / refrain / pont pour mémoriser un morceau entier plus vite.',
    verifiedNote: 'HTTP 200 vérifié le 2026-12-16',
    sourceRef: 'github.com/chmick15/bass',
  },
  {
    id: 'res-teoria-penta',
    kind: 'theory_page',
    title: 'teoria — Référence : gammes pentatoniques',
    author: 'José Rodríguez Alvira',
    url: 'https://www.teoria.com/en/reference/o-p/penta.php',
    linkedWeeks: [5, 7, 8],
    practicePrompt: 'Vérifie les intervalles (1-b3-4-5-b7) pour construire tes lignes mineures partout sur le manche.',
    verifiedNote: 'HTTP 200 vérifié le 2026-12-16',
    sourceRef: 'github.com/chmick15/bass',
  },
  {
    id: 'res-musictheory-intervals',
    kind: 'theory_page',
    title: 'musictheory.net — Leçon 31 : intervalles spécifiques',
    author: 'musictheory.net',
    url: 'https://www.musictheory.net/lessons/31',
    linkedWeeks: [10, 12],
    practicePrompt: 'Distingue exactement tierce mineure / majeure et quinte juste / diminuée.',
    verifiedNote: 'HTTP 200 vérifié le 2026-12-16',
    sourceRef: 'github.com/chmick15/bass',
  },
  {
    id: 'res-musicca-metronome',
    kind: 'tool',
    title: 'Musicca — Métronome en ligne',
    author: 'Musicca',
    url: 'https://www.musicca.com/fr/metronome',
    linkedWeeks: [1],
    practicePrompt: 'Outil externe de secours en complément du métronome intégré de BassCours.',
    verifiedNote: 'HTTP 200 vérifié le 2026-12-16',
    sourceRef: 'github.com/chmick15/bass',
  },
];
