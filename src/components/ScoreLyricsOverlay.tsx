import { useMemo } from 'react';
import * as alphaTab from '@coderline/alphatab';
import { TimedLyricCue } from '../lib/lyricsSync';

interface RenderedBeatAnchor {
  tickInBar: number;
  x: number;
}

interface RenderedBarLayout {
  barIndex: number;
  x: number;
  w: number;
  contentLeft: number;
  contentRight: number;
  startTick: number;
  durationTick: number;
  beats: RenderedBeatAnchor[];
}

export interface RenderedSystemLayout {
  systemIndex: number;
  yBottom: number;
  minX: number;
  maxX: number;
  bars: RenderedBarLayout[];
}

/**
 * Extracts exact pixel coordinates for every rendered system row, bar, and beat
 * from alphaTab's boundsLookup so lyrics sit directly underneath the TAB stems/beams
 * (or directly under the bottom TAB string when rhythm stems are hidden).
 */
export function extractScoreLyricsLayout(
  api: alphaTab.AlphaTabApi | null,
  score: alphaTab.model.Score | null
): RenderedSystemLayout[] {
  const lookup = api?.boundsLookup;
  if (!lookup?.staffSystems?.length || !score?.masterBars?.length) {
    return [];
  }

  const systems: RenderedSystemLayout[] = [];
  for (const sys of lookup.staffSystems) {
    if (!sys.bars?.length) continue;

    let yBottom = 0;
    let minX = Infinity;
    let maxX = 0;
    const bars: RenderedBarLayout[] = [];

    for (const mb of sys.bars) {
      const vb = mb.visualBounds;
      const rb = mb.realBounds;
      const barRight = Math.max(vb.x + vb.w, rb.x + rb.w);
      yBottom = Math.max(yBottom, vb.y + vb.h);
      minX = Math.min(minX, rb.x);
      maxX = Math.max(maxX, barRight);

      const masterBar = score.masterBars[mb.index];
      const startTick = masterBar?.start ?? 0;
      const nextMasterBar = score.masterBars[mb.index + 1];
      const durationTick =
        nextMasterBar && nextMasterBar.start > startTick
          ? nextMasterBar.start - startTick
          : Math.max(960, masterBar?.calculateDuration?.() ?? 3840);

      // Collect beat X anchors from the topmost visible bar in this master bar
      const beatMap = new Map<number, number>();
      const primaryBar = mb.bars?.[0];
      if (primaryBar?.beats?.length) {
        for (const bt of primaryBar.beats) {
          const tickInBar = bt.beat?.playbackStart ?? 0;
          const x = bt.onNotesX;
          if (Number.isFinite(x) && !beatMap.has(tickInBar)) {
            beatMap.set(tickInBar, x);
          }
        }
      }
      const beats = [...beatMap.entries()]
        .map(([tickInBar, x]) => ({ tickInBar, x }))
        .sort((a, b) => a.tickInBar - b.tickInBar);

      const contentLeft =
        beats.length > 0 ? Math.max(rb.x + 8, beats[0].x) : rb.x + (mb.isFirstOfLine ? 46 : 14);
      const contentRight = Math.max(contentLeft + 24, rb.x + rb.w - 10);

      bars.push({
        barIndex: mb.index,
        x: rb.x,
        w: rb.w,
        contentLeft,
        contentRight,
        startTick,
        durationTick,
        beats,
      });
    }

    if (bars.length > 0 && Number.isFinite(minX)) {
      systems.push({
        systemIndex: sys.index,
        yBottom,
        minX,
        maxX,
        bars,
      });
    }
  }

  return systems;
}

function interpolateCueX(bar: RenderedBarLayout, cue: TimedLyricCue): number {
  const { tickInBar } = cue;
  const beats = bar.beats;

  if (beats.length === 0) {
    const ratio = bar.durationTick > 0 ? Math.max(0, Math.min(1, tickInBar / bar.durationTick)) : 0;
    return bar.contentLeft + ratio * (bar.contentRight - bar.contentLeft);
  }

  if (tickInBar <= beats[0].tickInBar) {
    return beats[0].x;
  }

  const last = beats[beats.length - 1];
  if (tickInBar >= last.tickInBar) {
    const tailTicks = Math.max(1, bar.durationTick - last.tickInBar);
    const ratio = Math.max(0, Math.min(0.95, (tickInBar - last.tickInBar) / tailTicks));
    return last.x + ratio * Math.max(0, bar.contentRight - last.x);
  }

  for (let i = 0; i < beats.length - 1; i++) {
    const a = beats[i];
    const b = beats[i + 1];
    if (tickInBar >= a.tickInBar && tickInBar <= b.tickInBar) {
      const span = b.tickInBar - a.tickInBar;
      if (span <= 0.001) return a.x;
      const t = (tickInBar - a.tickInBar) / span;
      return a.x + t * (b.x - a.x);
    }
  }

  return bar.contentLeft;
}

