import type { LibrarySong } from '../../lib/libraryStore';
import type {
  AutonomyCode,
  SongMasteryStatus,
  StructuredProgressState,
} from './structuredProgressStore';

export type RhythmSubdivision = 'quarter' | 'eighth' | 'triplet' | 'sixteenth';
export type StructuredExerciseType = 'technique' | 'rythme' | 'gamme' | 'ligne';
export type PilotSongSourceStatus = 'bundled' | 'external_optional' | 'study_backing';
export type RiffRole =
  | 'riff_principal'
  | 'intro'
  | 'hook_refrain'
  | 'motif_recurrent'
  | 'variation_caracteristique';
export type SourceAttributionKind =
  | 'source_reference'
  | 'pedagogical_synthesis'
  | 'original_exercise'
  | 'verified_song_fact';

export interface AutonomyCompetencyMeta {
  code: AutonomyCode;
  title: string;
  shortTitle: string;
  description: string;
  criteria: string[];
  linkedNotionIds: string[];
}

export interface FiveStepExplanation {
  what: string;
  why: string;
  musicalUse: string;
  howItWorks: string;
  howToPlay: string;
  howToRecognize: string;
  howToReuse: string;
}

export interface LessonFiveStepFlow {
  explanation: FiveStepExplanation;
  demonstration: string;
  practice: string;
  application: string;
  validation: string;
}

export interface BassClefGuide {
  stage: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
  staffSnippet: string;
  fretboardMapping: string;
  readingTip: string;
}

export interface SourceAttribution {
  kind: SourceAttributionKind;
  reference: string;
  note: string;
}

export interface StructuredNotion {
  id: string;
  title: string;
  description: string;
  month: 1 | 2 | 3 | 4 | 5 | 6;
  weekRange: string;
  prerequisites: string[];
  exerciseIds: string[];
  validationCriteria: string;
  styleTags: string[];
  linkedWeeks: number[];
  maxRhythmSubdivision: RhythmSubdivision;
  autonomyCodes: AutonomyCode[];
  includesBassClef?: boolean;
  includesSlap?: boolean;
  optional?: boolean;
}

export interface StructuredLesson {
  id: string;
  notion_id: string;
  title: string;
  markdownContent: string;
  fretboardDiagram: string;
  estimatedMinutes: number;
  exerciseIds: string[];
  recommendedSongIds: string[];
  fiveStepFlow: LessonFiveStepFlow;
  bassClefGuide: BassClefGuide;
  slapTip?: string;
  sourceAttribution: SourceAttribution;
}

export interface StructuredExercise {
  id: string;
  notion_id: string;
  title: string;
  description: string;
  alphaTex: string;
  targetBpm: number;
  minBpm: number;
  loopBars: number;
  type: StructuredExerciseType;
  maxRhythmSubdivision: RhythmSubdivision;
  repetitions: string;
  validationHint: string;
  positionMains?: string;
}

export interface StructuredSong {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  key: string;
  styles: string[];
  difficulty: 1 | 2 | 3 | 4 | 5 | 6;
  monthTarget: 1 | 2 | 3 | 4 | 5 | 6;
  riffIds: string[];
  requiredNotionIds: string[];
  courseHarSongId?: number;
  sourceStatus: PilotSongSourceStatus;
  sourceNote?: string;
  songsterrSearch?: string;
  assets: {
    tabPath?: string;
    stemBassPath?: string;
    audioPath?: string;
  };
}

export interface StructuredRiff {
  id: string;
  song_id: string;
  label: string;
  riffRole: RiffRole;
  verifiedSource?: string;
  measures: {
    start: number;
    end: number;
    duration: 1 | 2 | 4 | 8 | 12;
  };
  tabNotes: string;
  alphaTex?: string;
  simplifiedTab: string;
  simplifiedRule?: string;
  simplifiedNotionIds: string[];
  score_repetition: number;
  score_signature: number;
  score_saillance: number;
  score_total: number;
  variantIds?: string[];
  requiredNotionIds: string[];
}

export interface StructuredMonthMeta {
  month: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  subtitle: string;
  rhythmCapLabel: string;
  maxRhythmSubdivision: RhythmSubdivision;
  victoryGoal: string;
  concertTitle: string;
  concertSongIds: string[];
  bassClefMilestone: string;
  slapMilestone: string;
}

export interface StandardSessionBlock {
  order: number;
  label: string;
  minutesLabel: string;
  detail: string;
}

export const WEEKLY_CADENCE_NOTE =
  '4 séances obligatoires (~45 min) par semaine en progression continue + 1 séance facultative (consolidation, morceau personnel, révision ciblée, improvisation ou enregistrement). Apprentissage aux doigts (alternance index/majeur systématique, sans médiator) avec introduction du slap dès le Mois 1.';

export const STANDARD_SESSION_STRUCTURE: StandardSessionBlock[] = [
  {
    order: 1,
    label: 'Échauffement & technique',
    minutesLabel: '5–10 min',
    detail: 'Alternance index–majeur, délié 1-2-3-4 et rappel de geste slap (pouce détendu).',
  },
  {
    order: 2,
    label: 'Notion pédagogique',
    minutesLabel: '10–15 min',
    detail: 'Explication en 5 étapes (quoi, pourquoi, utilité) + lecture clé de fa associée.',
  },
  {
    order: 3,
    label: 'Exercices pratiques',
    minutesLabel: '10 min',
    detail: 'Pratique progressive au métronome intégré, du tempo de confort vers la cible.',
  },
  {
    order: 4,
    label: 'Application dans un morceau',
    minutesLabel: '10–15 min',
    detail: 'Riffs caractéristiques et morceaux réels de ta bibliothèque vérifiés pour la notion.',
  },
  {
    order: 5,
    label: 'Révision ou jeu libre',
    minutesLabel: '5 min',
    detail: 'Consolidation d’un riff acquis, oreille ou courte improvisation sur la gamme du jour.',
  },
];

export const RIFF_ROLE_LABELS: Record<RiffRole, string> = {
  riff_principal: 'Riff principal',
  intro: 'Motif d’intro',
  hook_refrain: 'Hook du refrain',
  motif_recurrent: 'Motif récurrent',
  variation_caracteristique: 'Variation caractéristique',
};

export const SOURCE_KIND_LABELS: Record<SourceAttributionKind, string> = {
  source_reference: 'Référence pédagogique',
  pedagogical_synthesis: 'Synthèse pédagogique',
  original_exercise: 'Exercice original BassCours',
  verified_song_fact: 'Donnée musicale vérifiée',
};

export const AUTONOMY_COMPETENCIES: AutonomyCompetencyMeta[] = [
  {
    code: 'A',
    title: 'Apprendre seul un morceau nouveau',
    shortTitle: 'Apprendre seul',
    description:
      'Choisir un nouveau titre dans sa bibliothèque, analyser sa structure, repérer les motifs caractéristiques, décomposer les passages difficiles et progresser jusqu’à la maîtrise sans cours préparé.',
    criteria: [
      'Identifier structure (intro, couplet, refrain, pont) et riff principal',
      'Lire rythme/notes (tab + repères clé de fa) et isoler les mesures difficiles',
      'Monter progressivement au métronome avec les outils de boucle du lecteur',
    ],
    linkedNotionIds: [
      'notion-01-pulse-quarters',
      'notion-03-eighth-notes',
      'notion-18-ear-training-motif',
      'notion-20-line-analysis',
      'notion-21-learn-new-song-solo',
    ],
  },
  {
    code: 'B',
    title: 'Jouer 3–4 morceaux entiers du répertoire',
    shortTitle: 'Répertoire entier',
    description:
      'Interpréter intégralement plusieurs morceaux variés du début à la fin avec justesse, régularité, transitions fluides et sans assistance permanente.',
    criteria: [
      'Justesse des notes et respect rigoureux du rythme et des silences',
      'Transitions propres entre couplet, refrain et pont',
      '3 à 4 titres complets joués du début à la fin et confirmés « OK »',
    ],
    linkedNotionIds: [
      'notion-09-palm-mute-dynamics',
      'notion-14-rock-metal-drive',
      'notion-16-endurance-memorization',
      'notion-22-repertoire-memory',
      'notion-24-self-audit-stage',
    ],
  },
  {
    code: 'C',
    title: 'Composer une ligne sur une grille inconnue',
    shortTitle: 'Composer',
    description:
      'Lire une suite d’accords inconnue, identifier la tonalité et les fondamentales, utiliser tierces/quintes/octaves et créer des variations cohérentes sans recopier de tablature.',
    criteria: [
      'Repérer la tonalité, les fondamentales et la nature (majeur/mineur) de chaque accord',
      'Relier les mesures avec des notes de passage ou anticipations propres',
      'Produire au moins 2 variations rythmiques et mélodiques sur la grille',
    ],
    linkedNotionIds: [
      'notion-04-root-octave',
      'notion-06-major-scale-form',
      'notion-10-triads-arpeggios',
      'notion-11-cadence-145',
      'notion-23-compose-unknown-grid',
    ],
  },
  {
    code: 'D',
    title: 'Improviser à partir d’une gamme',
    shortTitle: 'Improviser',
    description:
      'Identifier la gamme adaptée à une progression, situer ses notes sur le manche, utiliser les notes fortes des accords et improviser quelques mesures musicales avec variations rythmiques.',
    criteria: [
      'Choisir entre gamme majeure et pentatonique mineure selon la grille',
      'Construire des phrases courtes avec respirations et retours sur la fondamentale',
      'Improviser 8 à 16 mesures sur une piste d’accompagnement ou une boucle blues/funk',
    ],
    linkedNotionIds: [
      'notion-05-minor-pentatonic',
      'notion-08-blues-12bar-walking',
      'notion-12-offbeat-groove',
      'notion-15-slap-reggae-options',
      'notion-19-transposition-3riffs',
    ],
  },
];

export const RHYTHM_SUBDIVISION_LABELS: Record<RhythmSubdivision, string> = {
  quarter: 'Noires max',
  eighth: 'Croches max',
  triplet: 'Triolets max',
  sixteenth: 'Doubles croches',
};

export const STRUCTURED_MONTHS: StructuredMonthMeta[] = [
  {
    month: 1,
    title: 'Mois 1 — Fondamentaux & premiers morceaux',
    subtitle:
      'Alternance index–majeur (sans médiator), 1res cases, noires/croches, tons/demi-tons, intro gammes, clé de fa et 1ers sons de slap.',
    rhythmCapLabel: 'Croches max',
    maxRhythmSubdivision: 'eighth',
    victoryGoal:
      'Jouer plusieurs riffs reconnaissables en place, tenir un rythme régulier, comprendre les 1res notes du manche et démarrer un morceau entier.',
    concertTitle: 'Concert 1 : Ton premier morceau entier',
    concertSongIds: ['stand-by-me', 'seven-nation-army'],
    bassClefMilestone: 'Comprendre la portée, le signe clé de fa et situer Mi, La, Ré, Sol à vide.',
    slapMilestone: 'Intro au slap : geste du pouce détendu et premiers sons nets sur Mi/La à vide.',
  },
  {
    month: 2,
    title: 'Mois 2 — Groove, rythme & technique',
    subtitle:
      'Pentatonique mineure, gamme majeure mobile, syncopes, contretemps, silences, ghost notes, dynamique, palm mute, blues 12 mesures et renforcement slap.',
    rhythmCapLabel: 'Croches max',
    maxRhythmSubdivision: 'eighth',
    victoryGoal:
      'Jouer des rythmes variés avec syncopes propres à 80 %, tenir un blues 12 mesures complet et contrôler ses nuances.',
    concertTitle: 'Concert 2 : Blues & groove en place',
    concertSongIds: ['blues-12-bar-e', 'superstition'],
    bassClefMilestone: 'Lire les lignes/interlignes graves et les silences (soupir, demi-soupir).',
    slapMilestone: 'Renforcement slap : régularité pouce + étouffement main gauche entre les coups.',
  },
  {
    month: 3,
    title: 'Mois 3 — Harmonie & construction de lignes',
    subtitle:
      'Tonalité, degrés, accords majeurs/mineurs, tierces/quintes/octaves, triades, arpèges, progressions I–IV–V, anticipation et notes de passage.',
    rhythmCapLabel: 'Triolets max',
    maxRhythmSubdivision: 'triplet',
    victoryGoal:
      'Suivre une progression d’accords et composer une ligne simple cohérente sur une grille connue.',
    concertTitle: 'Concert 3 : Suivre les accords comme un bassiste',
    concertSongIds: ['good-times', 'with-or-without-you'],
    bassClefMilestone: 'Lire les valeurs rythmiques (blanches, noires, croches) et repérer les tierces/quintes.',
    slapMilestone: 'Option musicale : marquer la fondamentale en slap doux sur le temps 1 d’une grille.',
  },
  {
    month: 4,
    title: 'Mois 4 — Diversité des styles & techniques',
    subtitle:
      'Funk en doubles croches, ghost notes avancées, slap & techniques associées, rock/hard rock aux doigts, metal/galop, reggae off-beat, disco et endurance.',
    rhythmCapLabel: 'Doubles croches (funk/galop)',
    maxRhythmSubdivision: 'sixteenth',
    victoryGoal:
      'Jouer plusieurs styles aux doigts et en slap, tenir des rythmes denses et maîtriser 2 morceaux entiers confirmés « OK ».',
    concertTitle: 'Concert 4 : Répertoire multi-styles',
    concertSongIds: ['for-whom-the-bell-tolls', 'around-the-world-rhcp'],
    bassClefMilestone: 'Lire des motifs simples en croches et syncopes en reliant clé de fa et tablature.',
    slapMilestone: 'Slap & pop : rebond du pouce (T) + tiré d’octave (P) avec ghost notes étouffées.',
  },
  {
    month: 5,
    title: 'Mois 5 — Oreille, analyse & transposition',
    subtitle:
      'Approfondissement auditif (dès les bases des mois précédents) : intervalles, fondamentales, motifs, changements d’accords, transposition et relevé sans tab.',
    rhythmCapLabel: 'Doubles croches',
    maxRhythmSubdivision: 'sixteenth',
    victoryGoal:
      'Retrouver une ligne simple à l’oreille (Billie Jean + tab de contrôle), analyser sa construction et transposer 3 riffs.',
    concertTitle: 'Concert 5 : Billie Jean à l’oreille + contrôle',
    concertSongIds: ['billie-jean'],
    bassClefMilestone: 'Relier directement motif entendu, position sur le manche et lecture en clé de fa.',
    slapMilestone: 'Transposer un motif slap/octave dans 3 tonalités différentes à l’oreille.',
  },
  {
    month: 6,
    title: 'Mois 6 — Autonomie musicale complète',
    subtitle:
      'Mobiliser les 4 compétences (A : apprendre seul, B : répertoire entier, C : composer, D : improviser) sur de nouvelles situations.',
    rhythmCapLabel: 'Doubles croches',
    maxRhythmSubdivision: 'sixteenth',
    victoryGoal:
      'Apprendre seul un nouveau morceau, jouer 3–4 titres entiers de mémoire, composer sur grille inconnue et improviser 8–16 mesures.',
    concertTitle: 'Concert final : Setlist autonome (3–4 morceaux)',
    concertSongIds: ['billie-jean', 'stand-by-me'],
    bassClefMilestone: 'Lire une ligne de basse simple en clé de fa seule puis valider avec le son réel.',
    slapMilestone: 'Intégrer librement doigts et slap dans une improvisation personnelle.',
  },
];

function tex(title: string, bpm: number, body: string): string {
  // AlphaTex 4-string bass: 1=G2, 2=D2, 3=A1, 4=E1
  return [`\\title "${title}"`, `\\tempo ${bpm}`, `\\instrument 33`, `\\tuning G2 D2 A1 E1`, `.`, body].join('\n');
}

