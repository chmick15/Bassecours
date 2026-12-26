/**
 * Fabrique public/data/parcours-basse-v1.json à partir de parcoursContent.ts.
 * Lancer : bun run build:parcours   (puis bun run test)
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MONTH_CHECK } from '../src/features/pedagogy/courseModel.ts';
import type { CourseDataset, CourseExercise, CourseLesson, CourseSession, CourseWeek } from '../src/features/pedagogy/courseModel.ts';
import { alphaTex, forme, grilleDe } from './bassNotation.ts';
import { DEFIS, ORCHESTRE, premieresMesures } from './defis.ts';
import { doigtsDuCours } from './doigts.ts';
import { LECONS } from './lecons.ts';
import { nomAccord } from './bassNotation.ts';
import { avecGroupe, avecSeptieme, morceauIntegre } from './morceauIntegre.ts';
import { AIRS } from './airs.ts';
import { PARCOURS_LIBRES } from './parcoursLibres.ts';
import { JOUR_6, PLUS_LOIN } from './plusLoin.ts';
import { TEXTES } from './semaines.ts';
import { guider } from './seancesGuidees.ts';
import { VARIANTES } from './variantes.ts';
import { PREMIERE_VITESSE, VITESSE } from './vitesse.ts';
import { SEMAINES, type Exo, type Semaine } from './parcoursContent.ts';

const s2 = (n: number) => String(n).padStart(2, '0');
const REGLE_TEMPO = 'Monte d’un palier après 3 boucles propres de suite';

const paliers = ([start, target]: [number, number]) =>
  [0, 1, 2, 3].map((i) => (i === 3 ? target : Math.round((start + ((target - start) * i) / 3) / 2) * 2));

/** Les lectures qui demandent autre chose que lire lentement. */
const VUE = 'Lecture à vue : regarde 30 secondes, puis joue une seule fois, sans t’arrêter. La tablature ne sert qu’après.';
const LECTURES: Record<number, string> = {
  10: 'Trois temps par mesure. Dis les notes en comptant « 1, 2, 3 », puis joue. Rejoue ensuite la ligne deux fois : une fois douce, une fois forte.',
  5: 'À partir d’aujourd’hui, tu lis la portée seule. Joue la ligne, puis touche l’œil pour vérifier avec la tablature. La basse sonne une octave plus bas que ce qui est écrit : c’est normal, et c’est pareil pour tous les bassistes.',
  20: 'Six croches par mesure, le pied sur 1 et 4. Dis les notes, joue la ligne lentement, puis chante-la en la rejouant.',
  21: 'Repère d’abord le dessin qui revient, puis joue. Quand il revient, tes doigts le connaissent déjà.',
  22: 'Le dièse au début de la portée vaut pour tous les Fa. Joue la ligne, puis rejoue-la en disant le degré de chaque première note : I, vi, IV ou V.',
  23: VUE,
  24: VUE,
  25: 'Lis la ligne une fois. Rejoue-la en changeant le rythme du temps 3, et garde les mêmes notes.',
  26: `${VUE} Le dièse au début de la portée vaut pour tous les Fa.`,
};
type Cle = 'a' | 'b' | 'c' | 'lecture' | 'defi' | 'vitesse';
/** La portée arrive en semaine 3 ; avant, on apprend à lire la tablature. */
const PORTEE = 3;
/** Jours où l'on joue la variante de l'exercice, quand elle existe. */
const JOURS_VARIANTE: Record<Cle, string[]> = { a: ['J4'], b: ['J3'], c: ['J3'], lecture: [], defi: [], vitesse: [] };

/** Le défi entier le jour 6 ; la veille, sa première partie, avec ses propres textes. */
function defi(semNum: number, jour: string): Exo {
  const e = DEFIS[semNum - 1];
  if (!jour.endsWith('J5')) return { ...e, nom: `Défi · ${e.nom}` };
  return { ...e, nom: `Défi · ${e.nom} (première partie)`, consigne: `Tu prépares le défi de demain. ${e.partie.consigne ?? e.consigne}`, repere: e.partie.repere ?? e.repere, critere: semNum === 20 ? 'Au moins 1 phrase juste sur 2.' : 'Tu joues cette partie sans t’arrêter, même lentement.', tex: premieresMesures(e) };
}

