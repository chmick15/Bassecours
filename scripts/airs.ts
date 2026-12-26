/**
 * Des airs connus, anciens et sans droits, pour jouer quelque chose que l'on reconnaît dès la première semaine.
 * La mélodie est celle de l'air ; la basse et l'accompagnement sont écrits pour ce cours, avec les notions déjà vues.
 */
import type { CourseTune } from '../src/features/pedagogy/courseModel.ts';
import { DRUM, PIANO } from './morceauIntegre.ts';

interface Bar { /** Accords de la mesure, à parts égales. */ a: string; /** Mélodie. */ m: string; /** Basse : version simple, version complète. */ s: string; l: string; m2?: string }
interface Tune {
  id: string; nom: string; origine: string; style: string; depuis: string; bref: string; basse: string; erreur: string; remede: string;
  bpm: number[]; batterie: keyof typeof DRUM; accords: [instrument: number, rythme: 'ronde' | 'noires' | 'contretemps'];
  chant: number; chant2?: number; parties: { nom: string; mesures: Bar[] }[]; simple: string; complete: string;
}

const R = 'r.1';
/** Cordes à vide : Ré, La, Mi, Sol. */
const N: Record<string, string> = { D: '0.2', A: '0.3', E: '0.4', G: '0.1' };
/** « D/2 A/2 » → « 0.2.2 0.3.2 ». */
const basse = (t: string) => t.split(' ').map((x) => { const [n, d] = x.split('/'); return n === 'r' ? `r.${d}` : `${N[n]}.${d}`; }).join(' ');
/** Hauteurs écrites, durées ensuite ; « . » après la durée : note pointée. */
const chant = (t: string) => t.split(' ').map((x) => { const [n, d] = x.split('/'); const dot = d.endsWith('.'); return `${n}.${dot ? d.slice(0, -1) : d}${dot ? '{d}' : ''}`; }).join(' ');
const bar = (a: string, m: string, s: string, l: string, m2?: string): Bar => ({ a, m: chant(m), s: basse(s), l: basse(l), ...(m2 ? { m2: chant(m2) } : {}) });
const attente = (a: string, m = R, m2?: string): Bar => ({ a, m: m === R ? R : chant(m), s: R, l: R, ...(m2 ? { m2 } : {}) });

// ───────────── Ode à la joie ─────────────
const theme = (fin: Bar) => [
  bar('D', 'F#4/4 F#4/4 G4/4 A4/4', 'D/1', 'D/4 D/4 D/4 D/4'),
  bar('A7', 'A4/4 G4/4 F#4/4 E4/4', 'A/1', 'A/4 A/4 A/4 A/4'),
  bar('D', 'D4/4 D4/4 E4/4 F#4/4', 'D/1', 'D/4 D/4 D/4 D/4'),
  fin,
];
const demi = bar('D A7', 'F#4/4. E4/8 E4/2', 'D/2 A/2', 'D/4 D/4 A/4 A/4');
const pose = bar('A7 D', 'E4/4. D4/8 D4/2', 'A/2 D/2', 'A/4 A/4 D/4 D/4');
const pont = [
  bar('A7 D', 'E4/4 E4/4 F#4/4 D4/4', 'A/2 D/2', 'A/4 A/4 D/4 D/4'),
  bar('A7 D', 'E4/4 F#4/8 G4/8 F#4/4 D4/4', 'A/2 D/2', 'A/4 A/4 D/4 D/4'),
  bar('A7 D', 'E4/4 F#4/8 G4/8 F#4/4 E4/4', 'A/2 D/2', 'A/4 A/4 D/4 D/4'),
  bar('E7 A', 'D4/4 E4/4 A3/2', 'E/2 A/2', 'E/4 E/4 A/4 A/4'),
];
const ode = [...theme(demi), ...theme(pose), ...pont, ...theme(pose)];

