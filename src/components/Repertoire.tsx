import { Check, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { readRepertoire, REPERTOIRE_MAX, saveRepertoire, songsOfDay } from '../features/pedagogy/repertoire';

export interface RepertoireSong { id: string; titre: string; style: string; /** « Version simple », ou la vitesse déjà réussie. */ detail: string; play: () => void }

/** Quatre styles différents, pour qui hésite. */
const IDEA = ['m08', 'm16', 'm18', 'm20'];

/** On choisit ses morceaux une fois ; ensuite, l'écran ne montre plus que celui du jour. */
export function Repertoire({ songs, day, played }: { songs: RepertoireSong[]; day: string; played: string[] }) {
  const [kept, setKept] = useState(() => readRepertoire().filter((id) => songs.some((s) => s.id === id)));
  const [choosing, setChoosing] = useState(kept.length < 3);
  const change = (list: string[]) => { setKept(list); saveRepertoire(list); };
  const toggle = (id: string) => change(kept.includes(id) ? kept.filter((x) => x !== id) : [...kept, id]);
  const full = kept.length >= REPERTOIRE_MAX;

  if (choosing) return (
    <section className="mt-5" aria-label="Choisir mes morceaux">
      <h2 className="text-section font-bold text-white">Choisis 3 ou 4 morceaux</h2>
      <p role="status" className="mt-1 text-base text-ink">{kept.length} sur {REPERTOIRE_MAX}{full ? '. C’est complet : retires-en un pour en changer.' : kept.length >= 3 ? '. Tu peux t’arrêter là, ou en ajouter un.' : '.'}</p>
      {/* Au-dessus de la liste : dessous, on ne les verrait pas. */}
      <div className="mt-2 flex flex-wrap gap-2">
        {kept.length === 0
          ? <button type="button" className="btn btn-quiet -ml-2" onClick={() => change(IDEA)}>J’hésite : propose-moi quatre styles</button>
          : <button type="button" className="btn btn-primary" disabled={kept.length < 3} onClick={() => setChoosing(false)}>C’est mon répertoire</button>}
      </div>
      <ul className="mt-3 grid max-h-[300px] gap-2 overflow-auto pr-1 sm:grid-cols-2">
        {songs.map((s) => {
          const on = kept.includes(s.id);
          return (
            <li key={s.id}>
              <button type="button" aria-pressed={on} disabled={!on && full} onClick={() => toggle(s.id)} className={`flex min-h-14 w-full items-center gap-3 rounded-lg border-2 px-3 py-2 text-left ${on ? 'border-accent-ink bg-accent/35' : 'border-transparent bg-raised disabled:opacity-50'}`}>
                <span className="min-w-0 flex-1"><span className="block text-base font-semibold text-white">{s.titre}</span><span className="block text-sm text-muted">{s.style}</span></span>
                {on && <Check className="h-5 w-5 shrink-0 text-white" />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );

  const today = songsOfDay(kept, day);
  const rest = kept.filter((id) => !today.includes(id));
  const row = (id: string) => {
    const s = songs.find((x) => x.id === id)!;
    return (
      <li key={id}>
        <button type="button" onClick={s.play} className="flex min-h-[64px] w-full items-center gap-4 py-3 text-left">
          <span className="min-w-0 flex-1"><span className="block text-base font-semibold text-white">{s.titre}</span><span className="block text-sm text-muted">{s.style} · {s.detail}</span></span>
          {played.includes(id) ? <span className="inline-flex shrink-0 items-center gap-1 text-sm text-success"><Check className="h-4 w-4" /> joué</span> : <ChevronRight className="h-5 w-5 shrink-0 text-muted" />}
        </button>
      </li>
    );
  };
  return (
    <section className="mt-5" aria-label="Mon répertoire">
      <h2 className="text-section font-bold text-white">{today.length > 1 ? 'Tes morceaux du jour' : 'Ton morceau du jour'}</h2>
      <ol className="mt-2 divide-y divide-line rounded-card bg-surface px-5">{today.map(row)}</ol>
      {rest.length > 0 && (
        <details className="mt-3 text-base">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Le reste de mon répertoire</summary>
          <ol className="divide-y divide-line rounded-card bg-surface px-5">{rest.map(row)}</ol>
        </details>
      )}
      <button type="button" className="btn btn-quiet -ml-2 mt-2" onClick={() => setChoosing(true)}>Changer mes morceaux</button>
    </section>
  );
}