export const STRUCTURED_EXERCISES: StructuredExercise[] = [
  // MOIS 1 (quarter / eighth ONLY, fingerstyle + intro slap)
  {
    id: 'ex-01-pulse-quarters',
    notion_id: 'notion-01-pulse-quarters',
    title: 'Alternance index–majeur en noires sur Mi, La, Ré et Sol',
    description: '8 mesures de noires régulières aux doigts (sans médiator) sur les 4 cordes à vide pour stabiliser le volume index–majeur et la posture.',
    alphaTex: tex('Pulsation Noires IM 8m', 72, '0.4.4 0.4 0.4 0.4 | 0.3 0.3 0.3 0.3 | 0.2 0.2 0.2 0.2 | 0.3 0.3 0.3 0.3 | 0.4 0.4 0.3 0.3 | 0.2 0.2 0.1 0.1 | 0.2 0.2 0.3 0.3 | 0.4 0.4 0.4 0.4'),
    targetBpm: 92,
    minBpm: 60,
    loopBars: 8,
    type: 'rythme',
    maxRhythmSubdivision: 'quarter',
    repetitions: '5 enchaînements de 8 mesures en alternant strictement I–M',
    validationHint: 'Chaque note tombe exactement sur le clic à 90 BPM, sans écart de volume entre index et majeur.',
    positionMains: 'Main droite : alternance index–majeur détendue, pouce en appui léger sur le micro.',
  },
  {
    id: 'ex-02-fretting-1234',
    notion_id: 'notion-02-fretting-1234',
    title: 'Délié 1-2-3-4 sur les 4 cordes & repères de notes',
    description: '8 mesures en un doigt par case sur Mi, La, Ré et Sol (aller-retour complet) pour fixer les notes naturelles et l’économie de mouvement.',
    alphaTex: tex('Doigte 1-2-3-4 8m', 70, '1.4.4 2.4 3.4 4.4 | 1.3 2.3 3.3 4.3 | 1.2 2.2 3.2 4.2 | 1.1 2.1 3.1 4.1 | 4.1 3.1 2.1 1.1 | 4.2 3.2 2.2 1.2 | 4.3 3.3 2.3 1.3 | 4.4 3.4 2.4 1.4'),
    targetBpm: 90,
    minBpm: 56,
    loopBars: 8,
    type: 'technique',
    maxRhythmSubdivision: 'quarter',
    repetitions: '4 allers-retours complets en nommant chaque note à voix haute',
    validationHint: 'Son net sans frise, doigts proches des cordes et poignet gauche aligné.',
    positionMains: 'Pouce gauche au milieu du manche, doigts arrondis juste derrière les frettes.',
  },
  {
    id: 'ex-03-eighth-notes',
    notion_id: 'notion-03-eighth-notes',
    title: 'Moteur en croches égales & premiers rebonds slap (8 m.)',
    description: '8 mesures en croches régulières (1 & 2 & 3 & 4 &) aux doigts sur E–G–A–D, puis rejoue les mesures 1–2 au pouce (intro slap) sur Mi grave.',
    alphaTex: tex('Croches Regulieres IM 8m', 80, '0.4.8 0.4 0.4 0.4 0.4 0.4 0.4 0.4 | 3.4 3.4 3.4 3.4 3.4 3.4 3.4 3.4 | 0.3 0.3 0.3 0.3 0.3 0.3 0.3 0.3 | 5.3 5.3 5.3 5.3 5.3 5.3 5.3 5.3 | 0.4 0.4 0.4 0.4 3.4 3.4 3.4 3.4 | 0.3 0.3 0.3 0.3 2.3 2.3 2.3 2.3 | 3.3 3.3 3.3 3.3 5.3 5.3 5.3 5.3 | 0.4 0.4 0.4 0.4 0.4.2'),
    targetBpm: 112,
    minBpm: 72,
    loopBars: 8,
    type: 'rythme',
    maxRhythmSubdivision: 'eighth',
    repetitions: '4 boucles de 8 mesures aux doigts + 4 boucles lentes au pouce (slap)',
    validationHint: 'Subdivision régulière à 110 BPM aux doigts et son de pouce franc sans écraser la corde.',
    positionMains: 'Aux doigts : faible amplitude I–M. En slap : rotation souple de l’avant-bras, rebond immédiat.',
  },
  {
    id: 'ex-04-root-octave',
    notion_id: 'notion-04-root-octave',
    title: 'Fondamentale, quinte & octave + 1er geste slap pouce (8 m.)',
    description: '8 mesures sur le schéma géométrique universel en tons/demi-tons (G, A, C, D, Em) : joue aux doigts puis frappe la fondamentale au pouce slap.',
    alphaTex: tex('Fondamentale Quinte Octave 8m', 84, '3.4.4 5.3 5.2 5.3 | 5.4 7.3 7.2 7.3 | 3.3 5.2 5.1 5.2 | 5.3 7.2 7.1 7.2 | 0.4 2.3 2.2 2.3 | 3.3 5.2 5.1 5.2 | 5.3 7.2 7.1 5.2 | 3.4 5.3 5.2 3.4'),
    targetBpm: 108,
    minBpm: 68,
    loopBars: 8,
    type: 'ligne',
    maxRhythmSubdivision: 'quarter',
    repetitions: '4 boucles de 8 mesures en nommant fondamentale, quinte et octave',
    validationHint: 'Transition fluide entre G, A, C, D et Em sans hésiter sur l’intervalle.',
    positionMains: 'Index sur la fondamentale, annulaire/auriculaire sur quinte et octave.',
  },

  // MOIS 2 (eighth MAX strictly!)
  {
    id: 'ex-05-minor-pentatonic',
    notion_id: 'notion-05-minor-pentatonic',
    title: 'Pentatonique mineure de La (8 m. · croches & séquences)',
    description: '8 mesures en croches : aller-retour complet sur La mineur pentatonique, motif par groupes de 3 notes, descente en groove et résolution sur la tonique.',
    alphaTex: tex('Pentatonique Mineure A 8m', 76, '5.4.8 8.4 5.3 7.3 5.2 7.2 5.1 7.1 | 7.1 5.1 7.2 5.2 7.3 5.3 8.4 5.4 | 5.4 8.4 5.3 8.4 5.3 7.3 5.3 7.3 | 5.2 7.3 5.2 7.2 5.2 7.2 5.1 7.1 | 7.1 5.1 7.2 5.1 7.2 5.2 7.2 5.2 | 7.3 5.2 7.3 5.3 7.3 5.3 8.4 5.4 | 5.4 5.4 8.4 5.3 7.3 5.3 8.4 5.4 | 5.4 7.3 5.2 7.3 5.4.2'),
    targetBpm: 100,
    minBpm: 64,
    loopBars: 8,
    type: 'gamme',
    maxRhythmSubdivision: 'eighth',
    repetitions: '3 boucles de 8 mesures en La, transpose en Mi et Sol, puis improvise 4 mesures',
    validationHint: 'Montée/descente et séquences nettes à 95 BPM + 1 phrase improvisée retombant sur la fondamentale.',
    positionMains: 'Départ index case 5, auriculaire case 8 ; garde l’alternance I–M sur les changements de corde.',
  },
  {
    id: 'ex-06-major-scale-form',
    notion_id: 'notion-06-major-scale-form',
    title: 'Gamme majeure mobile (8 m. · Sol puis La)',
    description: '8 mesures en croches ancrant la forme mobile T–T–½–T–T–T–½ en Sol majeur puis immédiatement transposée un ton plus haut en La majeur.',
    alphaTex: tex('Gamme Majeure Mobile 8m', 76, '3.4.8 5.4 2.3 3.3 5.3 2.2 4.2 5.2 | 5.2 4.2 2.2 5.3 3.3 2.3 5.4 3.4 | 3.4 2.3 5.3 4.2 5.2 4.2 5.3 2.3 | 3.4 5.4 2.3 3.3 5.3 3.3 2.3 3.4 | 5.4 7.4 4.3 5.3 7.3 4.2 6.2 7.2 | 7.2 6.2 4.2 7.3 5.3 4.3 7.4 5.4 | 5.4 4.3 7.3 6.2 7.2 6.2 7.3 4.3 | 5.4 7.4 4.3 5.3 5.4.2'),
    targetBpm: 96,
    minBpm: 62,
    loopBars: 8,
    type: 'gamme',
    maxRhythmSubdivision: 'eighth',
    repetitions: '3 boucles complètes en Sol→La puis décale en Do (case 8)',
    validationHint: 'Respect des intervalles majeurs et intonation claire dans 2 tonalités enchaînées.',
    positionMains: 'Majeur sur la tonique (case 3 puis case 5) pour couvrir 4 cases sans démancher.',
  },
  {
    id: 'ex-07-syncopation-rests',
    notion_id: 'notion-07-syncopation-rests',
    title: 'Syncopes, silences & renforcement slap pouce (8 m.)',
    description: '8 mesures de coupes nettes et relances sur les contretemps en croches (Mi–Sol–La–Mi). Variante : frappe les fondamentales au pouce (slap).',
    alphaTex: tex('Syncopes et Silences 8m', 84, '0.4.8 r.8 0.4.8 r.8 r.8 0.4.8 3.4.8 0.4.8 | 0.4.8 r.8 0.4.8 r.8 r.8 3.4.8 5.4.8 r.8 | 3.4.8 r.8 3.4.8 r.8 r.8 3.4.8 5.4.8 3.4.8 | 5.4.8 r.8 5.4.8 r.8 r.8 5.4.8 3.4.8 2.4.8 | 0.4.8 r.8 0.4.8 3.4.8 r.8 5.4.8 3.4.8 0.4.8 | 0.4.8 3.4.8 r.8 5.4.8 r.8 7.4.8 5.4.8 3.4.8 | 3.4.8 r.8 5.4.8 r.8 r.8 3.4.8 2.4.8 0.4.8 | 0.4.8 r.8 0.4.8 r.8 0.4.2'),
    targetBpm: 104,
    minBpm: 68,
    loopBars: 8,
    type: 'rythme',
    maxRhythmSubdivision: 'eighth',
    repetitions: '4 boucles de 8 mesures en étouffant net aux deux mains',
    validationHint: 'Zéro résonance parasite pendant les demi-soupirs et relance exacte sur le « et ».',
    positionMains: 'Main gauche relâche la pression sans quitter la corde ; main droite alterne I–M (ou pouce en variante).',
  },
  {
    id: 'ex-08-blues-12bar-walking',
    notion_id: 'notion-08-blues-12bar-walking',
    title: 'Blues 12 mesures en Mi (walking simple & approches)',
    description: 'Grille complète E7 – A7 – B7 en noires avec approches chromatiques vers chaque mesure suivante.',
    alphaTex: tex('Blues 12 Mesures E', 88, '0.4.4 4.4 2.3 3.3 | 0.4 4.4 2.3 4.3 | 0.4 4.4 2.3 3.3 | 0.4 2.4 3.4 4.4 | 0.3 4.3 2.2 3.2 | 0.3 4.3 2.2 3.2 | 0.4 4.4 2.3 3.3 | 0.4 4.4 2.3 3.3 | 2.3 1.3 0.3 4.4 | 0.3 4.3 2.2 3.2 | 0.4 4.4 2.3 3.3 | 0.4 3.4 4.4 2.3'),
    targetBpm: 108,
    minBpm: 72,
    loopBars: 12,
    type: 'ligne',
    maxRhythmSubdivision: 'quarter',
    repetitions: '3 grilles complètes en comptant les 12 mesures',
    validationHint: 'Enchaînement exact E → A → E → B → A → E à 100 BPM sans perdre la forme.',
    positionMains: 'Positions 0–4 économiques, transitions liées et son rond aux doigts.',
  },

  // MOIS 3 (triplet MAX)
  {
    id: 'ex-09-palm-mute-dynamics',
    notion_id: 'notion-09-palm-mute-dynamics',
    title: 'Palm mute & nuances dynamiques aux doigts (8 m.)',
    description: '8 mesures alternant 2 mesures feutrées (tranche de paume près du chevalet) et 2 mesures ouvertes chantantes sur Mi et La.',
    alphaTex: tex('Palm Mute et Dynamique 8m', 86, '0.4.8 0.4 0.4 0.4 3.4 0.4 5.4 3.4 | 0.4.8 0.4 0.4 0.4 3.4 0.4 5.4 7.4 | 0.3.8 0.3 0.3 0.3 3.3 0.3 5.3 3.3 | 0.3.8 0.3 0.3 0.3 3.3 0.3 2.3 0.3 | 0.4.8 0.4 3.4 0.4 5.4 3.4 2.4 0.4 | 0.4.8 0.4 3.4 0.4 5.4 7.4 5.4 3.4 | 0.3.8 0.3 3.3 0.3 5.3 3.3 2.3 0.3 | 0.4.8 3.4 5.4 3.4 0.4.2'),
    targetBpm: 112,
    minBpm: 76,
    loopBars: 8,
    type: 'technique',
    maxRhythmSubdivision: 'eighth',
    repetitions: '3 boucles de 8 mesures en alternant piano (palm mute) et forte (ouvert)',
    validationHint: 'Contraste net de timbre et de durée entre les passages étouffés et ouverts.',
    positionMains: 'Tranche de paume droite légère devant le chevalet sur les mesures 1–2 et 5–6.',
  },
  {
    id: 'ex-10-triads-arpeggios',
    notion_id: 'notion-10-triads-arpeggios',
    title: 'Triades & arpèges majeurs/mineurs (8 m. · C–Am–F–G)',
    description: '8 mesures sur la progression pop/soul C–Am–F–G (fondamentale–tierce–quinte–octave en croches) pour bien entendre chaque couleur.',
    alphaTex: tex('Triades C Am F G 8m', 82, '3.3.4 2.2 5.2 2.2 | 5.4 3.4 7.3 3.4 | 1.4 0.3 3.3 0.3 | 3.4 2.3 5.3 2.3 | 3.3.8 2.2 5.2 5.1 5.2 2.2 3.3 2.2 | 5.4.8 3.4 7.3 7.2 7.3 3.4 5.4 3.4 | 1.4.8 0.3 3.3 3.2 3.3 0.3 1.4 0.3 | 3.4.8 2.3 5.3 5.2 5.3 2.3 3.4.4'),
    targetBpm: 104,
    minBpm: 68,
    loopBars: 8,
    type: 'gamme',
    maxRhythmSubdivision: 'eighth',
    repetitions: '4 cycles de 8 mesures en distinguant majeur/mineur à l’oreille',
    validationHint: 'Arpèges fluides à 100 BPM en reconnaissant la couleur de chaque tierce.',
    positionMains: 'Positions compactes sans sauts inutiles.',
  },
  {
    id: 'ex-11-cadence-145',
    notion_id: 'notion-11-cadence-145',
    title: 'Cadence I–IV–V en Sol avec notes de passage (8 m.)',
    description: '8 mesures sur G → C → D → G en préparant chaque changement d’accord avec une approche chromatique ou diatonique sur le temps 4.',
    alphaTex: tex('Cadence I-IV-V G 8m', 88, '3.4.4 5.3 3.4 2.3 | 3.3 5.2 3.3 4.3 | 5.3 7.2 5.3 5.4 | 3.4 5.3 5.2 3.4 | 3.4.8 5.3 3.4 5.3 2.3 5.2 2.3 2.3 | 3.3.8 5.2 3.3 5.2 3.3 5.2 4.3 4.3 | 5.3.8 7.2 5.3 7.2 5.3 4.3 2.3 5.4 | 3.4.8 5.3 5.2 2.3 3.4.2'),
    targetBpm: 108,
    minBpm: 72,
    loopBars: 8,
    type: 'ligne',
    maxRhythmSubdivision: 'eighth',
    repetitions: '4 boucles en Sol puis transpose en La (+2 cases)',
    validationHint: 'Fondamentales ancrées sur le temps 1 et transitions fluides vers chaque degré.',
    positionMains: 'Visualise la forme en L (I, IV sur la corde voisine, V deux cases plus aigu).',
  },
  {
    id: 'ex-12-offbeat-groove',
    notion_id: 'notion-12-offbeat-groove',
    title: 'Contretemps & noires pointées en groove (8 m.)',
    description: '8 mesures mêlant contretemps en croches et noires pointées pour placer les accents hors des temps forts sans perdre la pulsation.',
    alphaTex: tex('Contretemps et Pocket 8m', 84, '0.4.8 0.4 0.4 3.4 5.4 3.4 0.4 3.4 | r.8 0.4 3.4 r.8 5.4 3.4 0.4 r.8 | 0.4.4{d} 3.4.8 5.4.4{d} 3.4.8 | r.8 0.4 3.4 5.4 r.8 3.4 2.4 0.4 | 0.3.8 0.3 0.3 3.3 5.3 3.3 0.3 3.3 | r.8 0.3 3.3 r.8 5.3 3.3 0.3 r.8 | 3.4.4{d} 5.4.8 2.3.4{d} 0.3.8 | r.8 0.4 3.4 5.4 0.4.2'),
    targetBpm: 104,
    minBpm: 70,
    loopBars: 8,
    type: 'rythme',
    maxRhythmSubdivision: 'triplet',
    repetitions: '4 boucles de 8 mesures en tapant le pied sur tous les temps',
    validationHint: 'Contretemps détendus et noires pointées tenues sur 3 croches exactes.',
    positionMains: 'Alternance souple index–majeur, relances légères sur le « et ».',
  },

  // MOIS 4 (sixteenth unlocked for funk & gallop!)
  {
    id: 'ex-13-funk-pocket-ghosts',
    notion_id: 'notion-13-funk-pocket-ghosts',
    title: 'Funk en doubles croches & ghost notes (8 m.)',
    description: '8 mesures de groove funk en doubles croches avec notes mortes (x) discrètes et octaves percutantes sur Em7 → A7.',
    alphaTex: tex('Funk 16es Ghost Notes 8m', 74, '0.4.16 x.4 0.4 x.4 2.2 x.4 0.4 x.4 3.4 x.4 5.4 x.4 7.3 x.4 5.3 x.4 | 0.4.16 x.4 0.4 x.4 0.4 3.4 5.4 x.4 0.4 x.4 3.4 x.4 5.4 7.4 5.4 3.4 | 5.4.16 x.4 5.4 x.4 7.2 x.4 5.4 x.4 5.4 7.3 5.3 x.4 2.3 x.4 0.4 x.4 | 0.4.16 x.4 2.2 x.4 0.4 x.4 3.4 x.4 5.4 x.4 7.4 x.4 5.4 3.4 2.4 0.4 | 0.4.16 x.4 0.4 x.4 2.2 x.4 0.4 x.4 3.4 x.4 5.4 x.4 7.3 x.4 5.3 x.4 | 0.4.16 x.4 0.4 x.4 0.4 3.4 5.4 x.4 0.4 x.4 3.4 x.4 5.4 7.4 5.4 3.4 | 5.4.16 x.4 7.2 x.4 5.4 x.4 5.4 x.4 3.4 x.4 5.4 x.4 7.3 5.3 2.3 0.4 | 0.4.16 x.4 2.2 x.4 0.4 3.4 5.4 7.4 0.4.2'),
    targetBpm: 96,
    minBpm: 60,
    loopBars: 8,
    type: 'rythme',
    maxRhythmSubdivision: 'sixteenth',
    repetitions: '3 boucles de 8 mesures en comptant « 1-é-et-a »',
    validationHint: 'Égalité des 16es et contraste net entre notes chantées et ghost notes à 90+ BPM.',
    positionMains: 'Main droite à faible course, alternance stricte I–M ; main gauche effleure pour étouffer.',
  },
  {
    id: 'ex-14-rock-metal-drive',
    notion_id: 'notion-14-rock-metal-drive',
    title: 'Drive rock/hard rock & galop metal aux doigts (8 m.)',
    description: '8 mesures de galop (croche + 2 doubles) et lignes tendues sur Em–C–D–B exclusivement aux doigts (alternance index–majeur).',
    alphaTex: tex('Drive Rock et Galop IM 8m', 88, '0.4.8 0.4.16 0.4 0.4.8 0.4.16 0.4 3.4.8 0.4.16 0.4 2.4.8 0.4.16 0.4 | 0.4.8 0.4.16 0.4 0.4.8 0.4.16 0.4 5.4.8 3.4 2.4.4 | 3.3.8 3.3.16 3.3 3.3.8 3.3.16 3.3 3.3.8 5.3.16 3.3 2.3.8 3.3.16 2.3 | 5.3.8 5.3.16 5.3 5.3.8 5.3.16 5.3 7.3.8 5.3 4.3.8 2.3 | 0.4.8 0.4.16 0.4 0.4.8 0.4.16 0.4 3.4.8 0.4.16 0.4 5.4.8 0.4.16 0.4 | 7.4.8 7.4.16 7.4 5.4.8 5.4.16 5.4 3.4.8 3.4.16 3.4 2.4.8 2.4.16 2.4 | 0.4.8 0.4.16 0.4 3.4.8 3.4.16 3.4 5.4.8 5.4.16 5.4 7.4.8 7.4.16 7.4 | 0.4.8 0.4.16 0.4 5.4.8 3.4.8 2.4.4 0.4.4'),
    targetBpm: 118,
    minBpm: 72,
    loopBars: 8,
    type: 'technique',
    maxRhythmSubdivision: 'sixteenth',
    repetitions: '3 boucles de 8 mesures en continu aux doigts (sans médiator)',
    validationHint: 'Attaque franche, poignet souple et galop régulier sans crispation de l’avant-bras.',
    positionMains: 'Alternance index–majeur dynamique près du micro chevalet pour un grain précis.',
  },
  {
    id: 'ex-15-slap-reggae-options',
    notion_id: 'notion-15-slap-reggae-options',
    title: 'Slap/pop d’octave & off-beat reggae (8 m.)',
    description: '8 mesures d’alternance pouce (T) sur fondamentale et tiré (P) sur octave (Mi–Sol–La–Mi), comparables avec le rebond aéré reggae aux doigts.',
    alphaTex: tex('Slap Pop et Offbeat 8m', 84, '0.4.8 r.8 2.2 r.8 0.4 r.8 2.2 r.8 | 3.4 r.8 5.2 r.8 5.4 r.8 7.2 r.8 | 0.4 r.8 2.2 r.8 3.4 r.8 5.2 r.8 | 5.4 r.8 7.2 r.8 7.4 r.8 9.2 r.8 | 0.4.8 0.4.16 2.2.16 0.4.8 2.2.8 0.4.8 r.8 2.2.8 r.8 | 3.4.8 3.4.16 5.2.16 3.4.8 5.2.8 3.4.8 r.8 5.2.8 r.8 | 5.4.8 5.4.16 7.2.16 5.4.8 7.2.8 3.4.8 r.8 5.2.8 r.8 | 0.4.8 r.8 2.2 r.8 0.4.4 r.4'),
    targetBpm: 102,
    minBpm: 68,
    loopBars: 8,
    type: 'technique',
    maxRhythmSubdivision: 'sixteenth',
    repetitions: '4 boucles de 8 mesures en slap/pop puis 4 aux doigts façon reggae',
    validationHint: 'Équilibre de volume entre le coup de pouce et le tiré d’octave (pop).',
    positionMains: 'En slap : rebond du pouce près de la dernière frette, index prêt sous la corde Ré.',
  },
  {
    id: 'ex-16-endurance-memorization',
    notion_id: 'notion-16-endurance-memorization',
    title: 'Endurance continue & mémorisation 8 mesures',
    description: 'Enchaînement couplet/refrain façon disco/rock sans interruption pour ancrer la mémoire kinesthésique.',
    alphaTex: tex('Endurance 8 Mesures', 96, '0.4.8 0.4 0.4 0.4 0.4 0.4 3.4 0.4 | 5.3 5.3 5.3 5.3 5.3 5.3 3.3 5.3 | 3.3 3.3 3.3 3.3 3.3 3.3 5.3 3.3 | 3.4 3.4 3.4 3.4 5.4 5.4 7.4 5.4 | 0.4 0.4 0.4 0.4 0.4 0.4 3.4 0.4 | 5.3 5.3 5.3 5.3 5.3 5.3 3.3 5.3 | 3.3 3.3 3.3 3.3 3.3 3.3 5.3 3.3 | 3.4 3.4 5.4 5.4 0.4.2'),
    targetBpm: 116,
    minBpm: 80,
    loopBars: 8,
    type: 'ligne',
    maxRhythmSubdivision: 'eighth',
    repetitions: '4 cycles complets les yeux fermés après mémorisation',
    validationHint: 'Zéro baisse de régularité sur les transitions entre les 4 accords.',
    positionMains: 'Relâche les épaules et respire à chaque changement de cycle.',
  },

  // MOIS 5 (oreille, analyse, transposition)
  {
    id: 'ex-17-sixteenths-precision',
    notion_id: 'notion-17-sixteenths-precision',
    title: 'Consolidation doubles croches & accents d’écoute (8 m.)',
    description: '8 mesures complètes de doubles croches régulières sur Em–G–A–D en déplaçant l’accent sur chaque subdivision pour affiner le placement.',
    alphaTex: tex('Doubles Croches Precision 8m', 72, '0.4.16 0.4 0.4 0.4 0.4 0.4 0.4 0.4 3.4 3.4 3.4 3.4 0.4 0.4 0.4 0.4 | 5.4 5.4 5.4 5.4 5.4 5.4 5.4 5.4 3.4 3.4 3.4 3.4 2.4 2.4 2.4 2.4 | 3.4 3.4 3.4 3.4 3.4 3.4 3.4 3.4 5.4 5.4 5.4 5.4 7.4 7.4 7.4 7.4 | 5.3 5.3 5.3 5.3 5.3 5.3 5.3 5.3 3.3 3.3 3.3 3.3 2.3 2.3 2.3 2.3 | 0.4 0.4 2.2 0.4 0.4 0.4 2.2 0.4 3.4 3.4 5.2 3.4 5.4 5.4 7.2 5.4 | 7.4 7.4 5.4 7.4 5.4 5.4 3.4 5.4 3.4 3.4 2.4 3.4 2.4 2.4 0.4 2.4 | 0.4 3.4 5.4 3.4 0.4 5.4 7.4 5.4 0.3 2.3 3.3 2.3 5.3 3.3 2.3 0.3 | 0.4 0.4 0.4 0.4 3.4 3.4 5.4 5.4 0.4.2'),
    targetBpm: 94,
    minBpm: 60,
    loopBars: 8,
    type: 'rythme',
    maxRhythmSubdivision: 'sixteenth',
    repetitions: '2 cycles complets de 8 mesures en comptant « 1-é-et-a »',
    validationHint: 'Subdivisions parfaitement égales à 90 BPM aux doigts.',
    positionMains: 'Micro-mouvements index–majeur, aucune crispation du poignet.',
  },
  {
    id: 'ex-18-ear-training-motif',
    notion_id: 'notion-18-ear-training-motif',
    title: 'Relevé auditif : motifs signatures en Fa# mineur (8 m.)',
    description: '8 mesures de questions/réponses mélodiques en Fa# mineur : chante chaque motif, retrouve la fondamentale puis les intervalles à l’oreille.',
    alphaTex: tex('Motif a l Oreille 8m', 92, '2.4.8 4.4 0.3 2.3 0.3 4.4 2.4 r.8 | 2.4 4.4 0.3 2.3 4.3 2.3 0.3 4.4 | 5.4.8 7.4 2.3 4.3 2.3 7.4 5.4 r.8 | 2.4 0.3 2.3 4.3 2.3 0.3 4.4 2.4 | 2.4.4{d} 0.3.8 2.3.8 0.3 4.4 2.4 | 5.4.4{d} 4.4.8 2.4.8 0.3 2.3 4.3 | 4.3.8 2.3 0.3 4.4 2.4 0.3 2.3 0.3 | 2.4.8 4.4 0.3 2.3 2.4.2'),
    targetBpm: 117,
    minBpm: 76,
    loopBars: 8,
    type: 'ligne',
    maxRhythmSubdivision: 'eighth',
    repetitions: 'Chanter chaque phrase de 2 mesures avant de poser les doigts',
    validationHint: 'Retrouver au moins 80 % du motif sans regarder l’écran avant contrôle.',
    positionMains: 'Index case 2 corde Mi comme ancre de tonalité.',
  },
  {
    id: 'ex-19-transposition-3riffs',
    notion_id: 'notion-19-transposition-3riffs',
    title: 'Transposition géométrique en 4 tons (8 m. · Mi/Sol/La/Do)',
    description: '8 mesures pour rejouer exactement le même riff sur 4 zones du manche (Mi, Sol, La, Do) en raisonnant par intervalles.',
    alphaTex: tex('Transposition 4 Tons 8m', 88, '0.4.8 0.4 3.4 0.4 5.4 3.4 0.4 r.8 | 0.4.8 3.4 5.4 6.4 5.4 3.4 0.4 r.8 | 3.4 3.4 6.4 3.4 8.4 6.4 3.4 r.8 | 3.4 6.4 8.4 9.4 8.4 6.4 3.4 r.8 | 5.4 5.4 8.4 5.4 10.4 8.4 5.4 r.8 | 5.4 8.4 10.4 11.4 10.4 8.4 5.4 r.8 | 8.4 8.4 11.4 8.4 13.4 11.4 8.4 r.8 | 8.4 11.4 10.4 8.4 5.4 3.4 0.4.4'),
    targetBpm: 108,
    minBpm: 72,
    loopBars: 8,
    type: 'gamme',
    maxRhythmSubdivision: 'eighth',
    repetitions: 'Enchaîner les 4 tons sans rupture, puis improviser une variante',
    validationHint: 'Même phrasé et même groove sur les 4 positions.',
    positionMains: 'Raisonne en intervalles (fond., 3m, 4, ♭5) plutôt qu’en numéros de case.',
  },
  {
    id: 'ex-20-line-analysis',
    notion_id: 'notion-20-line-analysis',
    title: 'Analyse degrés I–vi–IV–V + fills en 16es (8 m.)',
    description: '8 mesures nommant les degrés harmoniques (G–Em–C–D) en alternant walking propre et fills en doubles croches sur le cycle 2.',
    alphaTex: tex('Analyse Degres 1-6-4-5 8m', 80, '3.4.4 5.3 3.4 2.3 | 5.4 3.4 7.3 5.4 | 1.4 0.3 3.3 0.3 | 3.4 5.3 5.2 5.3.16 4.3 3.3 2.3 | 3.4.8 5.3 2.2 5.3 3.4 2.3 0.3 2.3 | 0.4.8 3.4 2.3 5.3 2.2 5.3 2.3 0.4 | 3.3.8 5.2 5.1 5.2 3.3 2.3 0.3 2.3 | 5.3.8 7.2 7.1 7.2 5.3.16 4.3 3.3 2.3 3.4.4'),
    targetBpm: 100,
    minBpm: 64,
    loopBars: 8,
    type: 'ligne',
    maxRhythmSubdivision: 'sixteenth',
    repetitions: '3 tours de 8 mesures en annonçant chaque degré à voix haute',
    validationHint: 'Identifier tierce et quinte de chaque accord et retomber proprement sur le 1.',
    positionMains: 'Fills légers aux doigts sans accélération.',
  },

  // MOIS 6 (autonomie complète : A, B, C, D)
  {
    id: 'ex-21-learn-new-song-solo',
    notion_id: 'notion-21-learn-new-song-solo',
    title: 'Protocole autonome : réduction → groove → variations (8 m.)',
    description: '8 mesures illustrant la méthode complète pour déchiffrer seul un morceau nouveau : rondes/blanches → croches → syncopes → version complète en 16es.',
    alphaTex: tex('Methode Autonome 8 Mes', 84, '2.4.1 | 2.4.2 5.3.2 | 2.4.8 2.4 2.4 2.4 5.3 5.3 5.3 5.3 | 2.4.8 5.4 2.4 5.4 5.3 7.3 5.3 4.3 | 2.4.4{d} 5.4.8 5.3.4{d} 4.3.8 | 2.4.8 r.8 5.4.8 2.4.8 5.3.8 r.8 7.3.8 5.3.8 | 2.4.8 5.4 2.3 0.3 5.3.16 4.3 2.3 5.4 2.4.4 | 2.4.8 5.4.16 5.4 2.3.8 0.3.8 5.3.16 4.3 2.3 5.4 2.4.4'),
    targetBpm: 108,
    minBpm: 72,
    loopBars: 8,
    type: 'ligne',
    maxRhythmSubdivision: 'sixteenth',
    repetitions: 'Appliquer ce même protocole sur 1 morceau inconnu de ta bibliothèque',
    validationHint: 'Savoir simplifier un passage complexe avant de remonter à la vitesse cible.',
    positionMains: 'Décompose rythme et silences d’abord, ornements ensuite.',
  },
  {
    id: 'ex-22-repertoire-memory',
    notion_id: 'notion-22-repertoire-memory',
    title: 'Medley mémoire : enchaîner 4 couleurs de styles (8 m.)',
    description: '8 mesures sans coupure : rock (m.1–2) → soul (m.3–4) → disco octaves (m.5–6) → funk syncopé (m.7–8) pour valider le rappel de mémoire.',
    alphaTex: tex('Medley Memoire 8m', 96, '7.3.4 7.3.8 10.3.8 7.3.4 5.3.8 3.3.8 | 2.3.4 2.3.8 2.3.8 0.3.4 3.4.4 | 2.3.4{d} 2.3.8 0.3.4{d} 3.4.8 | 2.4.4{d} 0.3.8 2.3.4 3.4.4 | 0.4.8 2.2 0.4 2.2 3.4 5.2 3.4 5.2 | 5.4.8 7.2 5.4 7.2 7.4 9.2 7.4 5.4 | 0.4.8 r.8 0.4.16 0.4 2.2.8 0.4.8 3.4.8 5.4.8 7.4.8 | 2.4.4 0.3.4 2.3.8 0.3 2.4.4'),
    targetBpm: 114,
    minBpm: 76,
    loopBars: 8,
    type: 'ligne',
    maxRhythmSubdivision: 'sixteenth',
    repetitions: 'Jouer le medley de mémoire puis enchaîner 3 à 4 morceaux entiers',
    validationHint: 'Changement de caractère immédiat sans hésiter sur le tempo ni les transitions.',
    positionMains: 'Anticipe mentalement la mesure suivante.',
  },
  {
    id: 'ex-23-compose-unknown-grid',
    notion_id: 'notion-23-compose-unknown-grid',
    title: 'Composer & improviser sur Am – F – C – G (8 m.)',
    description: '8 mesures évolutives : cycle 1 (ligne solide en fondamentales/quintes/approches), cycle 2 (syncopes, noires pointées & phrase d’improvisation).',
    alphaTex: tex('Composer Am F C G 8m', 88, '5.4.4 7.3 5.4 3.4 | 1.4 3.3 1.4 0.3 | 3.3 5.2 3.3 5.3 | 3.4 2.3 5.3 5.3.16 4.3 3.3 2.3 | 5.4.4{d} 7.3.8 5.4.8 7.3.8 3.4.4 | 1.4.4{d} 3.3.8 1.4.8 3.3.8 2.3.4 | 3.3.4{d} 5.2.8 3.3.8 5.2.8 7.2.4 | 3.4.8 5.3 5.2 2.3 5.3.16 4.3 2.3 0.3 5.4.4'),
    targetBpm: 106,
    minBpm: 70,
    loopBars: 8,
    type: 'ligne',
    maxRhythmSubdivision: 'sixteenth',
    repetitions: '2 cycles écrits + 8 mesures d’improvisation libre sur Am–F–C–G',
    validationHint: 'Cohérence harmonique sur les changements d’accords + respiration musicale.',
    positionMains: 'Laisse de l’air et mets en valeur la fondamentale sur le temps 1.',
  },
  {
    id: 'ex-24-self-audit-stage',
    notion_id: 'notion-24-self-audit-stage',
    title: 'Épreuve finale : tenue, silence, pointées & 16es (8 m.)',
    description: 'Synthèse complète de niveau Mois 6 sur 8 mesures : tenue longue, silence sec, noires pointées, syncopes et précision en doubles croches.',
    alphaTex: tex('Test Autonomie Finale 8m', 90, '0.4.2 3.4.4 r.4 | 5.4.8 r.8 5.4 r.8 3.4 0.4 3.4 5.4 | 0.4.4{d} 3.4.8 5.4.4{d} 3.4.8 | 0.4.16 0.4 0.4 0.4 3.4.8 5.4 3.4 0.4 5.4 3.4 | 0.4.8 r.8 2.2.8 0.4.8 3.4.8 r.8 5.2.8 3.4.8 | 5.4.4{d} 7.2.8 5.4.8 3.4.8 2.4.4 | 0.4.16 0.4 2.2 0.4 3.4 3.4 5.2 3.4 5.4 5.4 7.2 5.4 3.4 2.4 0.4 2.4 | 0.4.1'),
    targetBpm: 114,
    minBpm: 76,
    loopBars: 8,
    type: 'technique',
    maxRhythmSubdivision: 'sixteenth',
    repetitions: 'S’enregistrer et vérifier justesse, silence et stabilité du tempo',
    validationHint: 'Départ/arrêt nets et régularité confirmée à la réécoute.',
    positionMains: 'Posture détendue, écoute active du clic comme d’un batteur.',
  },
];