/** Aide propre à une variante, quand celle de l'exercice d'origine ne lui va pas. */
const FACILE_VARIANTE: Record<string, string> = {
  '1b': 'Reste sur la corde de Mi, mesure 1 : une note, un silence.',
  '1c': 'Joue seulement les mesures 1 et 2, en blanches.',
  '2b': 'Joue seulement les deux premières mesures, note par note, sans clic.',
  '3a': 'Joue une noire par temps, puis remets les croches sur les temps 1 et 3.',
  '8c': 'Joue 1 et 5 en noires, un silence au temps 3, puis 8 au temps 4.',
  '9b': 'Joue seulement 1, 2, 3 en noires, puis 1, 2, ♭3.',
  '19c': 'Joue des noires, et la figure seulement au temps 3, une mesure sur deux.',
  '12c': 'Joue en noires : 1, 3, 5, approche.',
  '18c': 'Joue quatre mesures de refrain, puis quatre de couplet.',
  '20c': 'Retrouve seulement la première note de chaque mesure.',
  '22a': 'Joue seulement la fondamentale et la septième de chaque accord.',
  '10c': 'Joue deux mesures douces, puis deux mesures fortes.',
  '15c': 'Réponds avec une seule note, La, placée où tu veux.',
  '21a': 'Reste aux deux premiers endroits : corde à vide, puis case 5.',
  '21b': 'Réponds avec une seule note, Do, et change seulement son rythme.',
  '24b': 'Joue seulement la note tenue de chaque accord, dans l’aigu.',
  '22c': 'Laisse les temps 3 et 4 en silence, puis ajoute une seule note.',
  '24a': 'Joue une noire par temps et garde le silence au temps 4.',
  '25a': 'Joue seulement la fondamentale et la septième de chaque accord.',
  '26c': 'Joue seulement la première note de chaque mesure, puis ajoute le reste.',
};

/** Consigne d'un rappel, quand celle du premier jour demande d'apprendre ce qu'on sait déjà. */
const CONSIGNE_RAPPEL: Record<string, string> = {
  // La tablature est cachée : sans les accords, il faudrait ouvrir la réponse pour commencer.
  '3b': 'Sol, Do, Ré, Sol, deux fois : deux noires, puis quatre croches.',
  '4a': 'Sol, Do, Ré, Sol, une mesure chacun, deux fois : fondamentale, quinte, octave, quinte.',
  '4b': 'La, Ré, Sol, Do, puis La, Ré, Sol, Sol : deux croches par note, dans la forme 1 – 5 – 8 – 5.',
  '6c': 'En Sol majeur, à partir de la case 3 : saute une note sur deux, puis reviens.',
  '7a': 'Lam, Fa, Do, Sol, deux fois. Tu joues sur 1, le « et » de 2, 3, le « et » de 4.',
  '7b': 'Mi, Sol, La, Mi, deux mesures chacun : la première sur les temps, la deuxième sur les « et ».',
  '7c': 'Mi, Mi, Sol, La, deux fois. Respecte chaque silence.',
  '18defi': 'Le couplet, puis le refrain. Ouvre la tablature seulement si tu t’arrêtes.',
  '20defi': 'Ne regarde pas l’écran. Écoute une mesure, rejoue-la dans la mesure vide.',
  '18a': 'Rejoue le couplet deux fois.',
  '18b': 'Rejoue le refrain deux fois.',
  '20a': 'Écoute chaque mesure, puis rejoue-la dans la mesure vide.',
  '20b': 'Écoute chaque note tenue et nomme-la.',
  '20c': 'Retrouve le motif en entier, puis écoute-le pour comparer.',
};

/**
 * Un rappel lointain par semaine, de 6 à 13 semaines après : c'est lui qui garde les acquis et les techniques
 * (triolets, notes fantômes, glissés, galop) jusqu'à la fin des six mois.
 */
const RAPPEL_LOIN: Record<number, [semaine: number, cle: 'a' | 'b' | 'c']> = {
  9: [3, 'b'], 10: [4, 'a'], 11: [5, 'a'], 12: [6, 'a'], 13: [7, 'b'], 14: [8, 'b'], 15: [9, 'a'], 16: [10, 'b'], 17: [11, 'b'],
  18: [12, 'a'], 19: [13, 'b'], 20: [14, 'c'], 21: [15, 'b'], 22: [16, 'b'], 24: [13, 'c'], 25: [15, 'a'], 26: [20, 'c'],
};

