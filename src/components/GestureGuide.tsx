import { ArrowLeft, ArrowRight, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Drawing, PathStep } from '../features/pedagogy/courseModel';
import { fingerColor } from '../lib/fingers';
import { EarTry, earMidis } from './EarTry';
import { GridCells, gridMidi } from './GridGuide';
import { forceOf, nameOf, NUANCES, NuanceSteps } from './NuanceGuide';
import { RhythmStrip, soundsOf } from './RhythmGuide';
import { SlapDraw, slapHelp } from './SlapDraw';
import { ScoreStrip, SCORE_MARGIN } from './ScoreStrip';
import { playSounds, toc, type TimedSound } from '../lib/playSounds';

type Gestures = NonNullable<PathStep['gestes']>;
type Sequence = NonNullable<PathStep['suite']>;
type Right = Extract<Drawing, { type: 'droite' }>;
type Neck = Extract<Drawing, { type: 'manche' }>;
const OPEN: Record<number, number> = { 1: 43, 2: 38, 3: 33, 4: 28 };
const NAMES = ['Sol', 'Ré', 'La', 'Mi'];
const FINGERS = ['', 'index', 'majeur', 'annulaire', 'auriculaire'];

function Strings({ y, target, from, to, left = 2 }: { y: (i: number) => number; target: number[]; from: number; to: number; left?: number }) {
  return NAMES.map((name, i) => (
    <g key={name}>
      <text x={left} y={y(i) + 5} fontSize={14} fill="currentColor" opacity={target.includes(i + 1) ? 1 : 0.65} fontWeight={target.includes(i + 1) ? 700 : 400}>{name}</text>
      <line x1={from} x2={to} y1={y(i)} y2={y(i)} stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.2 + i * 0.9} />
    </g>
  ));
}

/** La main droite sur les cordes, vue comme dans la tablature : la plus grosse corde est en bas. */
function RightHand({ d }: { d: Right }) {
  const top = d.corde === 1 ? 50 : d.corde === 2 ? 24 : 0;
  const y = (i: number) => top + 18 + i * 29;
  const string = y(d.corde - 1);
  const thumb = d.pouce === 'micro' ? y(3) + 39 : y(d.pouce - 1);
  const look = (on: boolean) => ({ className: on ? 'fill-accent' : 'fill-bg', stroke: 'currentColor', strokeWidth: on ? 3 : 1.2, strokeOpacity: on ? 1 : 0.5 });
  return (
    <svg viewBox={`0 0 300 ${y(3) + 71}`} className="w-full max-w-[300px] text-white" role="img" aria-label={`Main droite, corde de ${NAMES[d.corde - 1]} : ${d.montre === 'silence' ? 'les doigts reposent sur la corde' : `${d.montre} mis en avant`}. Pouce posé ${d.pouce === 'micro' ? 'sur le micro' : `sur la corde de ${NAMES[d.pouce - 1]}`}.`}>
      <rect x={50} y={y(0) - 14} width={236} height={168} rx={12} className="fill-surface" stroke="currentColor" strokeOpacity={0.25} />
      <text x={276} y={y(3) + 57} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.6}>micro</text>
      <Strings y={y} target={[d.corde]} from={36} to={298} />
      <ellipse cx={92} cy={thumb} rx={31} ry={16} {...look(d.montre === 'pouce')} />
      <text x={92} y={thumb + 5} fontSize={14} fontWeight={700} textAnchor="middle" fill="currentColor">pouce</text>
      {([['index', 168], ['majeur', 232]] as const).map(([who, x]) => {
        const on = d.montre === who || d.montre === 'silence';
        return (
          <g key={who}>
            <rect x={x - 28} y={string - (d.montre === 'silence' ? 44 : 54)} width={56} height={52} rx={26} {...look(on)} />
            <text x={x} y={string - (d.montre === 'silence' ? 13 : 23)} fontSize={14} fontWeight={700} textAnchor="middle" fill="currentColor">{who}</text>
            {d.montre === who && <path d={`M${x} ${string + 5} v19 m-7 -8 l7 8 l7 -8`} fill="none" className="stroke-accent-ink" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}
          </g>
        );
      })}
    </svg>
  );
}