// ───────────── When the Saints ─────────────
const LEVEE = 'r/4 D4/4 F#4/4 G4/4';
const deux: Record<string, [string, string]> = { D: ['D/1', 'D/2 A/2'], G: ['G/1', 'G/2 D/2'], A7: ['A/1', 'A/2 E/2'] };
const saints = ([
  ['D', 'A4/1'], ['D', LEVEE], ['D', 'A4/1'], ['D', LEVEE], ['D', 'A4/2 F#4/2'], ['D', 'D4/2 F#4/2'], ['A7', 'E4/1'], ['A7', 'r/4 F#4/4 F#4/4 E4/4'],
  ['D', 'D4/2. D4/4'], ['D', 'F#4/4 A4/4 A4/4 A4/4'], ['G', 'G4/1'], ['G', 'r/2 F#4/4 G4/4'], ['D', 'A4/2 F#4/2'],
] as [string, string][]).map(([a, m]) => bar(a, m, ...deux[a]));
const saintsFin = [bar('D A7', 'D4/2 E4/2', 'D/2 A/2', 'D/2 A/2'), bar('D', 'D4/1', 'D/1', 'D/2 A/2')];

// ───────────── Frère Jacques ─────────────
const DING = 'D/4 A/4 D/2';
const jacques = ['D4/4 E4/4 F#4/4 D4/4', 'D4/4 E4/4 F#4/4 D4/4', 'F#4/4 G4/4 A4/2', 'F#4/4 G4/4 A4/2', 'A4/8 B4/8 A4/8 G4/8 F#4/4 D4/4', 'A4/8 B4/8 A4/8 G4/8 F#4/4 D4/4', 'D4/4 A3/4 D4/2', 'D4/4 A3/4 D4/2'];
/** La deuxième voix entre deux mesures après la première : c'est un canon. */
const canon = Array.from({ length: 10 }, (_, i) => ({ ...bar('D', jacques[i] ?? 'D4/4 A3/4 D4/2', 'D/1', DING), m: jacques[i] ? chant(jacques[i]) : R, m2: i >= 2 ? chant(jacques[i - 2]) : R }));

const TUNES: Tune[] = [
  {
    id: 'air-ode', nom: 'Ode à la joie', origine: 'Beethoven, 1824', style: 'rock', depuis: 'S01-J1',
    bref: 'La mélodie que tout le monde connaît, jouée par une guitare. Toi, tu tiens la basse sur trois cordes à vide : Ré, La et Mi.',
    basse: 'Écrite pour ce cours. La mélodie est la vraie.',
    erreur: 'Suivre la mélodie au lieu de garder tes temps', remede: 'Écoute la batterie : ta note tombe avec la grosse caisse.',
    bpm: [66, 72, 78, 84], batterie: 'rock', accords: [18, 'ronde'], chant: 29,
    parties: [{ nom: 'Intro', mesures: [attente('D'), attente('A7')] }, { nom: 'Première fois', mesures: ode }, { nom: 'Deuxième fois', mesures: ode }],
    simple: 'Des notes longues. En cas d’erreur, continue : attends le prochain « 1 » et repars.', complete: 'Une note par temps. La corde change parfois au milieu de la mesure.',
  },
  {
    id: 'air-saints', nom: 'When the Saints', origine: 'air traditionnel américain', style: 'jazz', depuis: 'S01-J2',
    bref: 'Un air de fanfare de La Nouvelle-Orléans, joué par une trompette. Ta basse marche tranquillement, sur les cordes à vide.',
    basse: 'Écrite pour ce cours. La mélodie est celle de l’air.',
    erreur: 'Entrer trop tôt : la trompette commence seule', remede: 'Compte les deux premières mesures. Tu entres quand elle arrive sur sa longue note.',
    bpm: [76, 88, 100, 112], batterie: 'shuffle', accords: [0, 'noires'], chant: 56,
    parties: [{ nom: 'Intro', mesures: [attente('D'), attente('D', LEVEE)] }, { nom: 'Première fois', mesures: [...saints, ...saintsFin, bar('A7', LEVEE, ...deux.A7)] }, { nom: 'Deuxième fois', mesures: [...saints, ...saintsFin] }],
    simple: 'Une note longue par mesure. Trois cordes : Ré, Sol et La.', complete: 'Deux notes par mesure : la basse « marche » en changeant de corde.',
  },
  {
    id: 'air-jacques', nom: 'Frère Jacques', origine: 'canon français du XVIIIe siècle', style: 'reggae', depuis: 'S01-J1',
    bref: 'Tu joues « ding, daing, dong » du début à la fin : Ré, La, Ré. Ce sont les vraies notes de l’air. Pendant ce temps, les autres chantent, puis se répondent en canon.',
    basse: 'Les notes de « ding, daing, dong », répétées.',
    erreur: 'Perdre ton motif quand la deuxième voix entre', remede: 'Chante « ding, daing, dong » dans ta tête : il ne change jamais.',
    bpm: [66, 74, 82, 90], batterie: 'reggae', accords: [16, 'contretemps'], chant: 73, chant2: 71,
    parties: [{ nom: 'Tu commences', mesures: Array.from({ length: 2 }, () => ({ a: 'D', m: R, s: basse('D/1'), l: basse(DING), m2: R })) }, { nom: 'L’air', mesures: jacques.map((m) => ({ ...bar('D', m, 'D/1', DING), m2: R })) }, { nom: 'En canon', mesures: canon }],
    simple: 'Un seul Ré, long, à chaque mesure.', complete: '« Ding, daing, dong » : deux notes courtes, une longue.',
  },
];