/** Batterie des exercices qui sont déjà de la musique. Les autres gardent le clic : on y vérifie un geste ou une durée. */
const BATTERIE: Record<number, Partial<Record<Cle, string>>> = {
  3: { c: 'rock' }, 4: { a: 'calme', c: 'pop' }, 5: { c: 'pop' }, 6: { c: 'calme' }, 7: { c: 'syncope' }, 8: { a: 'rock', b: 'rock', c: 'rock' }, 9: { b: 'calme', c: 'rock' },
  10: { c: 'calme' }, 11: { a: 'pop', b: 'calme', c: 'calme' }, 12: { a: 'country', b: 'pop', c: 'pop' }, 13: { c: 'shuffle' }, 14: { b: 'funk', c: 'funk' }, 15: { a: 'calme', b: 'calme', c: 'syncope' }, 16: { b: 'galop', c: 'galop' },
  17: { a: 'reggae', b: 'disco', c: 'reggae' }, 18: { a: 'pop', b: 'rock', c: 'pop' }, 19: { b: 'funk16', c: 'funk16' }, 21: { a: 'rock', b: 'pop', c: 'pop' }, 22: { a: 'pop', b: 'calme', c: 'pop' },
  23: { a: 'rock', b: 'pop', c: 'rock' }, 24: { a: 'rock', b: 'pop', c: 'disco' }, 25: { a: 'calme', b: 'pop', c: 'calme' }, 26: { b: 'rock', c: 'pop' },
};

/** Exercices de blues : le clavier joue des accords de septième. */
const EN_SEPTIEME = ['8a', '8b', '8c', '9c', '13c', '26b'];
/** Les accords du clavier se déduisent des fondamentales de la ligne : ils sont donc toujours les bons. */
const accordsDe = (e: Exo, code: string): string | undefined =>
  e.accords ?? grilleDe(e.tex)?.split(' ').map((r) => (EN_SEPTIEME.includes(code) && !e.nom.startsWith('Les rythmes') ? avecSeptieme(nomAccord(r)) : nomAccord(r))).join(' ');

/** « Trop facile ? » : une seule idée, adaptée à ce qu'on joue. */
const difficile = (n: number, cle: Cle): string => {
  if (cle === 'lecture') return n < PORTEE ? 'Dis le nom de chaque note pendant que tu joues.' : 'Garde la tablature cachée et dis le nom de chaque note pendant que tu joues.';
  if (cle === 'defi') return 'Joue-le debout, à la vitesse suivante, sans t’arrêter.';
  if (cle === 'vitesse') return 'Garde la même vitesse et joue deux fois moins fort.';
  return PLUS_LOIN[n - 1][['a', 'b', 'c'].indexOf(cle)];
};

/** Accords à quatre notes, 6/8 et haut du manche : la nouveauté est dans la variante, c'est donc elle qui revient. */
const VARIANTE_QUI_REVIENT = ['21a', '22a', '24b', '25a', '20c'];

