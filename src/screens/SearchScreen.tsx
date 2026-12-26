import { ArrowLeft, ChevronRight, Search, X } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { buildIndex, search, type SearchSong, type SearchTarget } from '../features/search/search';
import type { CourseDataset } from '../features/pedagogy/courseModel';

interface SearchScreenProps {
  dataset: CourseDataset;
  songs: SearchSong[];
  query: string;
  onQuery: (query: string) => void;
  onOpen: (target: SearchTarget) => void;
  onBack: () => void;
}

const IDEAS = ['croches', 'pentatonique', 'Fa#', 'blues', 'slap', 'accorder'];
/** Assez pour choisir d'un coup d'œil ; le reste s'ouvre à la demande. */
const SHOWN = 4;

/** Une seule recherche pour toute l'application. Toucher un résultat l'ouvre ; « retour » ramène ici, avec la même recherche. */
export function SearchScreen({ dataset, songs, query, onQuery, onOpen, onBack }: SearchScreenProps) {
  const index = useMemo(() => buildIndex(dataset, songs), [dataset, songs]);
  const asked = useDeferredValue(query);
  const groups = useMemo(() => search(index, asked), [index, asked]);
  const [wide, setWide] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  // Au retour d'un résultat, le clavier du téléphone ne doit pas cacher la liste.
  const [blank] = useState(!query);
  useEffect(() => { if (!blank) return; const id = window.setTimeout(() => input.current?.focus(), 0); return () => window.clearTimeout(id); }, [blank]);
  const change = (value: string) => { setWide([]); onQuery(value); };
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const empty = asked.trim().length < 2 && !/^\d$/.test(asked.trim());

  return (
    <div className="mx-auto max-w-read pb-10 pt-3">
      <button type="button" className="btn btn-quiet -ml-2" onClick={onBack}><ArrowLeft className="h-5 w-5" /> Aujourd’hui</button>
      <h1 className="mt-1 text-page font-bold text-white">Chercher</h1>
      <form role="search" className="relative mt-4" onSubmit={(e) => { e.preventDefault(); input.current?.blur(); }}>
        <Search className="pointer-events-none absolute left-4 top-[15px] h-5 w-5 text-muted" />
        <input
          ref={input} type="text" inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} aria-label="Chercher dans toute l’application" placeholder="Un exercice, un rythme, une gamme, une chanson…"
          value={query} onChange={(e) => change(e.target.value)}
          className="min-h-[50px] w-full rounded-xl border border-control bg-surface pl-12 pr-12 text-lead text-white placeholder:text-muted"
        />
        {query && <button type="button" aria-label="Effacer" className="absolute right-1 top-[3px] flex h-11 w-11 items-center justify-center text-muted hover:text-white" onClick={() => { change(''); input.current?.focus(); }}><X className="h-5 w-5" /></button>}
      </form>

      {empty ? (
        <div className="mt-6">
          <p className="text-base text-muted">Par exemple :</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {IDEAS.map((w) => <button key={w} type="button" className="btn btn-secondary" onClick={() => change(w)}>{w}</button>)}
          </div>
        </div>
      ) : (
        <>
          <p role="status" className="mt-4 text-base text-muted">{total ? `${total} résultat${total > 1 ? 's' : ''}` : `Rien pour « ${asked.trim()} ». Essaie un mot plus court, ou le nom d’une note, d’un rythme ou d’une chanson.`}</p>
          {groups.map(({ group, items }) => {
            const open = wide.includes(group);
            return (
              <section key={group} className="mt-5" aria-label={group}>
                <h2 className="text-section font-bold text-white">{group}</h2>
                <ul className="mt-1 divide-y divide-line">
                  {(open ? items : items.slice(0, SHOWN)).map((e) => (
                    <li key={e.id}>
                      <button type="button" onClick={() => onOpen(e.target)} className="flex min-h-16 w-full items-center gap-3 py-2 text-left">
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-semibold text-ink">{e.title}</span>
                          <span className="block text-sm text-muted">{e.place}</span>
                        </span>
                        <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
                      </button>
                    </li>
                  ))}
                </ul>
                {!open && items.length > SHOWN && <button type="button" className="inline-flex min-h-11 items-center text-base font-semibold text-accent-ink" onClick={() => setWide([...wide, group])}>Voir {items.length - SHOWN === 1 ? 'l’autre résultat' : `les ${items.length - SHOWN} autres`}</button>}
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