const LETTRE: Record<string, string> = { A7: 'A7', E7: 'E7' };
function partition(t: Tune, voix: 's' | 'l'): string {
  const bars = t.parties.flatMap((p) => p.mesures.map((m, i) => ({ ...m, part: i === 0 ? p.nom : '' })));
  const accord = (b: Bar) => {
    const list = b.a.split(' ');
    const [, rythme] = t.accords;
    if (rythme === 'ronde' || list.length > 1) return list.map((c) => `(${PIANO[c]}).${list.length}`).join(' ');
    return Array(4).fill(rythme === 'noires' ? `(${PIANO[b.a]}).4` : `r.8 (${PIANO[b.a]}).8`).join(' ');
  };
  const nom = (b: Bar) => b.a.split(' ').map((c) => LETTRE[c] ?? c).join(' ');
  const ligne = bars.map((b) => {
    const [first, ...rest] = b[voix].split(' ');
    return `${b.part ? `\\section "${b.part}" ` : ''}${[`${first}{txt "${nom(b)}"}`, ...rest].join(' ')}`;
  });
  const melodie = (nomPiste: string, instrument: number, lire: (b: Bar) => string, fin: string) =>
    [`\\track "${nomPiste}"`, '\\staff {score}', '\\tuning piano', `\\instrument ${instrument}`, [...bars.map(lire), fin].join(' | ')];
  return [
    `\\title "${t.nom}"`, `\\tempo ${t.bpm[0]}`, '.',
    '\\track "Basse"', '\\staff {tabs score}', '\\tuning G2 D2 A1 E1', '\\instrument 33', [...ligne, '\\section "Fin" 0.2.1{txt "D"}'].join(' | '),
    '\\track "Accords"', '\\staff {score}', '\\tuning piano', `\\instrument ${t.accords[0]}`, [...bars.map(accord), `(${PIANO.D}).1`].join(' | '),
    ...melodie('Mélodie', t.chant, (b) => b.m, 'D4.1'),
    ...(t.chant2 ? melodie('Deuxième voix', t.chant2, (b) => b.m2 ?? R, 'F#4.1') : []),
    '\\track "Batterie"', '\\staff {score}', '\\instrument percussion', '\\articulation defaults', [...bars.map((b) => (b.part ? DRUM[t.batterie].replace(/HiHatClosed/, 'CrashHighHit') : DRUM[t.batterie])), '(KickHit CrashHighHit).1'].join(' | '),
  ].join('\n');
}

export const AIRS: CourseTune[] = TUNES.map((t) => ({
  id: t.id, nom: t.nom, origine: t.origine, style: t.style, depuis: t.depuis, bref: t.bref, basse: t.basse, erreur: t.erreur, remede: t.remede,
  versions: [
    { id: 'simple', title: 'L’air entier, version simple', description: t.simple, alphaTex: partition(t, 's'), paliers: t.bpm },
    { id: 'entier', title: 'L’air entier, version complète', description: t.complete, alphaTex: partition(t, 'l'), paliers: t.bpm },
  ],
}));