function exo(semNum: number, jour: string, cle: Cle, minutes: number, rappel = false): CourseExercise {
  const sem = SEMAINES[semNum - 1];
  const brut: Exo = cle === 'defi' ? defi(semNum, jour) : cle === 'vitesse' ? VITESSE[semNum - PREMIERE_VITESSE] : cle === 'lecture'
    ? semNum < PORTEE
    ? { ...sem.lecture, consigne: 'Lis sans regarder tes mains. Chaque ligne est une corde : la ligne du bas est le Mi grave. Le chiffre est la case ; 0 veut dire corde à vide.', repere: 'Ligne = corde · chiffre = case', critere: 'Tu arrives au bout sans t’arrêter, même lentement.' }
    : {
        ...sem.lecture,
        consigne: LECTURES[semNum] ?? (semNum > 4 ? 'Lis la portée seule. Dis les notes à voix haute une première fois sans jouer, puis joue-les lentement. Vérifie ensuite avec la tablature.' : 'Lis la portée du haut ; la tablature, dessous, sert à vérifier. Dis les notes à voix haute une première fois sans jouer, puis joue-les lentement.'),
        repere: semNum > 4 ? 'Portée en clé de fa, tablature cachée' : 'Portée du haut, clé de fa',
        critere: 'Tu arrives au bout sans t’arrêter, même lentement.',
      }
    : sem[cle];
  const v = (rappel ? jour.endsWith('J5') || VARIANTE_QUI_REVIENT.includes(`${semNum}${cle}`) : JOURS_VARIANTE[cle].some((j) => jour.endsWith(j))) ? brut.variante ?? (cle === 'lecture' || cle === 'defi' || cle === 'vitesse' ? undefined : VARIANTES[semNum]?.[cle]) : undefined;
  const e: Exo = v ? { ...brut, ...v, nom: `${v.nom ?? brut.nom} (variante)`, critere: v.critere ?? brut.critere } : brut;
  // Bilan du mois : un palier de plus que le jour du défi, pour que le progrès ait la place de se voir.
  const bilan = cle === 'defi' && rappel && MONTH_CHECK[Number(jour.slice(1, 3))] === semNum;
  const steps = bilan ? [...paliers(e.bpm), Math.round((e.bpm[1] * 1.12) / 2) * 2] : paliers(e.bpm);
  // Une lecture se fait sur la portée : la couleur du doigt donnerait une partie de la réponse. Le défi entier fixe les doigts de sa première partie.
  const basse = cle === 'lecture' ? e.tex : doigtsDuCours(e.tex, semNum, cle, cle === 'defi' ? DEFIS[semNum - 1].tex : e.tex);
  const groupe = cle === 'defi' ? ORCHESTRE[semNum - 1].batterie : cle === 'vitesse' ? 'rock' : BATTERIE[semNum]?.[cle];
  const accords = cle === 'defi' ? ORCHESTRE[semNum - 1].accords : accordsDe(e, `${semNum}${cle}`);
  const ecart = Number(jour.slice(1, 3)) - semNum;
  const nom = rappel ? `Rappel, semaine ${semNum} · ${e.nom}` : e.nom;
  const rang = ['a', 'b', 'c'].indexOf(cle);
  const facile = cle === 'lecture' ? 'Lis seulement les notes, sans rythme. Ajoute le rythme quand tu ne cherches plus.'
    : cle === 'defi' && semNum === 7 ? 'Joue tout sur Mi à vide, en disant « chut » aux silences. Ajoute ensuite les vraies notes.'
    : cle === 'defi' && semNum === 20 ? 'Écoute deux fois, puis rejoue seulement les deux premières notes de chaque phrase.'
    : cle === 'defi' ? 'Joue seulement la première note de chaque mesure, du début à la fin. Ajoute ensuite une mesure complète à la fois.'
    : cle === 'vitesse' ? 'Joue des noires à la place des croches, à la même vitesse.'
    // Une variante qui porte un autre nom travaille autre chose : l'aide de l'exercice d'origine ne lui convient pas.
    : v && FACILE_VARIANTE[`${semNum}${cle}`] ? FACILE_VARIANTE[`${semNum}${cle}`]
    : v?.nom ? 'Joue seulement la première note de chaque mesure, puis ajoute le reste petit à petit.' : TEXTES[semNum - 1].facile[rang];
  return {
    id: `${jour.toLowerCase()}-${rappel ? `r${s2(semNum)}` : ''}${cle}`,
    nom,
    description: bilan ? `Ton bilan du mois : rejoue ce défi de la semaine ${semNum} et compare. ${e.consigne}` : rappel && cle === 'lecture' ? 'Tu as déchiffré cette ligne il y a quatre semaines. Relis-la d’une traite : elle doit te paraître plus facile, et un peu plus rapide.' : rappel ? `${v ? `Tu as joué ces mesures ${ecart === 1 ? 'la semaine dernière' : `il y a ${ecart === 4 ? 'quatre' : ecart} semaines`}. Retrouve-les lentement.` : ['20a', '20b', '20defi'].includes(`${semNum}${cle}`) ? 'Tu connais cet exercice.' : ecart > 4 ? `Tu l’as appris il y a ${ecart} semaines. Essaie d’abord de mémoire, puis vérifie.` : 'Essaie d’abord de mémoire, puis vérifie.'} ${(v ? undefined : CONSIGNE_RAPPEL[`${semNum}${cle}`]) ?? e.consigne}` : e.consigne,
    noteTab: e.repere,
    tempoDepart: steps[0],
    paliers: steps,
    repetitions: `${minutes} min · ${REGLE_TEMPO}`,
    critereReussite: e.critere,
    facile, difficile: v?.nom ? 'Joue-le une fois de mémoire, les yeux fermés.' : difficile(semNum, cle),
    ...(rappel ? { aide: { erreurs: sem.erreurs.map(([erreur, solution]) => ({ erreur, solution })), mains: sem.mains } } : {}),
    alphaTex: groupe ? avecGroupe(`S${s2(semNum)} ${e.nom}`, steps[0], basse, groupe, accords, e.mesure) : alphaTex(`S${s2(semNum)} ${e.nom}`, steps[0], basse, e.mesure, e.armure),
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
    [5, n >= 19 ? 'la pentatonique de La sur deux octaves : cases 5-8 (Mi), 5-7 (La), 5-7-10 (Ré), 7-9-12-14 (Sol)' : 'cases 5-6-7-8 sur chaque corde'],
    [5, 'la forme fondamentale – quinte – octave à trois endroits du manche'],
    [11, 'deux mesures douces et deux mesures fortes sur une seule note'],
    [14, 'une minute de shuffle sur la corde de La'],
    [15, 'une mesure avec des notes fantômes, une mesure sans'],
    [10, 'une minute à trois temps : « 1, 2, 3 »'],
    [13, 'deux mesures de triolets, puis deux de noires'],
    [15, 'cinq glissés de deux cases sur la corde de Ré'],
    [20, 'une minute à 6/8, le pied sur 1 et 4'],
    [7, 'la gamme majeure de Sol, case 3, montée et descente'],
    [10, 'la gamme mineure naturelle de La, case 5, montée et descente'],
    [16, 'dix liaisons entre les cases 5 et 7 de la corde de Ré'],
  ];
  const connues = rotation.filter(([s]) => n >= s);
  const rang = Math.max(0, ['J1', 'J2', 'J3', 'J4', 'J5', 'J6', 'F'].indexOf(jour));
  return connues[(rang + n) % connues.length][1];
};

