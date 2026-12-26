/** Aide à la lecture : seulement les notes de la ligne affichée, dessinées sur la portée avec leur nom et leur place. */
const OPEN: Record<string, number> = { 4: 28, 3: 33, 2: 38, 1: 43 };
const LETTER: Record<number, [rank: number, name: string]> = {
  0: [0, 'Do'], 2: [1, 'Ré'], 4: [2, 'Mi'], 5: [3, 'Fa'], 6: [3, 'Fa#'], 7: [4, 'Sol'], 9: [5, 'La'], 10: [6, 'Si♭'], 11: [6, 'Si'],
};
const y = (step: number) => 62 - step * 5;

interface StaffNote { midi: number; step: number; name: string }

/** Notes différentes d'une ligne, de la plus grave à la plus aiguë. `step` : 0 = ligne du bas, puis une marche par ligne ou interligne. */
export function staffNotes(alphaTex: string): StaffNote[] {
  const midis = new Set([...alphaTex.split('\n.\n').at(-1)!.matchAll(/(?:^|[\s|])(\d+)\.([1-4])/g)].map((m) => Number(m[1]) + OPEN[m[2]]));
  return [...midis].sort((a, b) => a - b).flatMap((midi) => {
    const letter = LETTER[midi % 12];
    return letter ? [{ midi, step: Math.floor(midi / 12) * 7 + letter[0] - 18, name: letter[1] }] : [];
  });
}

const Head = ({ x, step, hollow = false }: { x: number; step: number; hollow?: boolean }) => (
  <ellipse cx={x} cy={y(step)} rx={6.2} ry={4.4} transform={`rotate(-16 ${x} ${y(step)})`} fill={hollow ? 'none' : 'currentColor'} stroke="currentColor" strokeWidth={1.6} />
);

export function StaffHelp({ alphaTex, open }: { alphaTex: string; open: boolean }) {
  const notes = staffNotes(alphaTex);
  const width = 30 + notes.length * 38;
  return (
    <details className="text-base text-muted open:basis-full" open={open}>
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink">Lire la portée</summary>
      <div className="max-w-read pb-3">
        <svg viewBox={`0 0 ${width} 96`} style={{ width: width * 1.35 }} className="max-w-full rounded-xl bg-raised text-white" role="img" aria-label={`Les notes de cette ligne, de la plus grave à la plus aiguë : ${notes.map((n) => n.name).join(', ')}`}>
          {[0, 2, 4, 6, 8].map((s) => <line key={s} x1={8} x2={width - 8} y1={y(s)} y2={y(s)} stroke="currentColor" strokeOpacity={0.4} strokeWidth={1} />)}
          {notes.map((n, i) => {
            const x = 32 + i * 38;
            return (
              <g key={n.midi}>
                {(n.step <= -2 || n.step >= 10) && <line x1={x - 11} x2={x + 11} y1={y(n.step <= -2 ? -2 : 10)} y2={y(n.step <= -2 ? -2 : 10)} stroke="currentColor" strokeWidth={1.2} />}
                <Head x={x} step={n.step} />
                <text x={x} y={90} textAnchor="middle" fontSize={11} fill="currentColor">{n.name}</text>
              </g>
            );
          })}
        </svg>
        <p className="mt-2 leading-relaxed text-ink">
          Tête creuse sans trait : ronde, 4 temps. Tête creuse avec un trait : blanche, 2 temps. Tête pleine avec un trait : noire, 1 temps. Une barre ou un crochet en plus : croche, un demi-temps.
        </p>
      </div>
    </details>
  );
}
