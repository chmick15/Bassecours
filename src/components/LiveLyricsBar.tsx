import { useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { displaySyllable, LyricPhrase } from '../lib/lyricsSync';

interface LiveLyricsBarProps {
  phrases: LyricPhrase[];
  currentTick: number;
  darkScore: boolean;
  onSeekToTick?: (tick: number) => void;
  offsetTicks?: number;
  barDurationTicks?: number;
  onChangeOffsetTicks?: (nextTicks: number) => void;
}

function formatOffsetLabel(offsetTicks: number, barTicks: number): string {
  if (offsetTicks === 0) return '0';
  const sign = offsetTicks > 0 ? '+' : '−';
  const abs = Math.abs(offsetTicks);
  if (barTicks > 0 && abs % barTicks === 0) {
    return `${sign}${abs / barTicks} mes`;
  }
  const beats = abs / 960;
  if (Number.isInteger(beats)) return `${sign}${beats} t`;
  return `${sign}${beats.toFixed(1).replace('.', ',')} t`;
}

function formatPhraseText(phrase: LyricPhrase): string {
  return phrase.tokens
    .map((t, i) => `${i > 0 && !t.joinPrev ? ' ' : ''}${displaySyllable(phrase.tokens, i)}`)
    .join('');
}

/** Token indexes grouped by word, so the syllables of a word stay glued on one line. */
function groupIntoWords(phrase: LyricPhrase): number[][] {
  const groups: number[][] = [];
  phrase.tokens.forEach((t, i) => {
    if (i > 0 && t.joinPrev) groups[groups.length - 1].push(i);
    else groups.push([i]);
  });
  return groups;
}

/**
 * Centered Songsterr / Apple Music style live karaoke ribbon operating on alphaTab's
 * unrolled MIDI playback timeline so repeats, volta endings, and alternate passes stay
 * perfectly synchronized with the audio and cursor.
 */
export function LiveLyricsBar({
  phrases,
  currentTick,
  darkScore,
  onSeekToTick,
  offsetTicks = 0,
  barDurationTicks = 3840,
  onChangeOffsetTicks,
}: LiveLyricsBarProps) {
  const [calibrateOpen, setCalibrateOpen] = useState(false);

  const state = useMemo(() => {
    if (phrases.length === 0) {
      return {
        activeIdx: -1,
        activeTokenIdx: -1,
        isIntroWait: false,
        tokenProgress: 0,
        phraseProgress: 0,
      };
    }

    // Binary search for the latest phrase whose startTick <= currentTick + 80
    let lo = 0;
    let hi = phrases.length - 1;
    let phraseIdx = -1;
    const leadTick = currentTick + 80;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (phrases[mid].startTick <= leadTick) {
        phraseIdx = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }

    const isIntroWait = phraseIdx < 0;
    if (isIntroWait) phraseIdx = 0;

    const phrase = phrases[phraseIdx];
    let tokenIdx = -1;
    if (!isIntroWait && phrase) {
      const tokLead = currentTick + 45;
      for (let ti = 0; ti < phrase.tokens.length; ti++) {
        if (phrase.tokens[ti].tick <= tokLead) {
          tokenIdx = ti;
        } else {
          break;
        }
      }
    }

    // Active syllable completion 0..1
    let tokenProgress = 0;
    if (tokenIdx >= 0 && phrase) {
      const tok = phrase.tokens[tokenIdx];
      const span = Math.max(120, tok.endTick - tok.tick);
      tokenProgress = Math.max(0, Math.min(1, (currentTick + 30 - tok.tick) / span));
    }

    // Overall phrase completion 0..1
    let phraseProgress = 0;
    if (!isIntroWait && phrase) {
      const pSpan = Math.max(240, phrase.endTick - phrase.startTick);
      phraseProgress = Math.max(0, Math.min(1, (currentTick - phrase.startTick) / pSpan));
    }

    return {
      activeIdx: phraseIdx,
      activeTokenIdx: tokenIdx,
      isIntroWait,
      tokenProgress,
      phraseProgress,
    };
  }, [phrases, currentTick]);

  if (phrases.length === 0 || state.activeIdx < 0) return null;

  const activePhrase = phrases[state.activeIdx];
  const nextPhrase = state.activeIdx + 1 < phrases.length ? phrases[state.activeIdx + 1] : null;
  const activeBarWait = state.isIntroWait || currentTick + 260 < activePhrase.startTick;
  const stepBar = Math.max(960, Math.round(barDurationTicks || 3840));
  const btnCls = darkScore
    ? 'rounded border border-[#343440] bg-[#1e1e26] px-1.5 py-0.5 text-[10px] font-medium text-[#d4d4e0] transition-colors hover:border-emerald-400/60 hover:text-white'
    : 'rounded border border-[#d6cfe4] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#39314c] transition-colors hover:border-emerald-600 hover:text-emerald-800';

  return (
    <div
      className={`relative overflow-hidden border-b px-4 py-3 transition-colors ${
        darkScore
          ? 'border-[#2c2c34] bg-[#141418] text-[#f0f0f4]'
          : 'border-[#e4e0ef] bg-[#f4f2f8] text-[#1a1626]'
      }`}
    >
      {/* Subtle bottom progress track synced smoothly to current phrase */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] ${
          darkScore ? 'bg-[#25252d]' : 'bg-[#e3dced]'
        }`}
      >
        <div
          className="h-full bg-gradient-to-r from-emerald-500/70 via-emerald-400 to-teal-300 transition-[width] duration-75 ease-linear"
          style={{ width: `${Math.round(state.phraseProgress * 100)}%` }}
        />
      </div>

      {/* Discreet per-song lyric timing nudge (top-right edge) */}
      {onChangeOffsetTicks && (
        <div className="absolute right-2.5 top-2 z-10 flex items-center gap-1">
          {calibrateOpen && (
            <div
              className={`flex items-center gap-1 rounded-md border px-1.5 py-1 shadow-sm ${
                darkScore
                  ? 'border-[#343440] bg-[#18181f]/95'
                  : 'border-[#d6cfe4] bg-white/95'
              }`}
            >
              <button
                type="button"
                onClick={() => onChangeOffsetTicks(offsetTicks - stepBar)}
                className={btnCls}
                title="Avancer les paroles d’une mesure"
              >
                −1 mes
              </button>
              <button
                type="button"
                onClick={() => onChangeOffsetTicks(offsetTicks - 480)}
                className={btnCls}
                title="Avancer les paroles d’une croche (½ temps)"
              >
                −½ t
              </button>
              <span
                className={`min-w-[44px] text-center font-mono text-[10px] font-semibold tabular-nums ${
                  offsetTicks !== 0
                    ? darkScore
                      ? 'text-emerald-300'
                      : 'text-emerald-700'
                    : darkScore
                    ? 'text-[#9090a2]'
                    : 'text-[#6c6482]'
                }`}
              >
                {formatOffsetLabel(offsetTicks, stepBar)}
              </span>
              <button
                type="button"
                onClick={() => onChangeOffsetTicks(offsetTicks + 480)}
                className={btnCls}
                title="Retarder les paroles d’une croche (½ temps)"
              >
                +½ t
              </button>
              <button
                type="button"
                onClick={() => onChangeOffsetTicks(offsetTicks + stepBar)}
                className={btnCls}
                title="Retarder les paroles d’une mesure"
              >
                +1 mes
              </button>
              {offsetTicks !== 0 && (
                <button
                  type="button"
                  onClick={() => onChangeOffsetTicks(0)}
                  className={btnCls}
                  title="Réinitialiser le calage des paroles"
                  aria-label="Réinitialiser le calage des paroles"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => setCalibrateOpen((v) => !v)}
            className={`relative inline-flex items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-medium transition-colors ${
              calibrateOpen || offsetTicks !== 0
                ? darkScore
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-emerald-600/40 bg-emerald-500/10 text-emerald-800'
                : darkScore
                ? 'border-[#2c2c36] bg-[#1a1a22] text-[#8d8d9e] hover:text-white'
                : 'border-[#dcd5ea] bg-white/80 text-[#78708d] hover:text-[#1a1626]'
            }`}
            title="Caler finement les paroles si une tablature communautaire est décalée"
            aria-expanded={calibrateOpen}
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span className="hidden sm:inline">Caler</span>
          </button>
        </div>
      )}

      <div className="mx-auto flex max-w-4xl flex-col items-center gap-1 px-12 text-center sm:px-16">
        {/* Current karaoke phrase */}
        <div
          className="flex min-h-[30px] flex-wrap items-baseline justify-center gap-y-1 font-['Outfit'] text-[17px] leading-snug tracking-[-0.01em] sm:text-[19px]"
          aria-live="polite"
        >
          {groupIntoWords(activePhrase).map((word) => {
            const wordActive = !activeBarWait && word.includes(state.activeTokenIdx);
            return (
            <span
              key={activePhrase.tokens[word[0]].tick}
              className={`inline-flex whitespace-nowrap px-1 ${wordActive ? 'font-bold' : 'font-medium'}`}
            >
          {word.map((ti) => {
            const tok = activePhrase.tokens[ti];
            const isActive = !activeBarWait && ti === state.activeTokenIdx;
            const isPast = !activeBarWait && ti < state.activeTokenIdx;
            const pct = isActive ? Math.round(state.tokenProgress * 100) : isPast ? 100 : 0;

            return (
              <button
                key={`${tok.tick}-${ti}`}
                type="button"
                onClick={() => onSeekToTick?.(tok.tick)}
                className="relative cursor-pointer rounded"
                style={
                  isActive
                    ? {
                        color: 'transparent',
                        backgroundImage: darkScore
                          ? `linear-gradient(90deg, #34d399 ${pct}%, #ffffff ${pct}%)`
                          : `linear-gradient(90deg, #059669 ${pct}%, #1f1930 ${pct}%)`,
                        WebkitBackgroundClip: 'text',
                        backgroundClip: 'text',
                        filter: darkScore ? 'drop-shadow(0 0 8px rgba(52,211,153,0.45))' : 'none',
                      }
                    : undefined
                }
                title={`Aller à « ${displaySyllable(activePhrase.tokens, ti)} »`}
              >
                <span
                  className={
                    isActive
                      ? ''
                      : isPast
                      ? darkScore
                        ? 'text-emerald-300/75 hover:text-emerald-200'
                        : 'text-emerald-700/80 hover:text-emerald-800'
                      : darkScore
                      ? 'text-[#d8d8e4]/65 hover:text-white'
                      : 'text-[#39314c]/60 hover:text-[#1a1626]'
                  }
                >
                  {displaySyllable(activePhrase.tokens, ti)}
                </span>
                {isActive && (
                  <span
                    className={`pointer-events-none absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full ${
                      darkScore ? 'bg-emerald-400/90' : 'bg-emerald-600'
                    }`}
                  />
                )}
              </button>
            );
          })}
            </span>
            );
          })}
        </div>

        {/* Upcoming line preview without measure number clutter */}
        {nextPhrase ? (
          <button
            type="button"
            onClick={() => onSeekToTick?.(nextPhrase.startTick)}
            className={`max-w-full cursor-pointer truncate text-[12px] tracking-[-0.005em] transition-colors ${
              darkScore
                ? 'text-[#7c7c8c] hover:text-[#d4d4e0]'
                : 'text-[#78708d] hover:text-[#532980]'
            }`}
            title="Aller à la phrase suivante"
          >
            {formatPhraseText(nextPhrase)}
          </button>
        ) : (
          <div className="h-[18px]" aria-hidden="true" />
        )}
      </div>
    </div>
  );
}
