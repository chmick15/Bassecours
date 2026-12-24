import {
  BookOpen,
  CheckCircle2,
  Compass,
  Library,
  Music2,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { LibrarySong } from '../../lib/libraryStore';
import {
  findBestRhythmExcerptsInLibrary,
  RhythmModuleKey,
} from '../../lib/rhythmExcerptFinder';
import {
  buildLearnerPlayabilityProfile,
  computeSongPlayability,
  getPlayabilityTone,
} from '../../lib/songPlayability';
import {
  analyzeAlphaTexForPedagogy,
  OPEN_STRING_OPTIONS,
  OpenStringNum,
} from './alphaTexPedagogy';
import type { StructuredExercise, StructuredNotion } from './structuredCurriculum';

interface RhythmSlot {
  label: string;
  subLabel: string;
  kind: 'accent' | 'attack' | 'sustain' | 'rest';
}

interface SongSectionLink {
  title: string;
  artist: string;
  barRange: string;
  whyHere: string;
  searchTokens: string[];
}

interface DocumentaryFallbackExercise {
  title: string;
  sourceNote: string;
  description: string;
  exercise: StructuredExercise;
}

export interface PlayLibrarySongRange {
  startBar: number;
  endBar: number;
  label?: string;
}

export interface InAppTheoryModule {
  id: string;
  rhythmKey: RhythmModuleKey;
  month: 1 | 2 | 3 | 4 | 5;
  order: number;
  whenToLearn: string;
  shortTitle: string;
  title: string;
  badge: string;
  formula: string;
  summary: string;
  whyItExists: string;
  countingGuide: string;
  visualGridTitle: string;
  visualGrid: RhythmSlot[];
  comparisonRows: Array<{ label: string; beats: string; feel: string }>;
  bassClefNote: string;
  commonMistakes: string[];
  drillExercise: StructuredExercise;
  linkedNotion: StructuredNotion;
  linkedScale: {
    scaleId: string;
    scaleLabel: string;
    howToUse: string;
    exercise: StructuredExercise;
  };
  documentaryExercises: DocumentaryFallbackExercise[];
  songSections: SongSectionLink[];
}

const makeTex = (title: string, bpm: number, body: string, timeSig?: string) =>
  [
    `\\title "${title}"`,
    `\\tempo ${bpm}`,
    ...(timeSig ? [`\\ts ${timeSig}`] : []),
    `\\instrument 33`,
    `\\tuning G2 D2 A1 E1`,
    `.`,
    body,
  ].join('\n');

const makeNotion = (
  id: string,
  title: string,
  month: number,
  order: number,
  level: 'debutant' | 'intermediaire' | 'avance',
  shortGoal: string
): StructuredNotion =>
  ({
    id,
    title,
    month,
    order,
    prerequisites: [],
    level,
    category: 'rythme',
    autonomyCodes: ['A', 'B'],
    includesBassClef: true,
    shortGoal,
  }) as unknown as StructuredNotion;

export const IN_APP_THEORY_MODULES: InAppTheoryModule[] = [
  {
    id: 'mod-pulse-quarters',
    rhythmKey: 'pulse_quarters',
    month: 1,
    order: 1,
    whenToLearn: 'Mois 1 · Semaine 1 (avant toute chanson)',
    shortTitle: 'Rondes / Blanches / Noires',
    title: 'Pulsation : rondes, blanches & noires',
    badge: 'M1 · Étape 1',
    formula: '𝅝 = 4 temps · 𝅗𝅥 = 2 temps · ♩ = 1 temps',
    summary:
      'Avant de courir avec des rythmes complexes, tout bassiste pose une pulsation inébranlable. La ronde tient toute une mesure 4/4 (4 temps), la blanche dure 2 temps et la noire marque exactement chaque temps du métronome.',
    whyItExists:
      '80 % du rôle de la basse consiste à faire respirer le temps 1 et verrouiller la pulsation avec la grosse caisse. Une simple noire bien placée groove mieux qu’une cascade de notes bancales.',
    countingGuide:
      'Tape du pied sur 1 · 2 · 3 · 4 sans jamais t’arrêter. Dis chaque chiffre à voix haute. Sur une ronde, laisse vibrer la note jusqu’au « 4 » complet avant d’étouffer ou de changer.',
    visualGridTitle: 'Comparaison sur 1 mesure 4/4 (4 temps)',
    visualGrid: [
      { label: '1', subLabel: 'Noire (I)', kind: 'accent' },
      { label: '2', subLabel: 'Noire (M)', kind: 'attack' },
      { label: '3', subLabel: 'Noire (I)', kind: 'accent' },
      { label: '4', subLabel: 'Noire (M)', kind: 'attack' },
      { label: '1', subLabel: 'Blanche', kind: 'accent' },
      { label: '2', subLabel: 'Tenue', kind: 'sustain' },
      { label: '3', subLabel: 'Blanche', kind: 'accent' },
      { label: '4', subLabel: 'Tenue', kind: 'sustain' },
    ],
    comparisonRows: [
      { label: 'Ronde', beats: '1 (..2..3..4)', feel: 'Assise profonde, ballades, entrées de couplets' },
      { label: 'Blanche', beats: '1 (..2) | 3 (..4)', feel: 'Soul, rock posé, progression d’accords calme' },
      { label: 'Noire', beats: '1 | 2 | 3 | 4', feel: 'Walking bass, pulse pop/rock solide' },
    ],
    bassClefNote:
      'Ronde = ovale vide sans hampe · Blanche = ovale vide avec hampe · Noire = tête pleine avec hampe.',
    commonMistakes: [
      'Presser légèrement sur les notes longues au lieu d’attendre calmement le clic suivant.',
      'Arrêter le pied pendant les rondes et blanches.',
    ],
    drillExercise: {
      id: 'lab-ex-pulse-quarters-8m',
      notion_id: 'notion-01-pulse-quarters',
      title: 'Rondes, blanches, noires & silences (8 mesures)',
      description: 'm.1–2 : rondes · m.3–4 : blanches · m.5–6 : noires régulières · m.7–8 : mix avec soupirs.',
      alphaTex: makeTex(
        'Rondes Blanches Noires 8m',
        72,
        '0.4.1 | 3.4.1 | 0.4.2 3.4.2 | 5.4.2 3.4.2 | 0.4.4 0.4 3.4 3.4 | 5.4 5.4 3.4 2.4 | 0.4 0.4 r.4 0.4 | 3.4 r.4 5.4 0.4'
      ),
      targetBpm: 100,
      minBpm: 56,
      loopBars: 8,
      type: 'rythme',
      maxRhythmSubdivision: 'quarter',
      repetitions: '3 boucles en tapant du pied sur chaque temps',
      validationHint: 'Chaque attaque masque presque le clic du métronome tellement elle est juste.',
      positionMains: 'Main droite : alternance index–majeur constante, même sur les noires lentes.',
    },
    linkedNotion: makeNotion('notion-01-pulse-quarters', 'Pulsation & figures de base', 1, 1, 'debutant', 'Maîtriser rondes, blanches, noires et soupirs au métronome.'),
    linkedScale: {
      scaleId: 'major',
      scaleLabel: 'Gamme majeure (Ionien)',
      howToUse: 'Parcours la gamme majeure de Sol en noires régulières pour associer chaque temps à un degré stable.',
      exercise: {
        id: 'lab-scale-major-quarters-8m',
        notion_id: 'notion-01-pulse-quarters',
        title: 'Gamme majeure de Sol en noires & blanches (8 m.)',
        description: 'Apprendre la gamme majeure sur le manche tout en posant une pulsation parfaite.',
        alphaTex: makeTex(
          'Gamme Majeure de Sol - Noires 8m',
          72,
          '3.4.4 5.4 2.3 3.3 | 5.3 2.2 4.2 5.2 | 5.2 4.2 2.2 5.3 | 3.3 2.3 5.4 3.4 | 3.4.2 5.3.2 | 5.2.2 5.3.2 | 3.4.4 2.3 5.3 5.2 | 3.4.1'
        ),
        targetBpm: 104,
        minBpm: 56,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'quarter',
        repetitions: '3 montées/descentes en nommant les degrés 1–2–3–4–5–6–7–8',
        validationHint: 'Son rond, zéro frise et rythme carré sur 1–2–3–4.',
        positionMains: 'Doigté 2–4 (Mi) · 1–2–4 (La) · 1–3–4 (Ré).',
      },
    },
    documentaryExercises: [
      {
        title: 'Permutations 1–2–3–4 (« L’araignée ») en noires',
        sourceNote: 'Classique pédagogique (indépendance main gauche)',
        description: 'Enchaîne les 4 doigts sur les 4 cordes à tempo calme pour délier la main gauche sans tension.',
        exercise: {
          id: 'doc-spider-quarters-8m',
          notion_id: 'notion-01-pulse-quarters',
          title: 'Araignée 1–2–3–4 sur 4 cordes (8 m.)',
          description: 'Montée sur E–A–D–G puis descente inversée 4–3–2–1 en noires posées.',
          alphaTex: makeTex(
            'Araignee 1-2-3-4 (8m)',
            68,
            '5.4.4 6.4 7.4 8.4 | 5.3 6.3 7.3 8.3 | 5.2 6.2 7.2 8.2 | 5.1 6.1 7.1 8.1 | 8.1 7.1 6.1 5.1 | 8.2 7.2 6.2 5.2 | 8.3 7.3 6.3 5.3 | 8.4 7.4 6.4 5.4'
          ),
          targetBpm: 96,
          minBpm: 52,
          loopBars: 8,
          type: 'technique',
          maxRhythmSubdivision: 'quarter',
          repetitions: '2 cycles en gardant les doigts proches des frettes',
          validationHint: 'Aucune cassure entre les cordes et aucune crispation du pouce.',
          positionMains: 'Un doigt par case (cases 5 à 8) pour un écart confortable.',
        },
      },
      {
        title: 'Fondamentales I–IV–V en rondes & blanches',
        sourceNote: 'Base d’accompagnement pop/rock/soul',
        description: 'Accompagne une progression Sol – Do – Ré – Sol avec transitions propres avant chaque temps 1.',
        exercise: {
          id: 'doc-roots-i-iv-v-8m',
          notion_id: 'notion-01-pulse-quarters',
          title: 'Progression I–IV–V en blanches & noires (8 m.)',
          description: 'Passer proprement de G à C puis D en maintenant la résonance pleine.',
          alphaTex: makeTex(
            'Fondamentales I-IV-V (8m)',
            76,
            '3.4.1 | 3.4.2 3.3.2 | 3.3.1 | 5.3.1 | 3.4.4 3.4 3.3 3.3 | 5.3 5.3 3.3 3.3 | 3.4.2 5.3.2 | 3.4.1'
          ),
          targetBpm: 108,
          minBpm: 60,
          loopBars: 8,
          type: 'ligne',
          maxRhythmSubdivision: 'quarter',
          repetitions: '4 cycles en écoutant le changement d’harmonie',
          validationHint: 'Changement de corde silencieux, note pleine jusqu’au dernier instant.',
          positionMains: 'Reste en cases 3 à 5 : tout tient sans déplacer la main.',
        },
      },
    ],
    songSections: [
      { title: 'Stand by Me', artist: 'Ben E. King', barRange: 'm.1–8', whyHere: 'Travailler d’abord les fondamentales en rondes/blanches pour sentir l’harmonie.', searchTokens: ['stand by me'] },
      { title: 'Zombie', artist: 'The Cranberries', barRange: 'm.1–8', whyHere: 'Parfait pour ancrer les changements d’accords Em–C–G–D sur des durées longues.', searchTokens: ['zombie'] },
    ],
  },
  {
    id: 'mod-open-strings',
    rhythmKey: 'open_strings',
    month: 1,
    order: 2,
    whenToLearn: 'Mois 1 · Transversal (à refaire à chaque nouveau rythme)',
    shortTitle: 'Cordes à vide',
    title: 'Cordes à vide & étouffement studio (E–A–D–G)',
    badge: 'M1 · Transversal',
    formula: 'Main droite régulière + étouffement net = son pro',
    summary:
      'Travailler sur les cordes à vide isole complètement la main droite, le rythme et le placement sur le métronome. C’est la technique universelle de toute l’application : utilisable pour chaque exercice et chaque morceau importé.',
    whyItExists:
      'Sans la main gauche à gérer, tu entends immédiatement si ton index frappe plus fort que ton majeur, ou si une corde grave continue de baver.',
    countingGuide:
      'Enchaîne 4 mesures par corde (Mi → La → Ré → Sol) en vérifiant que les cordes voisines restent muettes. Utilise le bouton « À vide » en haut de n’importe quel module ou dans le lecteur.',
    visualGridTitle: 'Cycle universel de contrôle sur les 4 cordes à vide',
    visualGrid: [
      { label: 'Mi (E)', subLabel: '4e corde', kind: 'accent' },
      { label: 'Étouff.', subLabel: 'MG douce', kind: 'sustain' },
      { label: 'La (A)', subLabel: '3e corde', kind: 'attack' },
      { label: 'Étouff.', subLabel: 'Buté sur E', kind: 'sustain' },
      { label: 'Ré (D)', subLabel: '2e corde', kind: 'attack' },
      { label: 'Étouff.', subLabel: 'Pouce sur A', kind: 'sustain' },
      { label: 'Sol (G)', subLabel: '1re corde', kind: 'accent' },
      { label: 'Étouff.', subLabel: 'Zéro bruit', kind: 'sustain' },
    ],
    comparisonRows: [
      { label: 'Corde de Mi (4)', beats: 'E1 à vide', feel: 'Contrôle la force pour éviter la frise métallique' },
      { label: 'Corde de La (3)', beats: 'A1 à vide', feel: 'Le doigt se repose naturellement sur Mi (buté)' },
      { label: 'Corde de Ré (2)', beats: 'D2 à vide', feel: 'Déplace le pouce pour couper La & Mi' },
      { label: 'Corde de Sol (1)', beats: 'G2 à vide', feel: 'Attaque horizontale régulière sans tirer vers le haut' },
    ],
    bassClefNote:
      'Les 4 repères piliers en clé de fa : E1 (sous la 1re ligne), A1 (1er interligne), D2 (3e ligne centrale), G2 (4e interligne).',
    commonMistakes: [
      'Laisser vibrer la corde de Mi pendant que tu joues Ré ou Sol.',
      'Attaquer l’index beaucoup plus fort que le majeur.',
    ],
    drillExercise: {
      id: 'lab-ex-open-strings-8m',
      notion_id: 'notion-01-pulse-quarters',
      title: 'Cycle rythmique complet sur cordes à vide (8 m.)',
      description: 'Noires → croches → noires pointées → 2 doubles + croche sur Mi, La, Ré et Sol.',
      alphaTex: makeTex(
        'Cordes a Vide Universel 8m',
        72,
        '0.4.4 0.4 0.4 0.4 | 0.3 0.3 0.3 0.3 | 0.4.8 0.4 0.4 0.4 0.3 0.3 0.3 0.3 | 0.2 0.2 0.2 0.2 0.1 0.1 0.1 0.1 | 0.4.4{d} 0.4.8 0.4.4{d} 0.4.8 | 0.3.4{d} 0.3.8 0.3.4{d} 0.3.8 | 0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 0.4.8 0.3.16 0.3.16 0.3.8 0.3.16 0.3.16 0.3.8 | 0.4.4 0.3.4 0.2.4 0.1.4'
      ),
      targetBpm: 100,
      minBpm: 56,
      loopBars: 8,
      type: 'rythme',
      maxRhythmSubdivision: 'sixteenth',
      repetitions: '3 boucles en changeant la corde cible (Mi, La, Ré, Sol)',
      validationHint: 'Son parfaitement propre et égal entre index et majeur.',
      positionMains: 'Pouce flottant ou en appui sur le micro + technique butée.',
    },
    linkedNotion: makeNotion('notion-01-pulse-quarters', 'Cordes à vide & régularité', 1, 2, 'debutant', 'Isoler le rythme et le muting sur Mi, La, Ré et Sol à vide.'),
    linkedScale: {
      scaleId: 'minor-pentatonic',
      scaleLabel: 'Pentatonique mineure',
      howToUse: 'Alterner 1 mesure de corde de Mi à vide puis 1 mesure de pentatonique mineure de Mi pour garder le même son.',
      exercise: {
        id: 'lab-scale-open-em-penta-8m',
        notion_id: 'notion-01-pulse-quarters',
        title: 'Mi à vide + Pentatonique mineure (8 m.)',
        description: 'Garde l’égalité sonore de la corde à vide quand tu passes sur les notes frettées.',
        alphaTex: makeTex(
          'Corde Mi + Penta Mineure 8m',
          74,
          '0.4.4 0.4 0.4 0.4 | 0.4 3.4 0.3 2.3 | 0.4.4 0.4 0.4 0.4 | 2.3 0.3 3.4 0.4 | 0.4.8 0.4 0.4 0.4 0.4 0.4 0.4 0.4 | 0.4 3.4 0.3 2.3 0.2 2.2 0.2 2.3 | 0.4 0.4 3.4 3.4 0.3 0.3 2.3 2.3 | 0.2.4 2.3.4 3.4.4 0.4.4'
        ),
        targetBpm: 108,
        minBpm: 58,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'eighth',
        repetitions: '3 boucles en comparant le volume des notes à vide et frettées',
        validationHint: 'Transition invisible entre corde à vide et case frettée.',
        positionMains: 'Main gauche proche des frettes 2–3, prête à étouffer.',
      },
    },
    documentaryExercises: [
      {
        title: 'Cross-string muting (traversées de cordes propres)',
        sourceNote: 'Méthode standard d’étouffement main droite',
        description: 'Monte et descends entre Mi, La, Ré, Sol en coupant immédiatement chaque corde précédente.',
        exercise: {
          id: 'doc-open-muting-8m',
          notion_id: 'notion-01-pulse-quarters',
          title: 'Traversées de cordes à vide & silence net (8 m.)',
          description: 'Sauts E→D et A→G pour automatiser le placement du pouce.',
          alphaTex: makeTex(
            'Etouffement 4 Cordes 8m',
            70,
            '0.4.4 r.4 0.3.4 r.4 | 0.2.4 r.4 0.1.4 r.4 | 0.4.4 r.4 0.2.4 r.4 | 0.3.4 r.4 0.1.4 r.4 | 0.4.8 0.4.4 r.8 0.3.8 0.3.4 r.8 | 0.2.8 0.2.4 r.8 0.1.8 0.1.4 r.8 | 0.1.4 0.2.4 0.3.4 0.4.4 | 0.4.2 r.2'
          ),
          targetBpm: 96,
          minBpm: 54,
          loopBars: 8,
          type: 'technique',
          maxRhythmSubdivision: 'eighth',
          repetitions: '3 boucles en écoutant le silence absolu sur chaque soupir',
          validationHint: 'Zéro résonance parasite pendant les soupirs.',
          positionMains: 'Main droite descend avec le pouce sur la corde grave voisine.',
        },
      },
    ],
    songSections: [
      { title: 'Another One Bites the Dust', artist: 'Queen', barRange: 'm.1–8', whyHere: 'Travail idéal sur la corde de Mi à vide pour caler l’attaque et les silences.', searchTokens: ['another one bites the dust'] },
      { title: 'Come As You Are', artist: 'Nirvana', barRange: 'm.2–9', whyHere: 'Écoute de la résonance naturelle des cordes Mi et La à vide.', searchTokens: ['come as you are'] },
    ],
  },
  {
    id: 'mod-eighths',
    rhythmKey: 'eighths',
    month: 1,
    order: 3,
    whenToLearn: 'Mois 1 · Semaines 2–4 (le moteur rock/pop)',
    shortTitle: 'Croches régulières',
    title: 'Croches régulières (1 & 2 & 3 & 4 &)',
    badge: 'M1 · Étape 3',
    formula: '2 croches égales = 1 temps (8 par mesure 4/4)',
    summary:
      'La croche coupe chaque temps en deux moitiés exactement égales : une sur le temps (« 1 ») et une sur le contretemps (« & »). C’est le moteur universel de la basse rock, pop, punk et indie.',
    whyItExists:
      '90 % des premiers morceaux complets reposent sur des croches fluides et égales. Apprendre l’alternance stricte index–majeur ici te servira pour toute ta vie de bassiste.',
    countingGuide:
      'Compte « 1 · et · 2 · et · 3 · et · 4 · et » avec régularité mécanique. L’index joue les chiffres (1, 2, 3, 4) et le majeur joue les « et » !',
    visualGridTitle: 'Grille 4/4 : 8 croches égales par mesure',
    visualGrid: [
      { label: '1', subLabel: 'Index', kind: 'accent' },
      { label: '&', subLabel: 'Majeur', kind: 'attack' },
      { label: '2', subLabel: 'Index', kind: 'accent' },
      { label: '&', subLabel: 'Majeur', kind: 'attack' },
      { label: '3', subLabel: 'Index', kind: 'accent' },
      { label: '&', subLabel: 'Majeur', kind: 'attack' },
      { label: '4', subLabel: 'Index', kind: 'accent' },
      { label: '&', subLabel: 'Majeur', kind: 'attack' },
    ],
    comparisonRows: [
      { label: 'Noires', beats: '1 | 2 | 3 | 4', feel: '4 attaques par mesure (calme, posé)' },
      { label: 'Croches régulières', beats: '1 & 2 & 3 & 4 &', feel: '8 attaques par mesure (élan rock/pop continu)' },
      { label: 'Croches accentuées sur 1 & 3', beats: '1 & 2 & 3 & 4 &', feel: 'Donne du relief au lieu d’un son robotique' },
    ],
    bassClefNote:
      'En clé de fa, deux croches sont reliées par UNE seule barre horizontale (ligature simple) ou portent un petit crochet.',
    commonMistakes: [
      'Jouer uniquement avec l’index (fatigue et perte de régularité).',
      'Boiter sur le « & » (le faire arriver en retard comme un shuffle involontaire).',
    ],
    drillExercise: {
      id: 'lab-ex-eighths-8m',
      notion_id: 'notion-03-eighth-notes',
      title: 'Moteur de croches rock/pop (8 mesures)',
      description: 'Progression E–G–A–C en croches strictes aux doigts avec passages de notes de liaison.',
      alphaTex: makeTex(
        'Moteur Croches 8m',
        84,
        '0.4.8 0.4 0.4 0.4 0.4 0.4 0.4 0.4 | 3.4 3.4 3.4 3.4 3.4 3.4 3.4 3.4 | 0.3 0.3 0.3 0.3 0.3 0.3 0.3 0.3 | 3.3 3.3 3.3 3.3 2.3 2.3 0.3 0.3 | 0.4 0.4 0.4 0.4 0.4 0.4 2.4 3.4 | 3.4 3.4 3.4 3.4 3.4 3.4 5.4 0.3 | 0.3 0.3 0.3 0.3 0.3 0.3 2.3 3.3 | 3.3 3.3 2.3 2.3 0.4 0.4 0.4.4'
      ),
      targetBpm: 122,
      minBpm: 66,
      loopBars: 8,
      type: 'rythme',
      maxRhythmSubdivision: 'eighth',
      repetitions: '4 cycles de 8 mesures en alternant index–majeur strictement',
      validationHint: 'Zéro décalage entre index et majeur, tempo stable de m.1 à m.8.',
      positionMains: 'Légère détente du poignet droit, doigts proches des cordes.',
    },
    linkedNotion: makeNotion('notion-03-eighth-notes', 'Croches régulières (8th notes)', 1, 3, 'debutant', 'Installer un moteur de croches rock/pop régulier aux doigts.'),
    linkedScale: {
      scaleId: 'natural-minor',
      scaleLabel: 'Gamme mineure naturelle',
      howToUse: 'Double chaque note de la gamme mineure naturelle en croches (« Mi-Mi, Fa#-Fa#, Sol-Sol… ») pour maîtriser le manche et l’endurance.',
      exercise: {
        id: 'lab-scale-minor-eighths-8m',
        notion_id: 'notion-03-eighth-notes',
        title: 'Gamme mineure naturelle en croches doublées (8 m.)',
        description: 'Monte et descends la gamme mineure de La en doublant chaque degré en croches régulières.',
        alphaTex: makeTex(
          'Mineure Naturelle Croches 8m',
          80,
          '5.4.8 5.4 7.4 7.4 8.4 8.4 5.3 5.3 | 7.3 7.3 8.3 8.3 5.2 5.2 7.2 7.2 | 7.2 7.2 5.2 5.2 8.3 8.3 7.3 7.3 | 5.3 5.3 8.4 8.4 7.4 7.4 5.4 5.4 | 5.4 5.4 5.4 5.4 8.4 8.4 8.4 8.4 | 5.3 5.3 5.3 5.3 7.3 7.3 7.3 7.3 | 5.4 7.4 8.4 5.3 7.3 5.3 8.4 7.4 | 5.4.8 5.4 5.4 5.4 5.4.2'
        ),
        targetBpm: 112,
        minBpm: 62,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'eighth',
        repetitions: '3 boucles fluides en index–majeur strict',
        validationHint: 'Chaque passage de corde reste parfaitement dans le tempo.',
        positionMains: 'Doigté mobile 1–3–4 (Mi) · 1–3–4 (La) · 1–3 (Ré).',
      },
    },
    documentaryExercises: [
      {
        title: 'Ligne rock en croches avec notes d’approche',
        sourceNote: 'Standard pédagogique rock/indie',
        description: 'Travaille la propulsion continue en ajoutant un chromatisme sur le temps 4& avant chaque changement.',
        exercise: {
          id: 'doc-rock-eighths-approach-8m',
          notion_id: 'notion-03-eighth-notes',
          title: 'Croches rock + approches chromatiques (8 m.)',
          description: 'Transition fluide entre G–E–C–D grâce aux notes de passage sur « 4& ».',
          alphaTex: makeTex(
            'Croches Rock Approches 8m',
            88,
            '3.4.8 3.4 3.4 3.4 3.4 3.4 2.4 1.4 | 0.4 0.4 0.4 0.4 0.4 0.4 1.4 2.4 | 3.3 3.3 3.3 3.3 3.3 3.3 4.3 4.3 | 5.3 5.3 5.3 5.3 5.3 5.3 4.3 3.3 | 3.4 3.4 3.4 3.4 3.4 3.4 2.4 1.4 | 0.4 0.4 0.4 0.4 0.4 0.4 1.4 2.4 | 3.3 3.3 3.3 3.3 5.3 5.3 5.3 5.3 | 3.4.8 3.4 3.4 3.4 3.4.2'
          ),
          targetBpm: 126,
          minBpm: 68,
          loopBars: 8,
          type: 'ligne',
          maxRhythmSubdivision: 'eighth',
          repetitions: '4 cycles pour automatiser l’endurance main droite',
          validationHint: 'Le tempo ne ralentit jamais sur les notes de passage.',
          positionMains: 'Reste souple sur le poignet droit, amplitude minimale.',
        },
      },
    ],
    songSections: [
      { title: 'With or Without You', artist: 'U2', barRange: 'm.1–8', whyHere: 'L’exemple absolu de croches régulières hypnotiques sur D–A–Bm–G.', searchTokens: ['with or without you'] },
      { title: 'Yellow', artist: 'Coldplay', barRange: 'm.9–16', whyHere: 'Groove rock-pop idéal pour développer la constance des croches.', searchTokens: ['yellow'] },
    ],
  },
  {
    id: 'mod-dotted-quarter',
    rhythmKey: 'dotted_quarter',
    month: 2,
    order: 4,
    whenToLearn: 'Mois 2 · Semaine 5 (premières sensations de rebond)',
    shortTitle: 'Noires pointées',
    title: 'Les noires pointées (♩. = 1,5 temps)',
    badge: 'M2 · Étape 4',
    formula: '♩. = ♩ + ♪ = 3 croches (1,5 temps)',
    summary:
      'Un point placé à droite d’une note ajoute exactement la moitié de sa valeur. La noire pointée dure donc 3 croches complètes avant une croche de réponse qui relance vers l’avant.',
    whyItExists:
      'C’est le moteur de grands riffs rock, soul et pop : elle crée un balancement « daaa-da » impossible avec des noires carrées.',
    countingGuide:
      'Compte les 8 croches : « 1 · et · 2 · ET · 3 · et · 4 · ET ». Joue sur « 1 », tiens sur « et » et « 2 », puis relance sur « ET » !',
    visualGridTitle: 'Grille 4/4 : noire pointée + croche (×2)',
    visualGrid: [
      { label: '1', subLabel: 'Attaque', kind: 'accent' },
      { label: '&', subLabel: 'Tenue', kind: 'sustain' },
      { label: '2', subLabel: 'Tenue', kind: 'sustain' },
      { label: '&', subLabel: 'Croche !', kind: 'attack' },
      { label: '3', subLabel: 'Attaque', kind: 'accent' },
      { label: '&', subLabel: 'Tenue', kind: 'sustain' },
      { label: '4', subLabel: 'Tenue', kind: 'sustain' },
      { label: '&', subLabel: 'Croche !', kind: 'attack' },
    ],
    comparisonRows: [
      { label: 'Noire + noire', beats: '1 | 2', feel: 'Droit, carré (2 + 2 croches)' },
      { label: 'Noire pointée + croche', beats: '1 (..2) &', feel: 'Suspendu puis relancé (3 + 1 croches)' },
    ],
    bassClefNote:
      'Repère le petit point juste à droite de la tête noire. La croche qui suit complète les 2 temps.',
    commonMistakes: [
      'Jouer la croche trop tôt au lieu d’attendre le « ET » du 2.',
      'Couper la note après 1 temps seulement.',
    ],
    drillExercise: {
      id: 'lab-ex-dotted-quarter-8m',
      notion_id: 'notion-07-syncopation-rests',
      title: 'Maîtriser les noires pointées (8 mesures)',
      description: 'm.1–2 : noires repères · m.3–4 : croches · m.5–6 : noires pointées + croches · m.7–8 : riff complet.',
      alphaTex: makeTex(
        'Noires Pointees 8m',
        82,
        '0.4.4 0.4 0.4 0.4 | 3.4 3.4 5.4 3.4 | 0.4.8 0.4 0.4 0.4 0.4 0.4 0.4 0.4 | 3.4 3.4 3.4 3.4 5.4 5.4 3.4 3.4 | 0.4.4{d} 0.4.8 0.4.4{d} 3.4.8 | 5.4.4{d} 3.4.8 2.4.4{d} 0.4.8 | 7.3.4{d} 7.3.8 10.3.8 7.3.8 5.3.4 | 3.3.4{d} 2.3.8 2.3.4{d} 0.3.8'
      ),
      targetBpm: 112,
      minBpm: 66,
      loopBars: 8,
      type: 'rythme',
      maxRhythmSubdivision: 'eighth',
      repetitions: '4 cycles complets en tapant 1–2–3–4 du pied',
      validationHint: 'La croche tombe pile sur le « ET » du 2 et du 4.',
      positionMains: 'Laisse résonner les 3 croches complètes avant d’attaquer la réponse.',
    },
    linkedNotion: makeNotion('notion-07-syncopation-rests', 'Noires pointées & croche', 2, 4, 'intermediaire', 'Lire et sentir la noire pointée + croche dans des riffs réels.'),
    linkedScale: {
      scaleId: 'major-pentatonic',
      scaleLabel: 'Pentatonique majeure',
      howToUse: 'Joue la pentatonique majeure (style Motown / soul) en motif « noire pointée + croche » pour un groove chantant.',
      exercise: {
        id: 'lab-scale-major-penta-dotted-8m',
        notion_id: 'notion-07-syncopation-rests',
        title: 'Pentatonique majeure en noires pointées (8 m.)',
        description: 'Motif soul fondamental : fondamentale (♩.) + quinte/sixte/tierce (♪).',
        alphaTex: makeTex(
          'Penta Majeure Pointee 8m',
          80,
          '5.3.4{d} 5.3.8 7.3.4{d} 4.2.8 | 7.2.4{d} 4.2.8 7.3.4{d} 5.3.8 | 2.3.4{d} 4.3.8 4.2.4{d} 2.2.8 | 4.3.4{d} 2.3.8 5.3.4{d} 7.3.8 | 5.3.4{d} 7.3.8 4.2.4{d} 7.2.8 | 7.2.4{d} 4.2.8 7.3.4{d} 4.3.8 | 2.3.4{d} 7.3.8 5.3.4{d} 4.2.8 | 5.3.4{d} 5.3.8 5.3.2'
        ),
        targetBpm: 112,
        minBpm: 62,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'eighth',
        repetitions: '3 boucles en chantant « 1 (..2) ET »',
        validationHint: 'Groove soul rebondissant sans précipitation.',
        positionMains: 'Doigté mobile 2–4 (Mi/La) · 1–4 (La/Ré).',
      },
    },
    documentaryExercises: [
      {
        title: 'Groove Motown (fondamentale ♩. + quinte ♪)',
        sourceNote: 'Figure emblématique Soul / R&B (Hal Leonard Bass Method)',
        description: 'Base universelle soul/pop : laisse sonner la fondamentale sur 1,5 temps et prépare l’accord suivant.',
        exercise: {
          id: 'doc-soul-dotted-8m',
          notion_id: 'notion-07-syncopation-rests',
          title: 'Groove soul en noires pointées (8 m.)',
          description: 'Progression A – F#m – D – E avec anticipation typique.',
          alphaTex: makeTex(
            'Groove Soul Pointee 8m',
            82,
            '0.3.4{d} 0.3.8 4.4.4{d} 2.4.8 | 2.4.4{d} 2.4.8 4.4.4{d} 0.4.8 | 5.3.4{d} 5.3.8 7.3.4{d} 5.3.8 | 7.3.4{d} 7.3.8 4.4.4{d} 2.4.8 | 0.3.4{d} 4.4.8 0.3.4{d} 2.3.8 | 2.4.4{d} 4.4.8 2.4.4{d} 0.4.8 | 5.3.4{d} 4.3.8 5.3.4{d} 7.3.8 | 7.3.4{d} 4.4.8 0.3.2'
          ),
          targetBpm: 116,
          minBpm: 64,
          loopBars: 8,
          type: 'ligne',
          maxRhythmSubdivision: 'eighth',
          repetitions: '4 cycles en écoutant le rebond sur le 2&',
          validationHint: 'La liaison vers l’accord suivant tombe naturellement.',
          positionMains: 'Laisse la main gauche détendue pendant les tenues.',
        },
      },
    ],
    songSections: [
      { title: 'Seven Nation Army', artist: 'The White Stripes', barRange: 'm.1–8', whyHere: 'Noire pointée + croche iconique sur le riff principal.', searchTokens: ['seven nation army'] },
      { title: 'Stand by Me', artist: 'Ben E. King', barRange: 'm.1–8', whyHere: 'La référence soul en noires pointées.', searchTokens: ['stand by me'] },
    ],
  },
  {
    id: 'mod-syncopation',
    rhythmKey: 'syncopation',
    month: 2,
    order: 5,
    whenToLearn: 'Mois 2 · Semaines 6–7 (créer du pocket)',
    shortTitle: 'Syncopes & contretemps',
    title: 'Syncopes, silences actifs & contretemps',
    badge: 'M2 · Étape 5',
    formula: 'Accent sur le « & » + silence étouffé sur le temps',
    summary:
      'Une syncope déplace l’accent d’un temps fort (1 ou 3) vers un contretemps (« & »). Le silence qui précède donne toute son énergie à la note suivante.',
    whyItExists:
      'C’est le secret du pocket funk, reggae, disco et pop moderne : la basse dialogue avec la caisse claire au lieu de doubler bêtement le clic.',
    countingGuide:
      'Compte « 1 · ET · (2) · ET · 3 · ET · (4) · ET ». Coupe net la corde pendant les demi-soupirs.',
    visualGridTitle: 'Grille 4/4 : accentuation hors des temps forts',
    visualGrid: [
      { label: '1', subLabel: 'Attaque', kind: 'accent' },
      { label: '&', subLabel: 'Silence', kind: 'rest' },
      { label: '2', subLabel: 'Silence', kind: 'rest' },
      { label: '&', subLabel: 'Relance !', kind: 'attack' },
      { label: '3', subLabel: 'Tenue', kind: 'sustain' },
      { label: '&', subLabel: 'Croche', kind: 'attack' },
      { label: '4', subLabel: 'Silence', kind: 'rest' },
      { label: '&', subLabel: 'Pickup', kind: 'attack' },
    ],
    comparisonRows: [
      { label: 'Sur les temps', beats: '1 · 2 · 3 · 4', feel: 'Stable, carré' },
      { label: 'En contretemps', beats: '(1) & (2) &', feel: 'Rebondissant, funk/reggae' },
    ],
    bassClefNote:
      'Le demi-soupir (petit « 7 ») remplace une croche : traite-le comme une note silencieuse active.',
    commonMistakes: [
      'Laisser sonner les cordes à vide pendant les silences.',
      'Décaler le tempo quand une note arrive en anticipation du 1.',
    ],
    drillExercise: {
      id: 'lab-ex-syncopation-8m',
      notion_id: 'notion-07-syncopation-rests',
      title: 'Syncopes & silences secs (8 mesures)',
      description: 'Alternance d’attaques sur le 1, de silences nets et de relances sur les « & ».',
      alphaTex: makeTex(
        'Syncopes et Contretemps 8m',
        86,
        '0.4.8 r.8 r.8 0.4.8 3.4.8 r.8 0.4.8 r.8 | 0.4.8 r.8 r.8 3.4.8 5.4.8 r.8 3.4.8 2.4.8 | 0.4.8 r.8 2.2.8 0.4.8 r.8 3.4.8 5.2.8 3.4.8 | 5.4.8 r.8 7.2.8 5.4.8 r.8 3.4.8 2.4.8 0.4.8 | 0.3.8 r.8 r.8 0.3.8 3.3.8 r.8 0.3.8 r.8 | 0.3.8 r.8 r.8 3.3.8 5.3.8 r.8 3.3.8 2.3.8 | 3.4.8 r.8 5.4.8 r.8 r.8 7.4.8 5.4.8 3.4.8 | 0.4.8 r.8 0.4.8 r.8 0.4.2'
      ),
      targetBpm: 112,
      minBpm: 66,
      loopBars: 8,
      type: 'rythme',
      maxRhythmSubdivision: 'eighth',
      repetitions: '4 boucles avec étouffement net des deux mains',
      validationHint: 'Silence total entre les notes et retour solide sur le 1.',
      positionMains: 'Relâche la pression main gauche tout en restant au contact de la corde.',
    },
    linkedNotion: makeNotion('notion-07-syncopation-rests', 'Syncopes & contretemps', 2, 5, 'intermediaire', 'Maîtriser les silences actifs et relances hors temps forts.'),
    linkedScale: {
      scaleId: 'dorian',
      scaleLabel: 'Mode Dorien',
      howToUse: 'Le mode Dorien est roi en funk/acid-jazz : applique ces syncopes dessus avec des octaves pour un groove immédiat.',
      exercise: {
        id: 'lab-scale-dorian-sync-8m',
        notion_id: 'notion-07-syncopation-rests',
        title: 'Groove Dorien syncopé (8 m.)',
        description: 'Fais ressortir la sixte majeure dorienne sur les contretemps.',
        alphaTex: makeTex(
          'Dorien Syncope 8m',
          84,
          '5.4.8 r.8 7.2.8 5.4.8 r.8 8.4.8 5.3.8 r.8 | 7.3.8 r.8 4.2.8 5.2.8 r.8 7.2.8 5.2.8 r.8 | 5.4.8 r.8 r.8 5.4.8 8.4.8 r.8 5.3.8 7.3.8 | 4.2.8 r.8 5.2.8 r.8 r.8 7.2.8 5.2.8 7.3.8 | 5.4.8 r.8 7.2.8 r.8 5.4.8 8.4.8 5.3.8 r.8 | 7.3.8 r.8 4.2.8 r.8 5.2.8 4.2.8 7.3.8 5.3.8 | 5.4.8 r.8 5.3.8 r.8 7.3.8 r.8 4.2.8 5.2.8 | 5.4.8 r.8 7.2.8 r.8 5.4.2'
        ),
        targetBpm: 112,
        minBpm: 62,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'eighth',
        repetitions: '3 boucles en marquant les contretemps',
        validationHint: 'Chaque silence est coupé net, son funk garanti.',
        positionMains: 'Reste centré autour des cases 4 à 8.',
      },
    },
    documentaryExercises: [
      {
        title: 'Octaves disco-funk en contretemps',
        sourceNote: 'Classique disco/funk en octaves (TalkingBass)',
        description: 'Alterne fondamentale sur le temps et octave sur le « & » avec étouffement immédiat.',
        exercise: {
          id: 'doc-disco-octaves-8m',
          notion_id: 'notion-07-syncopation-rests',
          title: 'Octaves disco-funk syncopées (8 m.)',
          description: 'Enchaîne E–A–G–A avec rebond d’octave.',
          alphaTex: makeTex(
            'Octaves Disco Syncopees 8m',
            92,
            '0.4.8 2.2.8 r.8 2.2.8 0.4.8 2.2.8 r.8 2.2.8 | 5.4.8 7.2.8 r.8 7.2.8 5.4.8 7.2.8 r.8 7.2.8 | 3.4.8 5.2.8 r.8 5.2.8 3.4.8 5.2.8 r.8 5.2.8 | 5.4.8 7.2.8 r.8 7.2.8 7.3.8 5.3.8 3.4.8 2.4.8 | 0.4.8 r.8 2.2.8 0.4.8 r.8 2.2.8 0.4.8 r.8 | 5.4.8 r.8 7.2.8 5.4.8 r.8 7.2.8 5.4.8 r.8 | 3.4.8 r.8 5.2.8 3.4.8 5.4.8 r.8 7.2.8 5.4.8 | 0.4.8 r.8 2.2.8 r.8 0.4.2'
          ),
          targetBpm: 118,
          minBpm: 68,
          loopBars: 8,
          type: 'ligne',
          maxRhythmSubdivision: 'eighth',
          repetitions: '3 boucles avec une main droite légère',
          validationHint: 'Écart index–auriculaire régulier sans tendre le poignet.',
          positionMains: 'Index sur la fondamentale, auriculaire/annulaire à l’octave (+2 cordes, +2 cases).',
        },
      },
    ],
    songSections: [
      { title: 'Another One Bites the Dust', artist: 'Queen', barRange: 'm.1–8', whyHere: 'Silence ultra net avant chaque relance syncopée.', searchTokens: ['another one bites the dust'] },
      { title: 'Lose Yourself To Dance', artist: 'Daft Punk', barRange: 'm.1–8', whyHere: 'Octaves disco sur les contretemps.', searchTokens: ['lose yourself to dance'] },
    ],
  },
  {
    id: 'mod-bass-clef',
    rhythmKey: 'bass_clef',
    month: 2,
    order: 6,
    whenToLearn: 'Mois 2 · Semaine 8 (devenir autonome hors tablature)',
    shortTitle: 'Lecture clé de fa',
    title: 'Lecture clé de fa appliquée aux 4 cordes',
    badge: 'M2 · Étape 6',
    formula: '4e ligne = FA (entre les deux points)',
    summary:
      'La tablature montre où poser le doigt, mais la clé de fa montre la VRAIE note et le VRAI rythme. Apprendre les 4 cordes à vide et les notes naturelles te rend autonome sur n’importe quelle partition.',
    whyItExists:
      'Tu n’es plus dépendant des tablatures communautaires : tu comprends ce que tu joues instantanément.',
    countingGuide:
      '5 lignes de bas en haut : SOL · SI · RÉ · FA · LA. 4 interlignes : LA · DO · MI · SOL. Regarde la portée du HAUT dans alphaTab puis confirme sur la tablature.',
    visualGridTitle: 'Repères rapides : notes en clé de fa sur les 4 cordes',
    visualGrid: [
      { label: 'E1', subLabel: 'Sous 1re ligne', kind: 'accent' },
      { label: 'G1', subLabel: '1re ligne', kind: 'attack' },
      { label: 'A1', subLabel: '1er interl.', kind: 'accent' },
      { label: 'B1', subLabel: '2e ligne', kind: 'attack' },
      { label: 'C2', subLabel: '2e interl.', kind: 'attack' },
      { label: 'D2', subLabel: '3e ligne', kind: 'accent' },
      { label: 'F2', subLabel: '4e ligne', kind: 'attack' },
      { label: 'G2', subLabel: '4e interl.', kind: 'accent' },
    ],
    comparisonRows: [
      { label: 'Mi à vide (4)', beats: 'E1', feel: '1 ligne supplémentaire sous la portée' },
      { label: 'La à vide (3)', beats: 'A1', feel: '1er interligne' },
      { label: 'Ré à vide (2)', beats: 'D2', feel: '3e ligne centrale' },
      { label: 'Sol à vide (1)', beats: 'G2', feel: '4e interligne' },
    ],
    bassClefNote:
      'Lis toujours la portée supérieure en premier et prononce le nom des notes à voix haute avant d’accélérer.',
    commonMistakes: [
      'Lire comme une clé de sol (toutes les notes seraient fausses d’une tierce).',
      'Ignorer la portée du haut et ne regarder que les chiffres.',
    ],
    drillExercise: {
      id: 'lab-ex-bass-clef-8m',
      notion_id: 'notion-02-fretting-1234',
      title: 'Lecture clé de fa en contexte (8 mesures)',
      description: 'Toutes les notes naturelles en 1re position (cases 0 à 3) en noires, noires pointées et croches.',
      alphaTex: makeTex(
        'Lecture Cle de Fa 8m',
        72,
        '0.4.4 1.4 3.4 0.3 | 2.3 3.3 0.2 2.2 | 3.2 0.1 3.2 2.2 | 0.2 3.3 2.3 0.3 | 0.4.4{d} 3.4.8 0.3.4 2.3.4 | 3.3.4{d} 0.2.8 2.2.4 3.2.4 | 0.1.8 3.2.8 2.2.8 0.2.8 3.3.8 2.3.8 0.3.8 3.4.8 | 1.4.4 3.4.4 0.4.2'
      ),
      targetBpm: 94,
      minBpm: 54,
      loopBars: 8,
      type: 'gamme',
      maxRhythmSubdivision: 'eighth',
      repetitions: '3 boucles en chantant chaque note à voix haute',
      validationHint: 'Nommer chaque note sans hésitation avant de la jouer.',
      positionMains: '1re position (cases 0 à 3) pour toutes les notes naturelles.',
    },
    linkedNotion: makeNotion('notion-02-fretting-1234', 'Lecture clé de fa & manche', 2, 6, 'debutant', 'Relier immédiatement la clé de fa aux 4 cordes du manche.'),
    linkedScale: {
      scaleId: 'major',
      scaleLabel: 'Gamme majeure (Ionien)',
      howToUse: 'Lis la gamme de Do majeur (zéro dièse, zéro bémol) directement sur la portée du haut.',
      exercise: {
        id: 'lab-scale-cmaj-clef-8m',
        notion_id: 'notion-02-fretting-1234',
        title: 'Do majeur — lecture clé de fa (8 m.)',
        description: 'Toutes les notes sans altération entre Do (La:3) et Do octave (Sol:5).',
        alphaTex: makeTex(
          'Do Majeur Cle de Fa 8m',
          72,
          '3.3.4 0.2 2.2 3.2 | 0.1 2.1 4.1 5.1 | 5.1 4.1 2.1 0.1 | 3.2 2.2 0.2 3.3 | 3.3 2.2 0.1 5.1 | 3.2 0.1 4.1 3.2 | 3.3.8 0.2 2.2 3.2 0.1 2.1 4.1 5.1 | 3.3.2 0.3.2'
        ),
        targetBpm: 96,
        minBpm: 52,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'eighth',
        repetitions: '3 boucles en lisant uniquement la portée supérieure',
        validationHint: 'Fluide sans chercher les cases sur la tablature.',
        positionMains: 'Mélange naturel de cordes à vide et doigts 1–2–3.',
      },
    },
    documentaryExercises: [
      {
        title: 'Lecture à vue progressive (sauts de quinte & tierce)',
        sourceNote: 'Méthode classique de lecture basse',
        description: 'Habitue l’œil à reconnaître les sauts de ligne à ligne (tierces) et d’espace en espace.',
        exercise: {
          id: 'doc-sightread-jumps-8m',
          notion_id: 'notion-02-fretting-1234',
          title: 'Sauts de tierces & quintes en clé de fa (8 m.)',
          description: 'Entraîne le déchiffrage visuel sans s’arrêter.',
          alphaTex: makeTex(
            'Lecture Tierces Quintes 8m',
            68,
            '0.4.4 3.4 2.3 0.4 | 3.4 2.3 0.2 3.4 | 0.3 3.3 2.2 0.3 | 3.3 2.2 0.1 3.3 | 0.2 3.2 0.1 0.2 | 3.2 2.2 0.2 3.3 | 2.3 0.3 3.4 1.4 | 0.4.2 3.4.2'
          ),
          targetBpm: 92,
          minBpm: 50,
          loopBars: 8,
          type: 'gamme',
          maxRhythmSubdivision: 'quarter',
          repetitions: '2 boucles à vue sans pause',
          validationHint: 'Garde les yeux 1 temps en avance sur la note jouée.',
          positionMains: 'Première position cases 0–3.',
        },
      },
    ],
    songSections: [
      { title: 'Stand by Me', artist: 'Ben E. King', barRange: 'm.1–8', whyHere: 'Mélodie claire à suivre sur la portée en clé de fa.', searchTokens: ['stand by me'] },
      { title: 'Seven Nation Army', artist: 'The White Stripes', barRange: 'm.1–8', whyHere: 'Parfait pour associer notes écrites et noire pointée.', searchTokens: ['seven nation army'] },
    ],
  },
  {
    id: 'mod-walking-bass',
    rhythmKey: 'walking_bass',
    month: 2,
    order: 7,
    whenToLearn: 'Mois 2 · Semaines 7–8 (après noires & clé de fa)',
    shortTitle: 'Walking Bass',
    title: 'Walking Bass fondamental (noires & approches chromatiques)',
    badge: 'M2 · Étape 7',
    formula: '4 noires / mesure : Fondamentale (1) → Notes d’accord (2–3) → Approche ½ ton (4)',
    summary:
      'La « marche » en noires relie chaque accord au suivant de façon fluide. Sur le temps 1 tu poses la fondamentale, sur les temps 2 et 3 tu joues des notes d’accord ou de gamme, et sur le temps 4 tu glisses vers la cible par un demi-ton chromatique (au-dessus ou en dessous).',
    whyItExists:
      'Méthode fondatrice du jazz, du blues et du rhythm & blues : t’oblige à entendre l’harmonie, anticiper la mesure suivante et maîtriser ton manche sans mémoriser un riff figé.',
    countingGuide:
      'Compte « 1 · 2 · 3 · 4 » en noires liées (son rond, presque pas d’espace entre deux notes). Active « Placement : Backbeat 2 & 4 » dans le lecteur pour retrouver le balancement naturel du charleston.',
    visualGridTitle: 'Grille 4/4 : Architecture type d’une mesure de Walking Bass',
    visualGrid: [
      { label: '1', subLabel: 'Fond.', kind: 'accent' },
      { label: '2', subLabel: '3ce / 5te', kind: 'attack' },
      { label: '3', subLabel: 'Accord / gamme', kind: 'attack' },
      { label: '4', subLabel: '±½ ton → cible', kind: 'accent' },
    ],
    comparisonRows: [
      { label: 'Temps 1', beats: 'Fondamentale', feel: 'Assied immédiatement l’accord entendu.' },
      { label: 'Temps 2–3', beats: 'Notes d’accord (3ce, 5te, 6te)', feel: 'Crée la direction montante ou descendante.' },
      { label: 'Temps 4', beats: 'Approche chromatique (±½ ton)', feel: 'Tension qui se résout pile sur le temps 1 suivant.' },
    ],
    bassClefNote:
      'En clé de fa, une ligne walking se lit comme un ruban continu de noires : ton œil peut rester 1 temps en avance et repérer la direction avant les numéros.',
    commonMistakes: [
      'Jouer staccato (notes courtes) : le walking a besoin de noires liées et chantantes.',
      'Attendre le temps 4 pour chercher l’accord suivant : vise la fondamentale suivante dès le temps 3.',
      'Oublier les temps 2 & 4 : travaille d’abord au métronome complet, puis passe en Backbeat 2 & 4.',
    ],
    drillExercise: {
      id: 'lab-walking-bass-8m',
      notion_id: 'notion-08-chord-tones',
      title: 'Walking Bass I–IV–V en Sol (8 mesures)',
      description:
        'Grille G – G – C – G – D – C – G – D7 inspirée d’Ed Friedland (Building Walking Bass Lines). Chaque temps 4 approche chromatiquement la fondamentale suivante d’un demi-ton.',
      alphaTex: makeTex(
        'Walking Bass Sol 8m',
        84,
        '3.4.4 2.3 0.3 4.4 | 3.4 2.3 5.3 2.3 | 3.3 2.3 0.3 4.4 | 3.4 2.3 0.2 4.3 | 0.2 4.2 0.2 4.3 | 3.3 2.3 0.3 2.4 | 3.4 0.3 2.3 4.3 | 0.2 3.3 0.3 2.4'
      ),
      targetBpm: 116,
      minBpm: 68,
      loopBars: 8,
      type: 'ligne',
      maxRhythmSubdivision: 'quarter',
      repetitions: '3 boucles propres avec « Backbeat 2 & 4 »',
      validationHint: 'Noires parfaitement liées et anticipation de chaque temps 1.',
      positionMains: 'Main gauche centrée cases 0–5, zéro précipitation sur le temps 4.',
    },
    linkedNotion: makeNotion(
      'notion-08-chord-tones',
      'Walking Bass & approches chromatiques',
      2,
      7,
      'intermediaire',
      'Construire une marche continue reliant les accords par notes cibles et ½ tons.'
    ),
    linkedScale: {
      scaleId: 'major',
      scaleLabel: 'Gamme majeure de Sol (matériau du walking)',
      howToUse:
        'Travaille la gamme majeure en noires continues pour fluidifier les degrés voisins avant d’ajouter l’approche chromatique sur le temps 4.',
      exercise: {
        id: 'lab-walking-scale-major-8m',
        notion_id: 'notion-08-chord-tones',
        title: 'Marche diatonique en Sol majeur (8 m.)',
        description:
          'Alterne montées et descentes en noires liées sur les degrés de Sol majeur pour préparer l’œil et la main au walking.',
        alphaTex: makeTex(
          'Marche Sol Majeur 8m',
          80,
          '3.4.4 5.4 2.3 3.3 | 5.3 2.2 4.2 5.2 | 5.2 4.2 2.2 5.3 | 3.3 2.3 5.4 3.4 | 3.4 2.3 3.3 5.3 | 2.2 5.3 3.3 2.3 | 3.3 5.3 2.2 4.2 | 5.2 4.2 2.2 5.3'
        ),
        targetBpm: 112,
        minBpm: 64,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'quarter',
        repetitions: '3 boucles liées en nommant les notes à voix haute',
        validationHint: 'Aucune coupure entre deux noires lors des changements de corde.',
        positionMains: 'Index–majeur alternés souples, main gauche posée juste derrière la frette.',
      },
    },
    documentaryExercises: [
      {
        title: 'Marche en triades 1–3–5–3 (C – Am – F – G)',
        sourceNote: 'Ed Friedland — Building Walking Bass Lines (Hal Leonard)',
        description:
          'Le motif le plus sûr pour traverser n’importe quelle grille pop ou jazz en noires régulières avant d’introduire les chromatismes.',
        exercise: {
          id: 'doc-walking-triads-8m',
          notion_id: 'notion-08-chord-tones',
          title: 'Triades en marche C–Am–F–G (8 m.)',
          description:
            'Chaque mesure déroule Fondamentale – Tierce – Quinte – Tierce en noires liées.',
          alphaTex: makeTex(
            'Walking Triades 8m',
            82,
            '3.3.4 2.2 5.2 2.2 | 0.3 3.3 2.2 3.3 | 1.4 0.3 3.3 0.3 | 3.4 2.3 5.3 2.3 | 3.3 2.2 5.2 2.2 | 0.3 3.3 2.2 3.3 | 1.4 0.3 3.3 0.3 | 3.4 2.3 5.3 2.3'
          ),
          targetBpm: 116,
          minBpm: 66,
          loopBars: 8,
          type: 'ligne',
          maxRhythmSubdivision: 'quarter',
          repetitions: '3 cycles en chantant 1–3–5–3',
          validationHint: 'Tu entends clairement la couleur majeure (C, F, G) vs mineure (Am).',
          positionMains: 'Première position cases 0–5, son égal sur les 4 cordes.',
        },
      },
    ],
    songSections: [
      { title: 'Stand by Me', artist: 'Ben E. King', barRange: 'm.1–8', whyHere: 'Grille I–vi–IV–V idéale pour comprendre les notes d’accord et transitions.', searchTokens: ['stand by me'] },
      { title: 'Fly Me to the Moon', artist: 'Standard jazz', barRange: 'm.1–16', whyHere: 'Standard de référence pour s’exercer à marcher en noires sur 2 & 4.', searchTokens: ['fly me to the moon'] },
    ],
  },
  {
    id: 'mod-triplets',
    rhythmKey: 'triplets',
    month: 3,
    order: 8,
    whenToLearn: 'Mois 3 · Semaines 9–10 (ouvrir le ternaire & blues)',
    shortTitle: 'Triolets & shuffle',
    title: 'Triolets & feeling ternaire / shuffle',
    badge: 'M3 · Étape 8',
    formula: '3 notes égales dans la durée de 1 temps',
    summary:
      'Le triolet divise chaque temps en 3 parts égales au lieu de 2 (croches) ou 4 (doubles-croches). En retirant la note du milieu, tu obtiens le swing / shuffle blues !',
    whyItExists:
      'Indispensable pour sonner blues, jazz, soul et rock ternaire avec un vrai balancement naturel.',
    countingGuide:
      'Prononce « tri-o-let · tri-o-let · tri-o-let · tri-o-let » en gardant le pied pile sur 1, 2, 3, 4. En shuffle : « tri-(o)-let ».',
    visualGridTitle: 'Grille 4/4 : 4 temps divisés en triolets (12 impulsions)',
    visualGrid: [
      { label: '1', subLabel: 'tri', kind: 'accent' },
      { label: '·', subLabel: 'o', kind: 'attack' },
      { label: '·', subLabel: 'let', kind: 'attack' },
      { label: '2', subLabel: 'tri', kind: 'accent' },
      { label: '·', subLabel: 'o', kind: 'attack' },
      { label: '·', subLabel: 'let', kind: 'attack' },
      { label: '3', subLabel: 'tri', kind: 'accent' },
      { label: '·', subLabel: 'o', kind: 'attack' },
      { label: '·', subLabel: 'let', kind: 'attack' },
      { label: '4', subLabel: 'tri', kind: 'accent' },
      { label: '·', subLabel: 'o', kind: 'attack' },
      { label: '·', subLabel: 'let', kind: 'attack' },
    ],
    comparisonRows: [
      { label: 'Croches binaires', beats: '1 & | 2 &', feel: '2 notes égales (droit)' },
      { label: 'Triolets pleins', beats: 'tri-o-let', feel: '3 notes égales (roulant)' },
      { label: 'Shuffle (1re + 3e)', beats: 'tri-(·)-let', feel: 'Balancement blues / swing' },
    ],
    bassClefNote:
      'Un petit chiffre « 3 » (souvent avec crochet) indique que les 3 notes tiennent dans un seul temps.',
    commonMistakes: [
      'Jouer 1 croche + 2 doubles à la place de 3 notes égales.',
      'Ralentir en changeant de corde au milieu d’un triolet.',
    ],
    drillExercise: {
      id: 'lab-ex-triplets-8m',
      notion_id: 'notion-12-offbeat-groove',
      title: 'Triolets & shuffle blues aux doigts (8 mesures)',
      description: 'm.1–4 : triolets réguliers · m.5–8 : alternance binaire / ternaire pour sentir la bascule.',
      alphaTex: makeTex(
        'Triolets et Ternaire 8m',
        74,
        '0.4.8{tu 3} 0.4.8{tu 3} 0.4.8{tu 3} 3.4.8{tu 3} 3.4.8{tu 3} 3.4.8{tu 3} 5.4.8{tu 3} 5.4.8{tu 3} 5.4.8{tu 3} 3.4.8{tu 3} 2.4.8{tu 3} 0.4.8{tu 3} | 0.4.8{tu 3} 3.4.8{tu 3} 5.4.8{tu 3} 0.3.8{tu 3} 2.3.8{tu 3} 0.3.8{tu 3} 5.4.8{tu 3} 3.4.8{tu 3} 2.4.8{tu 3} 0.4.8{tu 3} 0.4.8{tu 3} 0.4.8{tu 3} | 0.3.8{tu 3} 0.3.8{tu 3} 0.3.8{tu 3} 3.3.8{tu 3} 3.3.8{tu 3} 3.3.8{tu 3} 5.3.8{tu 3} 5.3.8{tu 3} 5.3.8{tu 3} 3.3.8{tu 3} 2.3.8{tu 3} 0.3.8{tu 3} | 0.4.8{tu 3} 3.4.8{tu 3} 5.4.8{tu 3} 7.4.8{tu 3} 5.4.8{tu 3} 3.4.8{tu 3} 0.4.4 0.4.4 | 0.4.8 0.4.8 3.4.8 3.4.8 5.4.8 5.4.8 3.4.8 0.4.8 | 0.4.8{tu 3} 0.4.8{tu 3} 0.4.8{tu 3} 3.4.8{tu 3} 3.4.8{tu 3} 3.4.8{tu 3} 5.4.8{tu 3} 5.4.8{tu 3} 5.4.8{tu 3} 7.4.8{tu 3} 5.4.8{tu 3} 3.4.8{tu 3} | 2.3.8{tu 3} 2.3.8{tu 3} 2.3.8{tu 3} 0.3.8{tu 3} 0.3.8{tu 3} 0.3.8{tu 3} 3.4.8{tu 3} 3.4.8{tu 3} 3.4.8{tu 3} 2.4.8{tu 3} 2.4.8{tu 3} 2.4.8{tu 3} | 0.4.8{tu 3} 3.4.8{tu 3} 5.4.8{tu 3} 0.4.4 0.4.2'
      ),
      targetBpm: 102,
      minBpm: 58,
      loopBars: 8,
      type: 'rythme',
      maxRhythmSubdivision: 'triplet',
      repetitions: '3 boucles en chantant « tri-o-let »',
      validationHint: 'Transition souple entre croches binaires (m.5) et triolets (m.6).',
      positionMains: 'L’alternance I–M s’inverse naturellement d’un temps à l’autre : laisse faire.',
    },
    linkedNotion: makeNotion('notion-12-offbeat-groove', 'Triolets & ternaire', 3, 7, 'intermediaire', 'Distinguer binaire et ternaire à volonté.'),
    linkedScale: {
      scaleId: 'blues-minor',
      scaleLabel: 'Gamme blues mineure',
      howToUse: 'La gamme blues (avec sa quinte diminuée ♭5) prend vie en triolets et en shuffle.',
      exercise: {
        id: 'lab-scale-blues-triplets-8m',
        notion_id: 'notion-12-offbeat-groove',
        title: 'Gamme blues en triolets (8 m.)',
        description: 'Phrasé blues ternaire sur Mi blues avec résolution de la ♭5.',
        alphaTex: makeTex(
          'Gamme Blues Triolets 8m',
          72,
          '0.4.8{tu 3} 3.4.8{tu 3} 0.3.8{tu 3} 1.3.8{tu 3} 2.3.8{tu 3} 0.2.8{tu 3} 2.2.8{tu 3} 0.2.8{tu 3} 2.3.8{tu 3} 1.3.8{tu 3} 0.3.8{tu 3} 3.4.8{tu 3} | 0.4.8{tu 3} 3.4.8{tu 3} 5.4.8{tu 3} 6.4.8{tu 3} 7.4.8{tu 3} 5.4.8{tu 3} 3.4.4 0.4.4 | 0.3.8{tu 3} 3.3.8{tu 3} 5.3.8{tu 3} 6.3.8{tu 3} 7.3.8{tu 3} 5.3.8{tu 3} 3.3.4 0.3.4 | 0.4.8{tu 3} 3.4.8{tu 3} 0.3.8{tu 3} 1.3.8{tu 3} 2.3.8{tu 3} 1.3.8{tu 3} 0.3.4 3.4.4 | 2.3.8{tu 3} 5.3.8{tu 3} 2.2.8{tu 3} 0.2.8{tu 3} 2.3.8{tu 3} 0.3.8{tu 3} 3.4.4 2.4.4 | 0.4.8{tu 3} 3.4.8{tu 3} 0.3.8{tu 3} 2.3.8{tu 3} 1.3.8{tu 3} 0.3.8{tu 3} 3.4.4 0.4.4 | 0.4.8{tu 3} 3.4.8{tu 3} 5.4.8{tu 3} 6.4.8{tu 3} 7.4.8{tu 3} 5.4.8{tu 3} 3.4.8{tu 3} 2.4.8{tu 3} 0.4.8{tu 3} 0.4.4 | 0.4.8{tu 3} 3.4.8{tu 3} 2.3.8{tu 3} 0.4.4 0.4.2'
        ),
        targetBpm: 98,
        minBpm: 56,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'triplet',
        repetitions: '3 boucles en ressentant le balancement blues',
        validationHint: 'La note bleue (♭5) glisse souplement vers la quinte ou la quarte.',
        positionMains: 'Chromatisme propre 1–2–3 sur la corde de La.',
      },
    },
    documentaryExercises: [
      {
        title: 'Grille Blues 12 mesures en walking shuffle',
        sourceNote: 'Référence universelle de la basse blues',
        description: 'Ligne blues classique I–IV–V utilisant fondamentale–tierce–quinte–sixte en triolets.',
        exercise: {
          id: 'doc-blues-12bar-triplet-8m',
          notion_id: 'notion-12-offbeat-groove',
          title: 'Walking Blues en Mi (extrait 8 m.)',
          description: 'Enchaîne E7 – A7 – B7 avec balancement ternaire.',
          alphaTex: makeTex(
            'Walking Blues Ternaire 8m',
            78,
            '0.4.4 4.4 2.3 4.3 | 0.4.4 4.4 2.3 4.3 | 0.4.4 3.4 4.4 5.4 | 0.3.4 4.3 2.2 4.2 | 0.3.4 4.3 2.2 4.2 | 0.4.4 4.4 2.3 4.3 | 2.3.4 1.2 4.2 2.2 | 0.3.4 4.3 2.4 0.4'
          ),
          targetBpm: 112,
          minBpm: 64,
          loopBars: 8,
          type: 'ligne',
          maxRhythmSubdivision: 'triplet',
          repetitions: '4 cycles en écoutant le tournoiement I–IV–V',
          validationHint: 'Le groove roule naturellement sans raideur.',
          positionMains: 'Reste près de la 1re position cases 0 à 4.',
        },
      },
    ],
    songSections: [
      { title: 'Creep', artist: 'Radiohead', barRange: 'm.1–8', whyHere: 'Groove large et posé idéal pour l’écoute de l’ampleur.', searchTokens: ['creep'] },
      { title: 'Pride and Joy', artist: 'Stevie Ray Vaughan', barRange: 'm.1–8', whyHere: 'Le shuffle blues par excellence.', searchTokens: ['pride and joy'] },
    ],
  },
  {
    id: 'mod-compound-meter',
    rhythmKey: 'compound_meter',
    month: 3,
    order: 9,
    whenToLearn: 'Mois 3 · Semaines 11–12 (sortir du 4/4 binaire)',
    shortTitle: '6/8 & 3/4 (composé)',
    title: 'Mesures composées & ternaires (6/8 et 3/4)',
    badge: 'M3 · Étape 9',
    formula: '6/8 = 2 grands temps de 3 croches · 3/4 = 3 temps de noire',
    summary:
      'Toutes les chansons ne sont pas en 4/4 ! En 6/8, on ressent deux balancements larges (« 1-2-3 · 4-5-6 » avec accents sur 1 et 4), parfait pour les ballades soul et rock épiques. En 3/4, on ressent la valse (« 1 · 2 · 3 »).',
    whyItExists:
      'Savoir sentir le 6/8 et le 3/4 te débloque instantanément tout un répertoire soul, blues lent, folk et rock progressif.',
    countingGuide:
      'En 6/8, accentue clairement le 1 et le 4 : « UN-2-3 · QUATRE-5-6 ». Balance le corps sur deux pulsations calmes par mesure.',
    visualGridTitle: 'Grille 6/8 : 6 croches groupées en 2 grands balancements',
    visualGrid: [
      { label: '1', subLabel: 'FORT', kind: 'accent' },
      { label: '2', subLabel: 'doux', kind: 'attack' },
      { label: '3', subLabel: 'doux', kind: 'attack' },
      { label: '4', subLabel: 'Moyen', kind: 'accent' },
      { label: '5', subLabel: 'doux', kind: 'attack' },
      { label: '6', subLabel: 'doux', kind: 'attack' },
    ],
    comparisonRows: [
      { label: '6/8 (composé)', beats: '1-2-3 | 4-5-6', feel: '2 grands balancements (soul, ballade rock)' },
      { label: '3/4 (valse)', beats: '1 & | 2 & | 3 &', feel: '3 temps binaires (valse, folk)' },
    ],
    bassClefNote:
      'En 6/8, la ligature relie les croches par paquets de 3 (et non par 2). Une noire pointée vaut exactement 1 grand temps !',
    commonMistakes: [
      'Jouer les 6 croches avec le même volume sans marquer le 1 et le 4.',
      'Confondre le 6/8 (accent 1 & 4) avec le 3/4 (accent 1, 2, 3).',
    ],
    drillExercise: {
      id: 'lab-ex-6-8-ballad-8m',
      notion_id: 'notion-12-offbeat-groove',
      title: 'Ballade rock/soul en 6/8 (8 mesures)',
      description: 'Groove chaloupé en 6/8 sur Em – C – G – D avec accents clairs sur 1 et 4.',
      alphaTex: makeTex(
        'Ballade 6-8 (8m)',
        110,
        '0.4.8 0.4 0.4 0.4 2.4 3.4 | 3.3 3.3 3.3 3.3 2.3 0.3 | 3.4 3.4 3.4 3.4 2.4 0.4 | 5.3 5.3 5.3 5.3 3.3 2.3 | 0.4.4{d} 0.4.8 2.4.8 3.4.8 | 3.3.4{d} 3.3.8 2.3.8 0.3.8 | 3.4.4{d} 3.4.8 5.4.8 2.3.8 | 5.3.4{d} 0.4.4{d}',
        '6 8'
      ),
      targetBpm: 138,
      minBpm: 80,
      loopBars: 8,
      type: 'rythme',
      maxRhythmSubdivision: 'eighth',
      repetitions: '3 boucles en balançant doucement sur 1 et 4',
      validationHint: 'On entend clairement le balancement en 2 vagues par mesure.',
      positionMains: 'Appui plus doux sur les croches 2–3 et 5–6.',
    },
    linkedNotion: makeNotion('notion-12-offbeat-groove', 'Mesures composées 6/8 & 3/4', 3, 8, 'intermediaire', 'Maîtriser le balancement naturel du 6/8 et du 3/4.'),
    linkedScale: {
      scaleId: 'natural-minor',
      scaleLabel: 'Gamme mineure naturelle',
      howToUse: 'En 6/8, monte la gamme mineure naturelle par paquets de 3 notes (1–2–3, 2–3–4…) pour sentir immédiatement le ternaire.',
      exercise: {
        id: 'lab-scale-6-8-groups3-8m',
        notion_id: 'notion-12-offbeat-groove',
        title: 'Mineure naturelle en 6/8 par groupes de 3 (8 m.)',
        description: 'Séquence mélodique fluide très utilisée en ballades rock et metal.',
        alphaTex: makeTex(
          'Mineure 6-8 Groupes de 3 (8m)',
          104,
          '0.4.8 2.4 3.4 2.4 3.4 0.3 | 3.4 0.3 2.3 0.3 2.3 3.3 | 2.3 3.3 0.2 3.3 0.2 2.2 | 0.2 2.2 0.1 2.2 0.2 3.3 | 0.1 2.2 0.2 3.3 2.3 0.3 | 2.2 0.2 3.3 2.3 0.3 3.4 | 0.2 3.3 2.3 0.3 3.4 2.4 | 3.3.4{d} 0.4.4{d}',
          '6 8'
        ),
        targetBpm: 132,
        minBpm: 76,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'eighth',
        repetitions: '3 boucles en chantant 1-2-3 · 4-5-6',
        validationHint: 'Chaque accent tombe pile sur la 1re note du groupe de 3.',
        positionMains: 'Liaison fluide entre cordes à vide et cases 2–3.',
      },
    },
    documentaryExercises: [
      {
        title: 'Valse basse en 3/4 (fondamentale + quinte)',
        sourceNote: 'Figure traditionnelle 3/4 folk/jazz',
        description: 'Un temps 1 profond puis deux temps 2–3 légers et aériens.',
        exercise: {
          id: 'doc-waltz-3-4-8m',
          notion_id: 'notion-12-offbeat-groove',
          title: 'Valse en 3/4 (8 mesures)',
          description: 'Progression G – Em – C – D sur 3 temps bien équilibrés.',
          alphaTex: makeTex(
            'Valse 3-4 (8m)',
            96,
            '3.4.4 5.3 2.2 | 3.4 5.3 2.2 | 0.4 2.3 2.2 | 0.4 2.3 2.2 | 3.3 5.2 2.1 | 3.3 5.2 2.1 | 5.3 7.2 4.1 | 3.4.2.',
            '3 4'
          ),
          targetBpm: 126,
          minBpm: 72,
          loopBars: 8,
          type: 'ligne',
          maxRhythmSubdivision: 'quarter',
          repetitions: '3 boucles en marquant « 1 fort · 2 doux · 3 doux »',
          validationHint: 'Sensation de danse fluide sur 3 temps.',
          positionMains: 'Légère emphase sur le temps 1.',
        },
      },
    ],
    songSections: [
      { title: 'Nothing Else Matters', artist: 'Metallica', barRange: 'm.1–12', whyHere: 'L’un des plus beaux grooves rock en 6/8 à la basse.', searchTokens: ['nothing else matters'] },
      { title: 'House of the Rising Sun', artist: 'The Animals', barRange: 'm.1–8', whyHere: 'Balancement 6/8 immédiat et mémorisable.', searchTokens: ['rising sun'] },
    ],
  },
  {
    id: 'mod-impro-qr',
    rhythmKey: 'impro_qr',
    month: 3,
    order: 10,
    whenToLearn: 'Mois 3 · Semaine 12 (phraser et créer ses lignes)',
    shortTitle: 'Impro Q/R',
    title: 'Improvisation « Question / Réponse » sur 2 accords',
    badge: 'M3 · Étape 10',
    formula: 'Jouer 1 idée courte (2–3 temps) → Laisser respirer (1–2 temps) → Répondre',
    summary:
      'Improviser à la basse ne consiste pas à aligner des notes sans arrêt : c’est tenir une conversation. Pose une courte « question » rythmique (qui reste suspendue), respire sur un silence franc, puis « réponds » en revenant vers la fondamentale.',
    whyItExists:
      'Approche recommandée par StudyBass et TalkingBass : transforme tes gammes mémorisées en vraies lignes musicales et libère ta créativité sans surcharger le groupe.',
    countingGuide:
      'Garde la pulsation avec le pied pendant les silences : « 1-2-3-chut » puis « chut-2-3-4 ». Coupe franchement les cordes pendant les soupirs (étouffement main gauche et/ou main droite).',
    visualGridTitle: 'Cycle 2 mesures : Question (m.1) → Réponse (m.2)',
    visualGrid: [
      { label: 'm.1', subLabel: 'Question', kind: 'accent' },
      { label: '·', subLabel: 'motif court', kind: 'attack' },
      { label: 'chut', subLabel: 'silence', kind: 'rest' },
      { label: 'm.2', subLabel: 'Réponse → Fond.', kind: 'accent' },
    ],
    comparisonRows: [
      { label: 'Question', beats: '2–3 temps', feel: 'S’arrête sur une note en tension (3ce, 5te, ♭7).' },
      { label: 'Respiration', beats: '1–2 temps', feel: 'Silence actif : tu comptes intérieurement le temps.' },
      { label: 'Réponse', beats: '2–3 temps', feel: 'Reprend un écho du rythme et résout sur la fondamentale.' },
    ],
    bassClefNote:
      'Les soupirs (noire, blanche) sont aussi importants que les notes : sur la portée, identifie d’un coup d’œil l’emplacement des pauses avant de jouer.',
    commonMistakes: [
      'Jouer en continu sans respirer (effet « escalier de gamme » peu musical).',
      'Laisser les cordes à vide résonner pendant les silences : étouffe proprement !',
      'Utiliser trop de notes d’un coup : commence avec 3 notes seulement (E – G – A) pour prioriser le rythme.',
    ],
    drillExercise: {
      id: 'lab-impro-qr-8m',
      notion_id: 'notion-09-pentatonic-minor',
      title: 'Question / Réponse Em–D (8 mesures)',
      description:
        'Alterne une question ouverte et une réponse résolue sur la pentatonique mineure de Mi en première position, en respectant chaque silence.',
      alphaTex: makeTex(
        'Impro QR Em-D 8m',
        86,
        '0.4.4 0.4.8 3.4 0.3.4 r.4 | 0.3.8 3.4 0.4.4 r.2 | 0.2.4 2.3.8 0.3 0.2.4 r.4 | r.4 0.3.8 2.3 0.2.4 r.4 | 2.2.8 0.2 2.3.4 0.3.4 r.4 | r.4 0.3.8 3.4 0.4.2 | 0.2.4 0.2.8 2.2 0.2.4 r.4 | r.4 2.3.8 0.3 3.4.8 0.4 0.4.4'
      ),
      targetBpm: 112,
      minBpm: 66,
      loopBars: 8,
      type: 'ligne',
      maxRhythmSubdivision: 'eighth',
      repetitions: '2 boucles exactes, puis modifie librement 1 note par réponse',
      validationHint: 'Silences nets et retour clair sur E (0.4) ou D (0.2).',
      positionMains: 'Étouffement propre à chaque silence, cordes à vide contrôlées.',
    },
    linkedNotion: makeNotion(
      'notion-09-pentatonic-minor',
      'Improvisation Question / Réponse',
      3,
      10,
      'intermediaire',
      'Créer des phrases musicales équilibrées grâce aux silences et au motif court.'
    ),
    linkedScale: {
      scaleId: 'minor-pentatonic',
      scaleLabel: 'Pentatonique mineure de Mi (jouer 2 temps, respirer 2)',
      howToUse:
        'Utilise uniquement les 5 notes de la pentatonique mineure : une mesure de jeu sur les temps 1–2, une mesure de respiration/réponse sur les temps 3–4.',
      exercise: {
        id: 'lab-impro-scale-penta-8m',
        notion_id: 'notion-09-pentatonic-minor',
        title: 'Pentatonique Mi en 2 temps / 2 silences (8 m.)',
        description:
          'Habite l’espace de la grille avant de chercher la vitesse : un duo de notes puis un silence franc.',
        alphaTex: makeTex(
          'Penta QR 8m',
          82,
          '0.4.4 3.4 r.2 | r.2 0.3.4 2.3 | 0.2.4 2.2 r.2 | r.2 2.2.4 0.2 | 2.3.4 0.3 r.2 | r.2 3.4.4 0.4 | 0.4.8 3.4 0.3.4 r.2 | r.2 3.4.8 0.3 0.4.4'
        ),
        targetBpm: 110,
        minBpm: 62,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'eighth',
        repetitions: '3 boucles en étouffant nettement les silences',
        validationHint: 'Le groove reste stable pendant les demi-pauses.',
        positionMains: 'Relâche la pression main gauche sur les silences sans lever la main.',
      },
    },
    documentaryExercises: [
      {
        title: 'Contrainte des 3 notes (E – G – A)',
        sourceNote: 'StudyBass & TalkingBass (improvisation par contrainte rythmique)',
        description:
          'Limiter le vocabulaire à 3 notes t’oblige à inventer des rythmes et des silences accrocheurs au lieu de courir sur le manche.',
        exercise: {
          id: 'doc-impro-3notes-8m',
          notion_id: 'notion-09-pentatonic-minor',
          title: 'Phrasé à 3 notes E–G–A (8 m.)',
          description:
            'Motifs variés et silences nets sur 8 mesures avec seulement 3 hauteurs.',
          alphaTex: makeTex(
            'Impro 3 Notes 8m',
            88,
            '0.4.4 0.4.4 3.4.8 0.4 r.4 | r.4 3.4.4 0.3.4 r.4 | 0.3.4 3.4.8 0.4 0.4.4 r.4 | r.2 3.4.4 0.4.4 | 0.4.8 3.4 0.3.4 0.3.4 r.4 | r.4 0.3.8 3.4 0.4.4 r.4 | 3.4.4 0.3.4 3.4.8 0.4 r.4 | r.4 3.4.4 0.4.2'
          ),
          targetBpm: 116,
          minBpm: 68,
          loopBars: 8,
          type: 'ligne',
          maxRhythmSubdivision: 'eighth',
          repetitions: '2 boucles puis improvise tes propres silences sur E–G–A',
          validationHint: 'Chaque phrase se démarque par son rythme, pas par le nombre de notes.',
          positionMains: 'Étouffement immédiat avec la main droite sur chaque soupir.',
        },
      },
    ],
    songSections: [
      { title: 'Billie Jean', artist: 'Michael Jackson', barRange: 'm.1–8', whyHere: 'Exemple magistral d’un motif court répété avec respiration.', searchTokens: ['billie jean'] },
      { title: 'Another One Bites the Dust', artist: 'Queen', barRange: 'm.1–8', whyHere: 'Prouve qu’avec 3 notes et des silences on obtient un tube planétaire.', searchTokens: ['bites the dust'] },
    ],
  },
  {
    id: 'mod-two-sixteenths-eighth',
    rhythmKey: 'two_sixteenths_eighth',
    month: 4,
    order: 11,
    whenToLearn: 'Mois 4 · Semaine 13 (après les croches & triolets)',
    shortTitle: '2 doubles + croche',
    title: 'Deux doubles-croches + croche (♬ ♪)',
    badge: 'M4 · Étape 11',
    formula: '2 doubles (½ temps) + 1 croche (½ temps) = 1 temps',
    summary:
      'Tu joues deux attaques rapprochées sur « 1 » et « é », puis une note plus longue qui dure « ET » + « a ». C’est le rythme « ta-ka-TA » — l’exact inverse du galop (croche + 2 doubles).',
    whyItExists:
      'Très fréquente en funk, rock, disco et pop : savoir la reconnaître d’un coup d’œil évite de jouer un triolet par erreur.',
    countingGuide:
      'Divise le temps en 4 : « 1 · é · ET · a ». Attaque sur « 1 » (I), « é » (M), puis « ET » (I) en laissant vibrer pendant « a » !',
    visualGridTitle: 'Grille 2 temps (8 cases de doubles) : 2 doubles + croche (×2)',
    visualGrid: [
      { label: '1', subLabel: 'Double (I)', kind: 'accent' },
      { label: 'é', subLabel: 'Double (M)', kind: 'attack' },
      { label: '&', subLabel: 'Croche (I)', kind: 'accent' },
      { label: 'a', subLabel: 'Tenue', kind: 'sustain' },
      { label: '2', subLabel: 'Double (M)', kind: 'accent' },
      { label: 'é', subLabel: 'Double (I)', kind: 'attack' },
      { label: '&', subLabel: 'Croche (M)', kind: 'accent' },
      { label: 'a', subLabel: 'Tenue', kind: 'sustain' },
    ],
    comparisonRows: [
      { label: '2 doubles + croche', beats: '1-é-ET (a)', feel: 'Courte-courte-LONGE (rebond avant)' },
      { label: 'Galop (croche + 2 doubles)', beats: '1 (é) ET-a', feel: 'LONGE-courte-courte (exact inverse)' },
      { label: 'Triolet (≠ piège !)', beats: 'tri-o-let', feel: '3 frappes égales (ne pas confondre !)' },
    ],
    bassClefNote:
      'Une barre continue relie les 3 notes, et une DEUXIÈME barre courte relie uniquement les 2 PREMIÈRES (les deux doubles). En mesures élargies, les 2 doubles se repèrent tout de suite à gauche.',
    commonMistakes: [
      'Confondre avec un triolet au lieu de coller les 2 doubles sur 1 et « é ».',
      'Couper la croche trop tôt avant « a ».',
    ],
    drillExercise: {
      id: 'lab-ex-two-sixteenths-eighth-8m',
      notion_id: 'notion-13-funk-pocket-ghosts',
      title: 'Deux doubles-croches + croche (8 mesures élargies)',
      description: 'm.1–2 : corde à vide · m.3–4 : alternance avec noires · m.5–6 : passages Mi–La–Ré · m.7–8 : groove.',
      alphaTex: makeTex(
        'Deux Doubles + Croche 8m',
        66,
        '0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 0.4.8 | 0.4.16 0.4.16 0.4.8 0.4.4 0.4.16 0.4.16 0.4.8 0.4.4 | 0.4.16 0.4.16 0.4.8 3.4.16 3.4.16 3.4.8 5.4.16 5.4.16 5.4.8 3.4.16 3.4.16 0.4.8 | 0.3.16 0.3.16 0.3.8 0.3.4 2.3.16 2.3.16 2.3.8 3.3.4 | 0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 3.4.8 5.4.16 5.4.16 5.4.8 0.3.16 0.3.16 0.3.8 | 0.3.16 0.3.16 0.3.8 2.3.16 2.3.16 3.3.8 5.4.16 5.4.16 3.4.8 0.4.4 | 0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 3.4.8 5.4.16 5.4.16 5.4.8 0.3.4 | 0.4.16 0.4.16 0.4.8 3.4.16 3.4.16 5.4.8 0.4.16 0.4.16 0.4.8 0.4.4'
      ),
      targetBpm: 96,
      minBpm: 52,
      loopBars: 8,
      type: 'rythme',
      maxRhythmSubdivision: 'sixteenth',
      repetitions: '4 boucles en comptant « 1-é-ET »',
      validationHint: 'Les 2 doubles restent collées et égales, croche tenue pleine.',
      positionMains: 'Alternance stricte index–majeur, amplitude minuscule.',
    },
    linkedNotion: makeNotion('notion-13-funk-pocket-ghosts', 'Deux doubles-croches + croche', 4, 9, 'intermediaire', 'Lire et jouer la figure « 2 doubles + croche » avec détente.'),
    linkedScale: {
      scaleId: 'minor-pentatonic',
      scaleLabel: 'Pentatonique mineure',
      howToUse: 'Applique le motif « 2 doubles + croche » sur chaque note de la pentatonique mineure pour créer des riffs rock/funk immédiatement musicaux.',
      exercise: {
        id: 'lab-scale-penta-2d-8m',
        notion_id: 'notion-13-funk-pocket-ghosts',
        title: 'Pentatonique mineure — motif 2 doubles + croche (8 m.)',
        description: 'Enchaîne les notes de la boîte pentatonique avec une précision rythmique funk.',
        alphaTex: makeTex(
          'Penta 2 Doubles + Croche 8m',
          64,
          '0.4.16 0.4.16 0.4.8 3.4.16 3.4.16 3.4.8 0.3.16 0.3.16 0.3.8 2.3.16 2.3.16 2.3.8 | 0.2.16 0.2.16 0.2.8 2.2.16 2.2.16 2.2.8 0.2.16 0.2.16 0.2.8 2.3.16 2.3.16 2.3.8 | 0.3.16 0.3.16 0.3.8 3.4.16 3.4.16 3.4.8 0.4.16 0.4.16 0.4.8 0.4.4 | 5.4.16 5.4.16 5.4.8 3.4.16 3.4.16 3.4.8 0.4.16 0.4.16 0.4.8 0.4.4 | 0.4.16 0.4.16 3.4.8 0.3.16 0.3.16 2.3.8 0.2.16 0.2.16 2.2.8 0.2.4 | 2.2.16 2.2.16 0.2.8 2.3.16 2.3.16 0.3.8 3.4.16 3.4.16 0.4.8 0.4.4 | 0.4.16 0.4.16 0.4.8 0.4.8 3.4.8 0.3.16 0.3.16 2.3.8 0.2.4 | 2.3.16 2.3.16 0.3.8 3.4.16 3.4.16 0.4.8 0.4.2'
        ),
        targetBpm: 94,
        minBpm: 50,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'sixteenth',
        repetitions: '3 boucles en articulant chaque paire de doubles',
        validationHint: 'Égalité des attaques même lors des changements de cordes.',
        positionMains: 'Boîte pentatonique de Mi (cordes à vide + cases 2–3).',
      },
    },
    documentaryExercises: [
      {
        title: 'Enchaînement miroir : 2 doubles+croche vs galop',
        sourceNote: 'Exercice classique de lecture rythmique',
        description: 'Alterne 1 mesure « ta-ka-TA » et 1 mesure « TA-ta-ka » pour ne plus jamais les confondre.',
        exercise: {
          id: 'doc-mirror-16ths-8m',
          notion_id: 'notion-13-funk-pocket-ghosts',
          title: 'Miroir 2 doubles+croche / Galop (8 m.)',
          description: 'Entraîne le cerveau à lire la barre double à gauche ou à droite.',
          alphaTex: makeTex(
            'Miroir Doubles-Croches 8m',
            62,
            '0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 0.4.8 | 0.4.8 0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 | 3.4.16 3.4.16 3.4.8 3.4.8 3.4.16 3.4.16 5.4.16 5.4.16 5.4.8 5.4.8 5.4.16 5.4.16 | 0.3.16 0.3.16 0.3.8 0.3.8 0.3.16 0.3.16 0.3.4 0.4.4 | 0.4.16 0.4.16 0.4.8 0.4.16 0.4.16 0.4.8 3.4.8 3.4.16 3.4.16 3.4.4 | 5.4.16 5.4.16 5.4.8 5.4.8 5.4.16 5.4.16 3.4.16 3.4.16 3.4.8 0.4.4 | 0.4.16 0.4.16 3.4.8 5.4.16 5.4.16 0.3.8 2.3.8 0.3.16 0.3.16 3.4.4 | 0.4.16 0.4.16 0.4.8 0.4.4 0.4.2'
          ),
          targetBpm: 92,
          minBpm: 48,
          loopBars: 8,
          type: 'rythme',
          maxRhythmSubdivision: 'sixteenth',
          repetitions: '3 boucles à voix haute (« 1-é-ET » puis « 1-ET-a »)',
          validationHint: 'Changement net entre m.1 et m.2 sans hésiter.',
          positionMains: 'Détente totale main droite, zéro force inutile.',
        },
      },
    ],
    songSections: [
      { title: 'Superstition', artist: 'Stevie Wonder', barRange: 'm.5–12', whyHere: 'Pocket funk nerveux en doubles-croches.', searchTokens: ['superstition'] },
      { title: 'Good Times', artist: 'Chic', barRange: 'm.2–9', whyHere: 'Groove disco-funk riche en 16es.', searchTokens: ['good times'] },
    ],
  },
  {
    id: 'mod-sixteenths',
    rhythmKey: 'sixteenths',
    month: 4,
    order: 12,
    whenToLearn: 'Mois 4 · Semaines 14–16 (vitesse, galop & funk)',
    shortTitle: 'Galop & doubles-croches',
    title: 'Doubles-croches continues, ghost notes & galop',
    badge: 'M4 · Étape 12',
    formula: '4 doubles égales = 1 temps · Galop = ♪ ♬ (1 · ET-a)',
    summary:
      'Les doubles-croches divisent chaque temps en 4 subdivisions (« 1-é-et-a »). Le galop (croche + 2 doubles) garde les attaques « 1 · et-a » : moteur incontournable du rock/metal et du funk.',
    whyItExists:
      'Ouvre la porte de la vélocité propre aux doigts, du funk percussif et des lignes disco rapides sans médiator.',
    countingGuide:
      'Compte « 1-é-et-a · 2-é-et-a ». En galop : « 1 · et-a · 2 · et-a ». Garde les doigts tout près de la corde.',
    visualGridTitle: 'Grille 2 temps : 4 doubles puis galop (croche + 2 doubles)',
    visualGrid: [
      { label: '1', subLabel: '16e (I)', kind: 'accent' },
      { label: 'é', subLabel: '16e (M)', kind: 'attack' },
      { label: '&', subLabel: '16e (I)', kind: 'attack' },
      { label: 'a', subLabel: '16e (M)', kind: 'attack' },
      { label: '2', subLabel: 'Galop (I)', kind: 'accent' },
      { label: 'é', subLabel: 'Tenue', kind: 'sustain' },
      { label: '&', subLabel: 'Galop (M)', kind: 'attack' },
      { label: 'a', subLabel: 'Galop (I)', kind: 'attack' },
    ],
    comparisonRows: [
      { label: '4 doubles-croches', beats: '1 é & a', feel: 'Moteur continu funk & rock' },
      { label: 'Galop', beats: '1 (é) & a', feel: 'Élan rock / heavy aux doigts' },
      { label: 'Ghost notes', beats: '1 X & X', feel: 'Percussion funk main gauche relâchée' },
    ],
    bassClefNote:
      '4 doubles = double ligature complète. Galop = 1re barre continue + 2e barre sur les 2 dernières notes.',
    commonMistakes: [
      'Tirer trop fort sur les cordes (avant-bras fatigué en 20 secondes).',
      'Crisper le poignet au lieu de laisser l’ampli faire le volume.',
    ],
    drillExercise: {
      id: 'lab-ex-sixteenths-8m',
      notion_id: 'notion-13-funk-pocket-ghosts',
      title: 'Doubles-croches, ghost notes & galop (8 m.)',
      description: 'm.1–2 : 16es continues · m.3–4 : ghost notes funk · m.5–6 : galop · m.7–8 : synthèse.',
      alphaTex: makeTex(
        'Doubles Croches et Galop 8m',
        70,
        '0.4.16 0.4 0.4 0.4 0.4 0.4 0.4 0.4 3.4 3.4 3.4 3.4 5.4 5.4 3.4 3.4 | 0.4 0.4 0.4 0.4 2.2 2.2 0.4 0.4 3.4 3.4 5.2 5.2 5.4 5.4 3.4 3.4 | 0.4.16 x.4 0.4 x.4 2.2 x.4 0.4 x.4 3.4 x.4 5.2 x.4 5.4 x.4 3.4 x.4 | 0.4 x.4 2.2 x.4 0.4 3.4 5.4 x.4 5.4 x.4 3.4 x.4 2.4 0.4 2.4 3.4 | 0.4.8 0.4.16 0.4 0.4.8 0.4.16 0.4 3.4.8 3.4.16 3.4 5.4.8 5.4.16 5.4 | 0.4.8 0.4.16 0.4 0.4.8 0.4.16 0.4 5.4.8 3.4.8 2.4.4 | 0.4.16 x.4 2.2 0.4 0.4.8 0.4.16 0.4 3.4.16 x.4 5.2 3.4 5.4.8 3.4.8 | 0.4.8 0.4.16 0.4 3.4.8 5.4.8 0.4.2'
      ),
      targetBpm: 98,
      minBpm: 56,
      loopBars: 8,
      type: 'technique',
      maxRhythmSubdivision: 'sixteenth',
      repetitions: '3 cycles en montant par paliers de +4 BPM',
      validationHint: 'Égalité des 4 attaques sans aucune tension.',
      positionMains: '100 % aux doigts, près du micro chevalet pour plus de rebond.',
    },
    linkedNotion: makeNotion('notion-13-funk-pocket-ghosts', 'Galop & doubles-croches', 4, 10, 'avance', 'Maîtriser les 4 doubles, le galop et les ghost notes.'),
    linkedScale: {
      scaleId: 'mixolydian',
      scaleLabel: 'Mode Mixolydien',
      howToUse: 'Le mode Mixolydien (tierce majeure + ♭7) est la signature funk/rock : groove dessus en doubles-croches !',
      exercise: {
        id: 'lab-scale-mixo-16ths-8m',
        notion_id: 'notion-13-funk-pocket-ghosts',
        title: 'Mixolydien en galop & 16es funk (8 m.)',
        description: 'Garde un son claquant et décontracté sur la tonalité de Mi/Sol Mixolydien.',
        alphaTex: makeTex(
          'Mixolydien Galop Funk 8m',
          68,
          '3.4.8 3.4.16 3.4 5.4.8 5.4.16 5.4 2.3.8 2.3.16 2.3 3.3.8 3.3.16 3.3 | 5.3.8 5.3.16 5.3 2.2.8 2.2.16 2.2 3.2.8 3.2.16 3.2 5.2.8 5.2.16 5.2 | 3.4.16 x.4 5.2 3.4 3.4.16 x.4 3.2 3.4 5.4.16 x.4 5.2 5.4 3.3.8 5.3.8 | 3.4.8 3.4.16 5.4 2.3.8 3.3.16 5.3 2.2.8 3.2.16 5.2 3.4.4 | 3.4.16 3.4 5.4 5.4 2.3 2.3 3.3 3.3 5.3 5.3 2.2 2.2 3.2 3.2 5.2 5.2 | 5.2 5.2 3.2 3.2 2.2 2.2 5.3 5.3 3.3 3.3 2.3 2.3 5.4 5.4 3.4 3.4 | 3.4.8 3.4.16 x.4 3.2.8 2.2.16 5.3 3.4.8 5.4.16 2.3 3.3.4 | 3.4.8 3.4.16 3.4 3.4.4 3.4.2'
        ),
        targetBpm: 98,
        minBpm: 54,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'sixteenth',
        repetitions: '3 boucles en articulant la ♭7',
        validationHint: 'Attaque ferme mais zéro crispation.',
        positionMains: 'Doigté mobile 2–4 (Mi) · 1–2–4 (La) · 1–2–4 (Ré).',
      },
    },
    documentaryExercises: [
      {
        title: 'Endurance galop rock/metal aux doigts',
        sourceNote: 'Méthode classique rock/heavy (type Steve Harris)',
        description: 'Développe le relâchement des doigts en enchaînant des galops réguliers sur E–C–D–G.',
        exercise: {
          id: 'doc-gallop-endurance-8m',
          notion_id: 'notion-13-funk-pocket-ghosts',
          title: 'Galop rock/metal (8 mesures)',
          description: 'Garde l’amplitude minuscule et respire normalement.',
          alphaTex: makeTex(
            'Galop Endurance 8m',
            78,
            '0.4.8 0.4.16 0.4 0.4.8 0.4.16 0.4 0.4.8 0.4.16 0.4 0.4.8 0.4.16 0.4 | 3.3.8 3.3.16 3.3 3.3.8 3.3.16 3.3 3.3.8 3.3.16 3.3 3.3.8 3.3.16 3.3 | 5.3.8 5.3.16 5.3 5.3.8 5.3.16 5.3 5.3.8 5.3.16 5.3 5.3.8 5.3.16 5.3 | 3.4.8 3.4.16 3.4 3.4.8 3.4.16 3.4 2.4.8 2.4.16 2.4 0.4.8 0.4.16 0.4 | 0.4.8 0.4.16 0.4 0.4.8 0.4.16 0.4 3.4.8 3.4.16 3.4 5.4.8 5.4.16 5.4 | 3.3.8 3.3.16 3.3 3.3.8 3.3.16 3.3 5.3.8 5.3.16 5.3 5.3.8 5.3.16 5.3 | 0.4.8 0.4.16 0.4 3.4.8 3.4.16 3.4 5.4.8 5.4.16 5.4 7.4.8 7.4.16 7.4 | 0.4.8 0.4.16 0.4 0.4.4 0.4.2'
          ),
          targetBpm: 120,
          minBpm: 62,
          loopBars: 8,
          type: 'technique',
          maxRhythmSubdivision: 'sixteenth',
          repetitions: '2 boucles progressives (+5 BPM seulement si zéro tension)',
          validationHint: 'Les 2 doubles restent parfaitement claires.',
          positionMains: 'Alternance I–M–I ou I–M stricte selon ton confort.',
        },
      },
    ],
    songSections: [
      { title: 'Hysteria', artist: 'Muse', barRange: 'm.1–8', whyHere: 'Défi de doubles-croches continues aux doigts.', searchTokens: ['hysteria'] },
      { title: "Can't Stop", artist: 'Red Hot Chili Peppers', barRange: 'm.1–8', whyHere: 'Ghost notes & 16es percussives.', searchTokens: ["can't stop", 'cant stop'] },
    ],
  },
  {
    id: 'mod-odd-meters',
    rhythmKey: 'odd_meter',
    month: 5,
    order: 13,
    whenToLearn: 'Mois 5 · Semaines 17–19 (autonomie rythmique avancée)',
    shortTitle: '5/4 & 7/4 (asymétrique)',
    title: 'Mesures asymétriques (5/4 et 7/4)',
    badge: 'M5 · Étape 13',
    formula: '5/4 = 3 + 2 (ou 2 + 3) · 7/4 = 4 + 3 (ou 2 + 2 + 3)',
    summary:
      'Les mesures impaires paraissent intimidantes jusqu’à ce qu’on les découpe en petits groupes familiers de 2 et de 3. Une fois le groupement dans l’oreille, elles groovent naturellement !',
    whyItExists:
      'Maîtriser le 5/4 et le 7/4 te donne une assurance rythmique redoutable sur toutes les autres mesures et ouvre le jazz, le rock progressif et la fusion.',
    countingGuide:
      'En 5/4, compte « 1-2-3 · 1-2 ». En 7/4, compte « 1-2-3-4 · 1-2-3 » ou « 1-2 · 1-2 · 1-2-3 ».',
    visualGridTitle: 'Grille 7/4 : découpage asymétrique 4 + 3',
    visualGrid: [
      { label: '1', subLabel: 'FORT', kind: 'accent' },
      { label: '2', subLabel: '·', kind: 'attack' },
      { label: '3', subLabel: 'Accent', kind: 'accent' },
      { label: '4', subLabel: '·', kind: 'attack' },
      { label: '5', subLabel: 'FORT', kind: 'accent' },
      { label: '6', subLabel: '·', kind: 'attack' },
      { label: '7', subLabel: 'Relance', kind: 'attack' },
    ],
    comparisonRows: [
      { label: '5/4 (découpage 3+2)', beats: '1-2-3 | 4-5', feel: 'Balancement élégant jazz / progressif' },
      { label: '7/4 (découpage 4+3)', beats: '1-2-3-4 | 5-6-7', feel: 'Groove rock hypnotique avec retour court sur 7' },
    ],
    bassClefNote:
      'Regarde la signature rythmique (5/4 ou 7/4) tout au début de la portée : elle t’indique combien de noires composent chaque mesure.',
    commonMistakes: [
      'Rajouter un temps silencieux après le 7 par habitude du 4/4.',
      'Compter trop vite les chiffres à deux syllabes (préfère 1–2–3–1–2).',
    ],
    drillExercise: {
      id: 'lab-ex-odd-7-4-8m',
      notion_id: 'notion-12-offbeat-groove',
      title: 'Groove rock en 7/4 (8 mesures)',
      description: 'Groove cyclique en 7/4 (4 + 3) pour intégrer naturellement la mesure impaire.',
      alphaTex: makeTex(
        'Groove 7-4 Asymetrique (8m)',
        96,
        '2.3.4 2.2 4.3 2.3 2.4 5.4 0.3 | 2.3.4 2.2 4.3 2.3 2.4 5.4 0.3 | 2.3.4 2.2 4.3 2.3 2.4 5.4 0.3 | 2.3.4 2.2 4.3 2.3 2.4 5.4 0.3 | 0.3.4 0.2 2.3 0.3 0.4 3.4 5.4 | 2.3.4 2.2 4.3 2.3 2.4 5.4 0.3 | 4.3.4 4.2 2.3 2.2 2.3 5.4 0.3 | 2.3.4 2.2 4.3 2.3 2.4 5.4 2.3',
        '7 4'
      ),
      targetBpm: 124,
      minBpm: 68,
      loopBars: 8,
      type: 'rythme',
      maxRhythmSubdivision: 'quarter',
      repetitions: '3 boucles en chantant « 1-2-3-4 · 1-2-3 »',
      validationHint: 'Le retour sur le temps 1 arrive sans hésitation ni pause.',
      positionMains: 'Accentue légèrement les temps 1 et 5.',
    },
    linkedNotion: makeNotion('notion-12-offbeat-groove', 'Mesures asymétriques 5/4 & 7/4', 5, 11, 'avance', 'Groover naturellement en dehors du 4/4.'),
    linkedScale: {
      scaleId: 'dorian',
      scaleLabel: 'Mode Dorien',
      howToUse: 'En 5/4 et 7/4, le mode Dorien sonne instantanément jazz/prog et rend les groupes de 3 et 2 limpides.',
      exercise: {
        id: 'lab-scale-dorian-5-4-8m',
        notion_id: 'notion-12-offbeat-groove',
        title: 'Dorien en 5/4 (3 + 2, 8 mesures)',
        description: 'Phrase mélodique cyclique de 5 temps en La Dorien.',
        alphaTex: makeTex(
          'Dorien en 5-4 (8m)',
          92,
          '5.4.4 8.4 5.3 | 7.3 4.2 | 5.2.4 4.2 7.3 5.3 8.4 | 5.4.4 5.3 7.3 5.2 7.2 | 5.2.4 4.2 7.3 5.3 8.4 | 5.4.4 8.4 5.3 7.3 5.3 | 4.2.4 5.2 7.2 5.2 4.2 | 7.3.4 5.3 8.4 5.4.2'.replace(/\| /g, ' ').replace(/  /g, ' '),
          '5 4'
        ),
        targetBpm: 120,
        minBpm: 64,
        loopBars: 8,
        type: 'gamme',
        maxRhythmSubdivision: 'quarter',
        repetitions: '3 boucles en ressentant 3+2',
        validationHint: 'Chaque retour sur la fondamentale (5.4) tombe pile sur le 1.',
        positionMains: 'Boîte Dorienne cases 4 à 8.',
      },
    },
    documentaryExercises: [
      {
        title: 'Ostinato jazz 5/4 (3 + 2)',
        sourceNote: 'Standard jazz pédagogique 5/4',
        description: 'Assise simple de fondamentale + quinte + réponse sur les temps 4–5.',
        exercise: {
          id: 'doc-take-five-ostinato-8m',
          notion_id: 'notion-12-offbeat-groove',
          title: 'Ostinato 5/4 (8 mesures)',
          description: 'Ressens la bascule 3 + 2 avec calme et rebond.',
          alphaTex: makeTex(
            'Ostinato 5-4 (8m)',
            96,
            '0.4.4{d} 2.3.8 0.3.4 2.3.4 0.3.4 | 0.4.4{d} 2.3.8 0.3.4 2.3.4 0.3.4 | 0.4.4{d} 2.3.8 0.3.4 2.3.4 0.3.4 | 0.4.4{d} 2.3.8 0.3.4 2.3.4 0.3.4 | 3.4.4{d} 5.3.8 3.3.4 5.3.4 3.3.4 | 5.4.4{d} 7.3.8 5.3.4 7.3.4 5.3.4 | 0.4.4{d} 2.3.8 0.3.4 2.3.4 0.3.4 | 0.4.2{d} 0.4.2',
            '5 4'
          ),
          targetBpm: 126,
          minBpm: 68,
          loopBars: 8,
          type: 'ligne',
          maxRhythmSubdivision: 'eighth',
          repetitions: '3 cycles en comptant « 1-2-3 · 4-5 »',
          validationHint: 'Fluidité sur le changement entre temps 3 et 4.',
          positionMains: 'Main droite détendue, son rond.',
        },
      },
    ],
    songSections: [
      { title: 'Money', artist: 'Pink Floyd', barRange: 'm.1–12', whyHere: 'Le riff de basse en 7/4 le plus célèbre du rock.', searchTokens: ['money'] },
      { title: 'Take Five', artist: 'Dave Brubeck', barRange: 'm.1–8', whyHere: 'La référence absolue en 5/4.', searchTokens: ['take five'] },
    ],
  },
];

// Clean up bar separators on the one 5/4 Dorien scale exercise cleanly:
const oddMod = IN_APP_THEORY_MODULES.find((m) => m.id === 'mod-odd-meters');
if (oddMod) {
  oddMod.linkedScale.exercise.alphaTex = makeTex(
    'Dorien en 5-4 (8m)',
    92,
    '5.4.4 8.4 5.3 7.3 4.2 | 5.2.4 4.2 7.3 5.3 8.4 | 5.4.4 5.3 7.3 5.2 7.2 | 5.2.4 4.2 7.3 5.3 8.4 | 5.4.4 8.4 5.3 7.3 5.3 | 4.2.4 5.2 7.2 5.2 4.2 | 7.3.4 5.3 8.4 5.4 7.4 | 5.4.2 5.4.4 5.4.2',
    '5 4'
  );
}

interface RhythmTheoryLabProps {
  librarySongs: LibrarySong[];
  onPlayLibrarySong?: (song: LibrarySong, range?: PlayLibrarySongRange) => void;
  onOpenCourseHarSong: (songId: number) => void;
  onLaunchExercise: (exercise: StructuredExercise, notion: StructuredNotion) => void;
  onFocusScale?: (scaleId: string) => void;
}

const MONTH_COLORS: Record<number, string> = {
  1: 'border-emerald-500/40 text-emerald-200',
  2: 'border-sky-500/40 text-sky-200',
  3: 'border-amber-500/40 text-amber-200',
  4: 'border-[#8a4fd1]/55 text-[#e3d1f7]',
  5: 'border-rose-500/40 text-rose-200',
};

export function RhythmTheoryLab({
  librarySongs,
  onPlayLibrarySong,
  onLaunchExercise,
  onFocusScale,
}: RhythmTheoryLabProps) {
  const [selectedId, setSelectedId] = useState<string>(IN_APP_THEORY_MODULES[0].id);
  const [monthFilter, setMonthFilter] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);
  const [step, setStep] = useState<'learn' | 'drill' | 'apply'>('learn');
  const [openStringNum, setOpenStringNum] = useState<OpenStringNum>(4);

  const visibleModules = useMemo(
    () =>
      monthFilter === 0
        ? IN_APP_THEORY_MODULES
        : IN_APP_THEORY_MODULES.filter((m) => m.month === monthFilter),
    [monthFilter]
  );

  const activeModule = useMemo(
    () => IN_APP_THEORY_MODULES.find((m) => m.id === selectedId) ?? IN_APP_THEORY_MODULES[0],
    [selectedId]
  );

  const learnerProfile = useMemo(() => buildLearnerPlayabilityProfile(), [librarySongs.length]);

  const activeLibraryPool = useMemo(
    () => librarySongs.filter((s) => !s.deletedAt),
    [librarySongs]
  );

  // Dynamically extract motivating 6–12 bar passages (> 2 bars!) from user's real imported songs
  const extractedExcerpts = useMemo(
    () => findBestRhythmExcerptsInLibrary(activeLibraryPool, activeModule.rhythmKey, 6),
    [activeLibraryPool, activeModule.rhythmKey]
  );

  const handleLaunchOpenStringVariant = () => {
    const analysis = analyzeAlphaTexForPedagogy(
      activeModule.drillExercise.alphaTex,
      activeModule.drillExercise.minBpm
    );
    const noteFr = OPEN_STRING_OPTIONS.find((o) => o.stringNum === openStringNum)?.noteFr ?? 'Mi';
    const alphaTex = analysis
      ? analysis.buildOpenStringAlphaTex(openStringNum)
      : activeModule.drillExercise.alphaTex;
    onLaunchExercise(
      {
        ...activeModule.drillExercise,
        id: `${activeModule.drillExercise.id}-open-${openStringNum}`,
        title: `${activeModule.shortTitle} — Corde à vide ${noteFr}`,
        description: `Variante universelle sur la corde ${noteFr} à vide (mesures élargies) pour verrouiller le rythme sans main gauche.`,
        alphaTex,
      },
      activeModule.linkedNotion
    );
  };

  const handleGoToScale = () => {
    if (onFocusScale) {
      onFocusScale(activeModule.linkedScale.scaleId);
    }
    const el = document.getElementById('scales-didactic-lab');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="rounded-xl border border-[#3c2f59] bg-[#130f1e] p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-[#c9a7eb]">
            <Sparkles className="h-3.5 w-3.5" />
            Labo complet des rythmes (Mois 1 → Mois 5 · 13 modules)
          </div>
          <h3 className="mt-0.5 font-['Outfit'] text-base font-bold text-white">
            Comprendre, pratiquer (gammes &amp; exercices 8 m.), puis appliquer sur de vrais extraits (6–12 m.)
          </h3>
          <p className="mt-0.5 text-xs text-[#a39bb8]">
            Sans morceau importé, travaille directement les gammes et exercices documentaires. Dès que tu importes des morceaux Songsterr v3.3 (.har / .json), le labo extrait automatiquement des passages motivants de 6 à 12 mesures.
          </p>
        </div>

        {/* 3-step selector */}
        <div className="inline-flex rounded-lg border border-[#2b253d] bg-[#0d0b12] p-0.5 text-[11px]">
          {[
            { id: 'learn' as const, label: '1. Comprendre' },
            { id: 'drill' as const, label: '2. Exercice 8 m.' },
            {
              id: 'apply' as const,
              label:
                extractedExcerpts.length > 0
                  ? `3. Extraits (${extractedExcerpts.length})`
                  : '3. Gammes & Exos',
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStep(tab.id)}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                step === tab.id
                  ? 'bg-[#663399] text-white'
                  : 'text-[#a39bb8] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Pedagogical progression filter (M1 -> M5) */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#241e33] pb-2.5">
        <span className="mr-1 text-[10px] font-semibold uppercase tracking-wide text-[#8f86a8]">
          Parcours :
        </span>
        {[
          { m: 0 as const, label: 'Tous (13)' },
          { m: 1 as const, label: 'Mois 1 · Bases' },
          { m: 2 as const, label: 'Mois 2 · Pointées, Syncopes & Walking' },
          { m: 3 as const, label: 'Mois 3 · Ternaire, 6/8 & Impro' },
          { m: 4 as const, label: 'Mois 4 · 16es & Galop' },
          { m: 5 as const, label: 'Mois 5 · 5/4 & 7/4' },
        ].map((item) => (
          <button
            key={item.m}
            type="button"
            onClick={() => {
              setMonthFilter(item.m);
              if (item.m !== 0 && activeModule.month !== item.m) {
                const first = IN_APP_THEORY_MODULES.find((mod) => mod.month === item.m);
                if (first) setSelectedId(first.id);
              }
            }}
            className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
              monthFilter === item.m
                ? 'border-[#8a4fd1] bg-[#663399]/30 text-white'
                : 'border-[#2b253d] bg-[#0d0b12] text-[#a39bb8] hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Module tabs ordered by pedagogical stage */}
      <div className="flex flex-wrap gap-1.5">
        {visibleModules.map((mod) => {
          const isActive = mod.id === activeModule.id;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => setSelectedId(mod.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-[#8a4fd1] bg-[#663399]/35 text-white'
                  : 'border-[#2b253d] bg-[#191526] text-[#b8b0cc] hover:border-[#4b3c6b] hover:text-white'
              }`}
              title={mod.whenToLearn}
            >
              <span className={`rounded border px-1 py-0 text-[9px] font-mono ${MONTH_COLORS[mod.month] ?? ''}`}>
                M{mod.month}
              </span>
              {mod.shortTitle}
            </button>
          );
        })}
      </div>

      {/* Main module body */}
      <div className="rounded-xl border border-[#2b253d] bg-[#0e0b15] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#241e33] pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-['Outfit'] text-sm font-bold text-white">
                {activeModule.title}
              </h4>
              <span className="rounded border border-[#8a4fd1]/45 bg-[#663399]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#e3d1f7]">
                {activeModule.badge}
              </span>
              <span className="text-[10px] text-[#a39bb8]">
                {activeModule.whenToLearn}
              </span>
            </div>
            <div className="mt-1 font-mono text-xs text-emerald-300">
              {activeModule.formula}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onLaunchExercise(activeModule.drillExercise, activeModule.linkedNotion)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#663399] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7a41b5]"
            >
              <Play className="h-3.5 w-3.5" />
              Exercice 8 m.
            </button>
            <div className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-0.5">
              {OPEN_STRING_OPTIONS.map((opt) => (
                <button
                  key={opt.stringNum}
                  type="button"
                  onClick={() => setOpenStringNum(opt.stringNum)}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                    openStringNum === opt.stringNum
                      ? 'bg-emerald-500/35 text-white'
                      : 'text-emerald-200/80 hover:text-white'
                  }`}
                  title={`Choisir la corde à vide ${opt.label}`}
                >
                  {opt.noteFr}
                </button>
              ))}
              <button
                type="button"
                onClick={handleLaunchOpenStringVariant}
                className="ml-0.5 rounded bg-emerald-600/80 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-500"
              >
                À vide
              </button>
            </div>
            <button
              type="button"
              onClick={() => setStep('apply')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/45 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
            >
              <Music2 className="h-3.5 w-3.5" />
              {extractedExcerpts.length > 0
                ? `Extraits réels (${extractedExcerpts.length})`
                : 'Gammes & Exos'}
            </button>
          </div>
        </div>

        {step === 'learn' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-[#2b253d] bg-[#161320] p-3 text-xs leading-relaxed text-[#d6cfe6]">
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#c9a7eb]">
                  Comment ça fonctionne
                </div>
                <p>{activeModule.summary}</p>
                <p className="mt-2 text-[#b8b0cc]">
                  <strong className="text-white">Pourquoi c’est essentiel : </strong>
                  {activeModule.whyItExists}
                </p>
              </div>

              <div className="rounded-lg border border-[#2b253d] bg-[#161320] p-3 text-xs leading-relaxed text-[#d6cfe6]">
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
                  Compter à voix haute
                </div>
                <p>{activeModule.countingGuide}</p>
                <p className="mt-2 border-t border-[#241e33] pt-2 text-[#b8b0cc]">
                  <strong className="text-[#c9a7eb]">En clé de fa : </strong>
                  {activeModule.bassClefNote}
                </p>
              </div>
            </div>

            {/* Visual Beat Grid */}
            <div className="rounded-lg border border-[#2b253d] bg-[#161320] p-3">
              <div className="mb-2 text-[11px] font-semibold text-[#ede9f5]">
                {activeModule.visualGridTitle}
              </div>
              <div
                className="grid gap-1.5"
                style={{
                  gridTemplateColumns: `repeat(${activeModule.visualGrid.length}, minmax(0, 1fr))`,
                }}
              >
                {activeModule.visualGrid.map((slot, i) => {
                  const tone =
                    slot.kind === 'accent'
                      ? 'border-[#8a4fd1] bg-[#663399]/40 text-white'
                      : slot.kind === 'attack'
                      ? 'border-emerald-500/55 bg-emerald-500/20 text-emerald-100'
                      : slot.kind === 'sustain'
                      ? 'border-sky-500/35 bg-sky-500/10 text-sky-200/90'
                      : 'border-[#332b47] bg-[#0d0b12] text-[#7c7396]';
                  return (
                    <div
                      key={`${slot.label}-${i}`}
                      className={`flex flex-col items-center justify-center rounded-md border px-1 py-2 text-center ${tone}`}
                    >
                      <span className="font-mono text-xs font-bold">{slot.label}</span>
                      <span className="mt-0.5 text-[9px] leading-tight">{slot.subLabel}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Comparison + mistakes */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-[#2b253d] bg-[#161320] p-3 text-xs">
                <div className="mb-2 text-[11px] font-semibold text-[#ede9f5]">
                  Comparaison directe
                </div>
                <div className="space-y-1.5">
                  {activeModule.comparisonRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#241e33] bg-[#0f0c18] px-2.5 py-1.5"
                    >
                      <span className="font-semibold text-white">{row.label}</span>
                      <span className="font-mono text-[11px] text-[#c9a7eb]">{row.beats}</span>
                      <span className="w-full text-[11px] text-[#a39bb8]">{row.feel}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-[#2b253d] bg-[#161320] p-3 text-xs">
                <div className="mb-2 text-[11px] font-semibold text-amber-300">
                  Erreurs fréquentes à éviter
                </div>
                <ul className="space-y-1.5 text-[#c6bed8]">
                  {activeModule.commonMistakes.map((err, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Target className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                      <span>{err}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {step === 'drill' && (
          <div className="space-y-3">
            <div className="rounded-lg border border-[#8a4fd1]/45 bg-[#663399]/15 p-3.5 text-xs text-[#e3d1f7]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-['Outfit'] text-sm font-bold text-white">
                    {activeModule.drillExercise.title}
                  </div>
                  <p className="mt-1 text-[#d6cfe6]">{activeModule.drillExercise.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchExercise(activeModule.drillExercise, activeModule.linkedNotion)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#663399] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#7a41b5]"
                >
                  <Play className="h-3.5 w-3.5" />
                  Ouvrir dans le lecteur (8 m.)
                </button>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 text-[11px]">
                <div className="rounded border border-[#3c2f59] bg-[#120e1c] px-2.5 py-2">
                  <div className="text-[#a39bb8]">Tempo conseillé</div>
                  <div className="mt-0.5 font-mono font-semibold text-white">
                    {activeModule.drillExercise.minBpm} → {activeModule.drillExercise.targetBpm} BPM
                  </div>
                </div>
                <div className="rounded border border-[#3c2f59] bg-[#120e1c] px-2.5 py-2">
                  <div className="text-[#a39bb8]">Répétitions</div>
                  <div className="mt-0.5 font-medium text-white">
                    {activeModule.drillExercise.repetitions}
                  </div>
                </div>
                <div className="rounded border border-[#3c2f59] bg-[#120e1c] px-2.5 py-2">
                  <div className="text-[#a39bb8]">Critère de réussite</div>
                  <div className="mt-0.5 font-medium text-emerald-200">
                    {activeModule.drillExercise.validationHint}
                  </div>
                </div>
              </div>

              <div className="mt-2.5 flex items-start gap-2 rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 text-[11px] text-emerald-100">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{activeModule.drillExercise.positionMains}</span>
              </div>
            </div>
          </div>
        )}

        {step === 'apply' && (
          <div className="space-y-4">
            {/* 1. REAL MOTIVATING 6–12 BAR EXCERPTS FROM IMPORTED SONGS */}
            {extractedExcerpts.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-semibold text-emerald-300">
                    Passages motivants extraits de tes morceaux importés (6 à 12 mesures)
                  </div>
                  <span className="text-[10px] text-[#a39bb8]">
                    Boucle automatique réglée sur la meilleure section
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {extractedExcerpts.map((ex) => {
                    const playability = computeSongPlayability(ex.song, learnerProfile);
                    const tone = getPlayabilityTone(playability.percentPlayable);
                    return (
                      <div
                        key={`${ex.song.id}-${ex.startBar}-${ex.endBar}`}
                        className="flex flex-col justify-between gap-2 rounded-lg border border-emerald-500/35 bg-[#121918] p-3 text-xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-['Outfit'] font-bold text-white">
                              {ex.song.title} · <span className="font-normal text-[#b8b0cc]">{ex.song.artist}</span>
                            </span>
                            <span className="rounded border border-emerald-500/45 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-200">
                              {ex.sectionLabel} ({ex.barCount} m.)
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-emerald-200/90">{ex.reason}</p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-500/20 pt-2">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${tone.badgeCls}`}
                            title={playability.basisLabel}
                          >
                            {playability.percentPlayable}% jouable
                          </span>
                          {onPlayLibrarySong && (
                            <button
                              type="button"
                              onClick={() =>
                                onPlayLibrarySong(ex.song, {
                                  startBar: ex.startBar,
                                  endBar: ex.endBar,
                                  label: `${activeModule.shortTitle} · ${ex.sectionLabel} (${ex.barCount} m.)`,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                            >
                              <Play className="h-3 w-3" />
                              Boucler {ex.sectionLabel} ({ex.barCount} m.)
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. ALWAYS-AVAILABLE SCALE + DOCUMENTARY EXERCISES (especially when library is empty!) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#d7b8f7]">
                  <Compass className="h-3.5 w-3.5 text-[#c9a7eb]" />
                  {extractedExcerpts.length === 0
                    ? 'Aucun extrait trouvé dans ta bibliothèque : entraîne-toi avec la gamme & les exercices de référence (8 m.)'
                    : 'Pour préparer les extraits : gamme associée & exercices de référence'}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {/* Linked didactic scale card */}
                <div className="flex flex-col justify-between gap-2 rounded-lg border border-[#8a4fd1]/45 bg-[#191326] p-3 text-xs">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-['Outfit'] font-bold text-white">
                        Gamme liée : {activeModule.linkedScale.scaleLabel}
                      </span>
                      <span className="rounded border border-[#8a4fd1]/45 bg-[#663399]/25 px-1.5 py-0.5 font-mono text-[10px] text-[#e3d1f7]">
                        8 m.
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#cfc6e6]">
                      {activeModule.linkedScale.howToUse}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[#2b253d] pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchExercise(activeModule.linkedScale.exercise, activeModule.linkedNotion)
                      }
                      className="inline-flex items-center gap-1 rounded bg-[#663399] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#7b42b5]"
                    >
                      <Play className="h-3 w-3" />
                      Jouer la gamme (8 m.)
                    </button>
                    <button
                      type="button"
                      onClick={handleGoToScale}
                      className="inline-flex items-center gap-1 rounded border border-[#3a3154] bg-[#0d0b12] px-2 py-1 text-[10px] font-medium text-[#d7b8f7] hover:border-[#8a4fd1] hover:text-white"
                    >
                      <BookOpen className="h-3 w-3" />
                      Voir le manche interactif
                    </button>
                  </div>
                </div>

                {/* Documentary bass exercises */}
                {activeModule.documentaryExercises.map((doc) => (
                  <div
                    key={doc.exercise.id}
                    className="flex flex-col justify-between gap-2 rounded-lg border border-sky-500/35 bg-[#101822] p-3 text-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-['Outfit'] font-bold text-white">
                          {doc.title}
                        </span>
                        <span className="shrink-0 rounded border border-sky-500/35 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] text-sky-200">
                          {doc.exercise.loopBars} m.
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-sky-300/90">
                        <Library className="mr-1 inline h-3 w-3" />
                        {doc.sourceNote}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#c6bed8]">
                        {doc.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-sky-500/20 pt-2">
                      <span className="font-mono text-[10px] text-[#9b93b0]">
                        {doc.exercise.minBpm} → {doc.exercise.targetBpm} BPM
                      </span>
                      <button
                        type="button"
                        onClick={() => onLaunchExercise(doc.exercise, activeModule.linkedNotion)}
                        className="inline-flex items-center gap-1 rounded bg-sky-600/85 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-500"
                      >
                        <Play className="h-3 w-3" />
                        Jouer ({doc.exercise.loopBars} m.)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Optional import suggestions (explicitly not in the library) */}
            <div className="rounded-lg border border-amber-500/25 bg-[#15111e] p-3 text-[11px] text-[#b8b0cc]">
              <span className="font-semibold text-amber-200">Suggestions d’import (optionnel — absentes de la bibliothèque) : </span>
              {activeModule.songSections.map((s) => `${s.title} (${s.artist})`).join(' · ')}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
