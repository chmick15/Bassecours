/**
 * Fabrique public/data/parcours-basse-v1.json à partir de parcoursContent.ts.
 * Lancer : bun run build:parcours   (puis bun run test)
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { CourseDataset, CourseExercise, CourseLesson, CourseSession, CourseWeek } from '../src/features/pedagogy/courseModel.ts';
import { alphaTex } from './bassNotation.ts';
import { LECONS } from './lecons.ts';
import { morceauIntegre } from './morceauIntegre.ts';
import { PARCOURS_LIBRES } from './parcoursLibres.ts';
import { SLAP } from './slap.ts';
import { VARIANTES } from './variantes.ts';
import { SEMAINES, type Exo, type Semaine } from './parcoursContent.ts';

const s2 = (n: number) => String(n).padStart(2, '0');
const REGLE_TEMPO = 'Monte d’un palier après 3 boucles propres de suite';

const paliers = ([start, target]: [number, number]) =>
  [0, 1, 2, 3].map((i) => (i === 3 ? target : Math.round((start + ((target - start) * i) / 3) / 2) * 2));

type Cle = 'a' | 'b' | 'c' | 'lecture';
/** La portée arrive en semaine 3 ; avant, on apprend à lire la tablature. */
const PORTEE = 3;
/** Jours où l'on joue la variante de l'exercice, quand elle existe. */
const JOURS_VARIANTE: Record<Cle, string[]> = { a: ['J4'], b: ['J3'], c: ['J4', 'J5'], lecture: [] };

function exo(semNum: number, jour: string, cle: Cle, minutes: number, rappel = false): CourseExercise {
  const sem = SEMAINES[semNum - 1];
  const brut: Exo = cle === 'lecture'
    ? semNum < PORTEE
    ? { ...sem.lecture, consigne: 'Lis sans regarder tes mains. Chaque ligne est une corde : la ligne du bas est le Mi grave. Le chiffre est la case ; 0 veut dire corde à vide.', repere: 'Ligne = corde · chiffre = case', critere: 'Tu arrives au bout sans t’arrêter, même lentement.' }
    : {
        ...sem.lecture,
        consigne: 'Lis la portée du haut ; la tablature, dessous, sert à vérifier. Dis les notes à voix haute une première fois sans jouer, puis joue-les lentement.',
        repere: 'Portée du haut, clé de fa',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
      }
    : sem[cle];
  const v = (rappel ? jour.endsWith('J5') : true) && (rappel ? ['J5'] : JOURS_VARIANTE[cle]).some((j) => jour.endsWith(j)) ? brut.variante ?? (cle === 'lecture' ? undefined : VARIANTES[semNum]?.[cle]) : undefined;
  const e: Exo = v ? { ...brut, ...v, nom: `${v.nom ?? brut.nom} (variante)`, critere: v.critere ?? brut.critere } : brut;
  const steps = paliers(e.bpm);
  const nom = rappel ? `Rappel S${s2(semNum)} · ${e.nom}` : e.nom;
  return {
    id: `${jour.toLowerCase()}-${rappel ? `r${s2(semNum)}` : ''}${cle}`,
    nom,
    description: rappel ? `${v ? 'Tu connais la technique, pas ces mesures.' : 'Essaie d’abord de mémoire, puis vérifie.'} ${e.consigne}` : e.consigne,
    noteTab: e.repere,
    tempoDepart: steps[0],
    paliers: steps,
    repetitions: `${minutes} min · ${REGLE_TEMPO}`,
    critereReussite: e.critere,
    alphaTex: alphaTex(`S${s2(semNum)} ${e.nom}`, steps[0], e.tex),
  };
}

const tache = (id: string, nom: string, minutes: number, description: string, critere: string): CourseExercise => ({
  id: id.toLowerCase(), nom, description, noteTab: null,
  tempoDepart: null, paliers: [], repetitions: `${minutes} min`, critereReussite: critere, alphaTex: null,
});

const min = (parts: Record<string, number>) => ({
  dureeMin: Object.values(parts).reduce((a, b) => a + b, 0),
  repartition: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, `${v} min`])),
});

