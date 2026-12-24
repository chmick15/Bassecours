import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { BassTunerStrip } from '../../components/BassTunerStrip';
import { playBassReferenceMidi } from '../../lib/bassTonePlayer';

const KEY = 'basscours_premiers_pas_v1';
const PAGE_KEY = 'basscours_premiers_pas_page_v1';
export function starterDone(): boolean {
  try {
    return window.localStorage.getItem(KEY) === 'fait';
  } catch {
    return false;
  }
}

/** Basse couchée, tête à gauche. Les numéros renvoient à la liste sous le dessin. */
function BassDrawing() {
  const strings = [96, 88, 80, 72];
  const mark = (n: number, x: number, y: number) => (
    <g key={n}>
      <circle cx={x} cy={y} r="12" fill="var(--color-accent)" />
      <text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">{n}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 640 170" className="w-full" role="img" aria-label="Dessin d’une basse : mécaniques et tête à gauche, manche au centre, corps à droite avec le micro et le chevalet">
      <path d="M430 60 C450 15 500 30 520 38 C560 20 620 30 620 84 C620 140 560 150 520 132 C500 140 450 152 430 108 Z" fill="var(--color-raised)" stroke="var(--color-control)" strokeWidth="2" />
      <path d="M20 66 L92 66 L92 102 L20 102 Q8 84 20 66 Z" fill="var(--color-raised)" stroke="var(--color-control)" strokeWidth="2" />
      <rect x="92" y="66" width="352" height="36" fill="var(--color-surface)" stroke="var(--color-control)" strokeWidth="2" />
      {[132, 170, 206, 240, 272, 302, 330, 356, 380, 402].map((x) => <line key={x} x1={x} x2={x} y1="66" y2="102" stroke="var(--color-control)" strokeWidth="2" />)}
      {[30, 46, 62, 78].map((x) => <rect key={x} x={x - 4} y="104" width="8" height="12" rx="2" fill="var(--color-muted)" />)}
      <rect x="496" y="62" width="22" height="44" rx="4" fill="var(--color-bg)" stroke="var(--color-control)" />
      <rect x="576" y="62" width="12" height="44" rx="2" fill="var(--color-muted)" />
      {strings.map((y, i) => <line key={y} x1={24 + i * 4} x2="580" y1={y} y2={y} stroke="var(--color-ink)" strokeWidth={3 - i * 0.6} />)}
      {mark(1, 54, 134)}{mark(2, 151, 46)}{mark(3, 206, 122)}{mark(4, 507, 124)}{mark(5, 582, 124)}
    </svg>
  );
}

const TAB: [string, (number | null)[], number][] = [
  ['Sol', [null, null, null, null], 43], ['Ré', [null, null, null, 0], 38], ['La', [null, null, 0, null], 33], ['Mi', [0, 3, null, null], 28],
];