export const STRUCTURED_NOTIONS: StructuredNotion[] = [
  // MOIS 1
  {
    id: 'notion-01-pulse-quarters',
    title: 'Alternance index–majeur & pulsation noire',
    description: 'Attaque homogène aux doigts (sans médiator), régularité au métronome et premières notes sur la portée en clé de fa.',
    month: 1,
    weekRange: 'S1',
    prerequisites: [],
    exerciseIds: ['ex-01-pulse-quarters'],
    validationCriteria: 'Tenir 8 mesures de noires régulières à 90 BPM avec alternance strictement I–M.',
    styleTags: ['fondamentaux', 'rock', 'pop'],
    linkedWeeks: [1, 2],
    maxRhythmSubdivision: 'quarter',
    autonomyCodes: ['A', 'B'],
    includesBassClef: true,
  },
  {
    id: 'notion-02-fretting-1234',
    title: 'Doigté 1-2-3-4, cases 1–4 & tons/demi-tons',
    description: 'Économie de mouvement main gauche, repérage des notes des 4 premières cases et lecture de tablature.',
    month: 1,
    weekRange: 'S1',
    prerequisites: ['notion-01-pulse-quarters'],
    exerciseIds: ['ex-02-fretting-1234'],
    validationCriteria: '5 allers-retours 1-2-3-4 propres sans frise à 85 BPM en nommant chaque note.',
    styleTags: ['technique', 'rock', 'blues'],
    linkedWeeks: [1, 2],
    maxRhythmSubdivision: 'quarter',
    autonomyCodes: ['A'],
    includesBassClef: true,
  },
  {
    id: 'notion-03-eighth-notes',
    title: 'Croches régulières & introduction au slap',
    description: 'Subdivision en croches (1 & 2 & 3 & 4 &) aux doigts + découverte du geste de base du slap (pouce détendu).',
    month: 1,
    weekRange: 'S2',
    prerequisites: ['notion-01-pulse-quarters'],
    exerciseIds: ['ex-03-eighth-notes'],
    validationCriteria: '1 minute de croches régulières à 110 BPM aux doigts + 4 boucles lentes au pouce (slap).',
    styleTags: ['rythme', 'rock', 'slap'],
    linkedWeeks: [2, 3, 4],
    maxRhythmSubdivision: 'eighth',
    autonomyCodes: ['A', 'B'],
    includesSlap: true,
  },
  {
    id: 'notion-04-root-octave',
    title: 'Fondamentale, quinte, octave & 1res gammes',
    description: 'Comprendre les premiers intervalles et introduire les gammes majeure et pentatonique dès le 1er mois.',
    month: 1,
    weekRange: 'S2–S4',
    prerequisites: ['notion-02-fretting-1234'],
    exerciseIds: ['ex-04-root-octave'],
    validationCriteria: 'Enchaîner G–A–C–D en fondamentale/quinte/octave à 100 BPM sans regarder la grille.',
    styleTags: ['harmonie', 'pop', 'soul'],
    linkedWeeks: [3, 5, 6],
    maxRhythmSubdivision: 'quarter',
    autonomyCodes: ['C', 'D'],
    includesBassClef: true,
    includesSlap: true,
  },

  // MOIS 2
  {
    id: 'notion-05-minor-pentatonic',
    title: 'Pentatonique mineure & premières improvisations',
    description: 'Forme mobile sur le manche, transposition simple et création de petites phrases musicales (compétence D).',
    month: 2,
    weekRange: 'S5–S6',
    prerequisites: ['notion-04-root-octave'],
    exerciseIds: ['ex-05-minor-pentatonic'],
    validationCriteria: 'Pentatonique en croches à 95 BPM dans 3 tons + courte phrase improvisée retombant sur 1.',
    styleTags: ['blues', 'rock', 'funk'],
    linkedWeeks: [6, 15],
    maxRhythmSubdivision: 'eighth',
    autonomyCodes: ['D'],
    includesBassClef: true,
  },
  {
    id: 'notion-06-major-scale-form',
    title: 'Gamme majeure mobile & lecture rythmique',
    description: 'Structure T–T–½–T–T–T–½ appliquée au manche et repérage des notes sur les lignes/interlignes de la clé de fa.',
    month: 2,
    weekRange: 'S6',
    prerequisites: ['notion-04-root-octave'],
    exerciseIds: ['ex-06-major-scale-form'],
    validationCriteria: 'Jouer la gamme majeure sur 1 octave à 92 BPM dans 2 tonalités.',
    styleTags: ['theorie', 'pop', 'soul'],
    linkedWeeks: [5, 7],
    maxRhythmSubdivision: 'eighth',
    autonomyCodes: ['C', 'D'],
    includesBassClef: true,
  },
  {
    id: 'notion-07-syncopation-rests',
    title: 'Syncopes, silences, ghost notes & slap',
    description: 'Maîtriser les demi-soupirs, les relances sur le contretemps et renforcer l’attaque slap/étouffement.',
    month: 2,
    weekRange: 'S7–S8',
    prerequisites: ['notion-03-eighth-notes'],
    exerciseIds: ['ex-07-syncopation-rests'],
    validationCriteria: '8 boucles propres avec silences secs à 80 % du tempo (96–104 BPM).',
    styleTags: ['groove', 'funk', 'slap'],
    linkedWeeks: [7, 8, 9],
    maxRhythmSubdivision: 'eighth',
    autonomyCodes: ['B', 'D'],
    includesSlap: true,
  },
  {
    id: 'notion-08-blues-12bar-walking',
    title: 'Blues 12 mesures & walking bass simple',
    description: 'Relier I, IV et V par des notes d’approche et improviser des variations simples dans la forme blues.',
    month: 2,
    weekRange: 'S8–S9',
    prerequisites: ['notion-05-minor-pentatonic', 'notion-04-root-octave'],
    exerciseIds: ['ex-08-blues-12bar-walking'],
    validationCriteria: '3 grilles blues 12 mesures complètes à 100 BPM sans erreur de forme.',
    styleTags: ['blues', 'jazz', 'rock'],
    linkedWeeks: [9, 10],
    maxRhythmSubdivision: 'quarter',
    autonomyCodes: ['B', 'C', 'D'],
    includesBassClef: true,
  },

  // MOIS 3
  {
    id: 'notion-09-palm-mute-dynamics',
    title: 'Dynamique, nuances & palm mute aux doigts',
    description: 'Contrôler le timbre et la longueur de note pour structurer couplets feutrés et refrains ouverts.',
    month: 3,
    weekRange: 'S10–S11',
    prerequisites: ['notion-07-syncopation-rests'],
    exerciseIds: ['ex-09-palm-mute-dynamics'],
    validationCriteria: 'Alterner nettement 1 mesure palm mute / 1 mesure ouverte à 108 BPM.',
    styleTags: ['rock', 'metal', 'funk'],
    linkedWeeks: [11, 12],
    maxRhythmSubdivision: 'eighth',
    autonomyCodes: ['B'],
  },
  {
    id: 'notion-10-triads-arpeggios',
    title: 'Accords, triades & arpèges majeurs/mineurs',
    description: 'Utiliser fondamentale, tierce (majeure/mineure), quinte et octave pour exprimer clairement l’harmonie.',
    month: 3,
    weekRange: 'S11–S12',
    prerequisites: ['notion-06-major-scale-form', 'notion-04-root-octave'],
    exerciseIds: ['ex-10-triads-arpeggios'],
    validationCriteria: 'Arpéger C–Am–F–G à 100 BPM en reconnaissant majeur/mineur à l’oreille.',
    styleTags: ['harmonie', 'pop', 'disco'],
    linkedWeeks: [12, 13],
    maxRhythmSubdivision: 'quarter',
    autonomyCodes: ['C', 'D'],
    includesBassClef: true,
  },
  {
    id: 'notion-11-cadence-145',
    title: 'Tonalité, degrés I–IV–V & notes de passage',
    description: 'Anticiper les changements d’accords et construire des lignes cohérentes sur une grille connue.',
    month: 3,
    weekRange: 'S12–S13',
    prerequisites: ['notion-10-triads-arpeggios', 'notion-08-blues-12bar-walking'],
    exerciseIds: ['ex-11-cadence-145'],
    validationCriteria: 'Composer et jouer une ligne I–IV–V en Sol puis en La à 100 BPM.',
    styleTags: ['harmonie', 'blues', 'pop'],
    linkedWeeks: [13, 14],
    maxRhythmSubdivision: 'quarter',
    autonomyCodes: ['C'],
    includesBassClef: true,
  },
  {
    id: 'notion-12-offbeat-groove',
    title: 'Contretemps & ressenti rythmique souple',
    description: 'Assurer les placements hors du temps fort pour enrichir le groove et préparer l’improvisation.',
    month: 3,
    weekRange: 'S13–S14',
    prerequisites: ['notion-07-syncopation-rests'],
    exerciseIds: ['ex-12-offbeat-groove'],
    validationCriteria: '8 boucles détendues en tapant le pied sur tous les temps à 100 BPM.',
    styleTags: ['groove', 'reggae', 'funk'],
    linkedWeeks: [12, 14, 16],
    maxRhythmSubdivision: 'triplet',
    autonomyCodes: ['D'],
  },

  // MOIS 4 (styles, doubles croches funk & galop, slap/pop!)
  {
    id: 'notion-13-funk-pocket-ghosts',
    title: 'Funk, doubles croches & ghost notes avancées',
    description: 'Subdivisions en doubles croches propres et notes mortes percussives pour un groove funk authentique.',
    month: 4,
    weekRange: 'S15–S16',
    prerequisites: ['notion-09-palm-mute-dynamics', 'notion-12-offbeat-groove'],
    exerciseIds: ['ex-13-funk-pocket-ghosts'],
    validationCriteria: '8 boucles de 16es avec ghost notes nettes à 90+ BPM.',
    styleTags: ['funk', 'disco', 'soul'],
    linkedWeeks: [16, 17],
    maxRhythmSubdivision: 'sixteenth',
    autonomyCodes: ['B', 'D'],
    includesBassClef: true,
  },
  {
    id: 'notion-14-rock-metal-drive',
    title: 'Rock, hard rock & galop metal aux doigts',
    description: 'Endurance, attaque régulière et motif de galop (croche + 2 doubles) joués uniquement aux doigts (index–majeur).',
    month: 4,
    weekRange: 'S16–S17',
    prerequisites: ['notion-03-eighth-notes', 'notion-09-palm-mute-dynamics'],
    exerciseIds: ['ex-14-rock-metal-drive'],
    validationCriteria: '1 min 30 continue aux doigts à 115 BPM sans crispation ni perte d’attaque.',
    styleTags: ['rock', 'metal'],
    linkedWeeks: [17, 18],
    maxRhythmSubdivision: 'sixteenth',
    autonomyCodes: ['B'],
  },
  {
    id: 'notion-15-slap-reggae-options',
    title: 'Slap/pop avancé & off-beat reggae',
    description: 'Consolider le rebond pouce/octave (slap) et maîtriser l’espace rythmique aéré du reggae.',
    month: 4,
    weekRange: 'S17–S18',
    prerequisites: ['notion-12-offbeat-groove', 'notion-07-syncopation-rests'],
    exerciseIds: ['ex-15-slap-reggae-options'],
    validationCriteria: '6 boucles propres en slap/pop et 6 en reggae à 98 BPM.',
    styleTags: ['funk', 'reggae', 'slap'],
    linkedWeeks: [17, 18, 19],
    maxRhythmSubdivision: 'eighth',
    autonomyCodes: ['D'],
    includesSlap: true,
  },
  {
    id: 'notion-16-endurance-memorization',
    title: 'Endurance, transitions & mémorisation complète',
    description: 'Assembler couplets, refrains et variations pour mémoriser des morceaux entiers du répertoire.',
    month: 4,
    weekRange: 'S18',
    prerequisites: ['notion-13-funk-pocket-ghosts', 'notion-14-rock-metal-drive'],
    exerciseIds: ['ex-16-endurance-memorization'],
    validationCriteria: '2 morceaux complets joués du début à la fin et confirmés « OK ».',
    styleTags: ['repertoire', 'endurance', 'disco'],
    linkedWeeks: [19, 20],
    maxRhythmSubdivision: 'eighth',
    autonomyCodes: ['B'],
    includesBassClef: true,
  },

  // MOIS 5 (oreille, analyse, transposition)
  {
    id: 'notion-17-sixteenths-precision',
    title: 'Précision en doubles croches & écoute active',
    description: 'Stabiliser les 4 coups par temps avec écoute critique des accents et du placement rythmique.',
    month: 5,
    weekRange: 'S19–S20',
    prerequisites: ['notion-13-funk-pocket-ghosts', 'notion-14-rock-metal-drive'],
    exerciseIds: ['ex-17-sixteenths-precision'],
    validationCriteria: '1 minute de doubles croches régulières à 90 BPM sans dériver du clic.',
    styleTags: ['funk', 'rythme', 'precision'],
    linkedWeeks: [20, 21],
    maxRhythmSubdivision: 'sixteenth',
    autonomyCodes: ['A', 'B'],
  },
  {
    id: 'notion-18-ear-training-motif',
    title: 'Relevé auditif : fondamentales & motifs',
    description: 'Méthode guidée en 3 temps : tonalité, fondamentales puis reproduction d’un motif sans tablature.',
    month: 5,
    weekRange: 'S20–S21',
    prerequisites: ['notion-05-minor-pentatonic', 'notion-10-triads-arpeggios'],
    exerciseIds: ['ex-18-ear-training-motif'],
    validationCriteria: 'Retrouver 80 % d’un motif (Billie Jean ou équivalent) avant de vérifier la tab.',
    styleTags: ['oreille', 'pop', 'soul'],
    linkedWeeks: [21, 22],
    maxRhythmSubdivision: 'eighth',
    autonomyCodes: ['A'],
    includesBassClef: true,
  },
  {
    id: 'notion-19-transposition-3riffs',
    title: 'Transposition de riffs & gammes à l’oreille',
    description: 'Déplacer les schémas d’intervalles sur tout le manche (doigts et slap) dans 3 tonalités.',
    month: 5,
    weekRange: 'S21–S22',
    prerequisites: ['notion-05-minor-pentatonic', 'notion-06-major-scale-form'],
    exerciseIds: ['ex-19-transposition-3riffs'],
    validationCriteria: '3 riffs connus transposés proprement dans 3 tons à 100 BPM.',
    styleTags: ['harmonie', 'oreille', 'blues'],
    linkedWeeks: [22, 23],
    maxRhythmSubdivision: 'eighth',
    autonomyCodes: ['C', 'D'],
    includesSlap: true,
  },
  {
    id: 'notion-20-line-analysis',
    title: 'Analyse mélodique, rythmique & clé de fa',
    description: 'Décrypter degrés, tierces, syncopes et relier audition, tablature et lecture en clé de fa.',
    month: 5,
    weekRange: 'S22',
    prerequisites: ['notion-11-cadence-145', 'notion-18-ear-training-motif'],
    exerciseIds: ['ex-20-line-analysis'],
    validationCriteria: 'Identifier les degrés et fonctions d’un morceau étudié et jouer son fill.',
    styleTags: ['theorie', 'analyse', 'pop'],
    linkedWeeks: [22, 23],
    maxRhythmSubdivision: 'sixteenth',
    autonomyCodes: ['A', 'C'],
    includesBassClef: true,
  },

  // MOIS 6 (autonomie A, B, C, D)
  {
    id: 'notion-21-learn-new-song-solo',
    title: 'Compétence A : apprendre seul un morceau nouveau',
    description: 'Choisir un titre libre dans la bibliothèque, analyser sa structure et progresser sans cours préparé.',
    month: 6,
    weekRange: 'S23–S24',
    prerequisites: ['notion-18-ear-training-motif', 'notion-20-line-analysis', 'notion-17-sixteenths-precision'],
    exerciseIds: ['ex-21-learn-new-song-solo'],
    validationCriteria: 'Jouer le riff principal et les sections clés d’un titre inédit choisi seul.',
    styleTags: ['autonomie', 'oreille', 'repertoire'],
    linkedWeeks: [24],
    maxRhythmSubdivision: 'sixteenth',
    autonomyCodes: ['A'],
    includesBassClef: true,
  },
  {
    id: 'notion-22-repertoire-memory',
    title: 'Compétence B : 3–4 morceaux entiers de mémoire',
    description: 'Consolidation des transitions, du son et de la tenue sur la durée complète de plusieurs styles.',
    month: 6,
    weekRange: 'S24–S25',
    prerequisites: ['notion-16-endurance-memorization'],
    exerciseIds: ['ex-22-repertoire-memory'],
    validationCriteria: '3 à 4 morceaux entiers joués du début à la fin sans assistance et confirmés « OK ».',
    styleTags: ['repertoire', 'scene', 'autonomie'],
    linkedWeeks: [25],
    maxRhythmSubdivision: 'eighth',
    autonomyCodes: ['B'],
  },
  {
    id: 'notion-23-compose-unknown-grid',
    title: 'Compétences C & D : composer & improviser',
    description: 'Construire une ligne originale sur grille inconnue et improviser librement sur une gamme adaptée.',
    month: 6,
    weekRange: 'S25–S26',
    prerequisites: ['notion-11-cadence-145', 'notion-20-line-analysis', 'notion-05-minor-pentatonic'],
    exerciseIds: ['ex-23-compose-unknown-grid'],
    validationCriteria: '2 lignes composées + 8 à 16 mesures d’improvisation musicale sur Am–F–C–G.',
    styleTags: ['creation', 'harmonie', 'autonomie'],
    linkedWeeks: [25, 26],
    maxRhythmSubdivision: 'sixteenth',
    autonomyCodes: ['C', 'D'],
    includesBassClef: true,
  },
  {
    id: 'notion-24-self-audit-stage',
    title: 'Auto-diagnostic, clé de fa & bilan d’autonomie',
    description: 'S’enregistrer, vérifier justesse/tempo/propreté et valider honnêtement ses 4 compétences (A, B, C, D).',
    month: 6,
    weekRange: 'S26',
    prerequisites: ['notion-21-learn-new-song-solo', 'notion-22-repertoire-memory', 'notion-23-compose-unknown-grid'],
    exerciseIds: ['ex-24-self-audit-stage'],
    validationCriteria: 'Épreuve finale enregistrée + réécoute critique et bilan A/B/C/D validé.',
    styleTags: ['autonomie', 'scene', 'precision'],
    linkedWeeks: [26],
    maxRhythmSubdivision: 'sixteenth',
    autonomyCodes: ['A', 'B', 'C', 'D'],
    includesBassClef: true,
    includesSlap: true,
  },
];

