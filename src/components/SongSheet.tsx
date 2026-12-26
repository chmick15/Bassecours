import { ArrowLeft, Check, Download, Play, Star, Trash2, Zap } from 'lucide-react';
import type { CourseDataset } from '../features/pedagogy/courseModel';
import { advisedWeeks, barsText, passageRange, runLength, weeksText } from '../features/pedagogy/songPlaces';
import type { Express } from '../features/pedagogy/express';
import type { SongFit } from '../features/pedagogy/songFit';
import { downloadSong, type LibraryFolder, type LibrarySong, type SongMastery } from '../lib/libraryStore';
import { FitMeter } from './FitMeter';

const MASTERY: [SongMastery, string][] = [['nouveau', 'À découvrir'], ['en_cours', 'En travail'], ['maitrise', 'Je la joue']];
export type PlayRange = { startBar: number; endBar: number; label?: string; percent?: number };

interface SongSheetProps {
  song: LibrarySong;
  /** undefined : le calcul est en cours ; null : pas de basse lisible. */
  fit: SongFit | null | undefined;
  dataset: CourseDataset | null;
  folders: LibraryFolder[];
  onPlay: (song: LibrarySong, range?: PlayRange) => void;
  onUpdate: (patch: Partial<Pick<LibrarySong, 'folderId' | 'mastery' | 'favorite'>>) => void;
  onTrash: () => void;
  onBack: () => void;
  /** L'express qui ouvre cette chanson, s'il existe. */
  express: Express | null;
  expressDone: boolean;
  onExpress: () => void;
}