/** L'échauffement entretient, un jour chacune, les techniques qui ne reviennent plus dans les exercices. */
const entretien = (n: number, jour: string): string => {
  const rotation: [semaine: number, texte: string][] = [
    [5, 'cases 5-6-7-8 sur chaque corde'],
    [5, 'la forme fondamentale – quinte – octave à trois endroits du manche'],
    [11, 'deux mesures douces et deux mesures fortes sur une seule note'],
    [14, 'une minute de shuffle sur la corde de La'],
    [15, 'une mesure avec des notes étouffées, une mesure sans'],
    [16, 'dix liaisons entre les cases 5 et 7 de la corde de Ré'],
  ];
  const connues = rotation.filter(([s]) => n >= s);
  const rang = Math.max(0, ['J1', 'J2', 'J3', 'J4', 'J5', 'J6', 'F'].indexOf(jour));
  return connues[rang % connues.length][1];
};

const echauffement = (n: number, jour: string) => {
  const cordesAVide = n === 1 || (n === 2 && jour === 'J1');
  return [
    n === 1
      ? { nom: 'Accordage', contenu: 'Joue une corde, regarde l’accordeur, puis tourne sa mécanique très lentement. Si l’aiguille s’éloigne, tourne dans l’autre sens. Ordre : Mi, La, Ré, Sol.', duree: '3 min' }
      : { nom: 'Accordage', contenu: 'Accorde Mi – La – Ré – Sol avec l’accordeur de l’application.', duree: '1 min' },
    { nom: 'Mise en route', contenu: `Avant de jouer : roule les épaules, bouge les poignets, ouvre et ferme les mains. Puis cordes à vide en noires, très doucement${cordesAVide ? '' : n <= 4 ? ', puis cases 5-6-7-8 sur les cordes de La et de Ré' : `, puis ${entretien(n, jour)}`}. Épaules basses.`, duree: n === 1 ? '2 min' : '4 min' },
  ];
};

/** Mélange stable : la bonne réponse change de place, mais pas d'une génération à l'autre. */
const lecon = (index: number): CourseLesson => {
  const { quiz, ...reste } = LECONS[index];
  return {
    ...reste,
    quiz: quiz.map(([question, juste, f1, f2, pourquoi], q) => {
      const bonne = (index * 2 + q * 2 + (index % 5)) % 3;
      const choix = [f1, f2];
      choix.splice(bonne, 0, juste);
      return { question, choix, bonne, pourquoi };
    }),
  };
};

