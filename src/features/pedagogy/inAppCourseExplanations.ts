export interface InAppCourseExplanation {
  id: string;
  title: string;
  keyTakeaway: string;
  explanationParagraphs: string[];
  howToReadOrApply: string[];
  visualFormula?: string;
  practiceChecklist: string[];
}

const MATCHERS: Array<{ test: RegExp; content: InAppCourseExplanation }> = [
  {
    test: /rhythm|rythme|berklee|metronome|musicca\.com\/fr\/metronome/i,
    content: {
      id: 'exp-rhythm',
      title: 'Lire & sentir le rythme sans quitter l’application',
      keyTakeaway: 'La pulsation est ton repère absolu : compte à voix haute avant de jouer.',
      explanationParagraphs: [
        'Toute mesure 4/4 contient 4 temps réguliers (1 · 2 · 3 · 4). En divisant chaque temps en 2, tu obtiens les croches (« 1 & 2 & 3 & 4 & »). En le divisant en 4, tu obtiens les doubles-croches (« 1-é-&-a »).',
        'Une figure rythmique courante à la basse est « Deux doubles-croches + croche » (1-é-ET) : deux attaques rapides rapprochées suivies d’une note tenue un demi-temps. Son inverse est le galop (croche + deux doubles : 1 · et-a).',
      ],
      howToReadOrApply: [
        'Ronde = 4 temps · Blanche = 2 temps · Noire = 1 temps · Croche = 1/2 temps · Double-croche = 1/4 temps.',
        'Un point à droite d’une note ajoute 50 % de sa durée (noire pointée = 3 croches = 1,5 temps).',
        'Un silence est un geste actif : relâche la pression main gauche ET pose un doigt main droite pour couper la résonance.',
      ],
      visualFormula: '1 temps = 1 noire (♩) = 2 croches (♫) = 4 doubles-croches (♬) = 1 triolet (3)',
      practiceChecklist: [
        'Active le métronome et tape 1–2–3–4 du pied.',
        'Dis le rythme à voix haute avant de poser les doigts.',
        'Joue d’abord sur une corde à vide (Mi, La, Ré ou Sol) avec mesures élargies.',
      ],
    },
  },
  {
    test: /gamme|scale|penta|teoria\.com|les-gammes/i,
    content: {
      id: 'exp-scales',
      title: 'Maîtriser les gammes & leurs schémas mobiles',
      keyTakeaway: 'Une gamme n’est pas une suite de cases : c’est une géométrie d’intervalles transportable partout sur le manche.',
      explanationParagraphs: [
        'Sur la basse (accordage standard E–A–D–G), chaque case vaut un demi-ton (½) et chaque corde voisine plus aiguë est une quarte au-dessus (+5 demi-tons). Grâce à cet accordage symétrique, la forme d’une gamme reste identique quelle que soit la tonalité.',
        'La gamme majeure suit la formule T–T–½–T–T–T–½ (1–2–3–4–5–6–7). La pentatonique mineure retire la seconde et la sixte pour ne garder que 5 notes infaillibles en rock, blues et funk (1–♭3–4–5–♭7).',
      ],
      howToReadOrApply: [
        'Apprends toujours la position des degrés : Fondamentale (1), Tierce (3/♭3), Quarte (4), Quinte (5), Septième (7/♭7).',
        'Travaille la gamme en montant, en descendant, puis en tierces ou groupes de 3 notes pour éviter l’effet « robot ».',
        'Retrouve le même schéma en Sol (case 3), La (case 5), Do (case 8) sans regarder de tablature.',
      ],
      visualFormula: 'Majeure : T – T – ½ – T – T – T – ½   |   Penta mineure : 1 – ♭3 – 4 – 5 – ♭7',
      practiceChecklist: [
        'Nomme chaque note ou degré à voix haute.',
        'Utilise l’onglet « Gammes & Manche » juste au-dessus pour écouter et visualiser les positions.',
        'Termine toujours ta phrase sur la fondamentale (1) pour entendre la résolution.',
      ],
    },
  },
  {
    test: /interval|musictheory\.net\/lessons\/3[01]|musictheory\.net\/lessons\/1[01]/i,
    content: {
      id: 'exp-intervals',
      title: 'Intervalles essentiels & lecture rapide sur le manche',
      keyTakeaway: 'Ton doigté visuel te donne instantanément la fondamentale, la quinte et l’octave.',
      explanationParagraphs: [
        'Un intervalle mesure la distance entre deux notes. À la basse, trois repères suffisent pour construire 80 % des lignes : la quinte juste (1 corde plus aiguë, 2 cases plus loin), l’octave (2 cordes plus aiguës, 2 cases plus loin) et la tierce (majeure : 1 corde plus aiguë, 1 case en arrière ; mineure : 1 corde plus aiguë, 2 cases en arrière).',
        'Sur la portée en clé de fa, la 4e ligne (entre les deux points) est toujours le FA. Les cordes à vide correspondent à E1 (sous la portée), A1 (1er interligne), D2 (3e ligne) et G2 (4e interligne).',
      ],
      howToReadOrApply: [
        'Ton = 2 cases · Demi-ton = 1 case.',
        'Tierce mineure (3 demi-tons) = couleur triste/rock/blues. Tierce majeure (4 demi-tons) = couleur joyeuse/pop.',
        'Quinte juste (7 demi-tons) = stabilité maximale ; fonctionne sur presque tous les accords majeurs et mineurs.',
      ],
      visualFormula: 'F → Quinte : (+1 corde, +2 cases)   |   F → Octave : (+2 cordes, +2 cases)',
      practiceChecklist: [
        'Chante l’intervalle avant de le jouer pour connecter l’oreille et le manche.',
        'Relie chaque intervalle à un accord (majeur ou mineur).',
      ],
    },
  },
  {
    test: /blues|12-bar|12bar|openmusictheory.*blues|studybass.*blues/i,
    content: {
      id: 'exp-blues',
      title: 'Comprendre la grille Blues 12 mesures',
      keyTakeaway: 'Seulement 3 accords (I – IV – V) répétés sur 12 mesures : la base de la musique moderne.',
      explanationParagraphs: [
        'La forme blues 12 mesures suit une structure universelle facile à mémoriser : 4 mesures sur le degré I, 2 mesures sur le IV, 2 mesures sur le I, puis 1 mesure V, 1 mesure IV, et 2 mesures I (turnaround). En Mi : E7 (4 m.) → A7 (2 m.) → E7 (2 m.) → B7 → A7 → E7 → E7/B7.',
        'Pour faire marcher la ligne (walking), joue les notes de l’accord (1–3–5–♭7) et termine le 4e temps par une note d’approche un demi-ton au-dessus ou au-dessous de l’accord suivant.',
      ],
      howToReadOrApply: [
        'Mesures 1–4 : I  |  5–6 : IV  |  7–8 : I  |  9 : V  |  10 : IV  |  11–12 : I (relance V).',
        'En shuffle/ternaire, ressens chaque temps comme un triolet en ne jouant que la 1re et la 3e note.',
      ],
      visualFormula: '| I | I | I | I | IV | IV | I | I | V | IV | I | V |',
      practiceChecklist: [
        'Joue d’abord uniquement la fondamentale sur le temps 1 de chaque mesure.',
        'Ajoute la quinte et l’octave, puis la note d’approche chromatique sur le temps 4.',
      ],
    },
  },
  {
    test: /slap|pop|thomann/i,
    content: {
      id: 'exp-slap',
      title: 'Slap & Pop : le geste juste expliqué ici',
      keyTakeaway: 'Le slap est un rebond souple du pouce, jamais une frappe écrasée.',
      explanationParagraphs: [
        'En slap, l’articulation du pouce frappe la corde (souvent près de la fin de la touche) et rebondit instantanément pour laisser la corde vibrer. Le mouvement vient d’une rotation détendue de l’avant-bras (comme tourner une poignée de porte), pas du pouce seul.',
        'Le pop consiste à glisser légèrement l’index sous une corde plus aiguë (Ré ou Sol) et à la relâcher pour produire un claquement sec, généralement à l’octave de la note frappée au pouce.',
      ],
      howToReadOrApply: [
        'Commence très lentement sur la corde Mi à vide (T) puis La à vide (T).',
        'Étouffe immédiatement la corde après chaque frappe grâce à la main gauche posée à plat sans appuyer.',
      ],
      visualFormula: 'T (Thumb / Pouce) sur corde grave  ↔  P (Pop / Index) à l’octave (+2 cordes, +2 cases)',
      practiceChecklist: [
        'Cherche un son rond et identique sur 8 frappes de suite à 60 BPM.',
        'Arrête immédiatement si l’avant-bras se crispe : détends l’épaule et le poignet.',
      ],
    },
  },
  {
    test: /disco|becomeabassist|popRockForm|form|structure/i,
    content: {
      id: 'exp-form-disco',
      title: 'Structure des morceaux & groove disco/funk',
      keyTakeaway: 'Repère les blocs (Intro / Couplet / Refrain / Pont) pour mémoriser un titre 3 fois plus vite.',
      explanationParagraphs: [
        'Presque tous les morceaux pop, rock et soul s’organisent en sections de 4, 8 ou 16 mesures (Couplet, Pré-refrain, Refrain, Pont). Plutôt que d’apprendre 100 mesures une par une, identifie les 3 ou 4 motifs distincts et leur ordre d’apparition.',
        'Dans le disco et la soul, l’alternance fondamentale–octave en croches ou doubles-croches crée l’élan dansant. Garde une attaque légère et régulière aux doigts (index–majeur) pour tenir l’endurance sans fatigue.',
      ],
      howToReadOrApply: [
        'Utilise la boucle du lecteur sur 4 ou 8 mesures par section avant d’enchaîner le morceau complet.',
        'Marque mentalement le dernier temps avant un refrain : c’est souvent là que se place le fill ou l’anticipation.',
      ],
      practiceChecklist: [
        'Note les sections clés du morceau (ex. A = couplet, B = refrain, C = pont).',
        'Travaille d’abord les transitions entre sections (2 mesures avant → 2 mesures après).',
      ],
    },
  },
];

