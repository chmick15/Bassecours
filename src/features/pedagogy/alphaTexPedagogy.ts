export type BeatSlotKind = 'attack' | 'accent' | 'sustain' | 'rest' | 'ghost';

export interface AnalyzedEvent {
  rawToken: string;
  isRest: boolean;
  isGhost: boolean;
  isDotted: boolean;
  fret: number | null;
  stringNum: number | null; // alphaTex: 1=G, 2=D, 3=A, 4=E
  durationDenom: number; // 1, 2, 4, 8, 16, 32
  tuplet: number | null;
  beatSpanQuarter: number; // length in quarter-note beats
  positionInBarQuarter: number; // 0..4 in 4/4
}

export interface AnalyzedBar {
  barIndex: number;
  events: AnalyzedEvent[];
  gridResolution: 8 | 16; // eighth or sixteenth slots per 4/4 bar
  slots: Array<{
    label: string;
    subLabel: string;
    kind: BeatSlotKind;
  }>;
  countingPhrase: string;
}

export type OpenStringNum = 4 | 3 | 2 | 1; // alphaTab: 4=E, 3=A, 2=D, 1=G

export const OPEN_STRING_OPTIONS: Array<{
  stringNum: OpenStringNum;
  noteFr: string;
  letter: string;
  label: string;
}> = [
  { stringNum: 4, noteFr: 'Mi', letter: 'E', label: 'Mi (E)' },
  { stringNum: 3, noteFr: 'La', letter: 'A', label: 'La (A)' },
  { stringNum: 2, noteFr: 'Ré', letter: 'D', label: 'Ré (D)' },
  { stringNum: 1, noteFr: 'Sol', letter: 'G', label: 'Sol (G)' },
];

export interface GlobalOpenStringDrill {
  id: string;
  title: string;
  shortLabel: string;
  rhythmFormula: string;
  counting: string;
  description: string;
  defaultBpm: number;
  targetBpm: number;
  /** Body generator receiving alphaTex string number (4=E, 3=A, 2=D, 1=G) */
  buildAlphaTex: (stringNum: OpenStringNum, bpm?: number) => string;
}

export interface AlphaTexPedagogyAnalysis {
  tempoBpm: number;
  barCount: number;
  bars: AnalyzedBar[];
  openStringAlphaTex: string;
  buildOpenStringAlphaTex: (stringNum: OpenStringNum) => string;
  stringsUsed: string[]; // ['E', 'A', 'D', 'G']
  minFret: number | null;
  maxFret: number | null;
  hasOpenStrings: boolean;
  hasRests: boolean;
  hasDotted: boolean;
  hasSixteenths: boolean;
  hasTwoSixteenthsEighth: boolean;
  hasTriplets: boolean;
  hasGhosts: boolean;
  slowBpm: number;
  midBpm: number;
  targetBpm: number;
  rhythmHeadline: string;
  countingGuide: string;
  metronomeSteps: string[];
  techniquePoints: string[];
}

const STRING_NAME_BY_AT: Record<number, string> = {
  1: 'G (Sol)',
  2: 'D (Ré)',
  3: 'A (La)',
  4: 'E (Mi)',
  5: 'B (Si)',
};

const EIGHTH_LABELS = ['1', '&', '2', '&', '3', '&', '4', '&'];
const SIXTEENTH_LABELS = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'];

function formatBeatPosition(posQuarter: number, useSixteenths: boolean): string {
  const epsilon = 0.06;
  const beatNum = Math.floor(posQuarter + epsilon) + 1;
  const frac = posQuarter - Math.floor(posQuarter + epsilon);
  if (Math.abs(frac) < epsilon) return `${beatNum}`;
  if (Math.abs(frac - 0.5) < epsilon) return `&`;
  if (useSixteenths && Math.abs(frac - 0.25) < epsilon) return `e`;
  if (useSixteenths && Math.abs(frac - 0.75) < epsilon) return `a`;
  return `${beatNum}`;
}

function durationLabel(denom: number, isDotted: boolean): string {
  const base =
    denom === 1
      ? 'ronde'
      : denom === 2
      ? 'blanche'
      : denom === 4
      ? 'noire'
      : denom === 8
      ? 'croche'
      : denom === 16
      ? 'double'
      : denom === 32
      ? 'triple'
      : `1/${denom}`;
  return isDotted ? `${base} pointée` : base;
}