/** Les trois endroits où jouer, du manche au chevalet. */
function Zones({ at }: { at: number }) {
  const y = (i: number) => 18 + i * 29;
  return (
    <svg viewBox="0 0 300 150" className="w-full max-w-[300px] text-white" role="img" aria-label={`Endroit où jouer : ${['près du manche', 'au milieu', 'près du chevalet'][at]}`}>
      {['manche', 'milieu', 'chevalet'].map((name, i) => (
        <g key={name}>
          <rect x={40 + i * 87} y={4} width={82} height={116} rx={10} className={i === at ? 'fill-accent' : 'fill-surface'} stroke="currentColor" strokeOpacity={0.3} />
          <text x={81 + i * 87} y={141} fontSize={14} textAnchor="middle" fill="currentColor" fontWeight={i === at ? 700 : 400}>{name}</text>
        </g>
      ))}
      <Strings y={y} target={[]} from={36} to={298} />
    </svg>
  );
}

/** Un petit bout de manche : le chiffre est le doigt, les cases pleines sont celles du moment. */
export function LeftHand({ d }: { d: Neck }) {
  const frets = d.notes.map((n) => n.case);
  const low = Math.max(1, Math.min(...frets));
  const count = Math.max(4, Math.max(...frets) - low + 1);
  const cell = 256 / count;
  const x = (f: number) => (f === 0 ? 30 : 40 + (f - low + 0.5) * cell);
  const y = (i: number) => 20 + i * 32;
  const active = d.montre.map((i) => d.notes[i]);
  const [a, b] = active;
  // Une corde à vide se dessine avant la première case : il faut un peu de place entre elle et le nom de la corde.
  const room = d.notes.some((n) => n.case === 0) ? 20 : 0;
  return (
    <svg viewBox={`${-room} 0 ${300 + room} 146`} className="w-full max-w-[300px] text-white" role="img" aria-label={active.map((n) => `corde de ${NAMES[n.corde - 1]}, case ${n.case}, ${FINGERS[n.doigt]}`).join(' ; ')}>
      <Strings y={y} target={active.map((n) => n.corde)} from={40} to={296} left={2 - room} />
      {Array.from({ length: count + 1 }, (_, i) => (
        <g key={i}>
          <line x1={40 + i * cell} x2={40 + i * cell} y1={y(0)} y2={y(3)} stroke="currentColor" strokeOpacity={0.3} />
          {i < count && <text x={x(low + i)} y={142} fontSize={13} textAnchor="middle" fill="currentColor" opacity={active.some((n) => n.case === low + i) ? 1 : 0.65}>{count > 5 ? low + i : `case ${low + i}`}</text>}
        </g>
      ))}
      {d.lien && a && b && <path d={`M${x(a.case)} ${y(a.corde - 1) - 17} Q${(x(a.case) + x(b.case)) / 2} ${y(a.corde - 1) - (d.lien === 'arc' ? 38 : 17)} ${x(b.case)} ${y(b.corde - 1) - 17}`} fill="none" className="stroke-accent-ink" strokeWidth={3} strokeLinecap="round" strokeDasharray={d.lien === 'deplace' ? '2 7' : undefined} />}
      {d.notes.map((n, i) => {
        const on = d.montre.includes(i);
        return (
          <g key={i}>
            <circle cx={x(n.case)} cy={y(n.corde - 1)} r={14} className={on ? 'fill-accent' : 'fill-bg'} stroke={fingerColor(n.doigt)} strokeWidth={on ? 4 : 2} />
            <text x={x(n.case)} y={y(n.corde - 1) + 5} fontSize={14} fontWeight={700} textAnchor="middle" fill="currentColor">{n.doigt || '0'}</text>
          </g>
        );
      })}
    </svg>
  );
}

const LETTERS: Record<number, string> = { 0: 'Do', 2: 'Ré', 4: 'Mi', 5: 'Fa', 6: 'Fa#', 7: 'Sol', 9: 'La', 11: 'Si' };
const STAFF = 210;
/** Où se place chaque note sur la portée, avec son nom dessous. */
function Staff({ d }: { d: Extract<Drawing, { type: 'portee' }> }) {
  const wide = d.notes.length > 6 ? 300 : STAFF;
  const at = d.notes.map((_, i) => (i + 0.5) / d.notes.length);
  return (
    <div className="max-w-[340px]">
      <ScoreStrip notes={d.notes.map((midi) => ({ valeur: 4, midi }))} at={at} beats={d.notes.map(() => 4)} active={d.montre} width={wide} numbered />
      <ol className="flex" style={{ paddingLeft: `${(SCORE_MARGIN / wide) * 100}%` }}>
        {d.notes.map((midi, i) => <li key={midi} className={`flex-1 text-center ${d.notes.length > 6 ? 'text-sm' : 'text-base'} ${d.montre.includes(i) ? 'font-bold text-accent-ink' : 'text-muted'}`}>{LETTERS[midi % 12]}</li>)}
      </ol>
    </div>
  );
}