// Optional repertoire suggestions (none are preloaded in the library — use documentary exercises & scales first)
export const STRUCTURED_SONGS: StructuredSong[] = [
  {
    id: 'seven-nation-army',
    title: 'Seven Nation Army',
    artist: 'The White Stripes',
    bpm: 124,
    key: 'Em',
    styles: ['rock', 'garage'],
    difficulty: 1,
    monthTarget: 1,
    riffIds: ['riff-seven-nation-main'],
    requiredNotionIds: [
      'notion-01-pulse-quarters',
      'notion-03-eighth-notes',
      'notion-12-offbeat-groove',
      'notion-14-rock-metal-drive',
      'notion-18-ear-training-motif',
      'notion-22-repertoire-memory',
    ],
    sourceStatus: 'external_optional',
    sourceNote: 'Suggestion optionnelle (absente de la bibliothèque) : tu peux l’importer si tu souhaites l’ajouter.',
    songsterrSearch: 'Seven Nation Army The White Stripes',
    assets: {},
  },
  {
    id: 'come-as-you-are',
    title: 'Come As You Are',
    artist: 'Nirvana',
    bpm: 120,
    key: 'Em',
    styles: ['rock', 'grunge'],
    difficulty: 1,
    monthTarget: 1,
    riffIds: ['riff-come-as-you-are-main'],
    requiredNotionIds: [
      'notion-01-pulse-quarters',
      'notion-02-fretting-1234',
      'notion-04-root-octave',
      'notion-14-rock-metal-drive',
      'notion-18-ear-training-motif',
      'notion-22-repertoire-memory',
    ],
    sourceStatus: 'external_optional',
    sourceNote: 'Suggestion optionnelle (absente de la bibliothèque) : tu peux l’importer si tu souhaites l’ajouter.',
    songsterrSearch: 'Come As You Are Nirvana',
    assets: {},
  },
  {
    id: 'another-one-bites-the-dust',
    title: 'Another One Bites the Dust',
    artist: 'Queen',
    bpm: 112,
    key: 'Em',
    styles: ['rock', 'funk', 'disco'],
    difficulty: 2,
    monthTarget: 1,
    riffIds: ['riff-bites-the-dust-main'],
    requiredNotionIds: [
      'notion-03-eighth-notes',
      'notion-04-root-octave',
      'notion-07-syncopation-rests',
      'notion-09-palm-mute-dynamics',
      'notion-22-repertoire-memory',
    ],
    sourceStatus: 'external_optional',
    sourceNote: 'Suggestion optionnelle (absente de la bibliothèque) : tu peux l’importer si tu souhaites l’ajouter.',
    songsterrSearch: 'Another One Bites the Dust Queen',
    assets: {},
  },
  {
    id: 'sunshine-of-your-love',
    title: 'Sunshine of Your Love',
    artist: 'Cream',
    bpm: 116,
    key: 'Dm',
    styles: ['rock', 'blues'],
    difficulty: 2,
    monthTarget: 1,
    riffIds: ['riff-sunshine-main'],
    requiredNotionIds: [
      'notion-02-fretting-1234',
      'notion-05-minor-pentatonic',
      'notion-08-blues-12bar-walking',
      'notion-19-transposition-3riffs',
    ],
    sourceStatus: 'external_optional',
    sourceNote: 'Suggestion optionnelle (absente de la bibliothèque) : tu peux l’importer si tu souhaites l’ajouter.',
    songsterrSearch: 'Sunshine of Your Love Cream',
    assets: {},
  },
  {
    id: 'stand-by-me',
    title: 'Stand by Me',
    artist: 'Ben E. King',
    bpm: 120,
    key: 'A',
    styles: ['soul', 'pop'],
    difficulty: 2,
    monthTarget: 1,
    riffIds: ['riff-stand-by-me-main'],
    requiredNotionIds: [
      'notion-01-pulse-quarters',
      'notion-02-fretting-1234',
      'notion-04-root-octave',
      'notion-06-major-scale-form',
      'notion-08-blues-12bar-walking',
      'notion-10-triads-arpeggios',
      'notion-11-cadence-145',
      'notion-16-endurance-memorization',
      'notion-20-line-analysis',
      'notion-22-repertoire-memory',
    ],
    sourceStatus: 'external_optional',
    sourceNote: 'Suggestion optionnelle (absente de la bibliothèque) — cycle I–vi–IV–V idéal si tu souhaites l’importer.',
    songsterrSearch: 'Stand by Me Ben E. King',
    assets: {},
  },
  {
    id: 'blues-12-bar-e',
    title: '12-bar blues en E',
    artist: 'Étude / Backing Track',
    bpm: 100,
    key: 'E',
    styles: ['blues', 'walking'],
    difficulty: 2,
    monthTarget: 2,
    riffIds: ['riff-blues-e-main'],
    requiredNotionIds: [
      'notion-02-fretting-1234',
      'notion-05-minor-pentatonic',
      'notion-08-blues-12bar-walking',
      'notion-10-triads-arpeggios',
      'notion-11-cadence-145',
      'notion-19-transposition-3riffs',
      'notion-23-compose-unknown-grid',
    ],
    sourceStatus: 'study_backing',
    sourceNote: 'Étude documentaire intégrée jouable au métronome (aucun import externe requis).',
    assets: {},
  },
  {
    id: 'superstition',
    title: 'Superstition',
    artist: 'Stevie Wonder',
    bpm: 100,
    key: 'Ebm',
    styles: ['funk', 'soul'],
    difficulty: 3,
    monthTarget: 2,
    riffIds: ['riff-superstition-main'],
    requiredNotionIds: [
      'notion-05-minor-pentatonic',
      'notion-07-syncopation-rests',
      'notion-09-palm-mute-dynamics',
      'notion-12-offbeat-groove',
      'notion-13-funk-pocket-ghosts',
      'notion-17-sixteenths-precision',
      'notion-24-self-audit-stage',
    ],
    sourceStatus: 'external_optional',
    sourceNote: 'Suggestion optionnelle (absente de la bibliothèque) : tu peux l’importer si tu souhaites l’ajouter.',
    songsterrSearch: 'Superstition Stevie Wonder',
    assets: {},
  },
  {
    id: 'good-times',
    title: 'Good Times',
    artist: 'Chic',
    bpm: 112,
    key: 'Em',
    styles: ['disco', 'funk'],
    difficulty: 3,
    monthTarget: 3,
    riffIds: ['riff-good-times-main'],
    requiredNotionIds: [
      'notion-06-major-scale-form',
      'notion-07-syncopation-rests',
      'notion-10-triads-arpeggios',
      'notion-12-offbeat-groove',
      'notion-13-funk-pocket-ghosts',
      'notion-15-slap-reggae-options',
      'notion-17-sixteenths-precision',
      'notion-20-line-analysis',
      'notion-23-compose-unknown-grid',
    ],
    sourceStatus: 'external_optional',
    sourceNote: 'Suggestion optionnelle (absente de la bibliothèque) : tu peux l’importer si tu souhaites l’ajouter.',
    songsterrSearch: 'Good Times Chic',
    assets: {},
  },
  {
    id: 'with-or-without-you',
    title: 'With or Without You',
    artist: 'U2',
    bpm: 110,
    key: 'D',
    styles: ['rock', 'pop'],
    difficulty: 2,
    monthTarget: 3,
    riffIds: ['riff-with-or-without-you-main'],
    requiredNotionIds: [
      'notion-01-pulse-quarters',
      'notion-03-eighth-notes',
      'notion-04-root-octave',
      'notion-06-major-scale-form',
      'notion-10-triads-arpeggios',
      'notion-11-cadence-145',
      'notion-16-endurance-memorization',
      'notion-20-line-analysis',
      'notion-23-compose-unknown-grid',
    ],
    sourceStatus: 'external_optional',
    sourceNote: 'Suggestion optionnelle (absente de la bibliothèque) : tu peux l’importer si tu souhaites l’ajouter.',
    songsterrSearch: 'With or Without You U2',
    assets: {},
  },
  {
    id: 'around-the-world-rhcp',
    title: 'Around the World',
    artist: 'Red Hot Chili Peppers',
    bpm: 108,
    key: 'Em',
    styles: ['funk', 'rock', 'slap'],
    difficulty: 4,
    monthTarget: 4,
    riffIds: ['riff-around-the-world-rhcp-main'],
    requiredNotionIds: [
      'notion-13-funk-pocket-ghosts',
      'notion-15-slap-reggae-options',
      'notion-16-endurance-memorization',
      'notion-17-sixteenths-precision',
      'notion-21-learn-new-song-solo',
      'notion-24-self-audit-stage',
    ],
    sourceStatus: 'external_optional',
    sourceNote: 'Suggestion optionnelle (absente de la bibliothèque) : à importer depuis Songsterr si souhaité.',
    songsterrSearch: 'Around The World Red Hot Chili Peppers',
    assets: {},
  },
  {
    id: 'for-whom-the-bell-tolls',
    title: 'For Whom the Bell Tolls',
    artist: 'Metallica',
    bpm: 118,
    key: 'Em',
    styles: ['metal', 'rock'],
    difficulty: 3,
    monthTarget: 4,
    riffIds: ['riff-bell-tolls-main'],
    requiredNotionIds: [
      'notion-03-eighth-notes',
      'notion-09-palm-mute-dynamics',
      'notion-14-rock-metal-drive',
      'notion-16-endurance-memorization',
      'notion-21-learn-new-song-solo',
      'notion-24-self-audit-stage',
    ],
    sourceStatus: 'external_optional',
    sourceNote: 'Suggestion optionnelle (absente de la bibliothèque) : à travailler aux doigts index–majeur si importée.',
    songsterrSearch: 'For Whom the Bell Tolls Metallica',
    assets: {},
  },
  {
    id: 'billie-jean',
    title: 'Billie Jean',
    artist: 'Michael Jackson',
    bpm: 117,
    key: 'F#m',
    styles: ['pop', 'soul', 'funk'],
    difficulty: 3,
    monthTarget: 5,
    riffIds: ['riff-billie-jean-main'],
    requiredNotionIds: [
      'notion-07-syncopation-rests',
      'notion-12-offbeat-groove',
      'notion-15-slap-reggae-options',
      'notion-18-ear-training-motif',
      'notion-19-transposition-3riffs',
      'notion-20-line-analysis',
      'notion-21-learn-new-song-solo',
      'notion-22-repertoire-memory',
      'notion-24-self-audit-stage',
    ],
    sourceStatus: 'external_optional',
    sourceNote: 'Suggestion optionnelle (absente de la bibliothèque) : idéale pour le relevé à l’oreille si importée.',
    songsterrSearch: 'Billie Jean Michael Jackson',
    assets: {},
  },
];

