import type { ScoreNote } from '../features/pedagogy/courseModel';

/** Une mesure de vraie partition, avec la police des partitions de l'application, alignée sur les cases dessinées dessous. */

// Chargée dès l'ouverture : sinon, les têtes de notes arrivent après les traits au premier affichage.
if (typeof document !== 'undefined') void document.fonts?.load('32px Bravura', '\uE0A4').catch(() => undefined);

const S = 8; // un interligne
const NORMAL = 360;
/** Place de la clé et du chiffrage, à gauche de chaque mesure : les cases d'en dessous laissent la même. */
export const SCORE_MARGIN = 60;
const G = { fa: '\uE062', ronde: '\uE0A2', blanche: '\uE0A3', noire: '\uE0A4', croix: '\uE0A9', diese: '\uE262', bemol: '\uE260', becarre: '\uE261', tab: '\uE06E' };
const DYNAMIC: Record<string, string> = { p: '\uE520', m: '\uE521', f: '\uE522' };
const REST: Record<number, string> = { 4: '\uE4E3', 2: '\uE4E4', 1: '\uE4E5', 0.5: '\uE4E6', 0.25: '\uE4E7' };
const FLAG: Record<number, [up: string, down: string]> = { 0.5: ['\uE240', '\uE241'], 0.25: ['\uE242', '\uE243'] };
/** Place sur la portée : 0 = ligne du bas, puis une marche par ligne ou interligne. */
const LETTER = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const SHARP = new Set([1, 3, 6, 8, 10]);
/** Un Sib se place sur la ligne du Si, une marche au-dessus du La#. */
const stepOf = (n: ScoreNote): number => staffStep(n.midi! + (n.bemol ? 1 : 0));
export const staffStep = (midi: number): number => Math.floor(midi / 12) * 7 + LETTER[midi % 12] - 18;

/** La ligne du Fa, la quatrième. */
const FA = staffStep(41);
const real = (n: ScoreNote) => n.valeur * (n.point ? 1.5 : 1) * (n.triolet ? 2 / 3 : 1);

interface ScoreStripProps {
  notes: ScoreNote[];
  /** Durée de chaque temps, en noires. */
  beats: number[];
  /** Chiffrage, montré sur la première mesure. */
  signature?: [number, number];
  /** Centre de chaque note, de 0 (début de la mesure) à 1. */
  at: number[];
  /** Notes en cours, et portion de mesure à éclairer. */
  active: number[];
  band?: [number, number];
  tab?: boolean;
  last?: boolean;
  /** Toutes les notes montrées côte à côte : chaque mesure prend la même hauteur que ses voisines. */
  beside?: ScoreNote[];
  /** Plus étroit, donc dessiné plus gros. */
  width?: number;
  /** Numéro des lignes, de bas en haut, pour apprendre à les compter. */
  numbered?: boolean;
  /** Sol majeur : un dièse après la clé, sur la ligne du Fa. */
  sharp?: boolean;
}

