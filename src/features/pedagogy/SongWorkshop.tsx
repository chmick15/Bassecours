import { Check, ChevronRight, ExternalLink, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { LibrarySong } from '../../lib/libraryStore';
import { buildVersions, findPassagesForWeek, songPlan, weekLook, wholeSong, type PassageVersion, type SongPassage } from '../../lib/songCoach';
import type { CourseMiniSong, CourseWeek } from './courseModel';

const CHOICE_KEY = 'basscours_chanson_semaine_v1';
const MONTH_KEY = 'basscours_chanson_mois_v1';
const FIT = {
  accessible: { label: 'accessible', plan: 'Tu peux viser la version complète cette semaine.', cls: 'text-success' },
  ralentir: { label: 'à ralentir', plan: 'Vise la version complète, mais lentement.', cls: 'text-ink' },
  exigeant: { label: 'rapide', plan: 'La version simple et le rythme seul suffisent cette semaine.', cls: 'text-warning' },
} as const;

function readChoices(storageKey = CHOICE_KEY): Record<string, string> {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}');
    return value && typeof value === 'object' ? (value as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export interface SongWorkshopProps {
  week: CourseWeek;
  songs: LibrarySong[];
  onLaunch: (passage: SongPassage, versions: PassageVersion[], index: number) => void;
  onPlaySong: (song: LibrarySong, range?: { startBar: number; endBar: number; label?: string }) => void;
  onImport: () => void;
}

interface Row { title: string; text: string; run: () => void; done?: string }

export function Steps({ rows }: { rows: Row[] }) {
  return (
    <ol className="mt-5 divide-y divide-line rounded-card bg-surface px-5">
      {rows.map((r, i) => (
        <li key={r.title}>
          <button type="button" onClick={r.run} className="flex min-h-[72px] w-full items-center gap-4 py-3 text-left">
            <span className="w-5 shrink-0 text-lead text-muted">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold text-white">{r.title}</span>
              <span className="block text-sm leading-relaxed text-muted">{r.text}</span>
            </span>
            {r.done ? <span className="inline-flex shrink-0 items-center gap-1 text-sm text-success"><Check className="h-4 w-4" /> {r.done}</span> : <ChevronRight className="h-5 w-5 shrink-0 text-muted" />}
          </button>
        </li>
      ))}
    </ol>
  );
}

/** Morceau fourni avec l'application : batterie, accords et une ligne de basse à ta portée. */
export function BuiltInSong({ mini, today, doneAt, onLaunch }: { mini: CourseMiniSong; today?: string; doneAt: (versionId: string) => string | undefined; onLaunch: (index: number) => void }) {
  return (
    <>
      <h1 className="text-title font-bold leading-tight text-white">{mini.titre}</h1>
      <p className="mt-1 text-base text-muted">Morceau de l’application : {mini.style}, avec batterie et {mini.accords}</p>
      <p className="mt-3 text-lead leading-relaxed text-ink">{mini.consigne}</p>
      {today && <p className="mt-4 rounded-xl bg-raised px-5 py-3 text-base leading-relaxed text-white"><strong>Aujourd’hui : </strong>{today}</p>}
      <Steps rows={mini.versions.map((v, i) => ({ title: v.title, text: v.description, done: doneAt(v.id), run: () => onLaunch(i) }))} />
    </>
  );
}

/** La chanson conseillée reste visible après l'import : son conseil prépare justement à la jouer. */
function SongIdea({ week }: { week: CourseWeek }) {
  if (!week.morceau?.note || /ta bibliothèque|\(toi\)|exercice du parcours/.test(week.morceau.nom)) return null;
  return (
    <details className="mt-2 text-base">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">L’idée de la semaine : {week.morceau.nom}</summary>
      <p className="leading-relaxed text-ink">{week.morceau.note}</p>
    </details>
  );
}

/** Applique la notion de la semaine à 4 mesures d'une chanson importée. */
export function SongWorkshop({ week, songs, second = false, bare = false, onLaunch, onPlaySong, onImport }: SongWorkshopProps & { second?: boolean; /** Sous le titre de la chanson elle-même : ni titre, ni idée de chanson. */ bare?: boolean }) {
  const Title = second ? 'h2' : 'h1';
  const titleClass = second ? 'text-section font-bold leading-tight text-white' : 'text-title font-bold leading-tight text-white';
  const [choices, setChoices] = useState(readChoices);
  const [choosing, setChoosing] = useState(false);
  const active = useMemo(() => songs.filter((s) => !s.deletedAt), [songs]);
  const passages = useMemo(() => findPassagesForWeek(active, week.semaine), [active, week.semaine]);
  const selected = passages.find((p) => p.song.id === choices[week.semaine]) ?? passages[0];
  const versions = useMemo(() => (selected ? buildVersions(selected, week.semaine) : []), [selected, week.semaine]);

  const choose = (id: string) => {
    const next = { ...choices, [week.semaine]: id };
    setChoices(next);
    setChoosing(false);
    try {
      window.localStorage.setItem(CHOICE_KEY, JSON.stringify(next));
    } catch {
      // Stockage plein ou bloqué : le choix reste valable pour cette visite.
    }
  };

  if (!selected) {
    const idea = week.morceau?.nom;
    return (
      <>
        <Title className={titleClass}>{second ? 'Une chanson que tu aimes' : 'Ta chanson'}</Title>
        <p className="mt-3 text-lead leading-relaxed text-ink">
          {active.length === 0
            ? 'Importe une chanson : l’application y cherchera 4 mesures adaptées à ta semaine.'
            : 'L’application ne trouve pas de basse lisible dans tes chansons. Importe un fichier Songsterr : la fenêtre d’import explique comment l’obtenir.'}
        </p>
        <button type="button" className={`btn ${second ? 'btn-secondary' : 'btn-primary'} mt-5`} onClick={onImport}>
          <Upload className="h-5 w-5" /> Importer une chanson
        </button>
        {idea && !/ta bibliothèque|\(toi\)|exercice du parcours/.test(idea) && (
          <p className="mt-5 text-base text-muted">
            Une idée pour cette semaine :{' '}
            <a href={`https://www.songsterr.com/?pattern=${encodeURIComponent(idea.replace(/[()]/g, ''))}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent-ink underline">
              {idea} <ExternalLink className="h-4 w-4" />
            </a>
            {week.morceau?.note && <span className="mt-1 block leading-relaxed">{week.morceau.note}</span>}
          </p>
        )}
        <p className="mt-3 text-base text-muted">Pas de chanson aujourd’hui ? Passe à l’étape suivante.</p>
      </>
    );
  }

  const rows = [
    ...versions.map((v, i) => ({ title: v.title, text: v.description, run: () => onLaunch(selected, versions, i) })),
    {
      title: 'Avec la musique', text: 'Le même passage en boucle, avec les autres instruments.',
      run: () => onPlaySong(selected.song, { startBar: selected.startBar, endBar: selected.endBar, label: `mesures ${selected.startBar} à ${selected.endBar}` }),
    },
  ];

  return (
    <>
      {!bare && <Title className={titleClass}>{selected.song.title}</Title>}
      <p className="mt-1 text-base text-muted">
        Mesures {selected.startBar} à {selected.endBar}{selected.section ? ` (${selected.section})` : ''} ·{' '}
        <span className={selected.exact ? FIT[selected.fit].cls : ''}>{selected.exact ? FIT[selected.fit].label : 'rappel'}</span>
      </p>
      {passages.length > 1 && (
        <button type="button" className="btn btn-quiet -ml-2" aria-expanded={choosing} onClick={() => setChoosing((v) => !v)}>
          Choisir une autre chanson
        </button>
      )}
      {choosing && (
        <ul className="mb-4 max-h-80 divide-y divide-line overflow-auto rounded-xl bg-surface px-4">
          {passages.map((p) => (
            <li key={p.song.id}>
              <button type="button" onClick={() => choose(p.song.id)} aria-pressed={p === selected} className="flex min-h-12 w-full items-center gap-3 text-left text-base text-ink hover:text-white">
                <span className="min-w-0 flex-1 truncate">{p.song.title}</span>
                <span className={`shrink-0 text-sm ${p.exact ? FIT[p.fit].cls : 'text-muted'}`}>{p.exact ? FIT[p.fit].label : 'rappel'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-2 text-base leading-relaxed text-ink">
        {selected.exact
          ? `Cette semaine, on cherche ${weekLook(week.semaine)}. Ici : ${selected.found}. ${FIT[selected.fit].plan}`
          : `Ce que tu apprends cette semaine n’apparaît pas dans cette chanson. Elle sert de rappel : ${selected.found}.`}
      </p>
      {selected.exact && week.lecon?.chanson && <p className="mt-3 text-base leading-relaxed text-muted"><strong className="text-ink">Conseil : </strong>{week.lecon.chanson}</p>}
      {!bare && <SongIdea week={week} />}

      <Steps rows={rows} />
    </>
  );
}

interface MonthSongProps extends SongWorkshopProps {
  /** Rang de la semaine dans le mois, à partir de 0. */
  rank: number;
  weeksInMonth: number;
}

/** Une de tes chansons pour tout le mois : en entier dès maintenant en version simple, et un vrai passage de plus chaque semaine. */
export function MonthSong({ week, songs, rank, weeksInMonth, onLaunch, onPlaySong, onImport }: MonthSongProps) {
  const [choices, setChoices] = useState(() => readChoices(MONTH_KEY));
  const [choosing, setChoosing] = useState(false);
  const readable = useMemo(() => songs.filter((s) => !s.deletedAt && wholeSong(s, week.semaine)), [songs, week.semaine]);
  const song = readable.find((s) => s.id === choices[week.mois]);
  const plan = useMemo(() => (song ? songPlan(song, weeksInMonth, week.semaine) : []), [song, weeksInMonth, week.semaine]);
  const part = plan[rank];
  const whole = useMemo(() => {
    const passage = song ? wholeSong(song, week.semaine) : null;
    return passage && { passage, versions: buildVersions(passage, week.semaine).slice(0, 1).map((v) => ({ ...v, title: 'La chanson entière, version simple', description: 'Une noire par temps, du début à la fin. En cas d’erreur, continue.' })) };
  }, [song, week.semaine]);
  const versions = useMemo(() => (part ? buildVersions(part.passage, week.semaine) : []), [part, week.semaine]);

  const choose = (id: string) => {
    const next = { ...choices, [week.mois]: id };
    setChoices(next);
    setChoosing(false);
    try {
      window.localStorage.setItem(MONTH_KEY, JSON.stringify(next));
    } catch {
      // Stockage plein ou bloqué : le choix reste valable pour cette visite.
    }
  };

  return (
    <>
      <h2 className="text-section font-bold leading-tight text-white">{song ? song.title : 'Une chanson que tu aimes'}</h2>
      {!song && <p className="mt-2 text-base leading-relaxed text-ink">Choisis une de tes chansons pour ce mois. Tu la joues en entier tout de suite, en version simple, et tu apprends un vrai passage de plus chaque semaine.</p>}
      {song && whole && (
        <>
          <p className="mt-2 text-base leading-relaxed text-ink">
            {part
              ? `Cette semaine, un vrai passage en plus : mesures ${part.passage.startBar} à ${part.passage.endBar}${part.passage.section ? ` (${part.passage.section})` : ''}. Tu connaîtras alors ${part.percent} % des mesures de basse de la chanson.`
              : 'Tu connais déjà toutes les mesures différentes de cette chanson.'}
          </p>
          <SongIdea week={week} />
          {part?.passage.fit === 'exigeant' && <p className="mt-2 text-base text-warning">Ce passage est rapide pour cette période : la version simple et le rythme seul suffisent.</p>}
          <Steps
            rows={[
              { title: whole.versions[0]?.title ?? '', text: whole.versions[0]?.description ?? '', run: () => onLaunch(whole.passage, whole.versions, 0) },
              ...versions.map((v, i) => ({ title: `Passage : ${v.title.charAt(0).toLowerCase()}${v.title.slice(1)}`, text: v.description, run: () => onLaunch(part.passage, versions, i) })),
              { title: 'La chanson entière, avec la musique', text: 'La vraie ligne, avec les autres instruments. Baisse la vitesse si besoin.', run: () => onPlaySong(song) },
            ]}
          />
          {rank > 0 && plan.length > 1 && (
            <section className="mt-6">
              <h3 className="text-lead font-semibold text-white">Passages déjà appris</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {plan.slice(0, rank).map(({ passage: p }) => (
                  <button key={p.startBar} type="button" className="btn btn-secondary" onClick={() => onLaunch(p, buildVersions(p, week.semaine), 2)}>Mesures {p.startBar} à {p.endBar}</button>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      <button type="button" className={`btn mt-4 ${song ? 'btn-quiet -ml-2' : 'btn-secondary'}`} aria-expanded={choosing} onClick={() => (readable.length > 0 ? setChoosing((v) => !v) : onImport())}>
        {song ? 'Changer de chanson' : readable.length > 0 ? 'Choisir ma chanson' : 'Importer une chanson'}
      </button>
      {choosing && (
        <div className="mt-2 rounded-xl bg-surface px-4 py-2">
          <ul className="max-h-80 divide-y divide-line overflow-auto">
            {readable.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => choose(s.id)} aria-pressed={s.id === song?.id} className={`flex min-h-12 w-full items-center text-left text-base hover:text-white ${s.id === song?.id ? 'font-semibold text-white' : 'text-ink'}`}>{s.title}</button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-quiet -ml-2" onClick={onImport}><Upload className="h-5 w-5" /> Importer une chanson</button>
        </div>
      )}
    </>
  );
}