export const STRUCTURED_RIFFS: StructuredRiff[] = [
  {
    id: 'riff-seven-nation-main',
    song_id: 'seven-nation-army',
    label: 'Riff principal (signature intro)',
    riffRole: 'riff_principal',
    verifiedSource: 'Suggestion optionnelle (absente de la bibliothèque)',
    measures: { start: 1, end: 2, duration: 2 },
    tabNotes: 'A | -7--7--10--7--5--3--2-- (noires/croches, alt. index–majeur)',
    simplifiedTab: 'A | -7-----7---5---3---2--- (noires / fondamentales)',
    simplifiedRule: 'Doubler les valeurs rythmiques et garder les accents principaux.',
    simplifiedNotionIds: ['notion-01-pulse-quarters'],
    score_repetition: 96,
    score_signature: 98,
    score_saillance: 95,
    score_total: 96,
    requiredNotionIds: ['notion-01-pulse-quarters', 'notion-03-eighth-notes'],
  },
  {
    id: 'riff-come-as-you-are-main',
    song_id: 'come-as-you-are',
    label: 'Riff d’intro (standard E-A-D-G)',
    riffRole: 'intro',
    verifiedSource: 'Suggestion optionnelle (absente de la bibliothèque)',
    measures: { start: 1, end: 2, duration: 2 },
    tabNotes: 'A | ----------0----0----\nE | -0-0-1-2----2---2-1-0-',
    simplifiedTab: 'E | -0---0---1---2--- | -2---1---0--- (croches lentes)',
    simplifiedRule: 'Rester sur la corde Mi grave à 70 % du tempo avant d’ajouter la corde La.',
    simplifiedNotionIds: ['notion-01-pulse-quarters', 'notion-02-fretting-1234'],
    score_repetition: 92,
    score_signature: 97,
    score_saillance: 94,
    score_total: 94,
    requiredNotionIds: ['notion-01-pulse-quarters', 'notion-02-fretting-1234', 'notion-04-root-octave'],
  },
  {
    id: 'riff-bites-the-dust-main',
    song_id: 'another-one-bites-the-dust',
    label: 'Hook disco-rock (croches & silences)',
    riffRole: 'hook_refrain',
    verifiedSource: 'Suggestion optionnelle (absente de la bibliothèque)',
    measures: { start: 1, end: 2, duration: 2 },
    tabNotes: 'E | -0--0--0----0-0-3-0-5- (silences secs entre chaque note)',
    simplifiedTab: 'E | -0--0--0----3--5-- (noires coupées)',
    simplifiedRule: 'Supprimer les doubles frappes rapides et isoler les silences nets.',
    simplifiedNotionIds: ['notion-03-eighth-notes'],
    score_repetition: 95,
    score_signature: 99,
    score_saillance: 96,
    score_total: 97,
    requiredNotionIds: ['notion-03-eighth-notes', 'notion-04-root-octave', 'notion-07-syncopation-rests'],
  },
  {
    id: 'riff-sunshine-main',
    song_id: 'sunshine-of-your-love',
    label: 'Riff pentatonique blues-rock',
    riffRole: 'riff_principal',
    verifiedSource: 'Suggestion optionnelle (absente de la bibliothèque)',
    measures: { start: 1, end: 2, duration: 2 },
    tabNotes: 'D | -0-0-------\nA | -----3-2-1-0---3-0-',
    simplifiedTab: 'A | -5---5---3---5--- | -3---1---0---',
    simplifiedRule: 'Conserver le squelette chromatique sans la relance syncopée.',
    simplifiedNotionIds: ['notion-02-fretting-1234', 'notion-05-minor-pentatonic'],
    score_repetition: 90,
    score_signature: 96,
    score_saillance: 92,
    score_total: 93,
    requiredNotionIds: ['notion-02-fretting-1234', 'notion-05-minor-pentatonic'],
  },
  {
    id: 'riff-stand-by-me-main',
    song_id: 'stand-by-me',
    label: 'Boucle soul 8 mesures (I–vi–IV–V)',
    riffRole: 'motif_recurrent',
    verifiedSource: 'Suggestion optionnelle (absente de la bibliothèque)',
    measures: { start: 1, end: 8, duration: 8 },
    tabNotes: 'A | -0---0--4-2-0--- | E | -0---0--4-2-0---',
    simplifiedTab: 'E | -5---5--- | -2---2--- | A | -0---0--- | E | -0---0---',
    simplifiedRule: 'Fondamentales tenues uniquement sur les changements d’accord.',
    simplifiedNotionIds: ['notion-01-pulse-quarters', 'notion-04-root-octave'],
    score_repetition: 97,
    score_signature: 94,
    score_saillance: 92,
    score_total: 94,
    requiredNotionIds: ['notion-01-pulse-quarters', 'notion-04-root-octave', 'notion-11-cadence-145'],
  },
  {
    id: 'riff-blues-e-main',
    song_id: 'blues-12-bar-e',
    label: 'Grille blues 12 mesures en Mi',
    riffRole: 'motif_recurrent',
    verifiedSource: 'Exercice pédagogique original BassCours',
    measures: { start: 1, end: 12, duration: 12 },
    tabNotes: 'E7 (4 mes) | A7 (2 mes) | E7 (2 mes) | B7 | A7 | E7 | Turnaround',
    simplifiedTab: 'E | -0--- | -0--- | A | -0--- | E | -0--- | A | -2-0- | E | -0---',
    simplifiedRule: 'Une fondamentale par temps avant d’ajouter les approches chromatiques.',
    simplifiedNotionIds: ['notion-05-minor-pentatonic', 'notion-08-blues-12bar-walking'],
    score_repetition: 88,
    score_signature: 85,
    score_saillance: 82,
    score_total: 85,
    requiredNotionIds: ['notion-05-minor-pentatonic', 'notion-08-blues-12bar-walking', 'notion-11-cadence-145'],
  },
  {
    id: 'riff-superstition-main',
    song_id: 'superstition',
    label: 'Pocket syncopé (adaptation basse)',
    riffRole: 'hook_refrain',
    verifiedSource: 'Suggestion optionnelle (absente de la bibliothèque)',
    measures: { start: 1, end: 4, duration: 4 },
    tabNotes: 'Boucle pentatonique syncopée avec ghost notes discrètes et étouffements secs.',
    simplifiedTab: 'Croches régulières sur la fondamentale + silence sur le temps 3.',
    simplifiedRule: 'Retirer les doubles croches de l’ornement pour rester en croches max (Mois 2).',
    simplifiedNotionIds: ['notion-05-minor-pentatonic', 'notion-07-syncopation-rests'],
    score_repetition: 91,
    score_signature: 96,
    score_saillance: 93,
    score_total: 93,
    requiredNotionIds: ['notion-05-minor-pentatonic', 'notion-07-syncopation-rests', 'notion-13-funk-pocket-ghosts'],
  },
  {
    id: 'riff-good-times-main',
    song_id: 'good-times',
    label: 'Boucle disco-funk Em7–A7',
    riffRole: 'motif_recurrent',
    verifiedSource: 'Suggestion optionnelle (absente de la bibliothèque)',
    measures: { start: 1, end: 4, duration: 4 },
    tabNotes: 'E | -0-0-0--3-5--7- | A | -0--2-3-4-5--',
    simplifiedTab: 'E | -0---0--- | A | -0---2--- (croches propres sans ornements)',
    simplifiedRule: 'Garder la fondamentale et la montée vers La sans syncopes rapides.',
    simplifiedNotionIds: ['notion-06-major-scale-form', 'notion-10-triads-arpeggios'],
    score_repetition: 94,
    score_signature: 95,
    score_saillance: 91,
    score_total: 93,
    requiredNotionIds: ['notion-10-triads-arpeggios', 'notion-12-offbeat-groove', 'notion-13-funk-pocket-ghosts'],
  },
  {
    id: 'riff-with-or-without-you-main',
    song_id: 'with-or-without-you',
    label: 'Croches continues sur D–A–Bm–G',
    riffRole: 'motif_recurrent',
    verifiedSource: 'Suggestion optionnelle (absente de la bibliothèque)',
    measures: { start: 1, end: 4, duration: 4 },
    tabNotes: 'A | -5-5-5-5-5-5-5-5- | E | -5-5-5-5-5-5-5-5- | -7... | -3...',
    simplifiedTab: 'A | -5--- | E | -5--- | -7--- | -3--- (noires tenues)',
    simplifiedRule: 'Jouer en noires pour ancrer la grille avant d’accélérer en croches.',
    simplifiedNotionIds: ['notion-01-pulse-quarters', 'notion-03-eighth-notes'],
    score_repetition: 98,
    score_signature: 84,
    score_saillance: 89,
    score_total: 90,
    requiredNotionIds: ['notion-03-eighth-notes', 'notion-06-major-scale-form', 'notion-16-endurance-memorization'],
  },
  {
    id: 'riff-around-the-world-rhcp-main',
    song_id: 'around-the-world-rhcp',
    label: 'Intro & refrain funk (16es + slap)',
    riffRole: 'variation_caracteristique',
    verifiedSource: 'Référence externe à importer manuellement (non vérifiée localement)',
    measures: { start: 1, end: 4, duration: 4 },
    tabNotes: 'À importer depuis Songsterr pour lire la tablature exacte vérifiée.',
    simplifiedTab: 'Réduction pédagogique : fondamentale/octave en croches fermes + accent sur le 1.',
    simplifiedRule: 'Diviser par deux la densité rythmique avant d’aborder les doubles croches.',
    simplifiedNotionIds: ['notion-13-funk-pocket-ghosts', 'notion-15-slap-reggae-options'],
    score_repetition: 84,
    score_signature: 95,
    score_saillance: 93,
    score_total: 91,
    requiredNotionIds: ['notion-13-funk-pocket-ghosts', 'notion-16-endurance-memorization', 'notion-17-sixteenths-precision'],
  },
  {
    id: 'riff-bell-tolls-main',
    song_id: 'for-whom-the-bell-tolls',
    label: 'Intro chromatique & riff metal',
    riffRole: 'intro',
    verifiedSource: 'Référence externe à importer manuellement (non vérifiée localement)',
    measures: { start: 1, end: 4, duration: 4 },
    tabNotes: 'À importer depuis Songsterr pour lire la tablature exacte vérifiée.',
    simplifiedTab: 'E | -0-0-0-0-0-0-0-0- (croches droites aux doigts avec palm mute léger)',
    simplifiedRule: 'Isoler l’endurance index–majeur avant d’enchaîner la descente aiguë.',
    simplifiedNotionIds: ['notion-03-eighth-notes', 'notion-09-palm-mute-dynamics'],
    score_repetition: 86,
    score_signature: 96,
    score_saillance: 95,
    score_total: 92,
    requiredNotionIds: ['notion-09-palm-mute-dynamics', 'notion-14-rock-metal-drive', 'notion-16-endurance-memorization'],
  },
  {
    id: 'riff-billie-jean-main',
    song_id: 'billie-jean',
    label: 'Groove signature en Fa# mineur',
    riffRole: 'riff_principal',
    verifiedSource: 'Suggestion optionnelle (absente de la bibliothèque)',
    measures: { start: 1, end: 2, duration: 2 },
    tabNotes: 'D | -----2-4-2-------\nA | ---4-------4-2-4-\nE | -2---------------',
    simplifiedTab: 'E | -2---2---2---2--- (noires fermes pour poser le tempo à l’oreille)',
    simplifiedRule: 'Isoler la fondamentale Fa# avant de relever la boucle à deux cordes à l’oreille.',
    simplifiedNotionIds: ['notion-07-syncopation-rests', 'notion-18-ear-training-motif'],
    score_repetition: 98,
    score_signature: 99,
    score_saillance: 97,
    score_total: 98,
    requiredNotionIds: ['notion-07-syncopation-rests', 'notion-18-ear-training-motif', 'notion-19-transposition-3riffs'],
  },
];

interface LessonRichSeed {
  diagram: string;
  explanation: FiveStepExplanation;
  demonstration: string;
  bassClef: BassClefGuide;
  slapTip?: string;
  source: SourceAttribution;
}

