import { ChevronDown, ChevronUp, Compass, ExternalLink, Play, Timer } from 'lucide-react';
import { useState } from 'react';
import {
  GLOBAL_OPEN_STRING_DRILLS,
  GlobalOpenStringDrill,
  OPEN_STRING_OPTIONS,
  OpenStringNum,
} from './alphaTexPedagogy';
import type { ActiveCourseExerciseContext } from './courseModel';
import { VERIFIED_RHYTHM_SOURCES } from './verifiedSources';

interface OpenStringRhythmLessonProps {
  onLaunchExercise: (ctx: ActiveCourseExerciseContext, initialBpm?: number) => void;
}

const METRONOME_TIPS = [
  {
    title: '1. Tous les temps (1·2·3·4)',
    detail: 'Base de départ pour vérifier que chaque note tombe exactement avec le clic, sans anticiper ni traîner (Open Music Theory).',
  },
  {
    title: '2. Backbeat (2 et 4 uniquement)',
    detail: 'Active le mode « 2 & 4 » dans le métronome : il imite la caisse claire et développe ton horloge interne (Carol Kaye).',
  },
  {
    title: '3. Temps 1 seul',
    detail: 'Une fois à l’aise, ne garde que le clic du temps 1 : ton corps porte les temps 2, 3 et 4 de façon autonome.',
  },
  {
    title: '4. Règle des 3 boucles propres',
    detail: 'N’augmente de +4 à +6 BPM qu’après 3 répétitions consécutives détendues, avec des silences coupés net.',
  },
];

const THEORY_ESSENTIALS = [
  {
    title: 'Comptage binaire (1 e & a)',
    detail: 'En mesure simple (4/4, 3/4), divise chaque temps en 2 croches (1 & 2 &) ou 4 doubles-croches (1 e & a 2 e & a) à voix haute avant de jouer.',
    source: 'Open Music Theory',
  },
  {
    title: 'Comptage ternaire (6/8, 12/8)',
    detail: 'En mesure composée, la pulsation est la noire pointée divisée en 3 croches égales (1 & a · 2 & a) — le ressenti shuffle et blues.',
    source: 'Open Music Theory',
  },
  {
    title: 'Points & liaisons',
    detail: 'Un point ajoute exactement 50 % à la valeur de la note (noire pointée = 1,5 t = 3 croches). Une liaison additionne deux notes identiques sans réattaquer.',
    source: 'musictheory.net',
  },
  {
    title: 'Main droite (I–M) & étouffement',
    detail: 'Alterne index et majeur sur chaque attaque et pose un doigt dès le début de chaque silence : la durée réelle du son crée le groove.',
    source: 'Hal Leonard (Ed Friedland)',
  },
];

function buildDrillContext(
  drill: GlobalOpenStringDrill,
  stringNum: OpenStringNum
): ActiveCourseExerciseContext {
  const meta = OPEN_STRING_OPTIONS.find((o) => o.stringNum === stringNum) ?? OPEN_STRING_OPTIONS[0];
  const step = Math.max(4, Math.round((drill.targetBpm - drill.defaultBpm) / 3));
  const paliers = [
    drill.defaultBpm,
    Math.min(drill.targetBpm, drill.defaultBpm + step),
    Math.min(drill.targetBpm, drill.defaultBpm + step * 2),
    drill.targetBpm,
  ].filter((v, i, arr) => i === 0 || v > arr[i - 1]);

  return {
    weekNum: 0,
    weekTitle: 'Atelier Rythme — Corde à vide',
    sessionId: `RYTHME-${drill.id.toUpperCase()}`,
    sessionTitle: `Corde à vide ${meta.noteFr} (${meta.letter})`,
    exerciseName: `${drill.shortLabel} — Corde ${meta.noteFr}`,
    description: drill.description,
    tablature: null,
    noteTab: `${drill.rhythmFormula} · Comptage : ${drill.counting}`,
    repetitions: '3 boucles propres par palier',
    critereReussite: `Régularité parfaite index–majeur, comptage à voix haute stable et étouffement net des silences à ${drill.targetBpm} BPM.`,
    paliers,
    activeBpm: drill.defaultBpm,
    rappelSecurite: 'Épaules basses, poignet droit souple, zéro crispation dans le pouce.',
    positionMains: `Main droite en alternance index–majeur stricte sur la corde ${meta.noteFr} à vide. Main gauche posée légèrement (sans presser) pour éviter les cordes voisines qui résonnent.`,
    alphaTex: drill.buildAlphaTex(stringNum, drill.defaultBpm),
    stageRole: 'base',
  };
}