/** Une chanson : ce que tu peux jouer, ce qui te manque, puis ses réglages. */
export function SongSheet({ song, fit, dataset, folders, onPlay, onUpdate, onTrash, onBack, express, expressDone, onExpress }: SongSheetProps) {
  const advised = dataset ? advisedWeeks(dataset, song) : [];
  const [first, ...others] = fit?.passages ?? [];
  const learn = Boolean(!first && fit?.missing?.main && express);
  const whole = <button type="button" className={`btn ${first || learn ? 'btn-secondary' : 'btn-primary'}`} onClick={() => onPlay(song)}><Play className="h-5 w-5" /> {first ? 'Toute la chanson' : 'Ouvrir la chanson'}</button>;
  return (
    <div className="mx-auto max-w-read pb-10 pt-3">
      <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> Morceaux</button>
      <h1 className="mt-1 text-title font-bold leading-tight text-white">{song.title}</h1>
      <p className="mt-1 text-base text-muted">{song.artist} · {Math.round(song.tempoBpm)} BPM</p>
      {advised.length > 0 && <p className="mt-1 text-base text-accent-ink">Au programme {weeksText(advised)} : tu l’accompagnes avec quelques notes</p>}

      <section className="card mt-5">
        {fit === undefined && <p className="shimmer text-base">Gallu regarde la basse…</p>}
        {fit === null && <p className="text-base leading-relaxed text-ink">Tu peux jouer cette chanson. Pour savoir où tu en es, il faut son fichier Songsterr, avec la basse.</p>}
        {fit && first && (
          <>
            <h2 className="text-section font-bold text-white">Ton passage</h2>
            <p className="mt-1 text-base leading-relaxed text-ink">{barsText(first)}{first.section ? ` (${first.section})` : ''}. Les vraies notes, en boucle, à {Math.round(first.percent * 100)} % de la vitesse pour commencer.</p>
          </>
        )}
        {fit && !first && fit.missing && (
          <>
            <h2 className="text-section font-bold text-white">À une petite chose près</h2>
            <p className="mt-1 text-base leading-relaxed text-ink">Il te manque : <strong className="text-white">{fit.missing.nom}</strong>. {learn ? `Dix minutes suffisent pour ouvrir ${express!.passage.endBar - express!.passage.startBar + 1} mesures de suite.` : `Tu l’apprends en semaine ${fit.missing.semaine}, et ${fit.missing.mesures} mesures de suite s’ouvrent.`}</p>
          </>
        )}
        {fit && !first && !fit.missing && (
          <>
            <h2 className="text-section font-bold text-white">{fit.expressAt ? `La vraie basse, dès la semaine ${fit.expressAt}` : fit.opensAt ? `La vraie basse, à partir de la semaine ${fit.opensAt}` : 'La vraie basse est pour bien plus tard'}</h2>
            <p className="mt-1 text-base leading-relaxed text-ink">{expressDone && fit.opensAt ? 'Ton express est réussi. Ces mesures s’ouvriront dès que le cours t’aura montré les bases qui manquent.' : fit.expressAt ? 'Un express de 10 minutes te l’ouvrira. Il demande quelques bases du cours d’abord, mais rien n’est bloqué.' : fit.opensAt ? 'D’ici là, écoute-la en suivant la basse des yeux. Rien n’est bloqué : tu peux aussi l’essayer.' : 'Elle demande plus que le programme. Écoute-la, ou essaie-la lentement.'}</p>
          </>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {first && <button type="button" className="btn btn-primary" onClick={() => onPlay(song, passageRange(first))}><Play className="h-5 w-5" /> Jouer mon passage</button>}
          {learn && <button type="button" className="btn btn-primary" onClick={onExpress}><Zap className="h-5 w-5" /> Apprendre en 10 min</button>}
          {fit !== undefined && whole}
          {express && !learn && <button type="button" className="btn btn-quiet" onClick={onExpress}><Zap className="h-5 w-5" /> {first || expressDone ? 'Refaire l’express' : 'Voir l’express'}</button>}
        </div>
        {fit?.tuning && <p className="mt-4 text-base leading-relaxed text-warning">La basse de cette chanson est accordée {fit.tuning}. {/bas$/.test(fit.tuning) ? 'Baisse tes quatre cordes d’autant pour jouer avec le groupe, sinon ta basse sonnera faux.' : 'Certaines notes ne seront pas à la même place sur la tienne.'}</p>}
        {others.length > 0 && (
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="text-base font-semibold text-white">D’autres passages à ta portée</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {others.map((p) => <button key={p.startBar} type="button" className="btn btn-secondary" onClick={() => onPlay(song, passageRange(p))}>{barsText(p)}</button>)}
            </div>
          </div>
        )}
        {fit && first && runLength(fit) > 4 && (
          <button type="button" className="btn btn-quiet -ml-2 mt-2 h-auto whitespace-normal py-2 text-left" onClick={() => onPlay(song, { ...fit.run!, percent: first.percent })}>Enchaîner les {runLength(fit)} mesures ({fit.run!.startBar} à {fit.run!.endBar})</button>
        )}
      </section>

      {fit && (
        <section className="mt-8" aria-label="Ce que tu connais de cette chanson">
          <FitMeter percent={fit.percent} />
          {fit.next && <p className="mt-2 text-base leading-relaxed text-ink">Ensuite : {fit.next.nom}, semaine {fit.next.semaine}. Tu passeras à {fit.next.percent} %.</p>}
          <details className="mt-2 text-base">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Ce que je connais, ce qui me manque</summary>
            <ul className="mt-1 space-y-1">
              {fit.knows.map((k) => <li key={k} className="flex items-center gap-2 text-ink"><Check className="h-5 w-5 shrink-0 text-success" /> {k}</li>)}
              {fit.missing && !fit.lacks.some((l) => l.nom === fit.missing!.nom) && <li className="flex justify-between gap-3 text-ink"><span className="pl-7">{fit.missing.nom}</span><span className="shrink-0 text-muted">{fit.missing.semaine ? `semaine ${fit.missing.semaine}` : 'hors programme'}</span></li>}
              {fit.lacks.map((l) => <li key={l.nom} className="flex justify-between gap-3 text-ink"><span className="pl-7">{l.nom}</span><span className="shrink-0 text-muted">{l.semaine ? `semaine ${l.semaine}` : 'hors programme'}</span></li>)}
            </ul>
            <p className="mt-3 text-sm leading-relaxed text-muted">Le pourcentage compte le temps joué par la basse dont tu as vu toutes les notions au cours. Il ne tient pas compte de la vitesse, et l’application ne t’entend pas : « vu » ne veut pas dire « réussi ».</p>
          </details>
        </section>
      )}

      <section className="mt-8 space-y-4 border-t border-line pt-6" aria-label="Réglages de la chanson">
        <div>
          <p className="text-sm text-muted">Où en es-tu ?</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={`Où en es-tu avec ${song.title} ?`}>
            {MASTERY.map(([id, label]) => <button key={id} type="button" className="btn btn-secondary" aria-pressed={song.mastery === id} onClick={() => onUpdate({ mastery: id })}>{label}</button>)}
          </div>
        </div>
        {folders.length > 1 && (
          <label className="block text-sm text-muted">
            Dossier
            <select className="field mt-2 block w-full text-white sm:w-72" value={song.folderId} onChange={(e) => onUpdate({ folderId: e.target.value })}>
              {!folders.some((f) => f.id === song.folderId) && <option value={song.folderId}>Aucun</option>}
              {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>
        )}
        <div className="flex flex-wrap gap-x-1 gap-y-2">
          <button type="button" className="btn btn-quiet -ml-2" aria-pressed={song.favorite} onClick={() => onUpdate({ favorite: !song.favorite })}><Star className={`h-5 w-5 ${song.favorite ? 'fill-current' : ''}`} /> Favori</button>
          <button type="button" className="btn btn-quiet" onClick={() => downloadSong(song)}><Download className="h-5 w-5" /> Télécharger</button>
          <button type="button" className="btn btn-quiet" onClick={onTrash}><Trash2 className="h-5 w-5" /> Mettre à la corbeille</button>
        </div>
      </section>
    </div>
  );
}