const DEFAULT_EXPLANATION: InAppCourseExplanation = {
  id: 'exp-general',
  title: 'Résumé pédagogique intégré dans Bass Cours',
  keyTakeaway: 'Comprends le geste, écoute la pulsation lentement, puis applique directement sur ta basse.',
  explanationParagraphs: [
    'Tu n’as pas besoin de quitter l’application pour comprendre cette leçon : lis l’objectif et la position des mains ci-dessus, analyse la grille rythmique de l’exercice, puis commence au palier BPM le plus lent avec le décompte actif.',
    'Le lien externe éventuel est uniquement un complément facultatif pour approfondir si tu le souhaites.',
  ],
  howToReadOrApply: [
    'Étape 1 : Observe la figure rythmique et dis-la à voix haute au métronome.',
    'Étape 2 : Joue le rythme sur une corde à vide (Mi, La, Ré ou Sol) avec les mesures élargies.',
    'Étape 3 : Ajoute les vraies notes (main gauche) et monte de +4 à +6 BPM seulement après 3 boucles propres.',
  ],
  practiceChecklist: [
    'Respiration et épaules détendues.',
    'Alternance index–majeur constante (ou pouce détendu en slap).',
    'Étouffement propre des cordes inutilisées.',
  ],
};

/**
 * Resolves a rich in-app explanation for any session resource, URL, or topic
 * so learners never have to leave Bass Cours to understand a concept.
 */
export function resolveInAppCourseExplanation(
  url?: string | null,
  topicText?: string | null
): InAppCourseExplanation {
  const haystack = `${url ?? ''} ${topicText ?? ''}`.trim();
  if (!haystack) return DEFAULT_EXPLANATION;
  for (const m of MATCHERS) {
    if (m.test.test(haystack)) return m.content;
  }
  return DEFAULT_EXPLANATION;
}
