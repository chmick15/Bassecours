import type { Drawing } from '../features/pedagogy/courseModel';

type Slap = Extract<Drawing, { type: 'slap' }>;
const NAMES = ['Sol', 'Ré', 'La', 'Mi'];
const LABEL: Record<Slap['montre'], string> = {
  place: 'le pouce au-dessus de la dernière barre du manche', frappe: 'le pouce descend sur la corde', rebond: 'le pouce repart aussitôt', tire: 'l’index passe sous la corde et la tire', claque: 'la corde lâchée claque contre le manche',
  gauche: 'les doigts de la main gauche posés à plat sur les cordes', tape: 'la main gauche tombe à plat sur les cordes', traverse: 'le pouce traverse la corde et s’arrête sur la suivante', remonte: 'le pouce remonte et accroche la corde par-dessous',
};
const Arrow = ({ d }: { d: string }) => <path d={d} fill="none" className="stroke-accent-ink" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />;
const Pill = ({ x, y, w, h, text }: { x: number; y: number; w: number; h: number; text: string }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) / 2} className="fill-accent" stroke="currentColor" strokeWidth={2} />
    <text x={x + w / 2} y={y + h / 2 + 5} fontSize={14} fontWeight={700} textAnchor="middle" fill="currentColor">{text}</text>
  </g>
);

/** Vue de face : les cordes comme dans la tablature, la plus grosse en bas ; le manche finit au milieu du dessin. */
function Front({ d }: { d: Slap }) {
  const y = (i: number) => 22 + i * 32;
  const at = y(d.corde - 1);
  const left = d.montre === 'gauche' || d.montre === 'tape';
  return (
    <>
      <rect x={40} y={8} width={left ? 256 : 136} height={124} className="fill-surface" />
      {(left ? [72, 112, 152, 192, 232, 272] : [60, 84, 108, 131, 153, 174]).map((x) => <line key={x} x1={x} x2={x} y1={8} y2={132} stroke="currentColor" strokeOpacity={!left && x === 174 ? 1 : 0.35} strokeWidth={!left && x === 174 ? 4 : 2} />)}
      {NAMES.map((n, i) => (
        <g key={n}>
          <text x={2} y={y(i) + 5} fontSize={14} fill="currentColor" opacity={!left && i !== d.corde - 1 ? 0.65 : 1} fontWeight={!left && i === d.corde - 1 ? 700 : 400}>{n}</text>
          <line x1={40} x2={298} y1={y(i)} y2={y(i)} stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.2 + i * 0.9} />
        </g>
      ))}
      {left ? (
        <>
          {[0, 1, 2].map((k) => <rect key={k} x={104 + k * 34} y={d.montre === 'tape' ? 12 : 10} width={24} height={120} rx={12} className="fill-accent" fillOpacity={0.85} stroke="currentColor" strokeWidth={2} />)}
          <text x={150} y={150} fontSize={13} textAnchor="middle" fill="currentColor">{d.montre === 'tape' ? 'main gauche : un petit coup sec' : 'main gauche : à plat, sans appuyer'}</text>
        </>
      ) : (
        <>
          <Pill x={148} y={at - 14} w={92} h={28} text="pouce" />
          <text x={174} y={150} fontSize={13} textAnchor="middle" fill="currentColor">dernière barre</text>
        </>
      )}
    </>
  );
}

/** Vue de côté : la corde au-dessus du manche et de ses barres. */
function Side({ d }: { d: Slap }) {
  const string = 84;
  const thumb = d.montre === 'frappe' || d.montre === 'rebond';
  const bent = d.montre === 'frappe' ? `M4 ${string} Q150 ${string} 178 104 Q206 ${string} 298 ${string}` : d.montre === 'tire' ? `M4 ${string} Q170 ${string} 214 62 Q240 ${string} 298 ${string}` : `M4 ${string} H298`;
  return (
    <>
      <rect x={0} y={112} width={186} height={26} className="fill-surface" stroke="currentColor" strokeOpacity={0.35} />
      {[24, 58, 90, 121, 151, 180].map((x) => <rect key={x} x={x - 2} y={105} width={4} height={8} rx={1.5} fill="currentColor" />)}
      <path d={bent} fill="none" stroke="currentColor" strokeWidth={3.5} />
      {(d.montre === 'rebond' || d.montre === 'claque') && [-7, 7].map((k) => <path key={k} d={`M4 ${string} Q150 ${string + k * 2} 298 ${string}`} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="4 5" />)}
      {thumb && <Pill x={140} y={d.montre === 'frappe' ? 72 : 26} w={80} h={30} text="pouce" />}
      {d.montre === 'frappe' && <Arrow d="M180 12 v44 m-11 -12 l11 12 l11 -12" />}
      {d.montre === 'rebond' && <Arrow d="M246 74 v-46 m-11 12 l11 -12 l11 12" />}
      {d.montre === 'tire' && <><Pill x={178} y={66} w={72} h={28} text="index" /><Arrow d="M214 54 v-40 m-11 12 l11 -12 l11 12" /></>}
      {d.montre === 'claque' && <><Pill x={190} y={14} w={72} h={28} text="index" /><Arrow d="M110 36 v40 m-11 -12 l11 12 l11 -12" /><text x={150} y={62} fontSize={14} fontWeight={700} fill="currentColor">clac</text></>}
      <text x={92} y={130} fontSize={13} textAnchor="middle" fill="currentColor">fin du manche</text>
    </>
  );
}

/** Le pouce aller-retour, vu dans la longueur des cordes : chaque rond est une corde coupée. */
function Through({ d }: { d: Slap }) {
  const down = d.montre === 'traverse';
  return (
    <>
      {[['Mi', 96], ['La', 176], ['Ré', 256]].map(([n, x], i) => <g key={n}><circle cx={Number(x)} cy={92} r={9 - i} fill="currentColor" /><text x={Number(x)} y={124} fontSize={14} textAnchor="middle" fill="currentColor">{n}</text></g>)}
      <Pill x={down ? 112 : 26} y={down ? 66 : 28} w={52} h={28} text="pouce" />
      <Arrow d={down ? 'M42 36 Q88 40 112 74 m-15 -4 l15 4 l1 -15' : 'M146 100 Q104 92 70 62 m3 15 l-3 -15 l15 1'} />
      <text x={150} y={150} fontSize={13} textAnchor="middle" fill="currentColor">{down ? 'il traverse Mi et s’arrête contre La' : 'il repart et accroche Mi au retour'}</text>
    </>
  );
}

export function SlapDraw({ d }: { d: Slap }) {
  return (
    <svg viewBox="0 0 300 156" className="w-full max-w-[300px] text-white" role="img" aria-label={`Slap : ${LABEL[d.montre]}`}>
      {d.montre === 'traverse' || d.montre === 'remonte' ? <Through d={d} /> : d.montre === 'place' || d.montre === 'gauche' || d.montre === 'tape' ? <Front d={d} /> : <Side d={d} />}
    </svg>
  );
}
export const slapHelp = (d: Slap) => (d.montre === 'traverse' || d.montre === 'remonte' ? 'Les cordes vues en coupe : tu regardes dans le sens du manche.' : d.montre === 'place' || d.montre === 'gauche' || d.montre === 'tape' ? 'Vue de face. Comme dans la tablature, la corde la plus grosse est en bas.' : 'Vue de côté : la corde passe au-dessus des petites barres du manche.');