function semaine(sem: Semaine, index: number): CourseWeek {
  const n = index + 1;
  const S = `S${s2(n)}`;
  const m = sem.morceau;
  const song = `${m.titre} (${m.artiste})`;
  const avant = (k: number) => (n - k >= 1 ? n - k : null);

  const mini = morceauIntegre(n);
  const portee = n >= PORTEE;

  const seance = (
    jour: string, titre: string, parts: Record<string, number>,
    objectif: string, explication: string, exercices: CourseExercise[],
    criteres: string[], application: string, galluTip: string
  ): CourseSession => ({
    id: `${S}-${jour}`, titre, ...min(parts),
    objectif, explication, positionMains: sem.mains,
    rappelSecurite: 'Fais une pause d’une minute à mi-séance. Arrête-toi si tu as mal, si une main s’engourdit ou picote ; si cela revient, consulte un professionnel de santé.',
    echauffement: echauffement(n, jour), exercices,
    erreursFrequentes: sem.erreurs.map(([erreur, solution]) => ({ erreur, solution })),
    criteresReussite: criteres, application,
    variantes: {
      facile: 'Choisis la vitesse la plus lente et joue seulement la moitié des mesures.',
      difficile: 'Joue de mémoire, avec le clic seulement sur les temps 2 et 4 (ouvre les réglages, à droite de « Métronome », puis « Le clic tombe sur »).',
    },
    ressource: sem.ref,
    // Les mêmes conseils ne reviennent pas pendant 26 semaines.
    galluTip: n <= 2 ? galluTip : null,
  });

  const id = (j: string) => `${S}-${j}`;
  const r1 = avant(1); const r2 = avant(2); const r4 = avant(4);

  const seances: CourseSession[] = [
    seance('J1', 'Jour 1 — Découvrir', { echauffement: 5, explication: 8, exercices: 20, morceau: 8, bilan: 4 },
      sem.objectifs[0], sem.notion.explication,
      r1 ? [exo(r1, id('J1'), 'c', 4, true), exo(n, id('J1'), 'a', 8), exo(n, id('J1'), 'b', 8)] : [exo(n, id('J1'), 'a', 10), exo(n, id('J1'), 'b', 10)],
      ['Je peux expliquer la leçon du jour avec mes mots', 'J’ai joué les deux exercices de la semaine lentement, sans m’arrêter'],
      `${lecon(index).chanson}`, 'Aujourd’hui, choisis l’une des deux vitesses les plus lentes. Tu accéléreras dans la semaine.'),
    seance('J2', 'Jour 2 — Rythme', { echauffement: 5, exercices: 28, morceau: 8, bilan: 4 },
      'Rendre le rythme de la semaine régulier',
      n < 3 ? 'Compte à voix haute avant de jouer, puis pendant que tu joues. Si la voix et les doigts se séparent, baisse la vitesse.' : `Le rythme de la semaine : « ${sem.a.nom} ». Compte à voix haute, puis joue. Repère : ${sem.a.repere}.`,
      [exo(n, id('J2'), 'a', 10), exo(n, id('J2'), 'c', 10), exo(r1 ?? n, id('J2'), r1 ? 'a' : 'b', 8, Boolean(r1))],
      ['Je joue l’exercice 3 fois de suite sans perdre le clic', 'J’arrive à compter en jouant'],
      'Joue le morceau de la semaine en entier, en version simple.', 'Si tu perds le tempo, arrête-toi, écoute 4 clics, puis repars.'),
    seance('J3', 'Jour 3 — Manche et notes', { echauffement: 5, exercices: 26, sans_tablature: 6, morceau: 5, bilan: 3 },
      sem.objectifs[1], `${n < 5 ? 'Nomme les notes' : 'Nomme les degrés ou les notes'} pendant que tu joues. Repère de la semaine : ${sem.notion.formule}`,
      r2 ? [exo(r2, id('J3'), 'b', 6, true), exo(n, id('J3'), 'b', 10), exo(n, id('J3'), 'c', 10)] : [exo(n, id('J3'), 'b', 13), exo(n, id('J3'), 'c', 13)],
      [n < 5 ? 'Je nomme les notes en jouant' : 'Je nomme les notes ou les degrés en jouant', 'J’ai fait le travail sans tablature'],
      sem.sansTab, 'Regarde le manche pour te placer, puis la tablature, ou rien du tout.'),
    seance('J4', 'Jour 4 — Oreille et lecture', { echauffement: 5, exercices: 20, oreille: 10, morceau: 6, bilan: 4 },
      'Entendre et lire ce que tu joues',
      !portee ? 'La tablature montre les 4 cordes, vues comme si tu regardais le manche en jouant : la ligne du bas est le Mi grave. Aujourd’hui, tu la lis sans t’arrêter.'
        : n <= 4 ? `Au-dessus de la tablature, les cinq lignes forment la portée : elle dit quelle note jouer et combien de temps. Les notes se placent sur une ligne ou entre deux lignes. En partant du bas : ${n === 3 ? 'Mi sous la portée, sur une petite ligne ajoutée ; La entre les lignes 1 et 2 ; Ré sur la ligne 3, au milieu ; Sol aigu entre les lignes 4 et 5.' : 'Mi sur une petite ligne ajoutée, Fa juste sous la portée, Sol sur la ligne 1, La entre les lignes 1 et 2, Si sur la ligne 2, Do entre les lignes 2 et 3.'}`
        : 'La basse se lit en clé de fa et sonne une octave plus bas que ce qui est écrit. La tablature dit où poser le doigt ; la portée dit quelle note et combien de temps.',
      [exo(n, id('J4'), 'lecture', 8), exo(n, id('J4'), 'a', 6), exo(n, id('J4'), 'c', 6), tache(id('J4-oreille'), 'Atelier oreille', 10, `${sem.oreille} Termine par 10 questions.`, 'J’ai chanté avant de vérifier sur la basse.')],
      [portee ? 'J’ai lu la ligne sur la portée' : 'J’ai lu la tablature sans regarder mes mains', 'J’ai fait l’étape Oreille'],
      'Chante une note, puis trouve-la sur la basse. Recommence avec 5 notes.', 'Lire lentement mais sans s’arrêter vaut mieux que lire vite avec des trous.'),
    seance('J5', 'Jour 5 — Morceau', { echauffement: 5, exercices: 10, morceau: 26, bilan: 4 },
      'Jouer un morceau entier', `Aujourd’hui, tu joues surtout de la musique : « ${mini.titre} », en entier. Commence par la version simple si tu hésites. Ensuite, joue une chanson que tu aimes.`,
      [exo(r4 ?? n, id('J5'), 'c', 10, Boolean(r4)),
        tache(id('J5-morceau'), 'Ton passage de chanson', 26, 'Le morceau entier en version simple (6 min), chaque section avec la ligne de la semaine (10 min), puis le morceau entier (10 min).', 'Je joue le passage sans m’arrêter, même lentement.')],
      ['J’ai joué le morceau entier, au moins en version simple', 'J’ai continué malgré les erreurs'],
      'Quand les 4 mesures passent, joue le reste du morceau en version simple : fondamentales, une noire par temps.', 'Un passage difficile se travaille à part, puis se replace dans la musique.'),
    seance('J6', 'Jour 6 — Bilan de la semaine', { echauffement: 5, questions: 5, exercices: 18, morceau: 12, bilan: 5 },
      sem.objectifs[2], 'Réponds aux questions sans regarder le cours. Joue ensuite chaque exercice à une vitesse confortable, puis un morceau, sans t’arrêter.',
      [exo(n, id('J6'), 'a', 6), exo(n, id('J6'), 'b', 6), exo(n, id('J6'), 'c', 6)],
      [...sem.objectifs],
      'Si deux objectifs sur trois sont atteints, passe à la semaine suivante. Sinon, l’application te proposera de refaire les jours 2, 3 et 5.', 'Refaire une semaine n’est pas un échec : le calendrier s’adapte à toi, pas l’inverse.'),
  ];

  const libre = seance('F', 'Jour 7 — Repos ou jeu libre', { echauffement: 5, exercices: 10, jeu_libre: 15 },
    'Jouer pour le plaisir, ou te reposer', 'Rien de nouveau aujourd’hui. Si tes mains sont fatiguées, écoute de la musique et ne joue pas. Sinon, reprends un ancien exercice et joue ce qui te plaît.' + (n === 17 ? ' Envie d’essayer le slap ? C’est facultatif : ouvre « S’entraîner », puis « Accordeur, métronome et autres outils », puis « Slap ».' : ''),
    [exo(avant(3) ?? n, id('F'), 'a', 5, Boolean(avant(3))), exo(r1 ?? n, id('F'), 'b', 5, Boolean(r1))],
    ['J’ai joué quelque chose qui me plaît, ou je me suis reposé'], 'Improvise ou rejoue ton morceau préféré.', 'Le repos fait partie du programme.');

  if (sem.bilanMois) seances[5].defi = sem.bilanMois;

  return {
    semaine: n, mois: sem.mois, titre: sem.titre, theme: sem.theme,
    morceau: { nom: song, note: `${m.consigne} Tempo : ${m.bpm}. Suggestion facultative.` },
    lecon: lecon(index),
    morceauIntegre: mini,
    seances, seanceFacultative: libre,
    theoryBridge: {
      conceptTitle: sem.notion.titre, formula: sem.notion.formule,
      whyItMatters: sem.notion.pourquoi,
      independenceDrill: sem.sansTab, earFocus: sem.oreille,
    },
  };
}

export function buildDataset(): CourseDataset {
  const weeks = SEMAINES.map(semaine);
  return {
    format: 'basscours.parcours-basse', version: 2,
    bonus: [SLAP],
    parcoursLibres: PARCOURS_LIBRES,
    weeks,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = fileURLToPath(new URL('../public/data/parcours-basse-v1.json', import.meta.url));
  writeFileSync(out, `${JSON.stringify(buildDataset(), null, 1)}\n`);
  console.log(`Parcours écrit : ${out}`);
}