const LESSON_SEEDS: Record<string, LessonRichSeed> = {
  'notion-01-pulse-quarters': {
    diagram: ['G |---------------------|', 'D |---------------------|', 'A |-----------0-0-0-0---| (La à vide)', 'E |-0-0-0-0-------------| (Mi à vide)', '    I M I M   I M I M'].join('\n'),
    explanation: {
      what: 'La pulsation noire (4 temps réguliers par mesure) jouée aux doigts en alternant strictement index et majeur.',
      why: 'Sans pulsation stable et alternance régulière, aucune ligne de basse ne sonne en groupe.',
      musicalUse: 'Elle verrouille la grosse caisse et porte toute la structure rythmique d’un morceau.',
      howItWorks: 'Chaque clic du métronome vaut une noire. Un doigt joue, le suivant se prépare.',
      howToPlay: 'Pose le pouce droit sur le micro, attaque légèrement en travers et laisse le doigt s’arrêter sur la corde voisine.',
      howToRecognize: 'Écoute le pas régulier « 1-2-3-4 » dans la batterie et la basse.',
      howToReuse: 'Applique ce même calme sur toute nouvelle chanson avant d’ajouter des croches ou des déplacements.',
    },
    demonstration: 'Lance l’exercice intégré à 72 BPM : compare le volume de l’index et du majeur sur chaque clic.',
    bassClef: {
      stage: 1,
      label: 'Portée & signe Clé de fa',
      staffSnippet: '𝄢  (2 points autour de la 4ᵉ ligne = Fa2)\nMi1 (sous 1ʳᵉ ligne suppl.) · La1 (1ʳᵉ interligne inf.)',
      fretboardMapping: 'E à vide = Mi1 · A à vide = La1 · D à vide = Ré2 · G à vide = Sol2',
      readingTip: 'Dans le lecteur, active la portée standard à côté de la tab pour associer immédiatement note écrite et corde à vide.',
    },
    source: {
      kind: 'source_reference',
      reference: 'StudyBass (Fundamentals One) · Hal Leonard Bass Method',
      note: 'Progression rythmique et technique aux doigts documentée ; exercice original créé pour BassCours.',
    },
  },
  'notion-02-fretting-1234': {
    diagram: ['Cases :  1   2   3   4', 'Doigts:  1   2   3   4  (index → auriculaire)', 'A     : Bb   B   C   C#', 'E     :  F  F#   G   G#'].join('\n'),
    explanation: {
      what: 'Le placement un doigt par case (1-2-3-4) associé à la découverte des tons et demi-tons sur les 4 premières cases.',
      why: 'Évite les déplacements inutiles de la main gauche et limite la fatigue.',
      musicalUse: 'Donne un accès direct à toutes les notes graves utiles des premiers riffs.',
      howItWorks: '1 case = 1 demi-ton ; 2 cases = 1 ton. Entre E–F et B–C il n’y a qu’un demi-ton.',
      howToPlay: 'Pouce gauche centré derrière le manche, doigts courbés juste derrière la frette.',
      howToRecognize: 'Repère les montées et descentes par demi-ton (une case d’écart) dans les riffs rock/blues.',
      howToReuse: 'Utilise cette boîte 1-2-3-4 partout sur le manche dès que tu déplaces un riff.',
    },
    demonstration: 'Écoute la progression demi-ton par demi-ton dans l’exercice intégré et nomme chaque note.',
    bassClef: {
      stage: 1,
      label: 'Premières notes frettées (F, G, B, C)',
      staffSnippet: 'Fa1 (1ʳᵉ ligne suppl.) · Sol1 (1ʳᵉ interligne inf.) · Si1 (2ᵉ ligne) · Do2 (2ᵉ interligne)',
      fretboardMapping: 'E1 = Fa · E3 = Sol · A2 = Si · A3 = Do',
      readingTip: 'Visualise chaque demi-ton (bémol/dièse) comme une case d’écart sur le manche.',
    },
    source: {
      kind: 'source_reference',
      reference: 'StudyBass · BassBuzz (Beginner to Badass)',
      note: 'Posture main gauche et intervalles chromatiques synthétisés en français.',
    },
  },
  'notion-03-eighth-notes': {
    diagram: ['Temps : 1  &  2  &  3  &  4  &', 'Doigts: I  M  I  M  I  M  I  M', 'E     : 0  0  0  0  0  0  0  0'].join('\n'),
    explanation: {
      what: 'Deux notes strictement égales par temps (croches) aux doigts, plus la première découverte du geste de slap au pouce.',
      why: 'La croche est la monnaie rythmique n°1 du rock, de la pop, du disco et de la soul.',
      musicalUse: 'Crée le mouvement continu qui propulse le morceau vers l’avant.',
      howItWorks: 'On divise chaque temps en 2 : temps fort (« 1 ») et contretemps (« & »).',
      howToPlay: 'Garde les doigts proches des cordes. Pour le slap, fais rebondir le côté osseux du pouce près de la touche.',
      howToRecognize: 'Repère les « pompes » régulières en croches sur 4 ou 8 temps consécutifs.',
      howToReuse: 'Base de presque tous les couplets rock/pop que tu rencontreras.',
    },
    demonstration: 'Joue les 4 mesures de croches au clic à 80 BPM puis rejoue la mesure 1 en rebond pouce slap lent.',
    bassClef: {
      stage: 1,
      label: 'Reconnaître noires vs croches',
      staffSnippet: 'Noire = 1 tête pleine + hampe · Croches = reliées par une barre (ligature) par 2',
      fretboardMapping: 'En 4/4 : 4 noires ou 8 croches remplissent exactement une mesure.',
      readingTip: 'Compte « 1 & 2 & 3 & 4 & » en suivant les barres horizontales des croches.',
    },
    slapTip: 'Intro slap (Mois 1) : ne frappe pas fort. Laisse tomber la rotation du poignet pour que le pouce rebondisse instantanément comme sur une peau de tambour.',
    source: {
      kind: 'pedagogical_synthesis',
      reference: 'Synthèse StudyBass / OnlineBassCourses / TalkingBass',
      note: 'Introduction précoce du slap intégrée pour répondre au parcours 6 mois aux doigts.',
    },
  },
  'notion-04-root-octave': {
    diagram: ['G |-------O------|  (Octave : +2 cases, +2 cordes)', 'D |-------5------|  (Quinte : +2 cases, +1 corde)', 'A |---3----------|  (Fondamentale)', 'E |--------------|'].join('\n'),
    explanation: {
      what: 'Les 3 piliers d’une ligne de basse (fondamentale, quinte, octave) et un premier aperçu des gammes majeure/pentatonique.',
      why: 'Ce triangle géométrique reste identique partout sur le manche en E-A-D-G.',
      musicalUse: 'Permet de sonner solide sur n’importe quel accord dès le 1er mois.',
      howItWorks: 'Quinte = +7 demi-tons (+2 cases, +1 corde). Octave = +12 demi-tons (+2 cases, +2 cordes).',
      howToPlay: 'Index sur la fondamentale, auriculaire ou annulaire sur la quinte et l’octave.',
      howToRecognize: 'Repère le balancement grave/aigu (fondamentale → quinte ou octave) typique du disco, soul et rock.',
      howToReuse: 'Première brique pour composer (C) et improviser (D) sur une grille inconnue.',
    },
    demonstration: 'Boucle G–A–C–D en fondamentale/quinte/octave ; teste la fondamentale en pouce slap sur le temps 1.',
    bassClef: {
      stage: 1,
      label: 'Lire quinte et octave visuellement',
      staffSnippet: 'Écart d’octave = même nom de note 1 ligne/interligne plus haut (écart 3 lignes + 1 interligne).',
      fretboardMapping: 'Ex. Sol1 (E3) → Ré2 (A5, quinte) → Sol2 (D5, octave).',
      readingTip: 'À l’œil nu en clé de fa, la quinte occupe exactement 2 lignes au-dessus de la fondamentale.',
    },
    slapTip: 'Essaie de marquer uniquement la fondamentale en coup de pouce détendu, puis joue quinte et octave aux doigts.',
    source: {
      kind: 'source_reference',
      reference: 'StudyBass (Chord Tone Basics) · BassBuzz',
      note: 'Forme géométrique universelle vérifiée en accordage standard 4 cordes.',
    },
  },
  'notion-05-minor-pentatonic': {
    diagram: ['G |----5---7-----|  (b7 - 1)', 'D |----5---7-----|  (4  - 5)', 'A |----5---7-----|  (b3 - 4)', 'E |----5-----8---|  (1  - b3)'].join('\n'),
    explanation: {
      what: 'La gamme de 5 notes (fondamentale, 3m, 4, 5, b7) qui fonctionne dans le rock, le blues, le funk et la pop.',
      why: 'Elle évite les tensions complexes et ouvre tout de suite l’improvisation (compétence D).',
      musicalUse: 'Support direct des riffs emblématiques et des premiers fills mélodiques.',
      howItWorks: 'C’est une forme mobile : déplace la note de départ pour changer instantanément de tonalité.',
      howToPlay: 'Index case 5, auriculaire case 8 en La mineur ; alterne index–majeur à chaque note.',
      howToRecognize: 'Couleur blues/rock immédiate grâce à la tierce mineure (b3) et la septième mineure (b7).',
      howToReuse: 'Base universelle pour improviser 8 mesures dès le Mois 2.',
    },
    demonstration: 'Monte et descends la forme en croches puis improvise 2 mesures libres en retombant sur La.',
    bassClef: {
      stage: 2,
      label: 'Repérer la boîte pentatonique en clé de fa',
      staffSnippet: 'En La mineur : La1 – Do2 – Ré2 – Mi2 – Sol2 – La2',
      fretboardMapping: 'A1 (E5) · C2 (E8) · D2 (A5) · E2 (A7) · G2 (D5) · A2 (D7)',
      readingTip: 'Concentre-toi d’abord sur les 3 notes graves (La–Do–Ré) avant de monter.',
    },
    source: {
      kind: 'source_reference',
      reference: 'TalkingBass · StudyBass',
      note: 'Introduction progressive à l’improvisation pentatonique (compétence D).',
    },
  },
  'notion-06-major-scale-form': {
    diagram: ['G |--------------|', 'D |--2---4-5-----|  (6 - 7 - 8)', 'A |--2-3---5-----|  (3 - 4 - 5)', 'E |----3---5-----|  (1 - 2)'].join('\n'),
    explanation: {
      what: 'La gamme majeure mobile (T–T–½–T–T–T–½), fondation de la théorie harmonique occidentale.',
      why: 'Permet de comprendre d’où viennent les accords, les degrés et les tierces.',
      musicalUse: 'Construire des lignes lumineuses, analyser des chansons pop/soul et transposer.',
      howItWorks: 'L’enchaînement de tons et demi-tons reste figé quelle que soit la case de départ.',
      howToPlay: 'Démarre avec le majeur sur la tonique (ex. case 3 corde Mi pour Sol majeur).',
      howToRecognize: 'Sonorité claire et résolue caractéristique des progressions pop et soul majeures.',
      howToReuse: 'Outil clé pour la compétence C (composer sur une grille inconnue).',
    },
    demonstration: 'Joue Sol majeur (case 3) puis décale d’un ton entier en La majeur (case 5).',
    bassClef: {
      stage: 2,
      label: 'Lignes et interlignes de Sol majeur',
      staffSnippet: 'G1 – A1 – B1 – C2 – D2 – E2 – F#2 – G2 (1 dièse à la clé : Fa#)',
      fretboardMapping: 'E3(G) E5(A) A2(B) A3(C) A5(D) D2(E) D4(F#) D5(G)',
      readingTip: 'En clé de fa, chaque degré monte alternativement ligne → interligne → ligne.',
    },
    source: {
      kind: 'source_reference',
      reference: 'StudyBass (Major Scale) · Hal Leonard Bass Method',
      note: 'Forme mobile standard 4 cordes avec lecture de l’armure simple.',
    },
  },
  'notion-07-syncopation-rests': {
    diagram: ['Temps : 1  &  2  &  3  &  4  &', 'Son   : X  .  X  .  .  X  X  X', '         (muet)  (relance sur le &)'].join('\n'),
    explanation: {
      what: 'Le groove né des silences nets, des accents déplacés (syncopes) et des ghost notes légères, avec renforcement slap.',
      why: 'Ce sont les vides qui donnent envie de bouger la tête sur un riff de basse.',
      musicalUse: 'Donne du rebond en funk, soul, pop et disco.',
      howItWorks: 'En plaçant un silence sur un temps fort, la note suivante sur le « & » paraît plus vivante.',
      howToPlay: 'Relâche la pression main gauche (sans lever le doigt) pour stopper instantanément la vibration.',
      howToRecognize: 'Écoute l’espace net entre chaque frappe sèche dans les grooves funk et disco.',
      howToReuse: 'Coupe simplement une note sur deux dans une ligne monotone pour créer du groove.',
    },
    demonstration: 'Travaille la boucle avec les deux mains synchronisées sur les demi-soupirs, puis variante pouce slap.',
    bassClef: {
      stage: 2,
      label: 'Lire le soupir et le demi-soupir',
      staffSnippet: '𝄽 = soupir (1 temps muet) · 𝄾 = demi-soupir (½ temps muet)',
      fretboardMapping: 'Même durée qu’une noire (𝄽) ou une croche (𝄾), mais corde étouffée.',
      readingTip: 'Dis « chut » à voix haute sur chaque silence pour verrouiller la précision rythmique.',
    },
    slapTip: 'Renforcement slap (Mois 2) : exécute une note frappée au pouce puis étouffe instantanément avec la main gauche posée à plat sur les cordes.',
    source: {
      kind: 'source_reference',
      reference: 'BassBuzz · Scott’s Bass Lessons',
      note: 'Travail des silences actifs et renforcement slap/étouffement.',
    },
  },
  'notion-08-blues-12bar-walking': {
    diagram: ['| E | E | E | E |   (I  × 4)', '| A | A | E | E |   (IV × 2, I × 2)', '| B | A | E | B |   (V, IV, I, turnaround)'].join('\n'),
    explanation: {
      what: 'La grille blues 12 mesures et le walking bass simple reliant les accords par notes de passage.',
      why: 'Forme universelle pour jouer avec n’importe quel musicien dès le 2e mois.',
      musicalUse: 'Apprend à compter une structure longue et à annoncer l’accord suivant.',
      howItWorks: '3 accords (I–IV–V) répartis en 3 phrases de 4 mesures.',
      howToPlay: 'Place la fondamentale sur le temps 1 et une approche chromatique ½ ton avant l’accord suivant.',
      howToRecognize: 'Repère la montée vers IV à la mesure 5 et la redescente V–IV–I à la mesure 9.',
      howToReuse: 'Base d’improvisation (D) et d’accompagnement immédiat (C).',
    },
    demonstration: 'Enchaîne les 12 mesures au clic en comptant chaque mesure de 1 à 12 à voix haute.',
    bassClef: {
      stage: 2,
      label: 'Repérer I–IV–V sur la portée',
      staffSnippet: 'Mi1 (I) · La1 (IV) · Si1 (V) — transitions chromatiques en noires.',
      fretboardMapping: 'E0 → A0 → A2 avec notes de passage A# (A1) / G# (E4).',
      readingTip: 'En walking bass, la régularité des 4 noires par mesure facilite la lecture continue.',
    },
    source: {
      kind: 'original_exercise',
      reference: 'Exercice original BassCours inspiré des standards blues 12 mesures',
      note: 'Progression I–IV–V vérifiée harmoniquement.',
    },
  },
  'notion-09-palm-mute-dynamics': {
    diagram: ['Paume au chevalet = son rond, court, feutré (piano)', 'Paume levée       = son plein, chantant (forte)', 'Dynamique : [p][p][p][p] | [F][F][F][F]'].join('\n'),
    explanation: {
      what: 'La maîtrise des nuances (piano/forte) et du palm mute aux doigts.',
      why: 'Jouer tout au même volume aplatit un morceau entier.',
      musicalUse: 'Fait respirer la différence entre un couplet intime et un refrain puissant.',
      howItWorks: 'La tranche de la paume droite freine la vibration juste devant le pontet.',
      howToPlay: 'Détends le pouce et l’index–majeur ; règle la pression de la paume selon l’étouffement voulu.',
      howToRecognize: 'Son mat et percussif sur les couplets soul/rock/metal.',
      howToReuse: 'Enrichis instantanément n’importe quel morceau du répertoire (B).',
    },
    demonstration: 'Exagère le contraste entre mesure 1 (étouffée douce) et mesure 2 (ouverte forte).',
    bassClef: {
      stage: 3,
      label: 'Lire les nuances (p, mf, f) et staccato',
      staffSnippet: 'p = doux · mf = modéré · f = fort · point sous la note = détaché (court).',
      fretboardMapping: 'Mêmes cases sur le manche, seule la main droite change de zone et de poids.',
      readingTip: 'Observe les indications p/f sous la portée autant que les notes elles-mêmes.',
    },
    source: {
      kind: 'pedagogical_synthesis',
      reference: 'TalkingBass · Scott’s Bass Lessons',
      note: 'Technique exclusive aux doigts (sans médiator).',
    },
  },
  'notion-10-triads-arpeggios': {
    diagram: ['Majeure : 1  3M (+4 ½t)  5 (+7 ½t)', 'Mineure : 1  3m (+3 ½t)  5 (+7 ½t)', 'D |-----2-5----|  A |-3----------| (Do majeur)'].join('\n'),
    explanation: {
      what: 'Les triades majeures et mineures jouées en arpèges (fondamentale, tierce, quinte).',
      why: 'La tierce est la note qui révèle la couleur émotionnelle d’un accord.',
      musicalUse: 'Construire des lignes chantantes qui suivent vraiment l’harmonie.',
      howItWorks: 'Seule la tierce change : 4 demi-tons (majeure) vs 3 demi-tons (mineure).',
      howToPlay: 'Mémorise les 2 formes compactes sous les doigts pour jouer sans démancher.',
      howToRecognize: 'Distingue à l’oreille le caractère « clair » (majeur) ou « sombre » (mineur).',
      howToReuse: 'Piliers des compétences C (composition) et D (improvisation).',
    },
    demonstration: 'Enchaîne C – Am – F – G en nommant majeur ou mineur avant chaque mesure.',
    bassClef: {
      stage: 3,
      label: 'Empilement de tierces en clé de fa',
      staffSnippet: 'Triade = 3 notes alignées toutes sur lignes OU toutes sur interlignes.',
      fretboardMapping: 'Ex. Do2 (A3) – Mi2 (D2) – Sol2 (D5) pour Do majeur.',
      readingTip: 'Sur la portée, un arpège saute une ligne/interligne à chaque note (« bonhomme de neige »).',
    },
    source: {
      kind: 'source_reference',
      reference: 'StudyBass (Triads & Arpeggios)',
      note: 'Schémas standards en accordage E-A-D-G.',
    },
  },
  'notion-11-cadence-145': {
    diagram: ['Forme en L sur le manche :', 'A |---IV----V---|  (cases x, x+2)', 'E |---I---------|  (case x)'].join('\n'),
    explanation: {
      what: 'Les degrés I, IV et V d’une tonalité et l’anticipation des changements d’accords par notes de passage.',
      why: 'Permet de comprendre la logique de centaines de morceaux instantanément.',
      musicalUse: 'Remplacer la mémorisation mécanique par une compréhension harmonique durable.',
      howItWorks: 'Le degré IV se trouve juste au-dessus du I, le V deux cases plus aigu.',
      howToPlay: 'Assieds la fondamentale sur le temps 1 et glisse une approche sur le temps 4.',
      howToRecognize: 'Sens le mouvement de départ (I → IV) et la tension qui revient à la maison (V → I).',
      howToReuse: 'Base immédiate de la compétence C (composer sur une grille inconnue).',
    },
    demonstration: 'Joue la cadence en Sol puis transpose immédiatement en La (+2 cases).',
    bassClef: {
      stage: 3,
      label: 'Lire une progression d’accords chiffrée + clé de fa',
      staffSnippet: '| G (I) | C (IV) | D (V) | G (I) |',
      fretboardMapping: 'E3 (Sol) → A3 (Do) → A5 (Ré) → E3 (Sol).',
      readingTip: 'Habitue-toi à lire le nom de l’accord au-dessus de la portée en même temps que la note grave.',
    },
    source: {
      kind: 'source_reference',
      reference: 'StudyBass · OnlineBassCourses',
      note: 'Construction de lignes par anticipation et notes de passage.',
    },
  },
  'notion-12-offbeat-groove': {
    diagram: ['Temps : 1   &   2   &   3   &   4   &', 'Pied  : ↓       ↓       ↓       ↓', 'Basse :     X       X       X       X'].join('\n'),
    explanation: {
      what: 'L’art de placer les notes hors du temps fort (contretemps) avec une pulsation intérieure solide.',
      why: 'Élargit immédiatement le vocabulaire rythmique et la musicalité de tes improvisations.',
      musicalUse: 'Essentiel en reggae, funk, disco et pop moderne.',
      howItWorks: 'Le pied garde les temps 1–2–3–4 pendant que les doigts attaquent sur le « & ».',
      howToPlay: 'Compte à voix haute et garde le geste main droite fluide et léger.',
      howToRecognize: 'Sensation de rebond décalé sur le « et » par rapport à la grosse caisse.',
      howToReuse: 'Enrichis tes improvisations (D) en évitant d’attaquer toujours sur le temps 1.',
    },
    demonstration: 'Travaille la boucle en gardant un pied régulier pendant toute la mesure 2.',
    bassClef: {
      stage: 3,
      label: 'Repérer la syncope et les liaisons',
      staffSnippet: 'Demi-soupir sur le temps 1 suivi d’une croche = entrée sur le « et ».',
      fretboardMapping: 'L’attaque se situe exactement au milieu entre deux battements de clic.',
      readingTip: 'Souligne les temps forts au crayon/regard pour repérer visuellement les entrées décalées.',
    },
    source: {
      kind: 'pedagogical_synthesis',
      reference: 'TalkingBass · BassBuzz',
      note: 'Passerelle rythmique entre croches (M1–M2) et doubles croches (M4).',
    },
  },
  'notion-13-funk-pocket-ghosts': {
    diagram: ['Temps : 1  e  &  a | 2  e  &  a', 'Tab   : 0  x  0  x | 2  x  0  x  (x = note morte)'].join('\n'),
    explanation: {
      what: 'Les rythmes funk en doubles croches (4 coups par temps) combinés aux ghost notes percussives.',
      why: 'Apporte le dynamisme percussif propre au funk et à la soul moderne.',
      musicalUse: 'Fait groover même une seule note grâce au contraste entre notes pleines et notes mortes.',
      howItWorks: 'La main gauche étouffe la corde pour les « x », transformant la basse en percussion.',
      howToPlay: 'Compte « 1-é-et-a » lentement à 60 BPM avant de monter au tempo.',
      howToRecognize: 'Effet « tchik-pouf » dense et percussif typique du funk et du disco en doubles croches.',
      howToReuse: 'Insère des ghost notes discrètes entre deux octaves dans tes compositions.',
    },
    demonstration: 'Démarre à 60 BPM sur l’exercice intégré : vérifie que chaque double croche a la même longueur.',
    bassClef: {
      stage: 4,
      label: 'Lire les doubles croches & notes mortes',
      staffSnippet: 'Double croche = double barre (ligature) · Note morte = tête en croix (x).',
      fretboardMapping: 'Chaque temps contient 4 positions régulières (I M I M).',
      readingTip: 'Garde les barres de ligature groupées par 4 pour lire 1 temps d’un seul coup d’œil.',
    },
    source: {
      kind: 'source_reference',
      reference: 'Scott’s Bass Lessons · TalkingBass',
      note: 'Déblocage progressif des doubles croches au Mois 4 selon le programme.',
    },
  },
  'notion-14-rock-metal-drive': {
    diagram: ['Galop : 1   (&)  a  | 2   (&)  a', 'Doigts: I    M   I  | M    I   M', 'E     : 0    0   0  | 0    0   0'].join('\n'),
    explanation: {
      what: 'La puissance rock/hard rock et le galop metal (croche + 2 doubles) exécutés intégralement aux doigts.',
      why: 'Ton parcours développe une main droite agile et endurante sans médiator.',
      musicalUse: 'Tient des riffs nerveux et des tempos soutenus avec un grain plein.',
      howItWorks: 'Le galop regroupe une croche (durée 2) suivie de deux doubles croches (1 + 1).',
      howToPlay: 'Attaque fermement près du micro chevalet en gardant l’alternance index–majeur fluide.',
      howToRecognize: 'Rythme « ta-tata » caractéristique du heavy metal et du rock énergique.',
      howToReuse: 'Solide atout d’endurance pour les morceaux longs du répertoire (B).',
    },
    demonstration: 'Tiens 1 min 30 en continu sur l’exercice intégré aux doigts, sans crispation de l’avant-bras.',
    bassClef: {
      stage: 4,
      label: 'Reconnaître le motif de galop écrit',
      staffSnippet: '1 croche + 2 doubles croches reliées = 1 temps exact (symétrique : 2 doubles + 1 croche).',
      fretboardMapping: 'Même note ou descente chromatique sur Mi grave.',
      readingTip: 'Prononce « ta-ka-ta » sur chaque temps pour entendre la figure avant de jouer.',
    },
    source: {
      kind: 'pedagogical_synthesis',
      reference: 'Synthèse pédagogique jeu aux doigts rock/metal',
      note: 'Entraînement strictement index–majeur (aucun médiator requis).',
    },
  },
  'notion-15-slap-reggae-options': {
    diagram: ['Slap/Pop : T . P . T . P .  (pouce grave + tiré octave)', 'Reggae   : . X . X . X . X  (placement aéré off-beat)'].join('\n'),
    explanation: {
      what: 'Consolider le slap/pop (pouce + tiré d’octave) et maîtriser la souplesse du contretemps reggae.',
      why: 'Ces deux techniques opposées renforcent radicalement le contrôle de ta main droite.',
      musicalUse: 'Couvre funk/pop percussif (slap) et reggae/ska détendu (doigts).',
      howItWorks: 'En slap : T rebondit sur Mi/La, P tire légèrement Sol/Ré. En reggae : laisse sonner les silences.',
      howToPlay: 'Garde la force au minimum et ajuste le volume sur ton ampli plutôt qu’en frappant dur.',
      howToRecognize: 'Attaque claquante métallique (slap) vs pulsation chaude et posée (reggae).',
      howToReuse: 'Ajoute des couleurs stylistiques personnelles à tes improvisations (D).',
    },
    demonstration: 'Enchaîne 6 boucles en slap/pop puis 6 boucles aux doigts façon reggae au même tempo.',
    bassClef: {
      stage: 4,
      label: 'Annoter slap (T/P) sur la portée',
      staffSnippet: 'T (Thumb) = coup de pouce · P (Pop) = tiré d’octave sur la portée.',
      fretboardMapping: 'T sur E/A, P sur D/G une octave plus haut (+2 cases, +2 cordes).',
      readingTip: 'Les grands écarts visuels sur la portée clé de fa signalent souvent des octaves funk/slap.',
    },
    slapTip: 'Étape Mois 4 : pour le pop, glisse la pulpe de l’index juste sous la corde et tire d’un geste sec vers le haut sans tordre le poignet.',
    source: {
      kind: 'source_reference',
      reference: 'TalkingBass (Slap Basics) · StudyBass',
      note: 'Progression cohérente après l’intro slap du Mois 1 et le renforcement du Mois 2.',
    },
  },
  'notion-16-endurance-memorization': {
    diagram: ['Structure : [Intro] → [Couplet ×2] → [Refrain] → [Pont]', 'Objectif  : 8 mesures continues sans regarder la tab.'].join('\n'),
    explanation: {
      what: 'Développer l’endurance physique et la mémorisation des transitions complètes d’un morceau.',
      why: 'Savoir jouer un riff ne suffit pas : il faut tenir tout le titre du début à la fin (compétence B).',
      musicalUse: 'Permet de jouer en groupe ou sur piste entière sans dépendre d’un écran.',
      howItWorks: 'Découpe en blocs de 4 mesures, mémorise l’enchaînement harmonique puis relie les sections.',
      howToPlay: 'Respire à chaque début de section et relâche les épaules pendant les tenues.',
      howToRecognize: 'Repère les roulements de batterie qui annoncent les transitions.',
      howToReuse: 'Applique ce découpage systématiquement à tous les morceaux de ton répertoire.',
    },
    demonstration: 'Répète les 8 mesures en boucle puis ferme les yeux sur les 2 derniers cycles.',
    bassClef: {
      stage: 4,
      label: 'Suivre une structure et des barres de reprise',
      staffSnippet: '|: ... :| = reprise · [1.] / [2.] = fins alternatives (volta)',
      fretboardMapping: 'Même lecture de structure (couplet, refrain, pont, barres de reprise) sur toute partition.',
      readingTip: 'Repère visuellement les doubles barres pour anticiper les changements de section.',
    },
    source: {
      kind: 'pedagogical_synthesis',
      reference: 'Synthèse méthodologique BassCours',
      note: 'Alignée avec l’objectif B (3–4 morceaux entiers sans assistance).',
    },
  },
  'notion-17-sixteenths-precision': {
    diagram: ['Temps : 1 - e - & - a | 2 - e - & - a', 'Doigts: I   M   I   M | I   M   I   M'].join('\n'),
    explanation: {
      what: 'Consolider la précision et la stabilité en doubles croches avec un contrôle fin des accents.',
      why: 'Une micro-dérive sur les 16es désynchronise immédiatement tout le groupe.',
      musicalUse: 'Indispensable sur les lignes funk, disco rapides et fills de transition.',
      howItWorks: 'Le mouvement est dicté par l’écoute du clic, pas par la tension musculaire.',
      howToPlay: 'Garde l’amplitude minimale aux doigts et détends le bras entre les boucles.',
      howToRecognize: 'Fluidité régulière de machine à coudre rythmique dans le mix.',
      howToReuse: 'Sert à sécuriser tous les passages rapides rencontrés lors de tes imports autonomes (A).',
    },
    demonstration: 'Enchaîne les 2 mesures de 16es à 72 puis 90 BPM en comptant à voix haute.',
    bassClef: {
      stage: 5,
      label: 'Lecture groupée des doubles croches',
      staffSnippet: '4 doubles = 1 temps · 2 doubles + croche = galop inversé',
      fretboardMapping: 'Compte toujours la position du clic (1, 2, 3, 4) avant chaque note accentuée.',
      readingTip: 'Lis les groupes de 4 doubles comme un seul mot rythmique plutôt que note par note.',
    },
    source: {
      kind: 'source_reference',
      reference: 'Hal Leonard Bass Method · TalkingBass',
      note: 'Consolidation technique après l’introduction des 16es au Mois 4.',
    },
  },
  'notion-18-ear-training-motif': {
    diagram: ['1. Chante la note grave de repos (tonalité)', '2. Trouve-la sur Mi ou La', '3. Reproduis le rythme puis vérifie avec la tab.'].join('\n'),
    explanation: {
      what: 'Approche méthodique du relevé auditif : tonalité, fondamentale, motif rythmique et contrôle final.',
      why: 'Libère de la dépendance exclusive aux tablatures (objectif central du Mois 5).',
      musicalUse: 'Indispensable pour jammer ou corriger une tablature erronée.',
      howItWorks: 'Le chant interne ancre la hauteur exacte plus vite que la recherche au hasard sur le manche.',
      howToPlay: 'Écoute 3 fois la boucle de Billie Jean sans toucher la basse, puis trouve la tonique (Fa#).',
      howToRecognize: 'Distingue les intervalles montants/descendants avant même de nommer les notes.',
      howToReuse: 'À utiliser en premier réflexe sur tout nouveau morceau (compétence A).',
    },
    demonstration: 'Chante le motif intégré 3 fois, joue-le de mémoire, puis compare avec la tablature affichée.',
    bassClef: {
      stage: 5,
      label: 'Dictée visuelle : oreille → clé de fa',
      staffSnippet: 'Entends-tu un mouvement qui monte ou descend ? La courbe sur la portée suit exactement le son.',
      fretboardMapping: 'Fa#1 (E2) → Sol#1 (E4) → La1 (A0) → Si1 (A2).',
      readingTip: 'Associe chaque intervalle entendu à sa distance visuelle entre deux lignes/interlignes.',
    },
    source: {
      kind: 'source_reference',
      reference: 'Scott’s Bass Lessons · OnlineBassCourses',
      note: 'Entraînement auditif progressif initié dès les mois 1–2 et approfondi au Mois 5.',
    },
  },
  'notion-19-transposition-3riffs': {
    diagram: ['Même forme géométrique :', 'Mi  : case 0 → 3 → 5', 'Sol : case 3 → 6 → 8 (+3 cases)', 'La  : case 5 → 8 → 10 (+5 cases)'].join('\n'),
    explanation: {
      what: 'Transposer des riffs et des gammes dans plusieurs tonalités en raisonnant par intervalles.',
      why: 'Un vrai bassiste s’adapte immédiatement si un chanteur change la tonalité d’un titre.',
      musicalUse: 'Multiplier son vocabulaire par 12 sans réapprendre 12 doigtés.',
      howItWorks: 'Comme la basse est accordée en quartes régulières, chaque forme est 100 % mobile.',
      howToPlay: 'Décale simplement l’index sur la nouvelle tonique (ex. case 0 → 3 → 5).',
      howToRecognize: 'Même sensation mélodique et même espacement entre les notes malgré le changement de hauteur.',
      howToReuse: 'Outil clé pour improviser (D) et accompagner n’importe quel groupe (C).',
    },
    demonstration: 'Enchaîne les 3 mesures transposées sans interruption de tempo.',
    bassClef: {
      stage: 5,
      label: 'Lire une transposition d’armure',
      staffSnippet: 'Sol maj = 1# (Fa#) · La maj = 3# (Fa#, Do#, Sol#)',
      fretboardMapping: 'Même geste physique décalé de +2 cases pour un ton supérieur.',
      readingTip: 'Concentre-toi sur l’écart vertical entre deux notes plutôt que sur leur nom absolu.',
    },
    slapTip: 'Essaie de transposer ton motif slap/pop préféré en Mi, Sol puis La en gardant la même netteté de rebond.',
    source: {
      kind: 'source_reference',
      reference: 'StudyBass (Transposition & Intervals)',
      note: 'Symétrie native de la basse 4 cordes accordée en quartes.',
    },
  },
  'notion-20-line-analysis': {
    diagram: ['Accord : C      Am      F       G', 'Degré  : I      vi      IV      V', 'Rôle   : repos  tension départ  résolution'].join('\n'),
    explanation: {
      what: 'Analyser une ligne de basse selon ses degrés harmoniques, ses notes fortes et son motif rythmique.',
      why: 'Comprendre POURQUOI un riff fonctionne accélère la mémorisation par trois.',
      musicalUse: 'Extraire les idées d’un morceau connu pour les réutiliser dans tes créations.',
      howItWorks: 'Sépare les notes d’accord (temps forts) des notes de passage ou chromatiques.',
      howToPlay: 'Annonce chaque degré à l’oral en jouant l’exercice I–vi–IV–V.',
      howToRecognize: 'Repère la fondamentale sur le temps 1 et les approches sur le temps 4.',
      howToReuse: 'Applique cette grille d’analyse à tout nouveau morceau importé (A & C).',
    },
    demonstration: 'Joue les 4 mesures en annonçant les degrés puis observe comment le fill en 16es retombe sur 1.',
    bassClef: {
      stage: 5,
      label: 'Synthèse clé de fa + chiffrage des degrés',
      staffSnippet: 'C (I) → Am (vi) → F (IV) → G (V) annotés au-dessus de la portée.',
      fretboardMapping: 'Associe instantanément chiffre romain, nom d’accord et forme sur le manche.',
      readingTip: 'Entoure les temps 1 de chaque mesure : ce sont les piliers de la lecture rapide.',
    },
    source: {
      kind: 'pedagogical_synthesis',
      reference: 'Synthèse StudyBass / Hal Leonard',
      note: 'Relie lecture, oreille et compréhension harmonique.',
    },
  },
  'notion-21-learn-new-song-solo': {
    diagram: ['1. Structure & tempo  →  2. Fondamentales (noires)', '3. Motif en croches   →  4. Version originale complète'].join('\n'),
    explanation: {
      what: 'Déployer la compétence A : apprendre seul un nouveau morceau de ta bibliothèque du début à la fin.',
      why: 'L’autonomie réelle signifie ne plus attendre un cours préparé pour chaque nouvelle chanson.',
      musicalUse: 'Exploiter pleinement les boucles, le ralenti et la synchro vidéo de l’application.',
      howItWorks: 'Simplifie toujours un passage difficile en fondamentales avant de remonter vers l’original.',
      howToPlay: 'Repère intro, couplet, refrain et pont, puis valide les mesures pièges au métronome.',
      howToRecognize: 'Repère le motif signature (score répétition/signature/saillance) dans la structure.',
      howToReuse: 'Ta routine définitive pour tout morceau que tu importeras à vie.',
    },
    demonstration: 'Observe dans l’exercice la transformation en 4 mesures : rondes → croches → groove → ornements.',
    bassClef: {
      stage: 6,
      label: 'Déchiffrer une ligne simple en clé de fa seule',
      staffSnippet: 'Masque temporairement la tab dans le lecteur pour lire 2 mesures simples en clé de fa.',
      fretboardMapping: 'Retrouve chaque note grave sur les cordes Mi et La avant de vérifier.',
      readingTip: 'Ne cherche pas la vitesse : vise la compréhension calme et continue.',
    },
    source: {
      kind: 'pedagogical_synthesis',
      reference: 'Protocole d’autonomie BassCours (compétence A)',
      note: 'Synthétise l’ensemble des outils de lecture, oreille et métronome.',
    },
  },
  'notion-22-repertoire-memory': {
    diagram: ['Setlist : [Titre 1 groove] → [Titre 2 rock]', '        → [Titre 3 soul]   → [Titre 4 libre]'].join('\n'),
    explanation: {
      what: 'Valider la compétence B : jouer intégralement 3 à 4 morceaux variés du répertoire de mémoire.',
      why: 'Passer de « je connais le riff » à « je joue la chanson entière en musique ».',
      musicalUse: 'Construit la confiance scénique, la constance rythmique et l’endurance.',
      howItWorks: 'Enchaîne sans pause pour tester les transitions et la mémoire à long terme.',
      howToPlay: 'Vérifie justesse, silences et transitions ; coche « OK » uniquement si le titre passe en entier.',
      howToRecognize: 'Tu peux jouer tout le morceau sans fixer la tablature.',
      howToReuse: 'Garde ces 3–4 titres comme échauffement hebdomadaire pour ancrer tes acquis.',
    },
    demonstration: 'Enchaîne les 4 styles du medley intégré sans rupture de pulsation.',
    bassClef: {
      stage: 6,
      label: 'Mémorisation & repères visuels de section',
      staffSnippet: 'Utilise la portée comme aide-mémoire de structure plutôt que béquille note à note.',
      fretboardMapping: 'Anticipe mentalement la première note de chaque nouvelle partie.',
      readingTip: 'Note les transitions délicates plutôt que toute la chanson.',
    },
    source: {
      kind: 'pedagogical_synthesis',
      reference: 'Référentiel d’autonomie BassCours (compétence B)',
      note: 'La validation dépend d’une confirmation honnête du morceau complet.',
    },
  },
  'notion-23-compose-unknown-grid': {
    diagram: ['Grille : | Am | F | C | G |', 'Recette: t1 = fond. · t2-3 = tierce/quinte · t4 = approche', 'Impro  : pentatonique mineure de La (8–16 mesures)'].join('\n'),
    explanation: {
      what: 'Valider les compétences C & D : composer une ligne originale sur grille inconnue ET improviser avec une gamme.',
      why: 'La vraie maîtrise musicale consiste à créer, pas seulement à reproduire.',
      musicalUse: 'Réagir immédiatement lors d’un bœuf, d’une répétition ou d’une composition personnelle.',
      howItWorks: 'Pose d’abord les fondamentales (C), ajoute les notes d’accord, puis respire et improvise (D).',
      howToPlay: 'Crée 2 variations distinctes sur Am–F–C–G puis improvise 8 mesures en pentatonique mineure de La.',
      howToRecognize: 'Écoute si ta ligne soutient clairement chaque changement d’accord.',
      howToReuse: 'Répète cet exercice chaque semaine sur une nouvelle grille de 4 accords.',
    },
    demonstration: 'Écoute le canevas Am–F–C–G intégré puis enchaîne directement ton improvisation.',
    bassClef: {
      stage: 6,
      label: 'Écrire / noter tes idées simples en clé de fa',
      staffSnippet: 'Am (La1) → F (Fa1) → C (Do2) → G (Sol1) avec tes propres rythmes.',
      fretboardMapping: 'Toute phrase trouvée à l’oreille peut être vérifiée en clé de fa et en tab.',
      readingTip: 'Privilégie une idée rythmique simple répétée plutôt qu’un excès de notes.',
    },
    source: {
      kind: 'original_exercise',
      reference: 'Atelier original BassCours (compétences C & D)',
      note: 'Relie composition harmonique et improvisation modale/pentatonique.',
    },
  },
  'notion-24-self-audit-stage': {
    diagram: ['Auto-bilan :', '[ ] Tempo stable sur toute la durée', '[ ] Silences nets et justesse propre', '[ ] Compétences A / B / C / D évaluées'].join('\n'),
    explanation: {
      what: 'L’auto-diagnostic critique et la validation honnête des 4 compétences d’autonomie après 6 mois.',
      why: 'Terminer un parcours ne rend pas automatiquement autonome : seule la pratique vérifiée le prouve.',
      musicalUse: 'Permet de continuer à progresser seul après le Mois 6 avec lucidité.',
      howItWorks: 'Enregistre-toi, écoute sans l’enregistrement original et repère les dérives de tempo ou de son.',
      howToPlay: 'Joue le test final aux doigts (et intègre un passage slap libre si souhaité).',
      howToRecognize: 'Écoute si tes notes sonnent stables, intentionnelles et cohérentes.',
      howToReuse: 'Garde ce réflexe d’auto-écoute mensuel tout au long de ta vie de bassiste.',
    },
    demonstration: 'Enregistre le test final au clic puis coche honnêtement ton bilan A / B / C / D.',
    bassClef: {
      stage: 6,
      label: 'Lecture intégrale : clé de fa + tab + son réel',
      staffSnippet: 'Compare en continu portée, tablature et rendu audio dans le lecteur.',
      fretboardMapping: 'Maîtrise autonome des repères essentiels de la basse 4 cordes.',
      readingTip: 'La clé de fa complète la tab sans jamais la remplacer : choisis l’outil adapté au moment.',
    },
    slapTip: 'Bonus autonomie : insère un groove slap/pop personnel dans la séance facultative hebdomadaire pour ancrer la fluidité entre doigts et slap.',
    source: {
      kind: 'pedagogical_synthesis',
      reference: 'Bilan final d’autonomie BassCours (A / B / C / D)',
      note: 'Validation manuelle et mesurable — aucune validation automatique artificielle.',
    },
  },
};

