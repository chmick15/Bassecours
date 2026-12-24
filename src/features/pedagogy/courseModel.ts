interface CourseResource {
  titre: string;
  url: string;
}

export interface CourseExercise {
  /** Identifiant stable : il ne change pas quand le titre est réécrit. */
  id: string;
  nom: string;
  description: string;
  /** Repère affiché sous la consigne. */
  noteTab: string | null;
  tempoDepart: number | null;
  paliers: number[];
  /** Commence par la durée : « 10 min ». */
  repetitions: string;
  critereReussite: string;
  /** Absent pour les étapes sans partition (oreille, morceau). */
  alphaTex?: string | null;
}

interface CourseWarmupItem {
  nom: string;
  contenu: string;
  duree?: string;
}

interface CourseCommonError {
  erreur: string;
  solution: string;
}

export interface CourseSession {
  id: string;
  titre: string;
  dureeMin: number;
  repartition: Record<string, string> | null;
  objectif: string;
  explication: string;
  positionMains: string;
  rappelSecurite: string | null;
  echauffement: CourseWarmupItem[];
  exercices: CourseExercise[];
  erreursFrequentes: CourseCommonError[];
  criteresReussite: string[];
  application: string;
  /** Défi de fin de mois, affiché avant la chanson du jour 6. */
  defi?: string;
  variantes: {
    facile: string;
    difficile: string;
  };
  ressource: CourseResource | null;
  galluTip?: string | null;
}

interface CourseSongInfo {
  nom: string;
  note?: string;
}

interface RoadmapSongItem {
  title: string;
  artist: string;
  focus: string;
  songsterrSearch?: string;
}

interface RoadmapPhase {
  month: number;
  songs: RoadmapSongItem[];
}

/**
 * Morceaux suggérés, dans l'ordre du parcours. Aucun n'est inclus : l'utilisateur les importe lui-même.
 */
export const REAL_SONG_ROADMAP: RoadmapPhase[] = [
  {
    month: 1,
    songs: [
      { title: 'Three Little Birds', artist: 'Bob Marley & The Wailers', focus: 'Trois accords, trois cordes à vide : La, Ré, Mi', songsterrSearch: 'Three Little Birds Bob Marley' },
      { title: 'With or Without You', artist: 'U2', focus: 'Une boucle de 4 accords : Ré – La – Si mineur – Sol', songsterrSearch: 'With Or Without You U2' },
      { title: 'Stand by Me', artist: 'Ben E. King', focus: 'Une boucle de 4 accords : La – Fa# mineur – Ré – Mi', songsterrSearch: 'Stand By Me Ben E. King' },
    ],
  },
  {
    month: 2,
    songs: [
      { title: 'Seven Nation Army', artist: 'The White Stripes', focus: 'Un riff court et très connu', songsterrSearch: 'Seven Nation Army The White Stripes' },
      { title: 'Ain’t No Sunshine', artist: 'Bill Withers', focus: 'Un morceau en La mineur', songsterrSearch: 'Ain\'t No Sunshine Bill Withers' },
      { title: 'Another One Bites the Dust', artist: 'Queen', focus: 'Des silences aussi importants que les notes', songsterrSearch: 'Another One Bites the Dust Queen' },
      { title: 'Stand by Me', artist: 'Ben E. King', focus: 'À jouer en entier', songsterrSearch: 'Stand By Me Ben E. King' },
    ],
  },
  {
    month: 3,
    songs: [
      { title: 'Three Little Birds', artist: 'Bob Marley & The Wailers', focus: 'Trois accords majeurs : La, Ré, Mi', songsterrSearch: 'Three Little Birds Bob Marley' },
      { title: 'Pride and Joy', artist: 'Stevie Ray Vaughan', focus: 'Un blues shuffle de 12 mesures ; vérifie l’accordage', songsterrSearch: 'Pride and Joy Stevie Ray Vaughan' },
    ],
  },
  {
    month: 4,
    songs: [
      { title: 'Good Times', artist: 'Chic', focus: 'La ligne de Bernard Edwards, mesure par mesure', songsterrSearch: 'Good Times Chic' },
      { title: 'Come Together', artist: 'The Beatles', focus: 'Un riff qui glisse vers l’aigu', songsterrSearch: 'Come Together The Beatles' },
      { title: 'The Trooper', artist: 'Iron Maiden', focus: 'Le galop aux doigts, deux mesures à la fois', songsterrSearch: 'The Trooper Iron Maiden' },
      { title: 'Three Little Birds', artist: 'Bob Marley & The Wailers', focus: 'L’espace entre les notes', songsterrSearch: 'Three Little Birds Bob Marley' },
    ],
  },
  {
    month: 5,
    songs: [
      { title: 'Superstition', artist: 'Stevie Wonder', focus: 'Placement en doubles croches, en Mib mineur', songsterrSearch: 'Superstition Stevie Wonder' },
      { title: 'Billie Jean', artist: 'Michael Jackson', focus: 'Ligne en Fa# mineur à trouver à l’oreille', songsterrSearch: 'Billie Jean Michael Jackson' },
      { title: 'Seven Nation Army', artist: 'The White Stripes', focus: 'Un riff court, à transposer', songsterrSearch: 'Seven Nation Army The White Stripes' },
      { title: 'Stand by Me', artist: 'Ben E. King', focus: 'Analyse de I – vi – IV – V', songsterrSearch: 'Stand By Me Ben E. King' },
    ],
  },
  {
    month: 6,
    songs: [],
  },
];

