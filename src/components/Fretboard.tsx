import * as alphaTab from '@coderline/alphatab';
import { useMemo, useState } from 'react';
import { computeBassFingering } from '../lib/bassFingering';
import {
  BASS_4_TUNING,
  describeDrumMidi,
  DRUM_KIT_PIECES,
  DrumPieceDescription,
  InstrumentRole,
} from '../lib/instrumentAdapter';
import {
  midiToNoteInfo,
} from '../lib/noteHelpers';
import type { LiveNoteMatchStatus } from './BassTunerStrip';

export interface ActiveBeatSnapshot {
  beat: alphaTab.model.Beat | null;
  nextBeat: alphaTab.model.Beat | null;
  barIndex: number;
  totalBars: number;
  beatInBar: number;
  beatsPerBar: number;
  beatProgress: number;
  currentMs: number;
  endMs: number;
  tempoBpm: number;
}

export interface SpeedTrainerConfig {
  enabled: boolean;
  startBpm: number;
  goalBpm: number;
  stepBpm: number;
  loopsPerStep: number;
  currentLoopPass: number;
}

interface FretboardProps {
  focusTrack: alphaTab.model.Track | null;
  focusRole?: InstrumentRole;
  snapshot: ActiveBeatSnapshot;
  liveMatchStatus?: LiveNoteMatchStatus;
  onPreviewMidi?: (midi: number) => void;
}

function findNextPlayableBeat(startBeat: alphaTab.model.Beat | null): alphaTab.model.Beat | null {
  let cursor = startBeat?.nextBeat ?? null;
  let guard = 0;
  while (cursor && guard < 32) {
    if (!cursor.isRest && cursor.notes.length > 0) {
      return cursor;
    }
    cursor = cursor.nextBeat;
    guard++;
  }
  return null;
}

function extractDrumPieces(
  track: alphaTab.model.Track | null,
  notes: alphaTab.model.Note[]
): DrumPieceDescription[] {
  if (!track || notes.length === 0) return [];
  const seen = new Set<string>();
  const out: DrumPieceDescription[] = [];
  for (const n of notes) {
    const art = track.percussionArticulations?.[n.percussionArticulation];
    const rawMidi = art
      ? art.outputMidiNumber > 0
        ? art.outputMidiNumber
        : art.id
      : n.percussionArticulation;
    const desc = describeDrumMidi(Number.isFinite(rawMidi) && rawMidi > 0 ? rawMidi : 38);
    if (!seen.has(desc.label)) {
      seen.add(desc.label);
      out.push(desc);
    }
  }
  return out;
}

const INLAY_FRETS = new Set([3, 5, 7, 9, 12, 15, 17, 19]);
const DOUBLE_INLAY_FRETS = new Set([12]);

