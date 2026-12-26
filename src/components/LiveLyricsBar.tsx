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
    ? 'btn btn-secondary px-3'
    : 'btn border border-paper-muted bg-white px-3 text-paper-soft hover:text-emerald-800';

  return (
    <div
      className={`relative overflow-hidden border-b px-4 py-3 transition-colors ${
        darkScore
          ? 'border-night-line bg-night-bar text-night-ink'
          : 'border-paper-line bg-paper-bar text-paper-ink'
      }`}
    >
      {/* Subtle bottom progress track synced smoothly to current phrase */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] ${
          darkScore ? 'bg-night-line' : 'bg-paper-line'
        }`}
      >
        <div
          className="h-full bg-gradient-to-r from-emerald-500/70 via-emerald-400 to-teal-300 transition-[width] duration-75 ease-linear"
          style={{ width: `${Math.round(state.phraseProgress * 100)}%` }}
        />
      </div>

      {/* Discreet per-song lyric timing nudge (top-right edge) */}
      {onChangeOffsetTicks && (
        <div className="absolute right-2 top-2 z-10">
          <button
            type="button"
            onClick={() => setCalibrateOpen((v) => !v)}
            aria-label="Caler les paroles"
            className={darkScore ? 'btn btn-quiet min-w-11 px-2' : 'btn min-w-11 px-2 text-paper-accent'}
            title="Caler finement les paroles si une tablature communautaire est décalée"
            aria-expanded={calibrateOpen}
          >
            <SlidersHorizontal className="h-5 w-5" />
            <span className="hidden sm:inline">Caler</span>
          </button>
        </div>
      )}

      <div className="mx-auto flex max-w-4xl flex-col items-center gap-1 px-12 text-center sm:px-16">
        {/* Current karaoke phrase */}
        <div
          className="flex min-h-[30px] flex-wrap items-baseline justify-center gap-y-1 font-['Outfit'] text-lead leading-snug tracking-[-0.01em] sm:text-section"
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
                          : `linear-gradient(90deg, #059669 ${pct}%, var(--color-paper-ink) ${pct}%)`,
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
                      ? 'text-night-soft/65 hover:text-white'
                      : 'text-paper-soft/80 hover:text-paper-ink'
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
            className={`max-w-full cursor-pointer truncate text-base transition-colors ${
              darkScore
                ? 'text-night-muted hover:text-night-soft'
                : 'text-paper-muted hover:text-paper-accent'
            }`}
            title="Aller à la phrase suivante"
          >
            {formatPhraseText(nextPhrase)}
          </button>
        ) : (
          <div className="h-6" aria-hidden="true" />
        )}
      </div>

      {onChangeOffsetTicks && calibrateOpen && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Caler les paroles">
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
              className={`min-w-16 text-center text-base font-semibold tabular-nums ${
                offsetTicks !== 0
                  ? darkScore
                    ? 'text-emerald-300'
                    : 'text-emerald-700'
                  : darkScore
                  ? 'text-night-muted'
                  : 'text-paper-muted'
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
                <RotateCcw className="h-5 w-5" />
              </button>
            )}
        </div>
      )}
    </div>
  );
}
