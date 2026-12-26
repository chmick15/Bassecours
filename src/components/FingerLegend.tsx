import { bassOnly } from '../features/pedagogy/rhythmSigns';
import { FINGERS, fingerColor, rightHandLabels } from '../lib/fingers';

/** Quel doigt est quelle couleur ; seulement ceux qui servent. */
export function FingerLegend({ used, open = false }: { used: number[]; open?: boolean }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-white" aria-label="Couleur des doigts de la main gauche">
      {FINGERS.filter((f) => used.includes(f.n)).map((f) => (
        <li key={f.n} className="flex items-center gap-2"><span className="h-4 w-4 rounded-full" style={{ background: f.sombre }} /> {f.nom}</li>
      ))}
      {open && <li className="flex items-center gap-2"><span className="h-4 w-4 rounded-full" style={{ background: fingerColor() }} /> 0 : corde à vide</li>}
    </ul>
  );
}

/** Le choix de l'élève pour les couleurs de la partition, transmis à chaque écran où l'on joue. */
export interface FingerChoice { on: boolean; toggle: () => void }

/** La légende de la partition affichée, et le bouton pour enlever ou remettre les couleurs. */
export function FingerBar({ alphaTex, choice }: { alphaTex: string; choice: FingerChoice }) {
  const bass = bassOnly(alphaTex);
  // alphaTex compte les doigts à partir du pouce : l'index porte le numéro 2.
  const used = [...new Set([...bass.matchAll(/\blf (\d)/g)].map((m) => Number(m[1]) - 1))];
  if (rightHandLabels(bass) === 'initiale') return <p className="text-base text-muted">Main droite, au-dessus des notes : <strong className="text-white">i</strong> = index, <strong className="text-white">m</strong> = majeur.</p>;
  if (used.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4">
      {choice.on && <><span className="text-base text-muted">Main gauche :</span><FingerLegend used={used} open={/(^|[\s|])0\.[1-4]/m.test(bass)} /></>}
      <button type="button" className="inline-flex min-h-11 items-center text-base font-semibold text-accent-ink" onClick={choice.toggle}>{choice.on ? 'Masquer les couleurs' : 'Doigts en couleur'}</button>
    </div>
  );
}