export function OpenStringRhythmLesson({ onLaunchExercise }: OpenStringRhythmLessonProps) {
  const [expanded, setExpanded] = useState(false);
  const [selectedString, setSelectedString] = useState<OpenStringNum>(4);

  return (
    <section className="overflow-hidden rounded-xl border border-emerald-500/35 bg-[#101918]">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-emerald-500/10"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Timer className="h-4 w-4 text-emerald-300 shrink-0" />
            <h3 className="text-sm font-semibold text-white">
              Leçon &amp; Exercices Rythme — Corde à vide
            </h3>
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200">
              {GLOBAL_OPEN_STRING_DRILLS.length} exercices
            </span>
          </div>
          <p className="mt-0.5 text-xs text-emerald-100/75">
            Isole la main droite (index–majeur), le comptage et les silences sur Mi, La, Ré ou Sol avant d’ajouter la main gauche.
          </p>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-emerald-200 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-emerald-200 shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-emerald-500/25 px-4 py-4">
          {/* Open string selector + why it works */}
          <div className="flex flex-col gap-3 rounded-lg border border-emerald-500/20 bg-[#0b1312] p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <Compass className="h-3.5 w-3.5" />
                Méthode : isole d’abord le rythme
              </div>
              <p className="text-[11px] leading-relaxed text-[#c3d3d0]">
                Jouer une seule corde à vide supprime toute charge main gauche : ton cerveau entend immédiatement la durée réelle des notes, des contretemps et des silences. Dès que le motif est propre 3 fois de suite, passe aux vraies notes du morceau ou de l’exercice.
              </p>
            </div>
            <div className="shrink-0 space-y-1">
              <span className="block text-[10px] font-medium uppercase tracking-wide text-emerald-200/75">
                Corde cible
              </span>
              <div className="inline-flex rounded-md border border-emerald-500/35 bg-[#080e0d] p-0.5">
                {OPEN_STRING_OPTIONS.map((opt) => (
                  <button
                    key={opt.stringNum}
                    type="button"
                    onClick={() => setSelectedString(opt.stringNum)}
                    className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      selectedString === opt.stringNum
                        ? 'bg-emerald-600 text-white'
                        : 'text-emerald-200/80 hover:text-white'
                    }`}
                  >
                    {opt.noteFr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sourced theory essentials */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {THEORY_ESSENTIALS.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-emerald-500/20 bg-[#0b1514] p-2.5"
              >
                <div className="text-[11px] font-semibold text-white">{item.title}</div>
                <p className="mt-1 text-[11px] leading-snug text-[#bad0cc]">{item.detail}</p>
                <div className="mt-1.5 text-[9.5px] font-medium text-emerald-300/80">
                  Source : {item.source}
                </div>
              </div>
            ))}
          </div>

          {/* Metronome & counting advice */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {METRONOME_TIPS.map((tip) => (
              <div
                key={tip.title}
                className="rounded-lg border border-[#243835] bg-[#0e1716] p-2.5"
              >
                <div className="text-[11px] font-semibold text-emerald-200">{tip.title}</div>
                <p className="mt-1 text-[11px] leading-snug text-[#b7c7c4]">{tip.detail}</p>
              </div>
            ))}
          </div>

          {/* Launchable dedicated rhythm drills */}
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-4">
            {GLOBAL_OPEN_STRING_DRILLS.map((drill) => (
              <div
                key={drill.id}
                className="flex flex-col justify-between gap-2.5 rounded-lg border border-emerald-500/25 bg-[#0d1715] p-3"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-semibold text-white">{drill.shortLabel}</h4>
                    <span className="font-mono text-[10px] text-emerald-300 tabular-nums whitespace-nowrap">
                      {drill.defaultBpm}→{drill.targetBpm} BPM
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-emerald-200/90">
                    {drill.rhythmFormula}
                  </div>
                  <p className="text-[11px] leading-snug text-[#b2c2bf]">{drill.description}</p>
                  <div className="pt-0.5 text-[10px] text-emerald-200/75">
                    Comptage : <span className="font-mono text-white/90">{drill.counting}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchExercise(buildDrillContext(drill, selectedString), drill.defaultBpm)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-emerald-600/90 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Travailler ({OPEN_STRING_OPTIONS.find((o) => o.stringNum === selectedString)?.noteFr})
                </button>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-emerald-100/70">
            Astuce : dans n’importe quel morceau importé, ouvre le bouton <span className="font-semibold text-white">Cordes à vide</span> au-dessus de la tablature pour convertir <span className="font-semibold text-white">8 mesures</span> ou le <span className="font-semibold text-white">morceau entier</span> sur une corde à vide, ou clique sur <span className="font-semibold text-white">Écrire rythme</span> pour l’éditer note par note.
          </p>

          {/* Verified sources */}
          <div className="rounded-lg border border-emerald-500/20 bg-[#09100f] p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-200/80">
              Références pédagogiques vérifiées
            </div>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {VERIFIED_RHYTHM_SOURCES.map((src) => (
                <a
                  key={src.id}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-emerald-500/25 bg-[#0e1a18] px-2 py-1 text-[10px] text-emerald-100/90 transition-colors hover:border-emerald-400 hover:text-white"
                  title={src.focus}
                >
                  {src.title}
                  <ExternalLink className="h-2.5 w-2.5 opacity-75" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
