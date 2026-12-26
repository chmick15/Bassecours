import type { LibrarySong } from '../../lib/libraryStore';
import { sameSong } from '../../lib/songMatch';
import type { CourseDataset, CourseTune, CourseWeek } from './courseModel';
import { getSessionProgress, type CourseProgressState } from './courseProgressStore';
import { FREE_SESSION } from './practicePaths';
import { SLAP_SONGS } from './slapSongs';
import { byFit, type FitPassage, type SongFit } from './songFit';

/** La chanson que les six séances de la semaine conseillent. */
export const adviceOf = (week: CourseWeek) => week.seances[0]?.guidee?.chanson;

/** Les semaines du programme qui conseillent cette chanson. */
export const advisedWeeks = (dataset: CourseDataset, song: { title: string; artist: string }): number[] =>
  dataset.weeks.filter((w) => { const a = adviceOf(w); return a && sameSong(song, { title: a.titre, artist: a.artiste }); }).map((w) => w.semaine);

/** « Mesures 5 à 8 » */
export const barsText = (p: { startBar: number; endBar: number }): string => `Mesures ${p.startBar} à ${p.endBar}`;
export const runLength = (fit: SongFit): number => (fit.run ? fit.run.endBar - fit.run.startBar + 1 : 0);
/** Le passage, prêt pour le lecteur : en boucle et ralenti. */
export const passageRange = (p: FitPassage) => ({ startBar: p.startBar, endBar: p.endBar, label: barsText(p).toLowerCase(), percent: p.percent });

/** Où en est cette chanson, en une phrase. */
export function fitText(fit: SongFit | null | undefined): string {
  if (!fit) return 'Pas de bilan : il faut le fichier Songsterr de cette chanson, avec la basse.';
  if (fit.group === 'prete' && fit.percent === 100) return 'Tu as vu toutes ses notions.';
  if (fit.group === 'prete') return `${runLength(fit)} mesures de suite sont à ta portée.`;
  if (fit.missing) return `Il te manque : ${fit.missing.nom}.${fit.missing.main ? ' 10 minutes suffisent.' : ''}`;
  if (fit.expressAt) return `Premier passage : dès la semaine ${fit.expressAt}, avec un express de 10 minutes.`;
  if (fit.opensAt) return `Premier passage : semaine ${fit.opensAt}.`;
  return 'Pour plus tard : elle demande plus que le programme.';
}

/** « en semaine 5 », « en semaines 1, 12 et 26 » */
export const weeksText = (weeks: number[]): string => (weeks.length === 1 ? `en semaine ${weeks[0]}` : `en semaines ${weeks.slice(0, -1).join(', ')} et ${weeks.at(-1)}`);

/** Où cette chanson sert dans le cours : une phrase par endroit. */
export function placesText(dataset: CourseDataset, song: LibrarySong, fit: SongFit | null | undefined): string[] {
  const advised = advisedWeeks(dataset, song);
  return [
    advised.length > 0 && `Au programme ${weeksText(advised)} : tu l’accompagnes avec quelques notes.`,
    advised.length > 0 && fit && fit.group !== 'prete' ? `Pour la vraie basse, ${fitText(fit).replace('Premier passage : semaine', 'premier passage en semaine').replace('Premier passage : ', 'premier passage ').replace(/^./, (x) => x.toLowerCase())}` : fitText(fit),
    fit && SLAP_SONGS.some((s) => s.mot.test(song.title)) && 'Dans le parcours Slap, son riff devient un entraînement.',
  ].filter((x): x is string => Boolean(x)).map((x) => x.replace(/ :/g, '\u00a0:'));
}

// ───────────── Le choix à la fin de chaque leçon ─────────────

export type LessonPick = { key: string; title: string; style: string; detail: string } & (
  | { kind: 'song'; song: LibrarySong; passage: FitPassage }
  | { kind: 'tune'; tune: CourseTune; version: number }
  | { kind: 'old'; week: CourseWeek; version: number }
);

/** « rock doux » et « rock indépendant » se ressemblent : le premier mot suffit. */
const family = (style: string) => style.toLowerCase().split(/[\s,:-]/)[0];

/**
 * Deux autres morceaux que celui de la leçon, jouables avec ce qui est déjà vu : une chanson à toi dès qu'un passage est prêt,
 * et un air connu ou un ancien morceau. On rejoue la suite des leçons depuis la première pour proposer chaque fois ce qui est
 * sorti il y a le plus longtemps : rien ne revient deux jours de suite tant qu'il y a assez de choix.
 */