interface CourseTheoryBridge {
  conceptTitle: string;
  formula: string;
  whyItMatters: string;
  independenceDrill: string;
  earFocus: string;
}

export interface CourseQuizQuestion {
  question: string;
  choix: string[];
  /** Position de la bonne réponse dans `choix`. */
  bonne: number;
  pourquoi: string;
}

export interface CourseLesson {
  etapes: string[];
  exemple: string;
  /** Quoi chercher et comment simplifier dans une vraie chanson. */
  chanson: string;
  quiz: CourseQuizQuestion[];
}

/** Morceau original, avec batterie et accords, fourni avec l'application. */
export interface CourseMiniSong {
  titre: string;
  style: string;
  consigne: string;
  versions: { id: string; title: string; description: string; alphaTex: string; paliers: number[] }[];
}

/** Une étape d'un parcours libre : une notion, quelques exercices, un critère. */
export interface PathStep {
  id: string;
  nom: string;
  infos: { label: string; texte: string }[];
  erreur: string;
  critere: string;
  exercices: { id: string; nom: string; description: string; alphaTex: string; paliers: number[] }[];
  /** Exercices à réussir pour que l'étape soit acquise. */
  valide: string[];
  /** Semaine du morceau fourni où l'on retrouve cette notion. */
  morceau?: number;
}

/** Parcours à suivre librement, sans attendre le programme : rythme, gammes, technique, morceaux. */
export interface PracticePath {
  id: 'rythme' | 'gammes' | 'technique' | 'morceaux';
  nom: string;
  texte: string;
  niveaux: { nom: string; etapes: PathStep[] }[];
}

/** Technique facultative, hors programme, à ouvrir depuis les outils. */
export interface CourseBonus {
  id: string;
  titre: string;
  explication: string;
  mains: string;
  etapes: string[];
  erreurs: { erreur: string; solution: string }[];
  exercices: CourseExercise[];
}

export interface CourseWeek {
  morceauIntegre?: CourseMiniSong;
  lecon?: CourseLesson;
  semaine: number;
  mois: number;
  titre: string;
  theme: string;
  morceau: CourseSongInfo | null;
  seances: CourseSession[];
  seanceFacultative: CourseSession | null;
  theoryBridge?: CourseTheoryBridge;
}

export interface CourseDataset {
  format: 'basscours.parcours-basse';
  version: number;
  bonus?: CourseBonus[];
  parcoursLibres?: PracticePath[];
  weeks: CourseWeek[];
}

/** Ce que le lecteur doit savoir pour ouvrir un exercice. */
export interface ActiveCourseExerciseContext {
  weekNum: number;
  sessionId: string;
  /** Clé de progression stable ; absente pour les exercices hors programme. */
  exerciseKey?: string;
  exerciseName: string;
  description: string;
  paliers: number[];
  activeBpm: number;
  alphaTex: string;
}