function parseBodyAndHeader(alphaTex: string): { headerLines: string[]; body: string; tempoBpm: number } {
  const dotIdx = alphaTex.search(/(?:^|\n)\.\s*(?:\n|$)/);
  const headerPart = dotIdx >= 0 ? alphaTex.slice(0, dotIdx) : '';
  const bodyPart = dotIdx >= 0 ? alphaTex.slice(dotIdx + 2) : alphaTex;
  const headerLines = headerPart
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let tempoBpm = 80;
  for (const line of headerLines) {
    const m = line.match(/\\tempo\s+(\d+)/i);
    if (m) {
      tempoBpm = Math.max(30, Math.min(220, Number(m[1])));
    }
  }
  return { headerLines, body: bodyPart.trim(), tempoBpm };
}

function tokenizeBar(barRaw: string): string[] {
  const tokens: string[] = [];
  let cur = '';
  let braceDepth = 0;
  let parenDepth = 0;
  for (let i = 0; i < barRaw.length; i++) {
    const ch = barRaw[i];
    if (ch === '{') braceDepth++;
    else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
    else if (ch === '(') parenDepth++;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    if (/\s/.test(ch) && braceDepth === 0 && parenDepth === 0) {
      if (cur.trim()) tokens.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) tokens.push(cur.trim());
  return tokens;
}

/**
 * Deterministically analyzes ANY real alphaTex bass exercise and builds:
 * - exact bar-by-bar counting grids (1 · & · 2 · & · 3 · & · 4 · & or 16ths),
 * - an exact open-string (Mi / E = 0.4) alphaTex drill preserving every rhythm & rest,
 * - concrete metronome practice steps and muting / fingering cues grounded strictly in the score.
 */
export function analyzeAlphaTexForPedagogy(
  alphaTex: string,
  targetBpmOverride?: number
): AlphaTexPedagogyAnalysis | null {
  if (!alphaTex || !alphaTex.trim()) return null;

  const { headerLines, body, tempoBpm } = parseBodyAndHeader(alphaTex);
  if (!body) return null;

  const rawBars = body
    .split('|')
    .map((b) => b.trim())
    .filter(Boolean);
  if (rawBars.length === 0) return null;

  let activeDenom = 4;
  let hasRests = false;
  let hasDotted = false;
  let hasSixteenths = false;
  let hasTriplets = false;
  let hasGhosts = false;
  let hasOpenStrings = false;
  const stringsSet = new Set<number>();
  let minFret: number | null = null;
  let maxFret: number | null = null;

  const analyzedBars: AnalyzedBar[] = [];
  const openBars: string[] = [];

  for (let bi = 0; bi < rawBars.length; bi++) {
    const tokens = tokenizeBar(rawBars[bi]);
    const events: AnalyzedEvent[] = [];
    const openTokens: string[] = [];
    let posQuarter = 0;
    let barUsesSixteenths = false;

    for (const tok of tokens) {
      // Skip pure alphaTex duration-only markers like :8
      if (/^:\d+$/.test(tok)) {
        const d = Number(tok.slice(1));
        if ([1, 2, 4, 8, 16, 32].includes(d)) activeDenom = d;
        openTokens.push(tok);
        continue;
      }

      const propsMatch = tok.match(/\{([^}]*)\}/);
      const propsStr = propsMatch?.[1] ?? '';
      const core = propsMatch ? tok.slice(0, propsMatch.index) : tok;
      const isDotted = /\bd\b/i.test(propsStr);
      const tupletMatch = propsStr.match(/\btu\s+(\d+)/i);
      const tuplet = tupletMatch ? Number(tupletMatch[1]) : null;
      if (isDotted) hasDotted = true;
      if (tuplet && tuplet >= 3) hasTriplets = true;

      // Rest token: r.8, r.4, r
      const restMatch = core.match(/^r(?:\.(\d+))?$/i);
      if (restMatch) {
        if (restMatch[1]) {
          activeDenom = Number(restMatch[1]);
        }
        hasRests = true;
        if (activeDenom >= 16) {
          hasSixteenths = true;
          barUsesSixteenths = true;
        }
        const span =
          (4 / Math.max(1, activeDenom)) *
          (isDotted ? 1.5 : 1) *
          (tuplet && tuplet === 3 ? 2 / 3 : 1);
        events.push({
          rawToken: tok,
          isRest: true,
          isGhost: false,
          isDotted,
          fret: null,
          stringNum: null,
          durationDenom: activeDenom,
          tuplet,
          beatSpanQuarter: span,
          positionInBarQuarter: posQuarter,
        });
        posQuarter += span;
        openTokens.push(tok);
        continue;
      }

      // Single note: 7.2.4, 0.4, x.4.16, 7.2.8{d}
      const noteMatch = core.match(/^(x|\d+)\.(\d+)(?:\.(\d+))?$/i);
      if (noteMatch) {
        const fretToken = noteMatch[1].toLowerCase();
        const isGhost = fretToken === 'x';
        const fret = isGhost ? null : Number(fretToken);
        const stringNum = Number(noteMatch[2]);
        if (noteMatch[3]) {
          activeDenom = Number(noteMatch[3]);
        }
        if (isGhost) {
          hasGhosts = true;
        } else if (fret !== null) {
          stringsSet.add(stringNum);
          if (fret === 0) hasOpenStrings = true;
          minFret = minFret === null ? fret : Math.min(minFret, fret);
          maxFret = maxFret === null ? fret : Math.max(maxFret, fret);
        }
        if (activeDenom >= 16) {
          hasSixteenths = true;
          barUsesSixteenths = true;
        }
        const span =
          (4 / Math.max(1, activeDenom)) *
          (isDotted ? 1.5 : 1) *
          (tuplet && tuplet === 3 ? 2 / 3 : 1);
        events.push({
          rawToken: tok,
          isRest: false,
          isGhost,
          isDotted,
          fret,
          stringNum,
          durationDenom: activeDenom,
          tuplet,
          beatSpanQuarter: span,
          positionInBarQuarter: posQuarter,
        });
        posQuarter += span;

        // Open-string Mi (0.4) version keeps EXACT duration, dots, tuplets, and dead notes!
        const suffixDur = noteMatch[3] ? `.${noteMatch[3]}` : '';
        const suffixProps = propsMatch ? `{${propsStr}}` : '';
        openTokens.push(`${isGhost ? 'x' : '0'}.4${suffixDur}${suffixProps}`);
        continue;
      }

      // Unknown token: preserve safely in open-string output
      openTokens.push(tok);
    }

    openBars.push(openTokens.join(' '));

    const gridRes: 8 | 16 = barUsesSixteenths ? 16 : 8;
    const slotLen = 4 / gridRes;
    const slotCount = Math.min(gridRes, Math.max(gridRes, Math.round(posQuarter / slotLen)));
    const labels = gridRes === 16 ? SIXTEENTH_LABELS : EIGHTH_LABELS;

    const slots: AnalyzedBar['slots'] = Array.from({ length: Math.min(gridRes, slotCount) }, (_, idx) => ({
      label: labels[idx] ?? String(idx + 1),
      subLabel: '—',
      kind: 'rest' as BeatSlotKind,
    }));

    for (const ev of events) {
      const startSlot = Math.round(ev.positionInBarQuarter / slotLen);
      const endSlot = Math.max(startSlot + 1, Math.round((ev.positionInBarQuarter + ev.beatSpanQuarter) / slotLen));
      for (let si = startSlot; si < endSlot && si < slots.length; si++) {
        if (ev.isRest) {
          slots[si] = { ...slots[si], subLabel: 'stop', kind: 'rest' };
        } else if (ev.isGhost) {
          slots[si] = { ...slots[si], subLabel: si === startSlot ? 'X' : '—', kind: si === startSlot ? 'ghost' : 'rest' };
        } else if (si === startSlot) {
          const isDownbeat = Math.abs(ev.positionInBarQuarter - Math.round(ev.positionInBarQuarter)) < 0.06;
          slots[si] = {
            ...slots[si],
            subLabel: isDownbeat ? 'BOUM' : 'da',
            kind: isDownbeat ? 'accent' : 'attack',
          };
        } else {
          slots[si] = { ...slots[si], subLabel: 'tenue', kind: 'sustain' };
        }
      }
    }

    const phraseParts = events.map((ev) => {
      const pos = formatBeatPosition(ev.positionInBarQuarter, barUsesSixteenths);
      const dur = durationLabel(ev.durationDenom, ev.isDotted);
      if (ev.isRest) return `[silence ${pos} · ${dur}]`;
      if (ev.isGhost) return `${pos} (note morte X)`;
      return `${pos} (${dur})`;
    });

    analyzedBars.push({
      barIndex: bi + 1,
      events,
      gridResolution: gridRes,
      slots,
      countingPhrase: phraseParts.join(' → '),
    });
  }

  const targetBpm = Math.max(40, Math.round(targetBpmOverride ?? tempoBpm));
  const slowBpm = Math.max(46, Math.round((targetBpm * 0.65) / 2) * 2);
  const midBpm = Math.max(slowBpm + 6, Math.round((targetBpm * 0.82) / 2) * 2);

  // Detect « Deux doubles-croches + croche » (16, 16, 8) or galop (8, 16, 16)
  const hasTwoSixteenthsEighth = analyzedBars.some((b) => {
    for (let i = 0; i < b.events.length - 2; i++) {
      const a = b.events[i];
      const c = b.events[i + 1];
      const d = b.events[i + 2];
      if (a.durationDenom === 16 && c.durationDenom === 16 && d.durationDenom === 8) return true;
      if (a.durationDenom === 8 && c.durationDenom === 16 && d.durationDenom === 16) return true;
    }
    return false;
  });

  // Replace \title and \tempo cleanly in open-string alphaTex for ANY chosen string (4=E, 3=A, 2=D, 1=G)
  const filteredHeaders = headerLines.filter(
    (l) => !/^\\title\b/i.test(l) && !/^\\tempo\b/i.test(l)
  );
  const buildOpenStringAlphaTex = (stringNum: OpenStringNum): string => {
    const meta = OPEN_STRING_OPTIONS.find((o) => o.stringNum === stringNum) ?? OPEN_STRING_OPTIONS[0];
    const titleLine =
      headerLines
        .find((l) => /^\\title\b/i.test(l))
        ?.replace(/"([^"]*)"/, `"$1 (Corde à vide ${meta.noteFr})"`) ??
      `\\title "Rythme — Corde à vide ${meta.noteFr}"`;
    const retargetedBars = openBars.map((bar) =>
      bar.replace(/\b(x|0)\.4\b/g, `$1.${stringNum}`)
    );
    return [
      titleLine,
      `\\tempo ${slowBpm}`,
      ...filteredHeaders,
      '.',
      retargetedBars.join(' | '),
    ].join('\n');
  };

  const openStringAlphaTex = buildOpenStringAlphaTex(4);

  const stringsUsed = [...stringsSet]
    .sort((a, b) => b - a) // E -> A -> D -> G
    .map((s) => STRING_NAME_BY_AT[s] ?? `Corde ${s}`);

  const rhythmTags: string[] = [];
  if (hasTwoSixteenthsEighth) rhythmTags.push('deux doubles-croches + croche / galop');
  else if (hasSixteenths) rhythmTags.push('doubles croches');
  else if (hasTriplets) rhythmTags.push('triolets');
  else if (hasDotted) rhythmTags.push('notes pointées');
  else if (analyzedBars.some((b) => b.events.some((e) => e.durationDenom === 8))) {
    rhythmTags.push('croches');
  } else {
    rhythmTags.push('noires / rondes / blanches');
  }
  if (hasRests) rhythmTags.push('silences actifs (étouffements)');
  if (hasGhosts) rhythmTags.push('notes mortes (X)');

  const rhythmHeadline = rhythmTags.join(' · ');
  const firstBar = analyzedBars[0];
  const countingGuide = firstBar
    ? hasSixteenths
      ? `Compte à voix haute « 1 · e · & · a · 2 · e · & · a · 3 · e · & · a · 4 · e · & · a » au métronome sur 1-2-3-4. Mesure 1 : ${firstBar.countingPhrase}.`
      : `Compte régulièrement les 8 croches à voix haute : « 1 · & · 2 · & · 3 · & · 4 · & ». Mesure 1 : ${firstBar.countingPhrase}.`
    : 'Compte « 1 · 2 · 3 · 4 » au métronome avant de jouer la première note.';

  const metronomeSteps = [
    `1. Voix & pied (${slowBpm} BPM) : active le métronome sur 1-2-3-4. Tape du pied sur les temps et dis « ${
      firstBar?.gridResolution === 16 ? '1 e & a 2 e & a' : '1 & 2 & 3 & 4 &'
    } » en frappant dans tes mains uniquement sur les cases pleines.`,
    `2. Corde à vide (${slowBpm} BPM) : choisis ta corde à vide (Mi, La, Ré ou Sol). Main droite en alternance index–majeur stricte, sans toucher le manche.${
      hasRests ? ' Pose un doigt (ou la paume) pour couper net chaque case « stop ».' : ''
    }`,
    `3. Vraies notes (${midBpm} BPM) : ajoute la main gauche (${
      minFret !== null && maxFret !== null
        ? maxFret === 0
          ? 'cordes à vide uniquement'
          : `cases ${minFret} à ${maxFret}`
        : 'selon la tablature'
    }) en gardant exactement le même placement rythmique.`,
    `4. Montée progressive (vers ${targetBpm} BPM) : monte de +4 à +6 BPM seulement après 3 boucles consécutives propres, sans crispation.`,
  ];

  const techniquePoints: string[] = [];
  if (stringsUsed.length > 0) {
    techniquePoints.push(`Cordes sollicitées : ${stringsUsed.join(', ')}.`);
  }
  if (minFret !== null && maxFret !== null) {
    if (maxFret === 0) {
      techniquePoints.push('Toutes les notes sont à vide : concentre-toi à 100 % sur la régularité main droite et le son rond.');
    } else if (minFret === maxFret) {
      techniquePoints.push(`Main gauche fixe en case ${minFret} : privilégie la détente du pouce derrière le manche.`);
    } else {
      const span = maxFret - minFret;
      techniquePoints.push(
        span <= 3
          ? `Amplitude main gauche : cases ${minFret} à ${maxFret} (position compacte, 1 doigt par case possible).`
          : `Amplitude main gauche : cases ${minFret} à ${maxFret} (déplace le poignet entier plutôt que d’écarter excessivement les doigts).`
      );
    }
  }
  if (hasOpenStrings && maxFret && maxFret > 0) {
    techniquePoints.push('Ce passage mélange cordes à vide et notes frettées : étouffe la corde à vide juste avant de changer de corde.');
  }
  if (hasTwoSixteenthsEighth) {
    techniquePoints.push('Deux doubles-croches + croche : 2 attaques rapides serrées (« 1-é ») puis une tenue plus longue sur le contretemps (« ET »), ou en galop « 1 · et-a ».');
  }
  if (hasRests) {
    techniquePoints.push('Silences présents : un silence est joué ! Relâche la pression main gauche ET/OU pose un doigt main droite dès le début du « stop ».');
  }
  if (hasDotted) {
    techniquePoints.push('Note pointée : le point ajoute 50 % de durée (noire pointée = 3 croches complètes). Ne coupe pas la note trop tôt.');
  }
  if (hasGhosts) {
    techniquePoints.push('Notes mortes (X) : effleure la corde main gauche sans la plaquer sur la frette pour obtenir un « clac » percussif sec.');
  }
  if (hasTriplets) {
    techniquePoints.push('Triolets : divise chaque temps en 3 frappes égales (« tri-o-let ») plutôt qu’en 2 ou 4.');
  }

  return {
    tempoBpm,
    barCount: analyzedBars.length,
    bars: analyzedBars,
    openStringAlphaTex,
    buildOpenStringAlphaTex,
    stringsUsed,
    minFret,
    maxFret,
    hasOpenStrings,
    hasRests,
    hasDotted,
    hasSixteenths,
    hasTwoSixteenthsEighth,
    hasTriplets,
    hasGhosts,
    slowBpm,
    midBpm,
    targetBpm,
    rhythmHeadline,
    countingGuide,
    metronomeSteps,
    techniquePoints,
  };
}

