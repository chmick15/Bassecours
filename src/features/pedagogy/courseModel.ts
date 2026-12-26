interface CourseResource {
  titre: string;
  url: string;
}

/** Dernière semaine de chaque mois → semaine dont on rejoue le défi pour mesurer le chemin parcouru. */
export const MONTH_CHECK: Record<number, number> = { 4: 1, 9: 4, 13: 8, 18: 13, 22: 17, 26: 12 };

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
  /** Une façon plus simple de jouer CET exercice, quand on bloque. */
  facile?: string;
  /** « Trop facile ? », selon ce que l'exercice travaille. */
  difficile?: string;
  /** Rappel d'une ancienne semaine : ses erreurs et sa position de mains, pas celles de la semaine en cours. */
  aide?: { erreurs: CourseCommonError[]; mains: string };
  /** Séance d'où vient l'exercice, quand il est rejoué ailleurs parce qu'il résiste. */
  origine?: string;
  /** Le geste à voir avant de jouer. */
  guide?: { gestes: NonNullable<PathStep['gestes']>; suite: NonNullable<PathStep['suite']> };
  /** Absent pour les étapes sans partition (oreille, morceau). */
  alphaTex?: string | null;
}

interface CourseWarmupItem {
  nom: string;
  contenu: string;
  duree?: string;
  /** Montrée seulement sur demande. */
  reponse?: string;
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
  /** Séance « voir, puis jouer » : un texte court par écran, et le rythme de la leçon en dessin. */
  guidee?: { aujourdhui: string; /** Seulement les jours où une notion arrive. */ comprendre?: { texte: string; /** Remplacent le titre et la règle de la semaine, quand ils sont écrits en chiffres. */ nom?: string; retenir?: string; /** Une gamme sur le manche. */ formes?: NeckShape[]; /** Une suite d'accords, une lettre par mesure. */ grille?: string[]; /** Les quatre forces, du plus doux au plus fort. */ nuances?: boolean; /** L'atelier « Compose ta mesure ». */ compose?: boolean; /** Les parties d'un morceau, dans l'ordre. */ plan?: { nom: string; texte: string }[]; /** Des gestes à comparer, un dessin chacun. */ gestes?: NonNullable<PathStep['gestes']>; rythme?: NonNullable<PathStep['rythme']>; /** Au-dessus des durées, puis sous la partition. */ titre?: string; intro?: string; remarque?: string; /** Trois notes voisines par corde : une ou deux cases les séparent. */ pas?: { corde: number; cases: number[] }[]; /** Fondamentale, quinte, octave : les notes d'où partir. */ departs?: { corde: number; case: number }[] }; morceau: string; /** Semaine 24 : la consigne du jour pour son propre répertoire. */ repertoire?: string; /** Semaine 25 : la consigne du jour pour sa propre ligne. */ composer?: string; /** Les versions du morceau à jouer aujourd’hui, dans l’ordre. */ versions: string[]; /** La vraie chanson fait partie du jour : montrée ouverte. */ chansonDuJour: boolean; /** Une vraie chanson à accompagner avec trois fois rien. */ chanson: { titre: string; artiste: string; vitesse: string; accroche: string; notes: { nom: string; midi: number }[]; etapes: string[]; limite: string } };
  /** Ce qu'on fait aujourd'hui sur une chanson nouvelle, quand la semaine lui est consacrée. */
  chanson?: string;
  /** Petit concert de fin de mois, affiché avant la chanson du jour 6. */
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

interface RoadmapSong {
  title: string;
  artist: string;
  /** Ce qu'on y travaille la première fois. */
  focus: string;
  /** Mois où l'on y revient, avec quelque chose de nouveau à faire. */
  again?: { month: number; text: string };
}

/**
 * Chansons suggérées : chacune une seule fois, au mois où on la découvre, comme dans les semaines du programme.
 * Aucune n'est incluse : l'utilisateur les importe lui-même.
 */
export const REAL_SONG_ROADMAP: { month: number; songs: RoadmapSong[]; note?: string }[] = [
  {
    month: 1,
    songs: [
      { title: 'Three Little Birds', artist: 'Bob Marley & The Wailers', focus: 'Trois accords, trois cordes à vide : La, Ré, Mi', again: { month: 3, text: 'tu donnes un numéro à chaque accord et tu joues la vraie ligne' } },
      { title: 'With or Without You', artist: 'U2', focus: 'Une boucle de 4 accords : Ré – La – Sim – Sol' },
      { title: 'Stand by Me', artist: 'Ben E. King', focus: 'Une boucle de 4 accords : La – Fa#m – Ré – Mi', again: { month: 2, text: 'tu y ajoutes les notes de la gamme de La majeur' } },
    ],
  },
  {
    month: 2,
    songs: [
      { title: 'Seven Nation Army', artist: 'The White Stripes', focus: 'Un riff court et très connu', again: { month: 5, text: 'tu joues le même riff en partant d’une autre note' } },
      { title: 'Another One Bites the Dust', artist: 'Queen', focus: 'Des silences aussi importants que les notes' },
      { title: 'Ain’t No Sunshine', artist: 'Bill Withers', focus: 'Une chanson en La mineur' },
    ],
  },
  {
    month: 3,
    songs: [
      { title: 'Zombie', artist: 'The Cranberries', focus: 'Couplet doux, refrain fort : Mim – Do – Sol – Ré' },
      { title: 'Let It Be', artist: 'The Beatles', focus: 'Les accords majeurs et mineurs, à vitesse lente' },
      { title: 'Pride and Joy', artist: 'Stevie Ray Vaughan', focus: 'Un blues de 12 mesures qui balance ; le groupe est accordé un demi-ton plus bas' },
    ],
  },
  {
    month: 4,
    songs: [
      { title: 'Good Times', artist: 'Chic', focus: 'La ligne de Bernard Edwards, une mesure à la fois' },
      { title: 'Come Together', artist: 'The Beatles', focus: 'Un riff qui glisse vers l’aigu' },
      { title: 'The Trooper', artist: 'Iron Maiden', focus: 'Le galop, deux mesures à la fois' },
      { title: 'Is This Love', artist: 'Bob Marley & The Wailers', focus: 'Le reggae : l’espace entre les notes' },
    ],
  },
  {
    month: 5,
    songs: [
      { title: 'Superstition', artist: 'Stevie Wonder', focus: 'Un rythme serré, à compter « 1 e et a »' },
      { title: 'Billie Jean', artist: 'Michael Jackson', focus: 'Une ligne en Fa# mineur à trouver à l’oreille' },
      { title: 'Every Breath You Take', artist: 'The Police', focus: 'Quatre accords qu’on retrouve, dans cet ordre, dans beaucoup de chansons' },
    ],
  },
  {
    month: 6,
    songs: [],
    note: 'À toi de choisir : garde 3 ou 4 chansons que tu aimes, déjà travaillées ou nouvelles. Ce sera ton répertoire pour le concert final.',
  },
];

interface CourseTheoryBridge {
  conceptTitle: string;
  formula: string;
  whyItMatters: string;
  independenceDrill: string;
  /** Réponse du travail sans tablature, montrée sur demande. */
  solution: string;
  earFocus: string;
  /** Réponse, quand la question porte sur le morceau de la semaine. */
  earAnswer?: string;
}

export interface CourseQuizQuestion {
  question: string;
  choix: string[];
  /** Position de la bonne réponse dans `choix`. */
  bonne: number;
  pourquoi: string;
}

/** Une forme sur le manche : corde 4 = Mi grave, 1 = Sol. */
export interface NeckShape {
  titre: string;
  notes: { corde: number; case: number; degre: string; /** Doigt de la main gauche : 1 index, 4 auriculaire. */ doigt?: number }[];
}

export interface CourseLesson {
  formes?: NeckShape[];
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
  /** Instrument qui joue les accords : « piano », « orgue »… */
  accords: string;
  consigne: string;
  versions: { id: string; title: string; description: string; alphaTex: string; paliers: number[] }[];
  /** Les consignes de la page « Morceaux ». Le programme garde les siennes, au-dessus. */
  page?: SongPlan & { bref: string; erreur: string; remede: string; /** Par identifiant de version. */ versions: Record<string, { nom: string; texte: string; critere?: string }> };
}

/** Un air connu, ancien et sans droits, avec une basse écrite pour ce cours. */
export interface CourseTune {
  id: string;
  nom: string;
  origine: string;
  style: string;
  /** Première séance où tout ce qu'il demande est vu. */
  depuis: string;
  bref: string;
  /** D'où vient la ligne de basse : on ne laisse pas croire que c'est celle d'un disque. */
  basse: string;
  erreur: string;
  remede: string;
  versions: CourseMiniSong['versions'];
}

/** Le plan d'un morceau : ses parties dans l'ordre, et ce qu'on joue dans chacune. */
export interface SongPlan {
  /** Ce qui se passe avant la première note. */
  depart: string;
  /** Identifiants des parties, dans l'ordre où elles arrivent. */
  forme: string[];
  parties: { id: string; nom: string; texte: string; suite: NonNullable<PathStep['suite']> }[];
  /** La partie dont les mesures 4 et 8 changent quand elle revient, et ce qu'on y joue alors. */
  change?: { id: string; suite: NonNullable<PathStep['suite']> };
}

/** Un temps, découpé en cases à compter à voix haute. `duree` est en noires. */
export interface RhythmBeat { duree: number; cases: { mot: string; etat: 'note' | 'tenue' | 'silence'; /** Note étouffée. */ toc?: boolean }[] }
export type RhythmBar = RhythmBeat[];
export type Nuance = 'p' | 'mp' | 'mf' | 'f';
/** Une note écrite : sa forme (`valeur` en noires, sans le point ni le triolet), sa hauteur, et sa place sur la tablature. `midi` nul : note étouffée ou silence. */
export interface ScoreNote { valeur: number; point?: boolean; triolet?: boolean; silence?: boolean; tenue?: boolean; /** Liée ou glissée vers la suivante. */ lie?: boolean; /** Avec `lie` : le même doigt glisse. */ glisse?: boolean; /** Écrite avec un bémol, et non un dièse. */ bemol?: boolean; /** Force écrite sous la portée. */ nuance?: Nuance; midi: number | null; corde?: number; case?: number }
/** Un groupe de notes qui remplit un ou plusieurs temps. `valeur` est en noires, sans le point ni le triolet. */
export interface RhythmFigure { temps: number; texte: string; notes: { valeur: number; point?: boolean; triolet?: boolean; silence?: boolean; tenue?: boolean }[] }

/** Ce que montre une étape de geste : main droite, endroit où jouer, main gauche, ou l'enchaînement. */
/** Ce que « Écouter » doit faire entendre, quand le dessin seul ne le dit pas. */
export type Son = 'toc' | 'puis toc' | 'doux' | 'fort' | 'court' | 'long';

export type Drawing = { son?: Son } & (
  | { type: 'droite'; corde: number; pouce: 'micro' | number; montre: 'pouce' | 'index' | 'majeur' | 'silence' }
  | { type: 'zone'; montre: 0 | 1 | 2 }
  /** Un geste du slap, sur la corde donnée. */
  | { type: 'slap'; montre: 'place' | 'frappe' | 'rebond' | 'tire' | 'claque' | 'gauche' | 'tape' | 'traverse' | 'remonte'; corde: number }
  | { type: 'manche'; notes: { corde: number; case: number; doigt: number }[]; montre: number[]; /** `deplace` : la main change de place sans jouer. */ lien?: 'arc' | 'glisse' | 'deplace' }
  /** Une phrase à trouver : `notes` sont les notes possibles, `suite` la réponse, cachée au départ. */
  | { type: 'oreille'; notes: { corde: number; case: number; doigt: number }[]; suite: number[] }
  /** Des notes sur la portée, avec leur nom ; `montre` : celles de l'étape. */
  | { type: 'portee'; notes: number[]; montre: number[] }
  /** Une mesure de rythme, sur la portée et en mots à compter. */
  | { type: 'rythme'; temps: RhythmBar; notes: ScoreNote[] }
  /** Une suite d'accords, une case par mesure ; `montre` : celles de l'étape. */
  | { type: 'grille'; accords: string[]; montre: number[]; /** Le numéro de chaque accord, à la place de celui de la mesure. */ numeros?: string[] }
  /** Des forces : 0 doux, 3 fort, dans l'ordre où on les joue. */
  | { type: 'nuance'; montre: number[] }
  | { type: 'suite' });

/** Une étape d'un parcours libre : une notion, quelques exercices, un critère. */
export interface PathStep {
  id: string;
  nom: string;
  infos: { label: string; texte: string }[];
  erreur: string;
  /** Où l'on retrouve ce geste dans la chanson visée. */
  chanson?: string;
  /** La notion en une ou deux phrases, sans vocabulaire. */
  bref?: string;
  /** À quoi sert la notion, en quelques phrases. */
  explication?: string;
  /** Conseils pour improviser, du plus simple au plus libre. */
  conseils?: string[];
  /** Rythme à voir temps par temps ; `noire` : durée d'une noire, en secondes. */
  rythme?: { noire: number; figures: RhythmFigure[]; mesures: RhythmBar[]; /** Les mêmes mesures, écrites sur la portée. */ notes: ScoreNote[][]; signature: [number, number] };
  /** Un geste, une idée par étape. */
  gestes?: { titre: string; texte: string; dessin: Drawing }[];
  /** L'enchaînement, note par note : le doigt à utiliser (null : silence). `noire` est en secondes. */
  suite?: { /** Un dièse au début de la portée : tous les Fa sont Fa#. */ armure?: boolean; noire: number; mesures: ({ mot: string | null; /** Nom de la note, montré avec le doigt. */ nom?: string; /** Son numéro dans l'accord : 1, ♭3, 4… */ degre?: string; duree: number } & ScoreNote)[][]; /** Mesures choisies dans l'exercice, quand ce ne sont pas les premières. */ extrait?: { numeros: number[]; total: number; pourquoi: string }; /** Lecture sur la portée : la tablature donnerait la réponse. */ portee?: boolean; /** « 1 et 2 et » sous les notes. */ compte?: boolean; /** À quatre temps par défaut. */ signature?: [number, number] };
  /** Formes à voir sur le manche. */
  formes?: NeckShape[];
  /** Comment éviter l'erreur, quand il y a un geste précis. */
  remede?: string;
  critere: string;
  exercices: { id: string; nom: string; description: string; alphaTex: string; paliers: number[]; /** Quand le critère de l'étape ne convient pas. */ critere?: string; /** On y improvise : les conseils restent affichés. */ libre?: boolean }[];
  /** Exercices à réussir pour que l'étape soit acquise. */
  valide: string[];
  /** Morceau entier : son plan. */
  plan?: SongPlan;
  /** Semaine du morceau fourni où l'on retrouve cette notion. */
  morceau?: number;
}

/** Parcours à suivre librement, sans attendre le programme : rythme, gammes, technique, morceaux. */
export interface PracticePath {
  id: 'rythme' | 'gammes' | 'technique' | 'slap' | 'morceaux';
  nom: string;
  texte: string;
  niveaux: { nom: string; /** Ce qu'on y trouve, en une phrase. */ texte?: string; etapes: PathStep[] }[];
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
  parcoursLibres?: PracticePath[];
  airs?: CourseTune[];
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
  /** Joué une seule fois, sans boucle : un concert a une fin. */
  once?: boolean;
  /** La tablature commence cachée : on joue d'abord de mémoire ou à l'oreille, puis on vérifie. */
  hidden?: boolean;
  /** Lecture : seule la portée s'affiche, la tablature sert à vérifier. */
  staffOnly?: boolean;
}