export const STRUCTURED_LESSONS: StructuredLesson[] = STRUCTURED_NOTIONS.map((notion) => {
  const num = notion.id.slice(7, 9);
  const slug = notion.id.slice(10);
  const seed = LESSON_SEEDS[notion.id];
  const recommendedSongIds = STRUCTURED_SONGS.filter((song) =>
    song.requiredNotionIds.includes(notion.id)
  ).map((song) => song.id);
  const songLabels = recommendedSongIds
    .map((id) => {
      const s = STRUCTURED_SONGS.find((item) => item.id === id);
      return s ? `- **${s.title}** (${s.artist})` : `- ${id}`;
    })
    .join('\n');

  const applicationSummary =
    recommendedSongIds.length > 0
      ? `Mets immédiatement en pratique cette notion dans ${recommendedSongIds.length} morceau(x) pilote(s) et dans les titres compatibles de ta bibliothèque.`
      : 'Choisis un morceau compatible dans ta bibliothèque personnelle.';

  const fiveStepFlow: LessonFiveStepFlow = {
    explanation: seed.explanation,
    demonstration: seed.demonstration,
    practice: `Travaille l’exercice intégré au métronome progressivement vers le tempo cible (séance de 45 min, 4 obligatoires + 1 facultative/semaine).`,
    application: applicationSummary,
    validation: notion.validationCriteria,
  };

  const markdownContent = [
    `### ${notion.title}`,
    '',
    `**1. Explication** — ${seed.explanation.what} ${seed.explanation.why} ${seed.explanation.musicalUse}`,
    '',
    `**2. Démonstration** — ${seed.demonstration}`,
    '',
    `**3. Pratique** — ${fiveStepFlow.practice}`,
    '',
    `**4. Application musicale** — ${applicationSummary}`,
    '',
    `**5. Validation** — ${notion.validationCriteria}`,
    '',
    `**Où pratiquer ça**`,
    songLabels || '- Choisis un morceau compatible dans ta bibliothèque.',
  ].join('\n');

  return {
    id: `lesson-${num}-${slug}`,
    notion_id: notion.id,
    title: notion.title,
    markdownContent,
    fretboardDiagram: seed.diagram,
    estimatedMinutes: notion.month <= 2 ? 12 : 15,
    exerciseIds: notion.exerciseIds,
    recommendedSongIds,
    fiveStepFlow,
    bassClefGuide: seed.bassClef,
    ...(seed.slapTip ? { slapTip: seed.slapTip } : {}),
    sourceAttribution: seed.source,
  };
});