function wrapOpenTex(title: string, bpm: number, bars: string): string {
  return [
    `\\title "${title}"`,
    `\\tempo ${Math.max(40, Math.min(200, Math.round(bpm)))}`,
    `\\instrument 33`,
    `\\tuning G2 D2 A1 E1`,
    '.',
    bars,
  ].join('\n');
}

/**
 * Global open-string rhythm drills usable everywhere in the application
 * (player toolbar, Parcours, Theory Lab, warm-up).
 */
export const GLOBAL_OPEN_STRING_DRILLS: GlobalOpenStringDrill[] = [
  {
    id: 'open-quarters',
    title: 'Cordes à vide — Noires régulières (I–M)',
    shortLabel: 'Noires',
    rhythmFormula: '♩ ♩ ♩ ♩ (1 · 2 · 3 · 4)',
    counting: '1 · 2 · 3 · 4',
    description: 'Alternance index–majeur régulière pour stabiliser le son, le volume et la posture sans la main gauche.',
    defaultBpm: 72,
    targetBpm: 100,
    buildAlphaTex: (s, bpm = 72) => {
      const n = `0.${s}`;
      return wrapOpenTex(
        `Cordes à vide — Noires (${OPEN_STRING_OPTIONS.find((o) => o.stringNum === s)?.noteFr ?? 'Mi'})`,
        bpm,
        `${n}.4 ${n} ${n} ${n} | ${n} ${n} ${n} ${n} | ${n} ${n} ${n} ${n} | ${n} ${n} ${n} ${n}`
      );
    },
  },
  {
    id: 'open-eighths',
    title: 'Cordes à vide — Croches égales',
    shortLabel: 'Croches',
    rhythmFormula: '♫ ♫ ♫ ♫ (1 & 2 & 3 & 4 &)',
    counting: '1 · & · 2 · & · 3 · & · 4 · &',
    description: 'Le moteur de base du rock, pop et soul : 8 notes parfaitement égales par mesure.',
    defaultBpm: 76,
    targetBpm: 120,
    buildAlphaTex: (s, bpm = 76) => {
      const n = `0.${s}`;
      return wrapOpenTex(
        `Cordes à vide — Croches (${OPEN_STRING_OPTIONS.find((o) => o.stringNum === s)?.noteFr ?? 'Mi'})`,
        bpm,
        Array(4).fill(`${n}.8 ${n} ${n} ${n} ${n} ${n} ${n} ${n}`).join(' | ')
      );
    },
  },
  {
    id: 'open-two-16th-8th',
    title: 'Cordes à vide — Deux doubles-croches + croche',
    shortLabel: '2 doubles + croche',
    rhythmFormula: '♬♪ (1-é-ET · 2-é-ET · 3-é-ET · 4-é-ET)',
    counting: '1-é-ET · 2-é-ET · 3-é-ET · 4-é-ET',
    description: 'Deux attaques rapides suivies d’une croche tenue sur le « ET ». Travaille d’abord très lentement avec mesures rallongées.',
    defaultBpm: 60,
    targetBpm: 100,
    buildAlphaTex: (s, bpm = 60) => {
      const n = `0.${s}`;
      const bar = `${n}.16 ${n}.16 ${n}.8 ${n}.16 ${n}.16 ${n}.8 ${n}.16 ${n}.16 ${n}.8 ${n}.16 ${n}.16 ${n}.8`;
      const altBar = `${n}.4 ${n}.16 ${n}.16 ${n}.8 ${n}.4 ${n}.16 ${n}.16 ${n}.8`;
      return wrapOpenTex(
        `Cordes à vide — 2 doubles + croche (${OPEN_STRING_OPTIONS.find((o) => o.stringNum === s)?.noteFr ?? 'Mi'})`,
        bpm,
        `${bar} | ${bar} | ${altBar} | ${altBar}`
      );
    },
  },
  {
    id: 'open-gallop',
    title: 'Cordes à vide — Croche + deux doubles (galop)',
    shortLabel: 'Galop',
    rhythmFormula: '♪♬ (1 · et-a · 2 · et-a)',
    counting: '1-(é)-et-a · 2-(é)-et-a',
    description: 'La figure inverse des deux doubles + croche : croche appuyée sur le temps puis 2 doubles-croches rebondies.',
    defaultBpm: 64,
    targetBpm: 112,
    buildAlphaTex: (s, bpm = 64) => {
      const n = `0.${s}`;
      const bar = `${n}.8 ${n}.16 ${n}.16 ${n}.8 ${n}.16 ${n}.16 ${n}.8 ${n}.16 ${n}.16 ${n}.8 ${n}.16 ${n}.16`;
      const altBar = `${n}.8 ${n}.16 ${n}.16 ${n}.4 ${n}.8 ${n}.16 ${n}.16 ${n}.4`;
      return wrapOpenTex(
        `Cordes à vide — Galop (${OPEN_STRING_OPTIONS.find((o) => o.stringNum === s)?.noteFr ?? 'Mi'})`,
        bpm,
        `${bar} | ${bar} | ${altBar} | ${altBar}`
      );
    },
  },
  {
    id: 'open-dotted',
    title: 'Cordes à vide — Noire pointée + croche',
    shortLabel: 'Noire pointée',
    rhythmFormula: '♩. ♪ (1 (..2) & · 3 (..4) &)',
    counting: '1 · (& · 2) · ET · 3 · (& · 4) · ET',
    description: 'La noire pointée dure 3 croches complètes avant la relance sur le contretemps.',
    defaultBpm: 72,
    targetBpm: 112,
    buildAlphaTex: (s, bpm = 72) => {
      const n = `0.${s}`;
      return wrapOpenTex(
        `Cordes à vide — Noire pointée (${OPEN_STRING_OPTIONS.find((o) => o.stringNum === s)?.noteFr ?? 'Mi'})`,
        bpm,
        `${n}.4{d} ${n}.8 ${n}.4{d} ${n}.8 | ${n}.4{d} ${n}.8 ${n}.4 ${n}.4 | ${n}.4{d} ${n}.8 ${n}.4{d} ${n}.8 | ${n}.4{d} ${n}.8 ${n}.2`
      );
    },
  },
  {
    id: 'open-sync',
    title: 'Cordes à vide — Syncopes & silences secs',
    shortLabel: 'Syncopes',
    rhythmFormula: '♪ 𝄾 𝄾 ♪ (étouffement actif)',
    counting: '1 · (stop) · (stop) · ET · 3 · (stop) · 4 · ET',
    description: 'Apprends à couper la corde à vide net avec la main gauche/droite exactement sur chaque silence.',
    defaultBpm: 70,
    targetBpm: 108,
    buildAlphaTex: (s, bpm = 70) => {
      const n = `0.${s}`;
      return wrapOpenTex(
        `Cordes à vide — Syncopes (${OPEN_STRING_OPTIONS.find((o) => o.stringNum === s)?.noteFr ?? 'Mi'})`,
        bpm,
        `${n}.8 r.8 r.8 ${n}.8 ${n}.8 r.8 ${n}.8 r.8 | ${n}.8 r.8 ${n}.8 r.8 r.8 ${n}.8 ${n}.8 ${n}.8 | r.8 ${n}.8 r.8 ${n}.8 ${n}.4 r.4 | ${n}.8 r.8 r.8 ${n}.8 ${n}.2`
      );
    },
  },
  {
    id: 'open-triplets',
    title: 'Cordes à vide — Triolets réguliers',
    shortLabel: 'Triolets',
    rhythmFormula: '3 notes / temps (tri-o-let)',
    counting: 'tri-o-let · tri-o-let · tri-o-let · tri-o-let',
    description: 'Division ternaire : 3 frappes parfaitement égales dans un temps au lieu de 2 ou 4.',
    defaultBpm: 62,
    targetBpm: 96,
    buildAlphaTex: (s, bpm = 62) => {
      const n = `0.${s}`;
      const bar = `${n}.8{tu 3} ${n}.8{tu 3} ${n}.8{tu 3} `.repeat(4).trim();
      return wrapOpenTex(
        `Cordes à vide — Triolets (${OPEN_STRING_OPTIONS.find((o) => o.stringNum === s)?.noteFr ?? 'Mi'})`,
        bpm,
        `${bar} | ${bar} | ${n}.4 ${n}.8{tu 3} ${n}.8{tu 3} ${n}.8{tu 3} ${n}.4 ${n}.8{tu 3} ${n}.8{tu 3} ${n}.8{tu 3} | ${bar}`
      );
    },
  },
  {
    id: 'open-cross-strings',
    title: 'Travail des 4 cordes à vide (E–A–D–G)',
    shortLabel: '4 cordes E-A-D-G',
    rhythmFormula: 'Passages de cordes & étouffement',
    counting: '1 & 2 & 3 & 4 & (corde suivante propre)',
    description: 'Enchaîne Mi, La, Ré et Sol à vide en étouffant systématiquement la corde précédente pour un son studio.',
    defaultBpm: 72,
    targetBpm: 108,
    buildAlphaTex: (_s, bpm = 72) =>
      wrapOpenTex(
        '4 Cordes à vide (Mi · La · Ré · Sol)',
        bpm,
        '0.4.4 0.4 0.3 0.3 | 0.2 0.2 0.1 0.1 | 0.4.8 0.4 0.3 0.3 0.2 0.2 0.1 0.1 | 0.1 0.1 0.2 0.2 0.3 0.3 0.4 0.4'
      ),
  },
];