const LYRIC_FONT_PX = 14;
const LYRIC_MIN_PX = 10;
/** Clear space between two words / two syllables of one word, in pixels. */
const WORD_GAP = 5;
const SYLLABLE_GAP = 0;
/** px-0.5 on both sides of a syllable. */
const SYLLABLE_PAD = 4;
let measureCtx: CanvasRenderingContext2D | null = null;
const widthCache = new Map<string, number>();

/** Real rendered width (bold, as when active) so neighbouring words can never touch. */
function measureSyllableWidth(text: string): number {
  const cached = widthCache.get(text);
  if (cached !== undefined) return cached;
  if (!measureCtx) {
    measureCtx = document.createElement('canvas').getContext('2d');
    const family =
      getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() || 'sans-serif';
    if (measureCtx) measureCtx.font = `600 ${LYRIC_FONT_PX}px ${family}`;
  }
  const textWidth = measureCtx?.measureText(text).width ?? text.length * 6.5;
  const width = Math.ceil(textWidth) + SYLLABLE_PAD;
  // Web fonts may still be loading on the first draw: only remember final widths
  if (!document.fonts || document.fonts.status === 'loaded') widthCache.set(text, width);
  return width;
}

const gapBefore = (cue: TimedLyricCue) => (cue.joinPrev ? SYLLABLE_GAP : WORD_GAP);

interface PlacedLyricItem {
  cue: TimedLyricCue;
  barLeft: number;
  barRight: number;
  left: number;
  width: number;
}

interface ScoreLyricsOverlayProps {
  systems: RenderedSystemLayout[];
  cues: TimedLyricCue[];
  currentTick: number;
  darkScore: boolean;
  onSeekToTick?: (tick: number) => void;
}

/**
 * Songsterr-style lyrics ribbon rendered strictly below each staff system row
 * inside the scrollable score coordinate frame (zero overlap with section markers,
 * TAB numbers, or rhythm stems).
 */