/** Toutes les notes du manche jusqu'à la case 12, une par jour à partir de la semaine 5. */
const NOTES_DU_MANCHE: [nom: string, demiTons: number][] = [['Do', 0], ['Ré', 2], ['Sol', 7], ['La', 9], ['Mi', 4], ['Fa', 5], ['Si', 11]];
const NOTES_ALTEREES: [nom: string, demiTons: number][] = [['Fa#', 6], ['Sib', 10], ['Do#', 1], ['Mib', 3], ['Sol#', 8]];
const CORDES: [nom: string, demiTons: number][] = [['Mi', 4], ['La', 9], ['Ré', 2], ['Sol', 7]];
const noteDuManche = (n: number, jour: string) => {
  const rang = Math.max(0, ['J1', 'J2', 'J3', 'J4', 'J5', 'J6'].indexOf(jour));
  const liste = n >= 12 ? [...NOTES_DU_MANCHE, ...NOTES_ALTEREES] : NOTES_DU_MANCHE;
  const [nom, ton] = liste[((n - 5) * 6 + rang) % liste.length];
  const cordes = n < 8 ? CORDES.slice(0, 2) : CORDES;
  const lieux = cordes.map(([corde, vide]) => { const c = (ton - vide + 12) % 12; return `corde de ${corde}, ${c === 0 ? 'à vide et case 12' : `case ${c}`}`; });
  return {
    nom: 'Une note partout',
    contenu: `Trouve ${nom} sur ${n < 8 ? 'les cordes de Mi et de La' : 'chacune des 4 cordes'}, jusqu’à la case 12. Cherche d’abord, vérifie ensuite.`,
    duree: '1 min', reponse: `${lieux.join(' ; ')}.`.replace(/^c/, 'C'),
  };
};

const echauffement = (n: number, jour: string) => {
  const cordesAVide = n === 1 || (n === 2 && jour === 'J1');
  return [
    n === 1
      ? { nom: 'Accordage', contenu: 'Joue une corde, regarde l’accordeur, puis tourne sa mécanique très lentement. Si l’aiguille s’éloigne, tourne dans l’autre sens. Ordre : Mi, La, Ré, Sol.', duree: '3 min' }
      : { nom: 'Accordage', contenu: 'Accorde Mi – La – Ré – Sol avec l’accordeur de l’application.', duree: '1 min' },
    { nom: 'Mise en route', contenu: `Avant de jouer : roule les épaules, bouge les poignets, ouvre et ferme les mains. Puis cordes à vide, une note à la fois, très doucement${cordesAVide ? '' : n <= 4 ? ', puis cases 5-6-7-8 sur les cordes de La et de Ré' : `, puis ${entretien(n, jour)}`}. Épaules basses.`, duree: n === 1 ? '2 min' : n >= 5 && jour !== 'F' ? '3 min' : '4 min' },
    ...(n >= 5 && jour !== 'F' ? [noteDuManche(n, jour)] : []),
  ];
};