/** Manche (ou batterie) cliquable : montre la note jouée et la suivante. */
export function Fretboard({ focusTrack, focusRole, snapshot, liveMatchStatus = 'idle', onPreviewMidi }: FretboardProps) {
  const [lastPlayedCell, setLastPlayedCell] = useState<string | null>(null);

  const staff = focusTrack?.staves[0] ?? null;
  // Without a loaded score, offer a standard bass neck to play on
  const tuning = focusTrack ? staff?.tuning ?? [] : BASS_4_TUNING;
  const isPercussion = Boolean(staff?.isPercussion || focusRole === 'drums');
  const isGuitar = focusRole === 'guitar' || (!isPercussion && tuning.length >= 6);
  const isStringed = tuning.length > 0 && !isPercussion;

  const currentBeat = snapshot.beat;
  const nextPlayableBeat = useMemo(() => {
    if (snapshot.nextBeat && !snapshot.nextBeat.isRest) return snapshot.nextBeat;
    return findNextPlayableBeat(currentBeat);
  }, [currentBeat, snapshot.nextBeat]);

  const currentNotes = useMemo(() => {
    if (!currentBeat || currentBeat.isRest) return [];
    return currentBeat.notes;
  }, [currentBeat]);

  const nextNotes = useMemo(() => {
    if (!nextPlayableBeat || nextPlayableBeat.isRest) return [];
    return nextPlayableBeat.notes;
  }, [nextPlayableBeat]);

  const currentDrumPieces = useMemo(
    () => (isPercussion ? extractDrumPieces(focusTrack, currentNotes) : []),
    [isPercussion, focusTrack, currentNotes]
  );

  const nextDrumPieces = useMemo(
    () => (isPercussion ? extractDrumPieces(focusTrack, nextNotes) : []),
    [isPercussion, focusTrack, nextNotes]
  );

  const maxFret = useMemo(() => {
    let highest = 15;
    for (const n of [...currentNotes, ...nextNotes]) {
      if (Number.isFinite(n.fret) && n.fret > highest) {
        highest = Math.min(22, n.fret + 2);
      }
    }
    return highest;
  }, [currentNotes, nextNotes]);

  const frets = useMemo(() => Array.from({ length: maxFret + 1 }, (_, i) => i), [maxFret]);


  return (
    <section aria-label="Manche" className="rounded-card bg-surface px-3 py-2">
      {/* Kit Batterie en direct (lorsque la piste sélectionnée est une batterie) */}
      {isPercussion && (
        <div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {DRUM_KIT_PIECES.map((piece) => {
              const activeHits = currentDrumPieces.filter((p) => p.group === piece.id);
              const upcomingHits = nextDrumPieces.filter((p) => p.group === piece.id);
              const isActive = activeHits.length > 0;
              const isNext = !isActive && upcomingHits.length > 0;

              return (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => onPreviewMidi?.(piece.previewMidi)}
                  title={`Écouter ${piece.label}`}
                  className={`flex flex-col items-start justify-between rounded-lg border px-3 py-2.5 text-left transition-all ${
                    isActive
                      ? 'border-accent-ink bg-accent text-white'
                      : isNext
                      ? 'border-warning bg-bg text-warning'
                      : 'border-line bg-bg text-muted hover:border-control hover:text-white'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-base font-semibold">{piece.label}</span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isActive ? 'bg-white' : isNext ? 'bg-warning' : 'bg-line'
                      }`}
                    />
                  </div>
                  <span className="mt-1 text-sm">
                    {isActive
                      ? activeHits.map((h) => h.short).join(' · ')
                      : isNext
                      ? `Bientôt : ${upcomingHits.map((h) => h.short).join(' · ')}`
                      : piece.short}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-sm text-muted">Clique sur un élément pour l’entendre.</p>
        </div>
      )}

      {/* Manche interactif Basse ou Guitare avec doigtés main gauche */}
      {isStringed && (
        <div className="overflow-x-auto">
          <div className="min-w-[760px] rounded-lg px-1 py-1">
            <div
              className="mb-1 grid items-center gap-1 text-center text-sm text-muted tabular-nums"
              style={{ gridTemplateColumns: `48px repeat(${frets.length}, minmax(38px, 1fr))` }}
            >
              <span className="text-left text-sm text-muted">Corde</span>
              {frets.map((fret) => (
                <span key={fret} className={INLAY_FRETS.has(fret) ? 'font-semibold text-accent-ink' : ''}>
                  {fret}
                </span>
              ))}
            </div>

            <div className="relative space-y-1">
              {tuning.map((openMidi, topIdx) => {
                const stringNum = tuning.length - topIdx;
                const openInfo = midiToNoteInfo(openMidi);
                const thickness = isGuitar
                  ? Math.min(2.6, 0.9 + topIdx * 0.3)
                  : Math.min(3.2, 1.1 + topIdx * 0.45);

                return (
                  <div
                    key={stringNum}
                    className="grid items-center gap-1"
                    style={{ gridTemplateColumns: `48px repeat(${frets.length}, minmax(38px, 1fr))` }}
                  >
                    <div className="flex items-center gap-1.5 pr-1 text-base font-semibold text-ink">
                      <span>{openInfo.latin}</span>
                    </div>

                    {frets.map((fret) => {
                      const activeNote = currentNotes.find(
                        (n) => n.string === stringNum && n.fret === fret
                      );
                      const upcomingNote = !activeNote
                        ? nextNotes.find((n) => n.string === stringNum && n.fret === fret)
                        : undefined;

                      const noteName = activeNote
                        ? midiToNoteInfo(activeNote.realValue).latin
                        : upcomingNote
                        ? midiToNoteInfo(upcomingNote.realValue).latin
                        : null;

                      const fingerHint = isGuitar
                        ? null
                        : activeNote
                        ? computeBassFingering(fret, currentBeat)
                        : upcomingNote
                        ? computeBassFingering(fret, nextPlayableBeat)
                        : null;

                      const showInlay =
                        topIdx === Math.floor(tuning.length / 2) &&
                        INLAY_FRETS.has(fret) &&
                        lastPlayedCell !== `${stringNum}:${fret}` &&
                        !activeNote &&
                        !upcomingNote;

                      const cellMidi = openMidi + fret;
                      const cellNote = midiToNoteInfo(cellMidi);
                      const cellKey = `${stringNum}:${fret}`;
                      return (
                        <button
                          key={fret}
                          type="button"
                          onClick={() => {
                            setLastPlayedCell(cellKey);
                            onPreviewMidi?.(cellMidi);
                          }}
                          aria-label={`Corde de ${openInfo.latin}, ${fret === 0 ? 'à vide' : `case ${fret}`} : ${cellNote.latin}${
                            fingerHint ? `, ${fingerHint.fingerName}` : ''
                          }`}
                          className={`relative flex h-11 md:h-8 cursor-pointer items-center justify-center border-r transition-colors hover:bg-line focus-visible:ring-2 focus-visible:ring-accent-ink ${
                            fret === 0
                              ? 'border-r-2 border-muted bg-surface'
                              : 'border-line'
                          }`}
                        >
                          <span
                            className="pointer-events-none absolute inset-x-0 bg-control/60"
                            style={{ height: `${thickness}px` }}
                          />

                          {showInlay && (
                            <span
                              className={`pointer-events-none z-0 rounded-full bg-line ${
                                DOUBLE_INLAY_FRETS.has(fret)
                                  ? 'h-2.5 w-2.5 ring-2 ring-control'
                                  : 'h-2 w-2'
                              }`}
                            />
                          )}

                          {lastPlayedCell === cellKey && !activeNote && !upcomingNote && (
                            <span className="z-10 flex h-7 min-w-[34px] items-center justify-center rounded-full bg-ink px-1 text-sm font-bold text-surface">
                              {cellNote.latin}
                            </span>
                          )}

                          {activeNote && (
                            <span
                              className={`z-10 flex h-7 min-w-[36px] items-center justify-center rounded-full px-1 text-sm font-bold text-white ring-2 ${
                                liveMatchStatus === 'match'
                                  ? 'bg-success text-bg ring-success'
                                  : 'bg-accent ring-accent-ink'
                              }`}
                            >
                              {noteName}
                              {fingerHint && (
                                <span className="ml-0.5 text-[12px] font-semibold text-white">
                                  {fingerHint.shortLabel}
                                </span>
                              )}
                            </span>
                          )}

                          {upcomingNote && (
                            <span className="z-10 flex h-7 min-w-[34px] items-center justify-center rounded-full border-2 border-warning bg-bg px-1 text-sm font-semibold text-warning">
                              {noteName}
                              {fingerHint && (
                                <span className="ml-0.5 text-[12px] text-warning">
                                  {fingerHint.shortLabel}
                                </span>
                              )}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <p className="mt-1 text-sm text-muted">{currentBeat ? 'Violet : la note à jouer, avec son doigt. Jaune : la suivante.' : 'Touche une case pour l’entendre.'}</p>
          </div>
        </div>
      )}
    </section>
  );
}