export function ScoreLyricsOverlay({
  systems,
  cues,
  currentTick,
  darkScore,
  onSeekToTick,
}: ScoreLyricsOverlayProps) {
  const placedBySystem = useMemo(() => {
    if (!systems.length || !cues.length) return [];

    const cuesByBar = new Map<number, TimedLyricCue[]>();
    for (const cue of cues) {
      let list = cuesByBar.get(cue.barIndex);
      if (!list) {
        list = [];
        cuesByBar.set(cue.barIndex, list);
      }
      list.push(cue);
    }

    return systems
      .map((sys) => {
        const items: PlacedLyricItem[] = [];
        const maxRight = Math.max(sys.maxX, sys.minX + 120);
        // Une ligne trop pleine s'écrit plus petit : aucune syllabe ne doit sortir de la partition.
        const row = sys.bars.flatMap((bar) => cuesByBar.get(bar.barIndex) ?? []);
        // Les espaces entre les syllabes ne rétrécissent pas : seul le texte change de taille.
        const spaces = row.reduce((sum, cue) => sum + SYLLABLE_PAD + 1 + gapBefore(cue), 0);
        const text = row.reduce((sum, cue) => sum + measureSyllableWidth(cue.text) - SYLLABLE_PAD, 0);
        const size = Math.max(LYRIC_MIN_PX, Math.min(LYRIC_FONT_PX, Math.floor(((LYRIC_FONT_PX * (maxRight - sys.minX - 4 - spaces)) / Math.max(1, text)) * 2) / 2));
        for (const bar of sys.bars) {
          const barCues = cuesByBar.get(bar.barIndex);
          if (!barCues?.length) continue;
          const barItems: PlacedLyricItem[] = [];
          for (const cue of barCues) {
            const rawX = interpolateCueX(bar, cue);
            const width = Math.ceil(((measureSyllableWidth(cue.text) - SYLLABLE_PAD) * size) / LYRIC_FONT_PX) + SYLLABLE_PAD;
            // Center short syllables gently under the notehead while keeping left edge inside the bar
            const centeredLeft = Math.max(bar.x + 1, rawX - Math.min(8, Math.round(width * 0.35)));
            barItems.push({
              cue,
              barLeft: bar.x + 1,
              barRight: Math.max(bar.x + 16, bar.x + bar.w - 1),
              left: centeredLeft,
              width,
            });
          }
          barItems.sort((a, b) => a.cue.tick - b.cue.tick || a.left - b.left);

          // First pack strictly inside each measure so dense syllables never drift into the next measure
          for (let i = 1; i < barItems.length; i++) {
            const prev = barItems[i - 1];
            const curr = barItems[i];
            const gap = gapBefore(curr.cue);
            const minLeft = prev.left + prev.width + gap;
            if (curr.left < minLeft) {
              curr.left = minLeft;
            }
          }
          const barLast = barItems[barItems.length - 1];
          const barOverflow = barLast.left + barLast.width - barLast.barRight;
          if (barOverflow > 0) {
            // Pull the entire dense bar leftward up to its own left barline before letting anything spill
            let shift = barOverflow;
            const roomLeft = Math.max(0, barItems[0].left - barItems[0].barLeft);
            if (shift > roomLeft) {
              // Compress internal inter-syllable slack inside the bar before nudging past barRight
              let packed = barItems[0].barLeft;
              for (let i = 0; i < barItems.length; i++) {
                const gap = i === 0 ? 0 : gapBefore(barItems[i].cue);
                barItems[i].left = Math.min(barItems[i].left, Math.max(packed + gap, barItems[i].left - shift));
                packed = barItems[i].left + barItems[i].width;
              }
            } else {
              for (let i = 0; i < barItems.length; i++) {
                barItems[i].left -= shift;
              }
            }
          }

          items.push(...barItems);
        }
        if (items.length === 0) return null;

        items.sort((a, b) => a.cue.tick - b.cue.tick || a.left - b.left);

        // Final system-wide collision guard (prevents overlap even on extremely narrow bars)
        for (let i = 1; i < items.length; i++) {
          const prev = items[i - 1];
          const curr = items[i];
          const gap = gapBefore(curr.cue);
          const minLeft = prev.left + prev.width + gap;
          if (curr.left < minLeft) {
            curr.left = minLeft;
          }
        }
        // Ce qui déborde à droite repousse ses voisines vers la gauche, juste assez.
        let limit = maxRight;
        for (let i = items.length - 1; i >= 0; i--) {
          items[i].left = Math.max(sys.minX + 2, Math.min(items[i].left, limit - items[i].width));
          limit = items[i].left - gapBefore(items[i].cue);
        }

        return {
          systemIndex: sys.systemIndex,
          top: Math.round(sys.yBottom + 6),
          size,
          items,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [systems, cues]);

  const activeCueIndex = useMemo(() => {
    if (!cues.length) return -1;
    let lo = 0;
    let hi = cues.length - 1;
    let idx = -1;
    const leadTick = currentTick + 35;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (cues[mid].tick <= leadTick) {
        idx = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return idx;
  }, [cues, currentTick]);

  const activeCueTick = activeCueIndex >= 0 ? cues[activeCueIndex].tick : -1;

  if (placedBySystem.length === 0) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none"
      aria-hidden="true"
    >
      {placedBySystem.map((row) =>
        row.items.map((item, idx) => {
          const isActive = activeCueTick >= 0 && item.cue.tick === activeCueTick;
          const isPast = activeCueTick >= 0 && item.cue.tick < activeCueTick;
          return (
            <button
              key={`${row.systemIndex}-${item.cue.tick}-${idx}`}
              type="button"
              onClick={() => onSeekToTick?.(item.cue.tick)}
              style={{
                left: `${Math.round(item.left)}px`,
                top: `${row.top}px`,
                fontSize: `${row.size}px`,
              }}
              className={`pointer-events-auto absolute cursor-pointer whitespace-nowrap rounded-sm px-0.5 font-sans leading-[18px] tracking-[-0.015em] transition-colors duration-75 ${
                isActive
                  ? darkScore
                    ? 'bg-emerald-500/25 font-semibold text-emerald-300 ring-1 ring-emerald-400/40'
                    : 'bg-emerald-600/15 font-semibold text-emerald-800 ring-1 ring-emerald-600/30'
                  : isPast
                  ? darkScore
                    ? 'text-night-muted hover:text-night-ink'
                    : 'text-paper-muted hover:text-paper-ink'
                  : darkScore
                  ? 'text-night-soft hover:text-white'
                  : 'text-paper-soft hover:text-paper-accent'
              }`}
              title={`Aller à m.${item.cue.barIndex + 1} (${item.cue.text})`}
            >
              {item.cue.text}
            </button>
          );
        })
      )}
    </div>
  );
}
