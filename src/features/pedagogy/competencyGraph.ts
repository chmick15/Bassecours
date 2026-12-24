import { CourseDataset } from './courseModel';
import { CourseProgressState } from './courseProgressStore';

export type CompetencyDomain =
  | 'main_droite'
  | 'main_gauche'
  | 'rythme_groove'
  | 'theorie_harmonie'
  | 'lecture_oreille'
  | 'autonomie_impro';

export type CompetencyStatus = 'non_demarree' | 'en_cours' | 'a_reviser' | 'validee';

export interface BassCompetency {
  id: string;
  domain: CompetencyDomain;
  title: string;
  description: string;
  month: number;
  prerequisites: string[];
  linkedWeeks: number[];
  transferSongs: Array<{ songId?: number; title: string; artist: string }>;
  validationCriteria: string;
}

export const COMPETENCY_DOMAIN_META: Record<
  CompetencyDomain,
  { label: string; shortLabel: string; toneClass: string }
> = {
  main_droite: {
    label: 'Main droite & Son',
    shortLabel: 'Main droite',
    toneClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  },
  main_gauche: {
    label: 'Main gauche & Manche',
    shortLabel: 'Main gauche',
    toneClass: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  rythme_groove: {
    label: 'Rythme & Groove',
    shortLabel: 'Rythme',
    toneClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  },
  theorie_harmonie: {
    label: 'Théorie & Harmonie',
    shortLabel: 'Théorie',
    toneClass: 'border-[#8a4fd1]/50 bg-[#663399]/20 text-[#d7b8f7]',
  },
  lecture_oreille: {
    label: 'Lecture & Oreille',
    shortLabel: 'Oreille',
    toneClass: 'border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-300',
  },
  autonomie_impro: {
    label: 'Autonomie & Improvisation',
    shortLabel: 'Autonomie',
    toneClass: 'border-[#e3c28d]/50 bg-[#e3c28d]/10 text-[#f3dec0]',
  },
};

export const BASS_COMPETENCY_GRAPH: BassCompetency[] = [
  {
    id: 'comp-alternation-im',
    domain: 'main_droite',
    title: 'Alternance index-majeur régulière',
    description: 'Attaque homogène sans crispation sur cordes à vide puis frettées.',
    month: 1,
    prerequisites: [],
    linkedWeeks: [1, 2],
    transferSongs: [
      { title: 'Étude cordes à vide I–M (8 m.)', artist: 'StudyBass' },
      { title: 'Pompe en croches E–A–D–G', artist: 'Hal Leonard' },
    ],
    validationCriteria: '8 mesures de croches régulières avec volume égal entre index et majeur.',
  },
  {
    id: 'comp-quarter-eighth-pulse',
    domain: 'rythme_groove',
    title: 'Pulsation noires & croches au métronome',
    description: 'Tenir le temps 1 et verrouiller son attaque avec la grosse caisse.',
    month: 1,
    prerequisites: [],
    linkedWeeks: [1, 3, 4],
    transferSongs: [
      { title: 'Exercice pulse 4/4 (temps 2 & 4)', artist: 'Carol Kaye' },
      { title: 'Alternance noires / croches', artist: 'Hal Leonard' },
    ],
    validationCriteria: 'Boucle 4/4 propre sur 2 grilles différentes sans accélération.',
  },
  {
    id: 'comp-left-hand-muting',
    domain: 'main_gauche',
    title: 'Position main gauche & étouffement',
    description: 'Pouce en face du majeur, doigts courbés près des barrettes, zéro note parasite.',
    month: 1,
    prerequisites: [],
    linkedWeeks: [2, 3],
    transferSongs: [
      { title: 'Formule 1–2–3–4 & étouffement', artist: 'BassBuzz' },
      { title: 'Déplacements sans bruit de frette', artist: 'StudyBass' },
    ],
    validationCriteria: 'Passage d’une corde à l’autre sans résonance indésirable.',
  },
  {
    id: 'comp-open-notes-tuning',
    domain: 'lecture_oreille',
    title: 'Notes des cordes à vide & accordages alternatifs',
    description: 'Repérer E-A-D-G puis adapter ses repères en D standard et Eb standard.',
    month: 1,
    prerequisites: [],
    linkedWeeks: [2, 7, 15],
    transferSongs: [
      { title: 'Cycle E–A–D–G en clé de fa', artist: 'Hal Leonard' },
      { title: 'Transposition repères -½ ton / -1 ton', artist: 'StudyBass' },
    ],
    validationCriteria: 'S’accorder seul à l’accordeur YIN et nommer chaque corde.',
  },
  {
    id: 'comp-chromatic-approaches',
    domain: 'theorie_harmonie',
    title: 'Approches chromatiques vers la fondamentale',
    description: 'Relier deux accords avec une note de passage à ½ ton au-dessus ou en dessous.',
    month: 2,
    prerequisites: ['comp-quarter-eighth-pulse'],
    linkedWeeks: [5, 13],
    transferSongs: [
      { title: 'Étude I–vi–IV–V avec approches', artist: 'StudyBass' },
      { title: 'Transitions chromatiques montantes', artist: 'TalkingBass' },
    ],
    validationCriteria: 'Improviser 2 transitions chromatiques fluides sur I–vi–IV–V.',
  },
  {
    id: 'comp-root-fifth-octave',
    domain: 'theorie_harmonie',
    title: 'Boîtes fondamentale–quinte–octave',
    description: 'Visualiser instantanément la quinte et l’octave depuis n’importe quelle case.',
    month: 2,
    prerequisites: ['comp-left-hand-muting'],
    linkedWeeks: [6, 7, 11],
    transferSongs: [
      { title: 'Étude R–5–8 sur cycle I–IV–V', artist: 'StudyBass' },
      { title: 'Sauts de corde en croches', artist: 'Ed Friedland' },
    ],
    validationCriteria: 'Construire une ligne R-5-8 dans 3 tonalités sans tablature.',
  },
  {
    id: 'comp-staccato-silences',
    domain: 'rythme_groove',
    title: 'Staccato & silences actifs',
    description: 'Couper la durée des notes pour faire respirer le groove (doigts, sans slap).',
    month: 2,
    prerequisites: ['comp-left-hand-muting', 'comp-alternation-im'],
    linkedWeeks: [6, 8],
    transferSongs: [
      { title: 'Alternance legato / staccato', artist: 'TalkingBass' },
      { title: 'Lecture soupirs & demi-soupirs', artist: 'Hal Leonard' },
    ],
    validationCriteria: 'Différence audible entre legato et staccato sur le même riff.',
  },
  {
    id: 'comp-minor-pentatonic',
    domain: 'autonomie_impro',
    title: 'Gamme pentatonique mineure (1re position)',
    description: 'Mémoriser le schéma transférable et improviser des phrases courtes qui respirent.',
    month: 2,
    prerequisites: ['comp-root-fifth-octave'],
    linkedWeeks: [5, 7, 8],
    transferSongs: [
      { title: 'Boîte pentatonique mineure mobile', artist: 'Ed Friedland' },
      { title: 'Phrasé question/réponse (Am)', artist: 'StudyBass' },
    ],
    validationCriteria: 'Improviser 8 mesures sur le backing track Am funk en retombant sur la fondamentale.',
  },
  {
    id: 'comp-syncopation-offbeats',
    domain: 'rythme_groove',
    title: 'Contretemps & syncopes',
    description: 'Placer des notes sur les « et » et tenir les liaisons par-dessus le temps.',
    month: 3,
    prerequisites: ['comp-staccato-silences'],
    linkedWeeks: [9, 12],
    transferSongs: [
      { title: 'Étude syncopes & liaisons 4/4', artist: 'Carol Kaye' },
      { title: 'One-drop & contretemps reggae', artist: 'TalkingBass' },
    ],
    validationCriteria: 'Compter à voix haute « 1 et 2 et 3 et 4 et » en jouant la syncope.',
  },
  {
    id: 'comp-disco-octaves',
    domain: 'main_droite',
    title: 'Octaves disco & fluidité inter-cordes',
    description: 'Sauter d’une corde avec régularité et étouffer la corde sautée.',
    month: 3,
    prerequisites: ['comp-root-fifth-octave'],
    linkedWeeks: [11, 20],
    transferSongs: [
      { title: 'Octaves régulières sur 4 accords', artist: 'TalkingBass' },
      { title: 'Endurance sauts de corde (110 BPM)', artist: 'StudyBass' },
    ],
    validationCriteria: 'Enchaîner 4 accords en octaves sans crispation à 110+ BPM.',
  },
  {
    id: 'comp-triads-maj-min',
    domain: 'theorie_harmonie',
    title: 'Triades majeures & mineures sur la grille',
    description: 'Distinguer tierce majeure et tierce mineure sur le manche et à l’oreille.',
    month: 3,
    prerequisites: ['comp-root-fifth-octave'],
    linkedWeeks: [10, 12, 14],
    transferSongs: [
      { title: 'Arpèges diatoniques en clé de fa', artist: 'Hal Leonard' },
      { title: 'Contraste tierce M / tierce m', artist: 'StudyBass' },
    ],
    validationCriteria: 'Arpéger une grille I–vi–IV–V en tierces/quintes sans regarder de tab.',
  },
  {
    id: 'comp-slides-legato',
    domain: 'main_gauche',
    title: 'Slides, hammer-ons & pull-offs',
    description: 'Utiliser l’expressivité main gauche en restant parfaitement en place rythmiquement.',
    month: 3,
    prerequisites: ['comp-left-hand-muting'],
    linkedWeeks: [13, 14],
    transferSongs: [
      { title: 'Étude legato soul (slides courts)', artist: 'Ed Friedland' },
      { title: 'Hammer-ons / pull-offs réguliers', artist: 'TalkingBass' },
    ],
    validationCriteria: 'Notes liées aussi présentes et justes que les notes pincées.',
  },
  {
    id: 'comp-key-signatures-transposition',
    domain: 'lecture_oreille',
    title: 'Armures & transposition d’un ½ ton / 1 ton',
    description: 'Comprendre I–vi–IV–V en Lab majeur (Eb) et transposer rapidement une grille.',
    month: 4,
    prerequisites: ['comp-triads-maj-min', 'comp-open-notes-tuning'],
    linkedWeeks: [15],
    transferSongs: [
      { title: 'Cycle des quintes (C → F → Bb → Eb)', artist: 'StudyBass' },
      { title: 'Transposition directe d’une grille', artist: 'Hal Leonard' },
    ],
    validationCriteria: 'Jouer I–vi–IV–V en Sol puis en Lab majeur sans support écrit.',
  },
  {
    id: 'comp-16th-subdivision',
    domain: 'rythme_groove',
    title: 'Subdivision en doubles croches (« 1 e & a »)',
    description: 'Sentir et placer les 4 subdivisions par temps dans les lignes funk/soul.',
    month: 4,
    prerequisites: ['comp-syncopation-offbeats'],
    linkedWeeks: [16, 20, 21],
    transferSongs: [
      { title: 'Permutations 16es (4 coups/temps)', artist: 'Carol Kaye' },
      { title: 'Étude funk « 2 doubles + croche »', artist: 'TalkingBass' },
    ],
    validationCriteria: 'Lire et jouer 4 mesures de doubles croches sans perte de tempo.',
  },
  {
    id: 'comp-ghost-notes',
    domain: 'main_gauche',
    title: 'Ghost notes (notes mortes percussives)',
    description: 'Étouffer proprement main gauche pour ajouter une frappe sèche entre deux vraies notes.',
    month: 4,
    prerequisites: ['comp-16th-subdivision'],
    linkedWeeks: [16, 18, 26],
    transferSongs: [
      { title: 'Pocket funk notes mortes (8 m.)', artist: 'TalkingBass' },
      { title: 'Contraste attaque franche / muette', artist: 'StudyBass' },
    ],
    validationCriteria: 'Ghost notes nettes et percussives, jamais de note étouffée qui sonne faux.',
  },
  {
    id: 'comp-slap-pop-intro',
    domain: 'main_droite',
    title: 'Initiation slap & pop (pouce + index)',
    description: 'Rebond détendu du pouce sur la corde grave et tiré léger en octave.',
    month: 5,
    prerequisites: ['comp-disco-octaves', 'comp-ghost-notes'],
    linkedWeeks: [17, 18],
    transferSongs: [
      { title: 'Rebond pouce (E/A) & pop octave', artist: 'TalkingBass' },
      { title: 'Cellule slap/pop lente à 70 BPM', artist: 'BassBuzz' },
    ],
    validationCriteria: 'Motif slap/pop en boucle lente (70 % tempo) avec son équilibré.',
  },
  {
    id: 'comp-rock-endurance',
    domain: 'main_droite',
    title: 'Endurance & attaque homogène pop-rock',
    description: 'Maintenir des croches rapides puis doubles croches sans tension d’avant-bras.',
    month: 5,
    prerequisites: ['comp-alternation-im', 'comp-16th-subdivision'],
    linkedWeeks: [19, 24],
    transferSongs: [
      { title: 'Étude endurance croches (16 m.)', artist: 'StudyBass' },
      { title: 'Galop & 16es continues aux doigts', artist: 'TalkingBass' },
    ],
    validationCriteria: 'Tenir 16 mesures régulières sans fatigue ni baisse de volume.',
  },
  {
    id: 'comp-odd-meters',
    domain: 'rythme_groove',
    title: 'Mesures impaires (7/4, 6/4, transitions)',
    description: 'Découper une mesure impaire en sous-groupes naturels (ex. 3+4 ou 4+3).',
    month: 5,
    prerequisites: ['comp-syncopation-offbeats'],
    linkedWeeks: [22],
    transferSongs: [
      { title: 'Ostinato 5/4 (découpage 3+2)', artist: 'Hal Leonard' },
      { title: 'Groove rock 7/4 (découpage 4+3)', artist: 'TalkingBass' },
    ],
    validationCriteria: 'Boucler 8 mesures en 7/4 et retrouver le temps 1 à chaque cycle.',
  },
  {
    id: 'comp-walking-disco-bass',
    domain: 'theorie_harmonie',
    title: 'Mouvements de basse disco & blues 12 mesures',
    description: 'Enchaîner accords et notes de passage sur grilles disco/funk et blues 12 mesures.',
    month: 6,
    prerequisites: ['comp-triads-maj-min', 'comp-chromatic-approaches'],
    linkedWeeks: [21, 23],
    transferSongs: [
      { title: 'Walking bass blues 12 mesures', artist: 'Ed Friedland' },
      { title: 'Tumbao afro-cubain & groove disco', artist: 'Carol Kaye' },
    ],
    validationCriteria: 'Accompagner le backing track Shuffle Blues pendant 2 grilles complètes.',
  },
  {
    id: 'comp-autonomous-performance',
    domain: 'autonomie_impro',
    title: 'Autonomie complète & jeu de groupe',
    description: 'Apprendre un morceau hors tab, s’adapter à une vidéo et improviser en tonalité.',
    month: 6,
    prerequisites: ['comp-key-signatures-transposition', 'comp-walking-disco-bass'],
    linkedWeeks: [25, 26],
    transferSongs: [
      { title: 'Grille jazz-funk complète (16 m.)', artist: 'Ed Friedland' },
      { title: 'Relevé d’oreille & impro dorienne', artist: 'Carol Kaye' },
    ],
    validationCriteria: 'Jouer une grille complète sur backing track + improviser 16 mesures.',
  },
];

export interface EvaluatedCompetency {
  competency: BassCompetency;
  status: CompetencyStatus;
  completedSessions: number;
  totalSessions: number;
  completionPercent: number;
  needsReviewCount: number;
  prerequisitesMet: boolean;
  missingPrerequisites: string[];
}

export function evaluateCompetencies(
  dataset: CourseDataset,
  progress: CourseProgressState
): EvaluatedCompetency[] {
  const weekSessionsMap = new Map<number, string[]>();
  for (const w of dataset.weeks) {
    weekSessionsMap.set(
      w.semaine,
      w.seances.map((s) => s.id)
    );
  }

  const baseStatus = new Map<string, EvaluatedCompetency>();

  for (const comp of BASS_COMPETENCY_GRAPH) {
    const sessionIds: string[] = [];
    for (const wn of comp.linkedWeeks) {
      sessionIds.push(...(weekSessionsMap.get(wn) ?? []));
    }

    let completedSessions = 0;
    let needsReviewCount = 0;

    for (const sid of sessionIds) {
      const entry = progress.sessions[sid];
      if (!entry) continue;
      if (entry.declared.completed) completedSessions++;
      for (const outcome of Object.values(entry.declared.exerciseOutcomes ?? {})) {
        if (outcome === 'a_retravailler' || outcome === 'difficile') {
          needsReviewCount++;
        }
      }
    }

    const totalSessions = sessionIds.length;
    const completionPercent =
      totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

    let status: CompetencyStatus = 'non_demarree';
    if (needsReviewCount > 0) {
      status = 'a_reviser';
    } else if (totalSessions > 0 && completedSessions >= totalSessions) {
      status = 'validee';
    } else if (completedSessions > 0) {
      status = 'en_cours';
    }

    baseStatus.set(comp.id, {
      competency: comp,
      status,
      completedSessions,
      totalSessions,
      completionPercent,
      needsReviewCount,
      prerequisitesMet: true,
      missingPrerequisites: [],
    });
  }

  return BASS_COMPETENCY_GRAPH.map((comp) => {
    const ev = baseStatus.get(comp.id)!;
    const missing = comp.prerequisites
      .filter((pid) => baseStatus.get(pid)?.status !== 'validee')
      .map((pid) => BASS_COMPETENCY_GRAPH.find((c) => c.id === pid)?.title ?? pid);

    return {
      ...ev,
      prerequisitesMet: missing.length === 0,
      missingPrerequisites: missing,
    };
  });
}