/**
 * Extracts the real rhythmic skeleton (8 bars or full song) from ANY loaded alphaTab Score
 * (MusicXML, GP, Songsterr JSON or AlphaTex) onto a single chosen open string (E/A/D/G).
 */
export function buildOpenStringAlphaTexFromScore(
  score: {
    title?: string;
    tempo?: number;
    masterBars?: Array<{
      timeSignatureNumerator?: number;
      timeSignatureDenominator?: number;
    }>;
    tracks?: Array<{
      staves?: Array<{
        bars?: Array<{
          voices?: Array<{
            beats?: Array<{
              isRest?: boolean;
              isEmpty?: boolean;
              duration?: number;
              dots?: number;
              tupletNumerator?: number;
            }>;
          }>;
        }>;
      }>;
    }>;
  } | null,
  focusTrackIndex: number,
  stringNum: OpenStringNum = 4,
  startBarIndex = 0,
  maxBars: number | 'all' = 8,
  bpmOverride?: number
): string | null {
  if (!score?.tracks?.length) return null;
  const track = score.tracks[focusTrackIndex] ?? score.tracks[0];
  const bars = track?.staves?.[0]?.bars ?? [];
  if (bars.length === 0) return null;

  const baseTempo = Math.max(40, Math.min(200, Math.round(bpmOverride ?? ((score.tempo || 96) * 0.72))));
  const safeStart = Math.max(0, startBarIndex);
  const slice = maxBars === 'all' ? bars.slice(0) : bars.slice(safeStart, safeStart + maxBars);
  if (slice.length === 0) return null;

  const masterBars = score.masterBars ?? [];
  const validDenoms = new Set([1, 2, 4, 8, 16, 32]);
  const texBars: string[] = [];
  let prevNum = 4;
  let prevDen = 4;

  for (let i = 0; i < slice.length; i++) {
    const bar = slice[i];
    const mbIdx = maxBars === 'all' ? i : safeStart + i;
    const mb = masterBars[mbIdx];
    const sigNum = Number(mb?.timeSignatureNumerator ?? prevNum) || 4;
    const sigDen = Number(mb?.timeSignatureDenominator ?? prevDen) || 4;
    const prefix =
      i === 0
        ? sigNum !== 4 || sigDen !== 4
          ? `\\ts (${sigNum} ${sigDen}) `
          : ''
        : sigNum !== prevNum || sigDen !== prevDen
        ? `\\ts (${sigNum} ${sigDen}) `
        : '';
    prevNum = sigNum;
    prevDen = sigDen;

    const beats = (bar?.voices?.[0]?.beats ?? []).filter((b) => !b?.isEmpty);
    if (beats.length === 0) {
      texBars.push(`${prefix}r.1`);
      continue;
    }
    const tokens: string[] = [];
    for (const beat of beats) {
      const rawDur = Number(beat.duration ?? 4);
      const denom = validDenoms.has(rawDur) ? rawDur : 4;
      const props: string[] = [];
      if (beat.dots && beat.dots > 0) props.push('d');
      if (beat.tupletNumerator && beat.tupletNumerator >= 3) props.push(`tu ${beat.tupletNumerator}`);
      const propStr = props.length > 0 ? `{${props.join(' ')}}` : '';
      if (beat.isRest) {
        tokens.push(`r.${denom}${propStr}`);
      } else {
        tokens.push(`0.${stringNum}.${denom}${propStr}`);
      }
    }
    texBars.push(`${prefix}${tokens.length > 0 ? tokens.join(' ') : 'r.1'}`);
  }

  const noteFr = OPEN_STRING_OPTIONS.find((o) => o.stringNum === stringNum)?.noteFr ?? 'Mi';
  const scopeLabel = maxBars === 'all' ? 'Morceau entier' : `${slice.length} mesures`;
  const safeTitle = (score.title || 'Rythme du morceau').replace(/["\\]/g, "'").slice(0, 60);
  return wrapOpenTex(`${safeTitle} — ${scopeLabel} · Corde ${noteFr}`, baseTempo, texBars.join(' | '));
}