/** Mélange stable : la bonne réponse change de place, mais pas d'une génération à l'autre. */
const lecon = (index: number): CourseLesson => {
  const { quiz, formes, ...reste } = LECONS[index];
  return {
    ...reste,
    ...(formes ? { formes: formes.map((f) => ({ titre: f.titre, notes: forme(f.racine, f.degres) })) } : {}),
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
    criteres: string[], application: string, galluTip: string, chanson?: string
  ): CourseSession => ({
    id: `${S}-${jour}`, titre, ...min(parts),
    objectif, explication, positionMains: sem.mains,
    rappelSecurite: 'Fais une pause d’une minute à mi-séance. Arrête-toi si tu as mal, si une main s’engourdit ou picote ; si cela revient, consulte un professionnel de santé.',
    echauffement: echauffement(n, jour), exercices,
    erreursFrequentes: sem.erreurs.map(([erreur, solution]) => ({ erreur, solution })),
    criteresReussite: criteres, application,
    variantes: {
      facile: 'Joue une seule mesure en boucle, puis ajoute la suivante.',
      difficile: 'Joue de mémoire, avec le clic seulement sur les temps 2 et 4 (ouvre les réglages, à droite de « Métronome », puis « Le clic tombe sur »).',
    },
    ressource: sem.ref,
    ...(chanson ? { chanson } : {}),
    // Les mêmes conseils ne reviennent pas pendant 26 semaines.
    galluTip: n <= 2 ? galluTip : null,
  });

  const id = (j: string) => `${S}-${j}`;
  const r1 = avant(1); const r2 = avant(2); const r4 = avant(4);

  const texte = TEXTES[index];
  const bJ3 = exo(n, id('J3'), 'b', 10);

  // Semaine 23 : on apprend une chanson nouvelle. Elle prend, chaque jour, le temps des rappels et des reprises.
  const neuve = n === 23;
  const loin = RAPPEL_LOIN[n];
  const passage = tache(id('J5-morceau'), 'Ton passage de chanson', 23, neuve ? 'Ta nouvelle chanson : les mesures qui résistent, en boucle, puis la chanson entière.' : 'Version simple (4 min), chaque partie (8 min), le morceau entier (6 min), puis une chanson à toi (5 min).', 'Je joue le passage sans m’arrêter, même lentement.');

  const seances: CourseSession[] = [
    seance('J1', 'Jour 1 — Découvrir', neuve ? { echauffement: 5, explication: 8, exercices: 16, morceau: 12, bilan: 4 } : { echauffement: 5, explication: 8, exercices: 20, morceau: 8, bilan: 4 },
      sem.objectifs[0], sem.notion.explication,
      // Dès la semaine 9, la ligne « c » revient au bout de quatre semaines : ici, c'est « a » que l'on retrouve.
      neuve ? [exo(r1!, id('J1'), 'a', 4, true), exo(n, id('J1'), 'a', 6), exo(n, id('J1'), 'b', 6)] : r1 ? [exo(r1, id('J1'), n >= 9 ? 'a' : 'c', 4, true), exo(n, id('J1'), 'a', 8), exo(n, id('J1'), 'b', 8)] : [exo(n, id('J1'), 'a', 10), exo(n, id('J1'), 'b', 10)],
      ['J’ai dit la règle de la semaine à voix haute, sans regarder', neuve ? 'J’ai écrit l’ordre des parties de ma nouvelle chanson' : 'J’ai joué les deux exercices de la semaine lentement, sans m’arrêter'],
      `${lecon(index).chanson}`, 'Aujourd’hui, choisis l’une des deux vitesses les plus lentes. Tu accéléreras dans la semaine.', neuve ? 'Jour 1, le plan. Écoute ta chanson 3 fois. Écris l’ordre des parties, puis entoure celle qui revient le plus.' : undefined),
    seance('J2', 'Jour 2 — Tenir le rythme', neuve ? { echauffement: 5, exercices: 14, morceau: 22, bilan: 4 } : { echauffement: 5, exercices: 28, morceau: 8, bilan: 4 },
      `Tenir le tempo sur « ${sem.c.nom} »`,
      texte.j2,
      // À partir de la semaine 20, une ligne rapide s'ajoute : la main droite s'approche de la vitesse des vraies chansons.
      neuve ? [exo(n, id('J2'), 'c', 9), exo(n, id('J2'), 'vitesse', 5)] : n >= PREMIERE_VITESSE ? [exo(loin[0], id('J2'), loin[1], 4, true), exo(n, id('J2'), 'a', 8), exo(n, id('J2'), 'c', 10), exo(n, id('J2'), 'vitesse', 6)] : r1 ? [exo(loin ? loin[0] : r1, id('J2'), loin ? loin[1] : 'a', 6, true), exo(n, id('J2'), 'a', 9), exo(n, id('J2'), 'c', 13)] : [exo(n, id('J2'), 'a', 12), exo(n, id('J2'), 'c', 16)],
      [neuve ? 'J’ai joué les fondamentales de ma chanson du début à la fin' : sem.a.critere, texte.bilan[0]],
      'Joue le morceau de la semaine en entier, en version simple.', 'Si tu perds le tempo, arrête-toi, écoute 4 clics, puis repars.', neuve ? 'Jour 2, les fondamentales. Joue seulement la première note de chaque mesure, du début à la fin, sans t’arrêter.' : undefined),
    seance('J3', 'Jour 3 — Se déplacer', neuve ? { echauffement: 5, exercices: 14, sans_tablature: 6, morceau: 17, bilan: 3 } : { echauffement: 5, exercices: 26, sans_tablature: 6, morceau: 5, bilan: 3 },
      sem.objectifs[1], texte.j3,
      neuve ? [exo(n, id('J3'), 'b', 8), exo(n, id('J3'), 'c', 6)] : r2 ? [exo(r2, id('J3'), 'b', 6, true), exo(n, id('J3'), 'b', 10), exo(n, id('J3'), 'c', 10)] : [exo(n, id('J3'), 'b', 13), exo(n, id('J3'), 'c', 13)],
      [bJ3.critereReussite, 'J’ai répondu sans tablature avant de vérifier'],
      sem.sansTab, 'Regarde le manche pour te placer, puis la tablature, ou rien du tout.', neuve ? 'Jour 3, le rythme. Tape le vrai rythme de chaque partie dans tes mains, puis joue-le sur les fondamentales seulement.' : undefined),
    seance('J4', 'Jour 4 — Lire et écouter', neuve ? { echauffement: 5, exercices: 12, oreille: 8, morceau: 16, bilan: 4 } : { echauffement: 5, exercices: 20, oreille: 10, morceau: 6, bilan: 4 },
      sem.lecture.nom.includes('chanter') ? sem.lecture.nom : `${sem.lecture.nom}, puis chanter ce que tu joues`,
      texte.j4,
      [...(neuve ? [exo(n, id('J4'), 'lecture', 7), exo(n, id('J4'), 'a', 5)]
        // Une ancienne lecture revient : la relire plus vite, c'est voir que l'œil progresse.
        : r4 && r4 >= 5 ? [exo(n, id('J4'), 'lecture', 9), exo(r4, id('J4'), 'lecture', 4, true), exo(n, id('J4'), 'a', 7)]
        : [exo(n, id('J4'), 'lecture', 8), exo(n, id('J4'), 'a', 6), exo(n, id('J4'), 'c', 6)]), tache(id('J4-oreille'), 'Atelier oreille', neuve ? 8 : 10, `${sem.oreille} Termine par 10 questions.`, 'J’ai chanté avant de vérifier sur la basse.')],
      [portee ? 'J’ai lu la ligne du début à la fin, sans regarder la tablature' : 'J’ai lu la tablature sans regarder mes mains', 'J’ai chanté chaque son avant de répondre'],
      'Chante une note, puis trouve-la sur la basse. Recommence avec 5 notes.', 'Lire lentement mais sans s’arrêter vaut mieux que lire vite avec des trous.', neuve ? 'Jour 4, les autres notes. Ajoute-les dans la partie qui revient le plus, 4 mesures à la fois. Garde les fondamentales partout ailleurs.' : undefined),
    seance('J5', 'Jour 5 — Jouer en musique', { echauffement: 5, exercices: 10, sans_tablature: 3, morceau: 23, bilan: 4 },
      `Jouer « ${mini.titre} » en entier`, texte.j5,
      r4 ? [exo(r4, id('J5'), 'c', 4, true), exo(n, id('J5'), 'defi', 6), passage] : [exo(n, id('J5'), 'defi', 10), passage],
      [`J’ai joué « ${mini.titre} » en entier, au moins en version simple`, texte.bilan[1]],
      'Quand les 4 mesures passent, rejoue-les un autre jour : c’est là que tu sauras si elles tiennent.', 'Un passage difficile se travaille à part, puis se replace dans la musique.', neuve ? 'Jour 5, les mesures qui résistent. Isole-les, joue-les lentement en boucle, puis replace-les. Finis par la chanson entière.' : undefined),
    seance('J6', 'Jour 6 — Réussir le défi', { echauffement: 5, questions: 5, exercices: 18, morceau: 12, bilan: 5 },
      `Le défi : ${DEFIS[index].nom}`, `${MONTH_CHECK[n] ? `C’est la fin du mois : tu rejoues d’abord le défi de la semaine ${MONTH_CHECK[n]}, pour mesurer le chemin parcouru. ` : ''}Défi du jour : « ${DEFIS[index].nom} ». ${JOUR_6[index]}`,
      r1 ? [exo(MONTH_CHECK[n] ?? r1, id('J6'), 'defi', 5, true), exo(n, id('J6'), 'defi', 13)] : [exo(n, id('J6'), 'c', 5), exo(n, id('J6'), 'defi', 13)],
      ['Jouer le défi en entier, sans m’arrêter', ...sem.objectifs],
      'Si le défi résiste, l’application te proposera un seul jour à reprendre avant de le retenter.', 'Refaire une semaine n’est pas un échec : le calendrier s’adapte à toi, pas l’inverse.', neuve ? 'Jour 6, la chanson entière. Joue-la une fois sans t’arrêter, avec les notes que tu as : une version simplifiée compte.' : undefined),
  ];

  const libre = seance('F', 'Jour libre', { echauffement: 5, jeu_libre: 25 },
    'Jouer ce que tu veux, ou te reposer', 'Rien n’est imposé aujourd’hui. Si tes mains sont fatiguées, repose-toi et écoute de la musique. Sinon, choisis ce qui te fait envie.' + (n === 17 ? ' Envie d’essayer le slap ? C’est facultatif : ouvre « S’entraîner », puis « Slap ».' : '') + (n === 22 ? ' Une idée pour ce mois : trouve 2 mesures d’une chanson à l’oreille, puis joue-les un ton plus haut.' : ''),
    [],
    ['J’ai joué quelque chose qui me plaît, ou je me suis reposé'], 'Improvise ou rejoue ton morceau préféré.', 'Le repos fait partie du programme.');

  if (sem.bilanMois) seances[5].defi = sem.bilanMois;

  return {
    semaine: n, mois: sem.mois, titre: sem.titre, theme: sem.theme,
    morceau: { nom: song, note: `${m.consigne} Tempo : ${m.bpm}. Suggestion facultative.` },
    lecon: lecon(index),
    morceauIntegre: mini,
    seances: seances.map(guider), seanceFacultative: libre,
    theoryBridge: {
      conceptTitle: sem.notion.titre, formula: sem.notion.formule,
      whyItMatters: sem.notion.pourquoi,
      independenceDrill: sem.sansTab, solution: texte.solution, earFocus: sem.oreille,
      ...(sem.oreilleReponse ? { earAnswer: sem.oreilleReponse } : {}),
    },
  };
}