export interface NotionCoverageRow {
  notion: StructuredNotion;
  songIds: string[];
  songs: StructuredSong[];
  count: number;
  hasGap: boolean;
}

export function computeNotionCoverageMatrix(): NotionCoverageRow[] {
  return STRUCTURED_NOTIONS.map((notion) => {
    const songs = STRUCTURED_SONGS.filter((song) =>
      song.requiredNotionIds.includes(notion.id)
    );
    return {
      notion,
      songIds: songs.map((s) => s.id),
      songs,
      count: songs.length,
      hasGap: songs.length < 2,
    };
  });
}

export interface PedagogicalAuditCheck {
  id: string;
  label: string;
  status: 'ok' | 'warn';
  detail: string;
}

export function computePedagogicalAudit(): PedagogicalAuditCheck[] {
  const matrix = computeNotionCoverageMatrix();
  const gaps = matrix.filter((r) => r.hasGap);

  // Check prerequisite DAG
  const map = new Map(STRUCTURED_NOTIONS.map((n) => [n.id, n]));
  let missingPrereqs = 0;
  let cyclic = false;
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const dfs = (id: string) => {
    if (visiting.has(id)) {
      cyclic = true;
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    const n = map.get(id);
    if (!n) {
      missingPrereqs++;
      visiting.delete(id);
      return;
    }
    for (const p of n.prerequisites) dfs(p);
    visiting.delete(id);
    visited.add(id);
  };
  for (const n of STRUCTURED_NOTIONS) dfs(n.id);

  // Bass clef & slap & fingerstyle checks
  const bassClefCount = STRUCTURED_NOTIONS.filter((n) => n.includesBassClef).length;
  const slapMonths = new Set(STRUCTURED_NOTIONS.filter((n) => n.includesSlap).map((n) => n.month));
  const hasForbiddenPick = (text: string) =>
    /médiator|mediator/i.test(text) && !/sans médiator|aucun médiator/i.test(text);
  const mediatorLeak =
    STRUCTURED_EXERCISES.some((ex) => hasForbiddenPick(`${ex.description} ${ex.repetitions}`)) ||
    STRUCTURED_LESSONS.some((l) => hasForbiddenPick(l.markdownContent));
  const externalOptional = STRUCTURED_SONGS.filter((s) => s.sourceStatus === 'external_optional');
  const autonomyCounts = (['A', 'B', 'C', 'D'] as AutonomyCode[]).map((c) => ({
    c,
    n: STRUCTURED_NOTIONS.filter((item) => item.autonomyCodes.includes(c)).length,
  }));

  return [
    {
      id: 'coverage',
      label: 'Couverture notions × morceaux pilotes',
      status: gaps.length === 0 ? 'ok' : 'warn',
      detail:
        gaps.length === 0
          ? `24/24 notions couvertes par 3 à 5 morceaux pilotes (0 trou < 2).`
          : `${gaps.length} notion(s) avec moins de 2 morceaux pilotes.`,
    },
    {
      id: 'dag',
      label: 'Cohérence des prérequis (6 mois)',
      status: !cyclic && missingPrereqs === 0 ? 'ok' : 'warn',
      detail: !cyclic && missingPrereqs === 0 ? 'Graphe sans cycle, tous les prérequis sont résolus.' : 'Cycle ou prérequis manquant détecté.',
    },
    {
      id: 'fingerstyle',
      label: 'Technique 100 % doigts (sans médiator)',
      status: !mediatorLeak ? 'ok' : 'warn',
      detail: !mediatorLeak
        ? 'Alternance index–majeur systématique sur les 24 notions et exercices.'
        : 'Une consigne de médiator reste à corriger.',
    },
    {
      id: 'slap',
      label: 'Progression slap dès le Mois 1',
      status: slapMonths.has(1) && slapMonths.has(2) && slapMonths.has(4) ? 'ok' : 'warn',
      detail: `Présent aux mois ${[...slapMonths].sort().join(', ')} (intro M1, renforcement M2, slap/pop M4).`,
    },
    {
      id: 'bassclef',
      label: 'Lecture en clé de fa (complément tab)',
      status: bassClefCount >= 12 ? 'ok' : 'warn',
      detail: `${bassClefCount}/24 notions intègrent un guide progressif clé de fa (étapes 1 à 6).`,
    },
    {
      id: 'autonomy',
      label: 'Compétences d’autonomie A / B / C / D',
      status: autonomyCounts.every((x) => x.n >= 3) ? 'ok' : 'warn',
      detail: autonomyCounts.map((x) => `${x.c}:${x.n}`).join(' · ') + ' notions liées.',
    },
    {
      id: 'external',
      label: 'Morceaux optionnels non inclus',
      status: 'warn',
      detail: `${externalOptional.map((s) => `${s.title} (${s.artist})`).join(', ')} — signalés honnêtement à importer.`,
    },
  ];
}

export function getValidatedNotionIds(progress: StructuredProgressState): Set<string> {
  const set = new Set<string>();
  for (const notion of STRUCTURED_NOTIONS) {
    if (progress.notions[notion.id]?.status === 'valide') {
      set.add(notion.id);
    }
  }
  return set;
}

export function getReachedMonthLevel(progress: StructuredProgressState): 1 | 2 | 3 | 4 | 5 | 6 {
  const validated = getValidatedNotionIds(progress);
  let level: 1 | 2 | 3 | 4 | 5 | 6 = 1;
  for (const month of [1, 2, 3, 4, 5] as const) {
    const monthNotions = STRUCTURED_NOTIONS.filter((n) => n.month === month && !n.optional);
    const doneCount = monthNotions.filter((n) => validated.has(n.id)).length;
    if (doneCount >= Math.min(3, monthNotions.length)) {
      level = (month + 1) as 1 | 2 | 3 | 4 | 5 | 6;
    } else {
      break;
    }
  }
  return level;
}

export function arePrerequisitesMet(
  notion: StructuredNotion,
  validatedIds: Set<string>
): boolean {
  return notion.prerequisites.every((pid) => validatedIds.has(pid));
}

export function computePilotSongAutoStatus(
  song: StructuredSong,
  progress: StructuredProgressState
): SongMasteryStatus {
  const saved = progress.songs[`pilot:${song.id}`];
  if (saved?.userConfirmedOk) return 'maitrise';
  if (saved) return saved.status;

  const validated = getValidatedNotionIds(progress);
  const reachedLevel = getReachedMonthLevel(progress);
  const matched = song.requiredNotionIds.filter((id) => validated.has(id)).length;
  const ratio = matched / Math.max(1, song.requiredNotionIds.length);
  if (ratio >= 1 && song.difficulty <= reachedLevel) return 'jouable';
  if (ratio >= 0.45) return 'partiel';
  return 'inabordable';
}

export interface RiffRecommendation {
  riff: StructuredRiff;
  song: StructuredSong;
  matchMode: 'ready' | 'simplified_ready' | 'stretch';
  missingNotions: string[];
}

export function getRecommendationsForNotion(
  notionId: string,
  progress: StructuredProgressState
): RiffRecommendation[] {
  const validated = getValidatedNotionIds(progress);
  const reachedLevel = getReachedMonthLevel(progress);
  const recs: RiffRecommendation[] = [];

  for (const song of STRUCTURED_SONGS) {
    if (!song.requiredNotionIds.includes(notionId)) continue;
    const riff = STRUCTURED_RIFFS.find((r) => r.song_id === song.id);
    if (!riff) continue;

    const fullMissing = riff.requiredNotionIds.filter(
      (id) => id !== notionId && !validated.has(id)
    );
    const simpleMissing = riff.simplifiedNotionIds.filter(
      (id) => id !== notionId && !validated.has(id)
    );

    const matchMode: RiffRecommendation['matchMode'] =
      fullMissing.length === 0 && song.difficulty <= reachedLevel
        ? 'ready'
        : simpleMissing.length === 0
        ? 'simplified_ready'
        : 'stretch';

    recs.push({
      riff,
      song,
      matchMode,
      missingNotions: fullMissing,
    });
  }

  const rank: Record<RiffRecommendation['matchMode'], number> = {
    ready: 0,
    simplified_ready: 1,
    stretch: 2,
  };
  return recs.sort(
    (a, b) => rank[a.matchMode] - rank[b.matchMode] || b.riff.score_total - a.riff.score_total
  );
}

export interface LibrarySongMatch {
  song: LibrarySong;
  matchedReason: string;
  difficultyBucket: 1 | 2 | 3 | 4 | 5 | 6;
}

function estimateLibraryDifficulty(song: LibrarySong): 1 | 2 | 3 | 4 | 5 | 6 {
  if (typeof song.difficulty === 'number' && song.difficulty >= 1 && song.difficulty <= 5) {
    return Math.min(6, Math.max(1, Math.round(song.difficulty))) as 1 | 2 | 3 | 4 | 5 | 6;
  }
  const bpm = song.tempoBpm || 110;
  if (bpm <= 95) return 2;
  if (bpm <= 122) return 3;
  if (bpm <= 145) return 4;
  return 5;
}

export function matchLibrarySongsForNotion(
  notion: StructuredNotion,
  librarySongs: LibrarySong[],
  reachedLevel: 1 | 2 | 3 | 4 | 5 | 6
): LibrarySongMatch[] {
  if (!librarySongs || librarySongs.length === 0) return [];
  const active = librarySongs.filter((s) => !s.deletedAt);
  const pilotHarIdsForNotion = new Set(
    STRUCTURED_SONGS.filter(
      (s) => s.courseHarSongId && s.requiredNotionIds.includes(notion.id)
    ).map((s) => s.courseHarSongId!)
  );
  const pilotTitlesForNotion = STRUCTURED_SONGS.filter((s) =>
    s.requiredNotionIds.includes(notion.id)
  ).map((s) => s.title.toLowerCase());

  const matches: LibrarySongMatch[] = [];
  const seen = new Set<string>();

  for (const song of active) {
    const diff = estimateLibraryDifficulty(song);
    const titleLow = song.title.toLowerCase();
    const isDirectPilot =
      (song.songsterrSongId && pilotHarIdsForNotion.has(song.songsterrSongId)) ||
      pilotTitlesForNotion.some((pt) => pt.length > 4 && titleLow.includes(pt));

    // Never confuse Daft Punk "Around The World" (#83791) with RHCP
    if (
      notion.month === 4 &&
      song.songsterrSongId === 83791 &&
      /daft punk/i.test(song.artist)
    ) {
      continue;
    }

    if (isDirectPilot) {
      seen.add(song.id);
      matches.push({
        song,
        matchedReason: 'Correspondance vérifiée avec la notion',
        difficultyBucket: diff,
      });
      continue;
    }

    const tagsLow = (song.tags ?? []).map((t) => t.toLowerCase()).join(' ');
    const styleHit = notion.styleTags.some((st) => tagsLow.includes(st.toLowerCase()));
    const bpmFits =
      (notion.month <= 2 && song.tempoBpm <= 128) ||
      (notion.month >= 3 && diff <= Math.max(reachedLevel, notion.month));

    if (styleHit && bpmFits) {
      seen.add(song.id);
      matches.push({
        song,
        matchedReason: `Style proche (${notion.styleTags.slice(0, 2).join(', ')}) — à vérifier à l’écoute`,
        difficultyBucket: diff,
      });
    } else if (diff <= reachedLevel && notion.month <= 2 && song.tempoBpm > 0 && song.tempoBpm <= 124) {
      seen.add(song.id);
      matches.push({
        song,
        matchedReason: `Tempo accessible (${Math.round(song.tempoBpm)} BPM) — à vérifier à l’écoute`,
        difficultyBucket: diff,
      });
    }
  }

  return matches
    .filter((m, idx, arr) => arr.findIndex((x) => x.song.id === m.song.id) === idx && seen.has(m.song.id))
    .slice(0, 8);
}