const ORIENTATION = 'Comme dans la tablature, la corde la plus grosse est en bas du dessin. Sur ta basse, c’est celle qui est la plus près de ton visage.';
const HELP: Record<Drawing['type'], string> = {
  droite: ORIENTATION,
  zone: 'Le manche est à gauche du dessin. Le chevalet, à droite, est la pièce de métal où les cordes s’attachent.',
  manche: 'Main gauche. Le chiffre est le doigt : 1 index, 2 majeur, 3 annulaire, 4 auriculaire. La corde la plus grosse est en bas.',
  portee: 'On compte les lignes de bas en haut. Plus la note est haute sur la portée, plus le son est aigu.',
  rythme: 'Case vive : tu joues. Case foncée : la note dure. Case noire : silence.',
  grille: 'Une case par mesure. On lit de gauche à droite, ligne après ligne.',
  nuance: 'Plus la barre est haute, plus tu joues fort. Les lettres sont celles de la partition.',
  oreille: 'Écoute autant de fois que tu veux. Les ronds sont les notes possibles.',
  suite: '',
  slap: '',
};
const SLAPS = /^(S|P|MG|↑)$/;
/** Pouce ou index : le son n'est pas le même. */
const timbreOf = (mot: string | null) => (mot === 'S' || mot === '↑' ? { timbre: 'slap' as const } : mot === 'P' ? { timbre: 'pop' as const } : {});

/** Toutes les mesures de l'exercice, avec celles qu'on regarde : on voit que c'est un extrait, et pourquoi. */
function Extract({ numeros, total, pourquoi }: NonNullable<Sequence['extrait']>) {
  const names = `${numeros.slice(0, -1).join(', ')} et ${numeros.at(-1)}`;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
      <p className="text-base font-semibold text-white">Extrait : les mesures {names}, sur {total}</p>
      <div className={`flex w-full gap-1 ${total > 12 ? 'max-w-[440px]' : 'max-w-[300px]'}`} aria-hidden="true">
        {Array.from({ length: total }, (_, i) => <span key={i} className={`flex h-7 flex-1 items-center justify-center rounded text-sm ${numeros.includes(i + 1) ? 'bg-accent font-bold text-white' : 'bg-bg text-muted'}`}>{i + 1}</span>)}
      </div>
      <p className="w-full text-base leading-relaxed text-ink">{pourquoi}</p>
    </div>
  );
}