export function lessonPicks(dataset: CourseDataset, progress: CourseProgressState, sessionId: string, songs: LibrarySong[], fits: Map<string, SongFit | null>, nowMs: number = Date.now()): LessonPick[] {
  const n = Number(sessionId.slice(1, 3));
  const turn = (n - 1) * 6 + (Number(/-J(\d)$/.exec(sessionId)?.[1]) || 1) - 1;
  const { exercisesCompleted: done, exerciseReviews: reviews } = getSessionProgress(progress, FREE_SESSION).declared;
  // La simple d'abord ; une fois réussie, la version complète.
  const best = (id: string, versions: { id: string }[]) => (done[`${id}-simple`] ? Math.max(0, versions.findIndex((v) => v.id === 'entier')) : 0);
  const detail = (i: number) => (i > 0 ? 'en entier, toutes les notes' : 'en entier, version simple');
  /** Un passage appris en express, à rejouer un autre jour : réussir une fois ne suffit pas pour le retenir. */
  const toKeep = (song: LibrarySong) => Object.entries(reviews).some(([key, r]) => key.startsWith('x-') && key.endsWith(`-${song.id}`) && r.outcome === 'reussi'
    && Date.parse(r.nextReviewAt) <= nowMs && (song.lastPlayedAt ?? 0) < Date.parse(r.nextReviewAt));

  type Choice = { key: string; style: string; own?: boolean; make: (times: number) => LessonPick };
  const ready = songs.filter((s) => !s.deletedAt && fits.get(s.id)?.group === 'prete').sort((a, b) => byFit(fits.get(a.id)!, fits.get(b.id)!));
  // Une chanson accordée autrement oblige à toucher aux mécaniques : seulement s'il n'y en a pas d'autre.
  const sameTuning = ready.filter((s) => !fits.get(s.id)!.tuning);
  const mine = (sameTuning.length ? sameTuning : ready).map((song): Choice => ({
    key: `s:${song.id}`, style: '', own: true,
    make: (times) => {
      const { passages, tuning } = fits.get(song.id)!;
      const passage = passages[toKeep(song) ? 0 : times % passages.length];
      return { kind: 'song', key: `s:${song.id}`, title: song.title, style: song.artist, song, passage, detail: `${barsText(passage).toLowerCase()}, en boucle${toKeep(song) ? ' · à rejouer pour le retenir' : ''}${tuning ? ` · accordée ${tuning}` : ''}` };
    },
  }));
  const tunes = (dataset.airs ?? []).filter((t) => t.depuis <= sessionId).map((tune): Choice => {
    const version = best(tune.id, tune.versions);
    return { key: tune.id, style: family(tune.style), make: () => ({ kind: 'tune', key: tune.id, title: tune.nom, style: tune.style, detail: detail(version), tune, version }) };
  });
  const old = dataset.weeks.filter((w) => w.semaine < n && w.semaine >= n - 8 && w.morceauIntegre).reverse().map((week): Choice => {
    const key = `m${String(week.semaine).padStart(2, '0')}`;
    const { titre, style, versions } = week.morceauIntegre!;
    const version = best(key, versions);
    return { key, style: family(style), make: () => ({ kind: 'old', key, title: titre, style, detail: detail(version), week, version }) };
  });

  const others = [...tunes, ...old];
  const lesson = family(dataset.weeks.find((w) => w.semaine === n)?.morceauIntegre?.style ?? '');
  const last = new Map<string, number>();
  const times = new Map<string, number>();
  let today: Choice[] = [];
  for (let t = 0; t <= turn; t++) {
    const fresh = (c: Choice) => last.get(c.key) !== t - 1;
    /** Sorti il y a le plus longtemps d'abord, puis dans l'ordre de la liste. */
    const oldest = (list: Choice[]) => [...list].sort((a, b) => (last.get(a.key) ?? -1) - (last.get(b.key) ?? -1))[0];
    const first = oldest(mine.filter(fresh));
    // À partir du mois 2, tes chansons prennent parfois les deux places, si elles sont assez nombreuses.
    const pool = n > 6 && mine.length >= 4 && t % 2 === 1 ? mine : others;
    const second = (taken: Choice[]) => {
      const free = pool.filter((c) => !taken.includes(c));
      const differs = (c: Choice) => c.own || (c.style !== lesson && taken.every((x) => x.style !== c.style));
      return oldest(free.filter((c) => fresh(c) && differs(c))) ?? oldest(free.filter(fresh)) ?? oldest(free);
    };
    today = first ? [first] : [];
    while (today.length < 2) { const c = second(today); if (!c) break; today.push(c); }
    for (const c of today) { last.set(c.key, t); times.set(c.key, (times.get(c.key) ?? 0) + 1); }
  }
  const picks = today.map((c) => c.make((times.get(c.key) ?? 1) - 1));
  const keep = mine.find((c) => { const p = c.make(0); return p.kind === 'song' && toKeep(p.song); });
  return keep ? [keep.make(0), ...picks.filter((p) => p.key !== keep.key)].slice(0, 2) : picks;
}