export function ScoreStrip({ notes, beats, signature, at, active, band, tab = false, last = false, beside = [], width: WIDTH = NORMAL, numbered = false, sharp = false }: ScoreStripProps) {
  const x = (f: number) => SCORE_MARGIN + f * (WIDTH - SCORE_MARGIN);
  // Dans quel temps commence chaque note.
  let t = 0;
  const starts = beats.reduce<number[]>((list, b) => [...list, list.at(-1)! + b], [0]);
  const placed = notes.map((n, i) => {
    const beat = Math.max(0, starts.findIndex((s) => s > t + 0.001) - 1);
    const p = { n, i, x: x(at[i]), beat, start: t, step: n.midi === null ? 4 : stepOf(n) };
    t += real(n);
    return p;
  });
  /** Distance sous la ligne du haut de la portée. */
  const gap = (step: number) => (8 - step) * (S / 2);
  /** Notes rapides voisines, dans le même temps : une seule barre pour toutes. */
  const fast = (k: number) => { const p = placed[k]; return Boolean(p && !p.n.silence && p.n.valeur <= 0.5); };
  const joined = (k: number) => fast(k) && fast(k + 1) && placed[k].beat === placed[k + 1].beat;
  const groups: number[][] = [];
  placed.forEach((_, k) => { if (k > 0 && joined(k - 1)) groups.at(-1)!.push(k); else groups.push([k]); });
  const stems = new Map<number, { up: boolean; end: number }>();
  for (const g of groups) {
    const mean = g.reduce((s, k) => s + placed[k].step, 0) / g.length;
    const up = mean < 4;
    const ends = g.map((k) => gap(placed[k].step) + (up ? -28 : 28));
    const end = up ? Math.min(...ends) : Math.max(...ends);
    for (const k of g) stems.set(k, { up, end });
  }
  // Juste la hauteur utile : tout ce qui dépasse de la portée (hampes, notes graves ou aiguës, chiffre du triolet).
  const played = placed.filter((p) => !p.n.silence);
  const reach = played.flatMap((p) => [gap(p.step), ...(p.n.valeur < 4 ? [stems.get(p.i)!.end] : [])])
    .concat(beside.flatMap((n) => { if (n.midi === null) return []; const s = stepOf(n); return [gap(s), gap(s) + (n.valeur === 4 ? 0 : s < 4 ? -28 : 28)]; }));
  const top = 14 + Math.max(0, ...reach.map((r) => -r)) + (notes.some((n) => n.triolet) ? 12 : 0);
  const bottom = Math.max(gap(0), ...reach);
  const y = (step: number) => top + gap(step);
  for (const s of stems.values()) s.end += top;
  // Les nuances s'écrivent sous la portée, seulement quand la force change.
  const marks = placed.filter((p, k) => p.n.nuance && p.n.nuance !== placed.slice(0, k).reverse().find((q) => q.n.nuance)?.n.nuance);
  const room = [...notes, ...beside].some((n) => n.nuance) ? 16 : 0;
  const tabTop = top + bottom + 22 + room;
  const height = tab ? tabTop + 3 * 11 + 12 : top + bottom + 14 + room;

  const stemX = (k: number) => placed[k].x + (stems.get(k)!.up ? 4.3 : -4.3);

  // Un triolet commence et finit avec un temps : on réunit ses notes sous le même chiffre.
  const tuplets: number[][] = [];
  let open: number[] = []; let sum = 0;
  placed.forEach((p, k) => {
    if (!p.n.triolet) return;
    open.push(k); sum += real(p.n);
    if (Math.abs(sum - Math.round(sum)) < 0.01) { tuplets.push(open); open = []; sum = 0; }
  });

  const altered = new Map<number, string>();
  const glyph = { fontFamily: 'Bravura', fontSize: S * 4 };
  const ink = (k: number) => (active.includes(k) ? 'fill-accent-ink' : 'fill-white');
  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} className="block w-full" role="img" aria-label="Partition de cette mesure">
      {band && <rect x={x(band[0])} y={2} width={x(band[1]) - x(band[0])} height={height - 4} rx={5} className="fill-accent" opacity={0.3} />}
      {[0, 2, 4, 6, 8].map((s) => <line key={s} x1={0} x2={WIDTH} y1={y(s)} y2={y(s)} className="stroke-white" strokeOpacity={0.45} strokeWidth={1} />)}
      <line x1={WIDTH - 1} x2={WIDTH - 1} y1={y(8)} y2={y(0)} className="stroke-white" strokeWidth={last ? 3 : 1.4} strokeOpacity={0.8} />
      <text x={3} y={y(6)} {...glyph} className="fill-white">{G.fa}</text>
      {numbered && [0, 2, 4, 6, 8].map((s) => <g key={s}><rect x={34} y={y(s) - 3.5} width={9} height={7} className="fill-raised" /><text x={38.5} y={y(s) + 2.8} fontSize={8} textAnchor="middle" className="fill-white">{s / 2 + 1}</text></g>)}
      {sharp && <text x={34} y={y(FA)} {...glyph} textAnchor="middle" className="fill-white">{G.diese}</text>}
      {signature && signature.map((n, k) => <text key={k} x={sharp ? 48 : 43} y={y(k === 0 ? 6 : 2)} {...glyph} textAnchor="middle" className="fill-white">{[...String(n)].map((d) => String.fromCharCode(0xe080 + Number(d))).join('')}</text>)}

      {placed.map((p, k) => {
        const { n } = p;
        if (n.silence) return (
          <g key={k} className={ink(k)}>
            <text x={p.x} y={y(n.valeur === 4 ? 6 : 4)} {...glyph} textAnchor="middle">{REST[n.valeur]}</text>
            {n.point && <circle cx={p.x + 9} cy={y(5)} r={1.8} />}
          </g>
        );
        const { up, end } = stems.get(k)!;
        const py = y(p.step);
        const wanted = n.midi === null ? '' : n.bemol ? G.bemol : SHARP.has(n.midi % 12) ? G.diese : '';
        const sign = n.midi === null || wanted === (altered.get(p.step) ?? (sharp && (p.step - FA) % 7 === 0 ? G.diese : '')) ? null : wanted || G.becarre;
        if (n.midi !== null) altered.set(p.step, wanted);
        const ledgers = Array.from({ length: 12 }, (_, q) => (q + 5) * 2).filter((s) => s <= p.step).concat(Array.from({ length: 6 }, (_, q) => (q + 1) * -2).filter((s) => s >= p.step));
        const alone = groups.find((g) => g.includes(k))!.length === 1;
        const before = placed[k - 1];
        return (
          <g key={k} className={ink(k)}>
            {/* Une tête creuse reste creuse : la petite ligne s'arrête de chaque côté. */}
            {ledgers.map((s) => <path key={s} d={s === p.step && n.valeur >= 2 ? `M${p.x - 10} ${y(s)} h4 M${p.x + 6} ${y(s)} h4` : `M${p.x - 9} ${y(s)} h18`} className="stroke-white" strokeWidth={1.2} />)}
            <text x={p.x} y={py} {...glyph} textAnchor="middle">{n.midi === null ? G.croix : n.valeur === 4 ? G.ronde : n.valeur === 2 ? G.blanche : G.noire}</text>
            {sign && <text x={p.x - 12} y={py} {...glyph} textAnchor="middle">{sign}</text>}
            {n.point && <circle cx={p.x + 10} cy={p.step % 2 ? py : py - S / 2} r={1.8} />}
            {n.valeur < 4 && <rect x={stemX(k) - 0.6} y={Math.min(py, end)} width={1.2} height={Math.abs(end - py)} />}
            {alone && FLAG[n.valeur] && <text x={stemX(k) - 0.6} y={end} {...glyph}>{FLAG[n.valeur][up ? 0 : 1]}</text>}
            {before?.n.glisse && <path d={`M${before.x + 8} ${y(before.step) + (p.step > before.step ? 2 : -2)} L${p.x - (sign ? 18 : 8)} ${py + (p.step > before.step ? -1 : 1)}`} className="stroke-white" strokeWidth={1.6} />}
            {(n.tenue || (before?.n.lie && !before.n.glisse)) && <path d={`M${n.tenue && !before ? SCORE_MARGIN - 10 : before!.x} ${py + (up ? 8 : -8)} Q${(p.x + (before?.x ?? SCORE_MARGIN - 10)) / 2} ${py + (up ? 17 : -17)} ${p.x} ${py + (up ? 8 : -8)}`} fill="none" className="stroke-white" strokeWidth={1.5} />}
          </g>
        );
      })}

      {/* Barres : une pour les croches, deux pour les doubles ; une double isolée garde un petit bout de barre. */}
      {groups.filter((g) => g.length > 1).map((g) => {
        const { up, end } = stems.get(g[0])!;
        const bar = (from: number, to: number, rank: number, key: string) => <rect key={key} x={from - 0.6} y={up ? end + rank * 6 : end - 4 - rank * 6} width={to - from + 1.2} height={4} className="fill-white" />;
        return (
          <g key={g[0]}>
            {bar(stemX(g[0]), stemX(g.at(-1)!), 0, 'croche')}
            {g.map((k, q) => {
              if (placed[k].n.valeur !== 0.25) return null;
              if (q < g.length - 1 && placed[g[q + 1]].n.valeur === 0.25) return bar(stemX(k), stemX(g[q + 1]), 1, `d${k}`);
              if (q > 0 && placed[g[q - 1]].n.valeur === 0.25) return null;
              return q > 0 ? bar(stemX(k) - 8, stemX(k), 1, `d${k}`) : bar(stemX(k), stemX(k) + 8, 1, `d${k}`);
            })}
          </g>
        );
      })}
      {tuplets.map((g) => {
        const from = placed[g[0]].x - 5; const to = placed[g.at(-1)!].x + 5; const mid = (from + to) / 2;
        const ty = Math.min(y(8), ...g.filter((k) => stems.has(k) && !placed[k].n.silence).map((k) => (stems.get(k)!.up ? stems.get(k)!.end : y(placed[k].step) - 6))) - 7;
        return <g key={g[0]}><path d={`M${from} ${ty + 5} V${ty} H${mid - 7} M${mid + 7} ${ty} H${to} V${ty + 5}`} fill="none" className="stroke-white" strokeWidth={1} /><text x={mid} y={ty + 4} fontSize={11} fontWeight={700} fontStyle="italic" textAnchor="middle" className="fill-white">{g.length === 6 ? 6 : 3}</text></g>;
      })}

      {marks.map((p) => <text key={`n${p.i}`} x={p.x} y={top + bottom + 19} {...glyph} fontSize={26} textAnchor="middle" className="fill-white">{[...p.n.nuance!].map((c) => DYNAMIC[c]).join('')}</text>)}

      {tab && (
        <g>
          {[0, 1, 2, 3].map((k) => <line key={k} x1={0} x2={WIDTH} y1={tabTop + k * 11} y2={tabTop + k * 11} className="stroke-white" strokeOpacity={0.45} strokeWidth={1} />)}
          <line x1={WIDTH - 1} x2={WIDTH - 1} y1={tabTop} y2={tabTop + 33} className="stroke-white" strokeWidth={last ? 3 : 1.4} strokeOpacity={0.8} />
          <text x={6} y={tabTop + 16.5} fontFamily="Bravura" fontSize={34} className="fill-white">{G.tab}</text>
          {placed.map((p, k) => {
            // La liaison se lit aussi sur la tablature : un arc, ou un trait penché pour un glissé.
            const next = placed[k + 1];
            if (!p.n.lie || !next || p.n.corde === undefined) return null;
            const ty = tabTop + (p.n.corde - 1) * 11;
            const tilt = (next.n.case ?? 0) > (p.n.case ?? 0) ? 4 : -4;
            return <path key={`l${k}`} d={p.n.glisse ? `M${p.x + 8} ${ty + tilt} L${next.x - 8} ${ty - tilt}` : `M${p.x} ${ty - 7} Q${(p.x + next.x) / 2} ${ty - 15} ${next.x} ${ty - 7}`} fill="none" className="stroke-accent-ink" strokeWidth={1.8} />;
          })}
          {placed.map((p, k) => p.n.corde === undefined || p.n.silence ? null : (
            <g key={k}>
              <rect x={p.x - (p.n.tenue ? 10 : 6)} y={tabTop + (p.n.corde - 1) * 11 - 6} width={p.n.tenue ? 20 : 12} height={12} className="fill-raised" />
              <text x={p.x} y={tabTop + (p.n.corde - 1) * 11 + 4.8} fontSize={14} fontWeight={700} textAnchor="middle" className={ink(k)}>{p.n.midi === null ? 'x' : p.n.tenue ? `(${p.n.case})` : p.n.case}</text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