function TabDrawing() {
  return (
    <div className="overflow-x-auto rounded-xl bg-surface p-4">
      <table className="w-full min-w-[300px] text-base">
        <tbody>
          {TAB.map(([name, frets, open]) => (
            <tr key={name}>
              <th scope="row" className="w-14 text-left font-semibold text-muted">{name}</th>
              {frets.map((f, i) => (
                <td key={i} className="relative h-12 text-center">
                  <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px bg-control" />
                  {f !== null && (
                    <button type="button" onClick={() => playBassReferenceMidi(open + f, 0.85, 0.8)} aria-label={`Écouter la corde de ${name}, case ${f}`} className="relative h-11 w-11 rounded-lg bg-surface text-[18px] font-bold text-white hover:bg-raised">{f}</button>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const PAGES: { title: string; body: ReactNode }[] = [
  {
    title: 'Ta basse',
    body: (
      <>
        <BassDrawing />
        <ol className="list-inside list-decimal space-y-2">
          <li><strong className="text-white">Mécaniques</strong> : elles tendent ou détendent les cordes, pour accorder.</li>
          <li><strong className="text-white">Case</strong> : l’espace entre deux barrettes. La case 1 est la plus proche de la tête.</li>
          <li><strong className="text-white">Frettes</strong> : les barrettes de métal sur le manche.</li>
          <li><strong className="text-white">Micro</strong> : il capte les cordes. Ton pouce droit s’y pose.</li>
          <li><strong className="text-white">Chevalet</strong> : il tient les cordes sur le corps.</li>
        </ol>
        <p>De la corde la plus épaisse à la plus fine : <strong className="text-white">Mi, La, Ré, Sol</strong>. « Grave » veut dire corde épaisse, pas « en bas » : quand tu joues, le Mi grave est en haut, près de ton visage.</p>
        <p className="text-muted">Si ta basse est faite pour jouer en gaucher, inverse main droite et main gauche dans tout le cours.</p>
      </>
    ),
  },
  {
    title: 'T’installer',
    body: (
      <ul className="list-inside list-disc space-y-3">
        <li><strong className="text-white">Assis</strong>, sur une chaise sans accoudoirs, dos droit, les deux pieds au sol.</li>
        <li>Pose la basse sur ta cuisse droite, avec la tête de l’instrument un peu plus haute que le corps.</li>
        <li><strong className="text-white">Garde la sangle même assis.</strong> Règle-la pour que la basse soit à la même hauteur debout et assis.</li>
        <li>Lâche le manche de la main gauche : la basse ne doit pas tomber. Ta main gauche joue, elle ne porte pas.</li>
        <li>Épaules basses, poignets presque droits.</li>
        <li><strong className="text-white">Son</strong> : baisse le volume avant de brancher, puis monte doucement. Avec un casque, garde un volume modéré. Sans ampli, tu peux déjà travailler dans une pièce calme.</li>
      </ul>
    ),
  },
  {
    title: 'T’accorder',
    body: (
      <>
        <p>Joue une seule corde, laisse-la sonner et regarde l’accordeur. Commence par la plus épaisse : elle doit donner Mi.</p>
        <ul className="list-inside list-disc space-y-2">
          <li>Suis la corde du doigt jusqu’à sa mécanique, pour ne pas tourner la mauvaise.</li>
          <li>Tourne très peu à la fois, en rejouant la corde. Si l’aiguille s’éloigne, tourne dans l’autre sens.</li>
          <li>Si tu dépasses, redescends un peu trop bas, puis remonte jusqu’à la note.</li>
          <li>Si une corde devient très dure alors que la note est encore loin, arrête : vérifie que c’est la bonne corde.</li>
        </ul>
        <BassTunerStrip open expectedNote={null} isRest={false} />
      </>
    ),
  },
  {
    title: 'La main droite',
    body: (
      <>
        <ol className="list-inside list-decimal space-y-3">
          <li>Pose le pouce sur la corde de Mi, sans appuyer.</li>
          <li>Pose l’index sur la corde de La, puis traverse-la doucement. Il s’arrête contre la corde de Mi.</li>
          <li>Refais le même geste avec le majeur.</li>
          <li>Alterne : <strong className="text-white">index, majeur, index, majeur</strong>. Dis-le à voix haute.</li>
          <li>Pour jouer la corde de Mi, pose le pouce sur le bord du micro : le doigt s’arrête contre lui.</li>
        </ol>
        <p><strong className="text-white">À toi :</strong> 4 notes sur chaque corde, sans vitesse. Cherche des notes de même volume.</p>
        <p>Une autre corde continue de sonner ? Pose dessus les doigts de la main gauche, à plat, sans appuyer.</p>
      </>
    ),
  },
  {
    title: 'La main gauche',
    body: (
      <>
        <ol className="list-inside list-decimal space-y-3">
          <li>Pouce derrière le manche, à peu près en face du majeur.</li>
          <li>Pose un doigt sur la corde de Mi, à la case 3, <strong className="text-white">juste derrière la frette</strong> du côté du corps.</li>
          <li>Joue et appuie de moins en moins, jusqu’à ce que la note frise : la corde grésille contre le métal. Puis appuie juste un peu plus : c’est la bonne force.</li>
        </ol>
        <p><strong className="text-white">Normal au début :</strong> le bout des doigts un peu sensible, une main vite fatiguée. Fais une pause.</p>
        <p><strong className="text-white">À ne pas ignorer :</strong> une douleur dans le poignet, le bras ou l’épaule, un engourdissement, des picotements. Arrête-toi. Si cela revient, consulte un professionnel de santé.</p>
      </>
    ),
  },
  {
    title: 'Lire une tablature',
    body: (
      <>
        <p>4 lignes, une par corde. <strong className="text-white">La ligne du bas est le Mi grave.</strong> Le chiffre indique la case. On lit de gauche à droite.</p>
        <TabDrawing />
        <p>Ici : Mi à vide (0), Mi case 3, La à vide, Ré à vide. Touche chaque chiffre pour l’entendre, puis joue-le sur ta basse.</p>
        <p><strong className="text-white">0 = corde à vide</strong> : la main gauche n’appuie nulle part.</p>
        <p className="text-muted">Tu peux commencer. Dans ta première séance, tu joueras déjà avec une batterie et un clavier, sur les 4 cordes à vide.</p>
      </>
    ),
  },
];

/** Leçon à faire une fois, avant la première séance. Reste disponible dans les outils. */
export function StarterGuide({ onDone, lastLabel }: { onDone: () => void; lastLabel: string }) {
  const [page, setPage] = useState(() => {
    try {
      return Math.min(PAGES.length - 1, Number.parseInt(window.localStorage.getItem(PAGE_KEY) ?? '0', 10) || 0);
    } catch {
      return 0;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(PAGE_KEY, String(page));
    } catch {
      // Stockage bloqué : la leçon reprendra à la première page.
    }
    window.scrollTo({ top: 0 });
  }, [page]);
  const last = page === PAGES.length - 1;
  const next = () => {
    if (!last) return setPage(page + 1);
    try {
      window.localStorage.setItem(KEY, 'fait');
      window.localStorage.removeItem(PAGE_KEY);
    } catch {
      // Stockage bloqué : la leçon sera simplement proposée de nouveau.
    }
    onDone();
  };
  return (
    <div className="mx-auto max-w-[760px] pb-10">
      <p className="text-sm text-muted">Premiers pas · {page + 1} sur {PAGES.length}</p>
      <h1 className="mt-1 text-[26px] font-bold text-white">{PAGES[page].title}</h1>
      <div className="mt-4 space-y-5 text-[18px] leading-relaxed text-ink">{PAGES[page].body}</div>
      <div className="mt-8 flex items-center justify-between gap-2">
        <button type="button" className="btn btn-quiet -ml-2" disabled={page === 0} onClick={() => setPage(page - 1)}><ArrowLeft className="h-5 w-5" /> Précédent</button>
        <button type="button" className="btn btn-primary" onClick={next}>{last ? lastLabel : 'Suivant'}{!last && <ArrowRight className="h-5 w-5" />}</button>
      </div>
    </div>
  );
}