/** Un geste appris en quelques étapes, une seule idée à la fois, puis enchaîné. */
export function GestureGuide({ steps, sequence, at: shown }: { steps: Gestures; sequence: Sequence; /** En séance, c'est l'écran qui choisit le geste : le guide n'a alors pas ses propres boutons. */ at?: number }) {
  const [own, setAt] = useState(0);
  const at = shown ?? own;
  const [cell, setCell] = useState<number | null>(null);
  const stop = useRef<() => void>(() => {});
  // Changer de geste coupe le son du précédent.
  useEffect(() => () => { stop.current(); setCell(null); }, [at]);
  const { titre, texte, dessin } = steps[at];
  const notes = sequence.mesures.flat();
  // À 6/8, le pied tape deux fois : sur 1 et sur 4.
  const six = sequence.signature?.[1] === 8;
  const short = notes.some((n) => n.duree < 1);
  // Trois mesures de quatre notes au plus : côte à côte, avec des lettres à la place des mots.
  const three = shown !== undefined && sequence.mesures.length === 3 && sequence.mesures.every((b) => b.length <= 4);
  const strip = three ? 250 : 360;
  const initials = (short || three) && notes.some((n) => n.mot === 'index');
  // Des croches tiennent sur deux colonnes si l'étiquette n'est qu'une lettre ou un chiffre.
  const small = notes.every((n) => (!n.nom || n.mot === null) && (initials || n.mot === null || n.mot.length <= 3));
  const silent = dessin.type === 'droite' && (dessin.montre === 'pouce' || dessin.montre === 'silence');

  const listen = () => {
    stop.current();
    const force = dessin.son === 'doux' ? 0.4 : dessin.son === 'fort' ? 1.6 : 1;
    const seconds = dessin.son === 'court' ? 0.28 : 1.1;
    if (dessin.type === 'slap') {
      const pop = dessin.montre === 'tire' || dessin.montre === 'claque';
      const muet = dessin.son === 'toc' || dessin.montre === 'gauche' || dessin.montre === 'tape';
      const sec = (at: number) => ({ ...toc(at), timbre: 'toc' as const });
      stop.current = playSounds(muet ? [sec(0), sec(0.6)] : [{ midis: [OPEN[dessin.corde] + (pop ? 2 : 0)], at: 0, seconds: dessin.son === 'long' ? 2.2 : 0.9, timbre: pop ? 'pop' : 'slap' }, ...(dessin.son === 'puis toc' ? [sec(0.5)] : [])]);
    } else if (dessin.son === 'toc') stop.current = playSounds([toc(0), toc(0.6)]);
    else if (dessin.type === 'droite') stop.current = playSounds([{ midis: [OPEN[dessin.corde]], at: 0, seconds, force }]);
    else if (dessin.type === 'portee') stop.current = playSounds((dessin.montre.length ? dessin.montre : dessin.notes.map((_, i) => i)).map((i, k) => ({ midis: [dessin.notes[i]], at: k * 0.9, seconds: 0.85 })));
    else if (dessin.type === 'rythme') stop.current = playSounds(soundsOf(dessin.temps, sequence.noire, 0).sounds);
    else if (dessin.type === 'grille') stop.current = playSounds(dessin.montre.map((bar, k) => ({ midis: [gridMidi(dessin.accords[bar])], at: k * 0.8, seconds: 0.75 })));
    else if (dessin.type === 'nuance') stop.current = playSounds(dessin.montre.flatMap((i, k) => [0, 1].map((r) => ({ midis: [33], at: (k * 2 + r) * 0.5, seconds: 0.45, force: NUANCES[i].force }))));
    else if (dessin.type === 'oreille') stop.current = playSounds(earMidis(dessin).map((midi, k) => ({ midis: [midi], at: k * 0.9, seconds: 0.85 })));
    else if (dessin.type === 'zone') stop.current = playSounds([{ midis: [33], at: 0, seconds, force, timbre: dessin.son === 'court' ? 'rond' : (['rond', 'normal', 'clair'] as const)[dessin.montre] }]);
    else if (dessin.type === 'manche') {
      const midis = dessin.montre.map((i) => OPEN[dessin.notes[i].corde] + dessin.notes[i].case);
      // Notes liées ou glissées : une seule attaque, et le son passe de l'une à l'autre sans s'arrêter.
      if ((dessin.lien === 'arc' || dessin.lien === 'glisse') && midis.length > 1) stop.current = playSounds([{ midis: [midis[0]], at: 0, seconds: midis.length * 0.8 + 0.3, suite: midis.slice(1).map((midi, k) => ({ midi, at: (k + 1) * 0.8, glisse: dessin.lien === 'glisse' })) }]);
      else {
        // La main se déplace : on entend le silence entre les deux notes.
        const step = dessin.lien === 'deplace' ? 1.2 : 0.8;
        stop.current = playSounds([...midis.map((midi, k) => ({ midis: [midi], at: k * step, seconds: dessin.son === 'court' ? 0.28 : 0.75, force })), ...(dessin.son === 'puis toc' ? [toc(midis.length * step)] : [])]);
      }
    }
    else {
      // Une case par note : on suit la case, et le clic marque les temps.
      let t = 0;
      const sounds: (TimedSound & { i?: number })[] = notes.flatMap((n, i) => {
        // Une note étouffée : la corde à vide, si courte et si douce qu'on n'entend qu'un « toc ».
        const etouffee = n.midi === null && !n.silence && n.corde !== undefined;
        // Une note tenue ou liée ne se rejoue pas : c'est la précédente qui continue.
        const tenue = i > 0 && (n.tenue || notes[i - 1].lie);
        let long = n.duree;
        const suite: NonNullable<TimedSound['suite']> = [];
        if (!tenue) for (let j = i + 1; j < notes.length && (notes[j].tenue || notes[j - 1].lie); j++) {
          if (notes[j - 1].lie && notes[j].midi) suite.push({ midi: notes[j].midi!, at: long * sequence.noire, glisse: Boolean(notes[j - 1].glisse) });
          long += notes[j].duree;
        }
        const s = { midis: tenue || etouffee ? [] : n.midi ? [n.midi] : [], at: t * sequence.noire, seconds: etouffee ? 0.04 : Math.max(0.14, long * sequence.noire * 0.92), i, ...timbreOf(n.mot), ...(suite.length ? { suite } : {}), ...(etouffee ? { toc: true } : n.nuance ? { force: forceOf(n.nuance) } : {}) };
        t += n.duree;
        return [s];
      });
      for (let k = 0; k < t - 1e-6; k += six ? 1.5 : 1) sounds.push({ midis: [], at: k * sequence.noire, seconds: 0.05, clic: true });
      stop.current = playSounds(sounds, (k) => { const i = sounds[k].i; if (i !== undefined) setCell(i); });
    }
  };
  const last = at === steps.length - 1;
  // Plus de deux mesures : l'explication passe au-dessus, pour rester à l'écran.
  const textFirst = dessin.type === 'suite' && (shown !== undefined || sequence.mesures.length > 2);
  // En séance, l'explication est à côté du dessin : tout tient à l'écran.
  const lesson = sequence.mesures.length === 0;
  const beside = lesson || (shown !== undefined && dessin.type !== 'suite');
  const words = shown !== undefined && dessin.type === 'suite' ? <p className="text-lead leading-relaxed text-ink" role="status">{texte}</p> : (
    <div className="mt-3 rounded-xl bg-bg px-4 py-3" role="status">
      {shown === undefined && <p className="text-sm text-muted">{sequence.portee ? 'Étape' : lesson ? '' : 'Geste'} {at + 1} sur {steps.length}</p>}
      {shown === undefined && <p className="my-1 text-lead font-bold text-white">{titre}</p>}
      <p className="text-lead leading-relaxed text-ink">{texte}</p>
    </div>
  );
  const number = (m: number) => sequence.extrait?.numeros[m] ?? m + 1;
  let seen = 0;
  let before = 0;

  return (
    <section className={`rounded-xl bg-raised p-4 ${shown === undefined ? 'sm:p-5' : 'sm:pt-2'}`} aria-label="Le geste, étape par étape">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <h2 className="text-section font-bold text-white">{shown !== undefined ? titre : sequence.portee ? 'La portée, étape par étape' : lesson ? 'Un par un, dans l’ordre' : 'Le geste, étape par étape'}</h2>
        {!silent && <button type="button" className="btn btn-quiet" onClick={listen}><Volume2 className="h-5 w-5" /> Écouter</button>}
      </div>
      {textFirst && words}
      {dessin.type === 'suite' ? (
        <>
          {sequence.extrait && <Extract {...sequence.extrait} />}
          <div className={`${shown === undefined ? 'mt-3' : 'mt-2'} grid gap-x-5 gap-y-4 ${three ? 'sm:grid-cols-3' : sequence.mesures.every((b) => b.length <= (small ? 12 : 5)) ? 'sm:grid-cols-2' : 'max-w-[560px]'}`}>
            {sequence.mesures.map((bar, m) => {
              const first = before; before += bar.length;
              const long = bar.reduce((s, n) => s + n.duree, 0);
              // Un temps se compte en deux, « 1 et », en trois, « 1-o-let », ou en quatre, « 1 e et a ».
              const parts = bar.some((n) => n.triolet) || (notes.some((n) => n.triolet) && bar.every((n) => n.duree % 1 === 0)) ? 3 : notes.some((n) => n.valeur === 0.25) ? 4 : 2;
              let t = 0;
              const at = bar.map((n) => { const x = (t + Math.min(n.duree, sequence.compte && n.duree < 4 ? 1 / parts : 1) / 2) / long; t += n.duree; return x; });
              return (
              <div key={m}>
                <p className="mb-1 text-sm text-muted">Mesure {number(m)}{bar[0].nuance && bar.every((n) => !n.nuance || n.nuance === bar[0].nuance) ? ` : ${nameOf(bar[0].nuance)}` : ''}</p>
                <ScoreStrip notes={bar} at={at} beats={six ? [1.5, 1.5] : Array.from({ length: Math.round(long) }, () => 1)} signature={number(m) === 1 ? sequence.signature ?? [4, 4] : undefined} active={cell === null ? [] : [cell - first]} tab={!sequence.portee} beside={notes} width={strip} sharp={sequence.armure} />
                <ol className={`mt-1 flex ${bar.length > 8 ? 'gap-0.5' : 'gap-1'}`} style={{ paddingLeft: `${(SCORE_MARGIN / strip) * 100}%` }}>
                  {bar.map((n, k) => {
                    const i = seen++;
                    return <li key={k} style={{ flex: n.duree, ...(/^[1-4]$/.test(n.mot ?? '') ? { background: fingerColor(Number(n.mot)), color: 'var(--color-paper-ink)' } : {}) }} className={`flex ${shown === undefined ? 'h-12' : parts > 2 ? 'h-9' : 'h-10'} min-w-0 items-center justify-center rounded-lg border-2 ${sequence.portee && n.duree < 0.5 ? 'text-[11px]' : 'text-base'} font-bold ${cell === i ? 'border-white' : SLAPS.test(n.mot ?? '') && n.midi === null ? 'border-dashed border-white/70' : 'border-transparent'} ${SLAPS.test(n.mot ?? '') && n.midi === null ? 'bg-bg text-white' : n.tenue ? 'bg-accent/35' : n.mot === null ? 'bg-bg text-muted' : n.mot === 'majeur' || n.mot === 'toc' || n.mot === 'P' ? 'bg-accent/45 text-white' : 'bg-accent text-white'}`}>{n.mot === null ? n.nom ?? (n.duree < 1 ? '–' : 'chut') : initials && !(three && n.duree >= 2) ? n.mot.charAt(0).replace('t', 'toc') : n.nom ? <span className="text-center leading-tight">{n.nom}{n.mot !== '0' && <span className="block text-xs font-semibold">doigt {n.mot}</span>}</span> : n.mot}</li>;
                  })}
                </ol>
                {bar.some((n) => n.degre) && (
                  <ol className="flex gap-1 text-center text-base font-bold leading-5 text-white" aria-label="Les numéros des notes" style={{ paddingLeft: `${(SCORE_MARGIN / strip) * 100}%` }}>
                    {bar.map((n, k) => <li key={k} className="min-w-0" style={{ flex: n.duree }}>{n.degre}</li>)}
                  </ol>
                )}
                {sequence.compte && (
                  <ol className="flex text-center text-sm leading-4" aria-label="Le compte" style={{ paddingLeft: `${(SCORE_MARGIN / strip) * 100}%` }}>
                    {Array.from({ length: Math.round(long) * parts }, (_, k) => { let from = 0; const on = bar.some((n) => { const here = !n.silence && !n.tenue && Math.abs(from - k / parts) < 0.01; from += n.duree; return here; }); return <li key={k} className={`min-w-0 flex-1 ${parts === 4 ? 'text-[12px]' : parts === 3 ? 'text-sm' : ''} ${on ? 'font-bold text-white' : 'text-muted'}`}>{six ? k + 1 : k % parts ? (parts === 4 ? ['e', 'et', 'a'][(k % 4) - 1] : parts === 3 ? ['o', 'let'][(k % 3) - 1] : 'et') : k / parts + 1}</li>; })}
                  </ol>
                )}
              </div>
              );
            })}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted">{sequence.portee ? 'En haut, la portée. Dessous, ' : 'De haut en bas : la portée, la tablature, puis '}{notes.some((n) => /^(Do|Ré|Mi|Fa|Sol|La|Si)/.test(n.mot ?? '')) ? 'le nom de la note' : notes.some((n) => n.nom && n.mot !== null) ? 'le nom de la note et ton doigt' : notes.some((n) => SLAPS.test(n.mot ?? '')) ? 'le geste' : 'ton doigt'}. {sequence.portee ? '' : 'C’est la même mesure, écrite de trois façons.'}{sequence.extrait ? ` Ensuite, tu joueras les ${sequence.extrait.total} mesures dans l’ordre.` : ''}</p>
          {notes.some((n) => n.degre) && <p className="mt-1 text-sm text-muted">Sous les cases : le numéro de chaque note.{notes.some((n) => n.degre?.startsWith('(')) ? ' Entre parenthèses : une note de passage.' : ''}{notes.some((n) => n.degre === '→') ? ' Flèche : une approche.' : notes.some((n) => n.degre?.startsWith('(')) ? '' : ' 1 est la note de départ.'}</p>}
          {notes.some((n) => n.tenue) && <p className="mt-1 text-sm text-muted">Case pâle : la note d’avant continue, ne la rejoue pas.</p>}
          {notes.some((n) => n.lie) && <p className="mt-1 text-sm text-muted">{[notes.some((n) => n.lie && !n.glisse) && 'Arc : la main droite ne rejoue pas la deuxième note.', notes.some((n) => n.glisse) && 'Trait penché : le doigt glisse.'].filter(Boolean).join(' ')}</p>}
          {notes.some((n) => SLAPS.test(n.mot ?? '')) && <p className="mt-1 text-sm text-muted">S : le pouce frappe. P : l’index tire.{notes.some((n) => n.mot === 'MG') ? ' MG : la main gauche tape.' : ''}{notes.some((n) => n.mot === '↑') ? ' Flèche : le pouce remonte.' : ''}{notes.some((n) => SLAPS.test(n.mot ?? '') && n.midi === null) ? ' Contour en pointillé : un toc.' : ''} Un chiffre : le doigt de la main gauche.</p>}
          {initials && <p className="mt-2 text-sm text-muted">i = index, m = majeur (main droite).</p>}
          {!initials && !notes.some((n) => SLAPS.test(n.mot ?? '')) && !notes.some((n) => n.nom && n.mot !== null) && notes.some((n) => /^[0-4]$/.test(n.mot ?? '')) && <p className="mt-2 text-sm text-muted">Doigts de la main gauche : 1 index, 2 majeur, 3 annulaire, 4 auriculaire{notes.some((n) => n.mot === '0') ? ', 0 corde à vide' : ''}.</p>}
        </>
      ) : (
        <div className="mt-2 sm:flex sm:items-center sm:gap-5">
          <div className="sm:w-[300px] sm:shrink-0">{dessin.type === 'slap' ? <SlapDraw d={dessin} /> : dessin.type === 'droite' ? <RightHand d={dessin} /> : dessin.type === 'oreille' ? <EarTry key={at} d={dessin} /> : dessin.type === 'zone' ? <Zones at={dessin.montre} /> : dessin.type === 'portee' ? <Staff d={dessin} /> : dessin.type === 'nuance' ? <NuanceSteps active={dessin.montre} /> : dessin.type === 'grille' ? <GridCells grille={dessin.accords} active={dessin.montre} numeros={dessin.numeros} /> : dessin.type === 'rythme' ? <RhythmStrip bar={dessin.temps} notes={dessin.notes} /> : <LeftHand d={dessin} />}</div>
          <div className="min-w-0 flex-1">
          {beside && words}
          <p className="mt-2 text-sm leading-relaxed text-muted">{dessin.type === 'grille' && dessin.numeros ? 'Une case par mesure. Le petit chiffre est le numéro de l’accord.' : dessin.type === 'slap' ? slapHelp(dessin) : HELP[dessin.type]}{dessin.type === 'rythme' && dessin.temps.some((b) => b.cases.some((c) => c.toc)) ? ' Contour en pointillé : note étouffée, écrite avec une croix.' : ''}{dessin.type === 'manche' && dessin.notes.some((n) => n.case === 0) ? ' 0 : corde à vide, sans doigt.' : ''}{dessin.type === 'manche' && dessin.lien ? { arc: ' Arc : la deuxième note sonne sans la main droite.', glisse: ' Trait : le doigt glisse sans quitter la corde.', deplace: ' Pointillé : la main se déplace, rien ne sonne.' }[dessin.lien] : ''}</p>
          </div>
        </div>
      )}
      {!textFirst && !beside && words}
      {shown === undefined && <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-quiet" disabled={at === 0} onClick={() => setAt(at - 1)}><ArrowLeft className="h-5 w-5" /> {sequence.portee ? 'Étape d’avant' : lesson ? 'Celui d’avant' : 'Geste d’avant'}</button>
        <button type="button" className="btn btn-primary" onClick={() => setAt(last ? 0 : at + 1)}>{last ? 'Revoir depuis le début' : lesson ? 'La suite' : sequence.portee ? 'Étape d’après' : 'Geste suivant'} <ArrowRight className="h-5 w-5" /></button>
      </div>}
    </section>
  );
}