/** En français, « : ; ! ? » et les guillemets ne doivent jamais se retrouver seuls en début ou en fin de ligne. */
const insecable = (t: string) => t.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
function typographie<T>(valeur: T, cle = ''): T {
  // Partitions, identifiants et liens restent tels quels ; les critères servent de clé aux cases déjà cochées.
  if (['alphaTex', 'id', 'url', 'criteresReussite'].includes(cle)) return valeur;
  if (typeof valeur === 'string') return insecable(valeur) as T;
  if (Array.isArray(valeur)) return valeur.map((x) => typographie(x)) as T;
  if (valeur && typeof valeur === 'object') return Object.fromEntries(Object.entries(valeur).map(([k, x]) => [k, typographie(x, k)])) as T;
  return valeur;
}

export function buildDataset(): CourseDataset {
  const weeks = SEMAINES.map(semaine);
  return typographie({
    format: 'basscours.parcours-basse', version: 2,
    parcoursLibres: PARCOURS_LIBRES,
    airs: AIRS,
    weeks,
  } as CourseDataset);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = fileURLToPath(new URL('../public/data/parcours-basse-v1.json', import.meta.url));
  writeFileSync(out, `${JSON.stringify(buildDataset(), null, 1)}\n`);
  console.log(`Parcours écrit : ${out}`);
}
