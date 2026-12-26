import * as alphaTab from '@coderline/alphatab';
import { Mic, MicOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BASS_TUNING_PRESETS,
  BassTuningPresetId,
  detectBassPitchYin,
  judgeString,
  PitchDetectionResult,
} from '../lib/bassPitchDetector';
import { midiToNoteInfo } from '../lib/noteHelpers';

export type LiveNoteMatchStatus = 'idle' | 'listening' | 'match' | 'mismatch';

interface BassTunerStripProps {
  open: boolean;
  expectedNote: alphaTab.model.Note | null;
  isRest: boolean;
  onClose?: () => void;
  onLiveMatchChange?: (status: LiveNoteMatchStatus, detectedMidi: number | null) => void;
}

function medianNumber(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

export function BassTunerStrip({
  open,
  expectedNote,
  isRest,
  onClose,
  onLiveMatchChange,
}: BassTunerStripProps) {
  const [isListening, setIsListening] = useState(false);
  const [permissionError, setPermissionError] = useState('');
  const [tuningPreset, setTuningPreset] = useState<BassTuningPresetId>('4-standard');
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [pitch, setPitch] = useState<PitchDetectionResult | null>(null);
  /** Corde que l'élève dit accorder ; null : la plus proche du son entendu. */
  const [picked, setPicked] = useState<number | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const freqHistoryRef = useRef<number[]>([]);
  const lastUiCommitRef = useRef<number>(0);

  const stopListening = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (ctxRef.current) {
      void ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    analyserRef.current = null;
    freqHistoryRef.current = [];
    setIsListening(false);
    setPitch(null);
    onLiveMatchChange?.('idle', null);
  }, [onLiveMatchChange]);

  const startListening = useCallback(
    async (deviceIdOverride?: string) => {
      stopListening();
      setPermissionError('');

      if (!navigator.mediaDevices?.getUserMedia) {
        setPermissionError("L’entrée micro n’est pas disponible dans ce navigateur.");
        return;
      }

      try {
        const targetDeviceId = deviceIdOverride ?? selectedDeviceId;
        const audioConstraints: MediaTrackConstraints = {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        };
        if (targetDeviceId) {
          audioConstraints.deviceId = { exact: targetDeviceId };
        }

        const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
        streamRef.current = stream;

        // Refresh audio input list once permission is granted
        if (navigator.mediaDevices.enumerateDevices) {
          const all = await navigator.mediaDevices.enumerateDevices();
          setAudioDevices(all.filter((d) => d.kind === 'audioinput'));
        }

        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        ctxRef.current = ctx;

        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = ctx.sampleRate > 55000 ? 8192 : 4096;
        analyser.smoothingTimeConstant = 0;
        source.connect(analyser);
        analyserRef.current = analyser;

        const buffer = new Float32Array(analyser.fftSize);
        setIsListening(true);

        const MIN_ANALYSIS_INTERVAL_MS = 55;
        let lastAnalysisAt = 0;

        const tick = (now: number) => {
          const currentAnalyser = analyserRef.current;
          const currentCtx = ctxRef.current;
          if (!currentAnalyser || !currentCtx) return;

          if (now - lastAnalysisAt < MIN_ANALYSIS_INTERVAL_MS) {
            rafRef.current = requestAnimationFrame(tick);
            return;
          }
          lastAnalysisAt = now;

          currentAnalyser.getFloatTimeDomainData(buffer);
          const raw = detectBassPitchYin(buffer, currentCtx.sampleRate, 0.008);

          if (raw) {
            const history = freqHistoryRef.current;
            history.push(raw.frequencyHz);
            if (history.length > 4) history.shift();

            const smoothedHz = medianNumber(history);
            const midiFloat = 69 + 12 * Math.log2(smoothedHz / 440);
            const midi = Math.round(midiFloat);
            const cents = Math.round((midiFloat - midi) * 100);

            lastUiCommitRef.current = now;
            setPitch({
              ...raw,
              frequencyHz: smoothedHz,
              midi,
              cents,
              note: midiToNoteInfo(midi),
            });
          } else if (now - lastUiCommitRef.current >= 220) {
            lastUiCommitRef.current = now;
            freqHistoryRef.current = [];
            setPitch(null);
          }

          rafRef.current = requestAnimationFrame(tick);
        };

        rafRef.current = requestAnimationFrame(tick);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/denied|notallowed|permission/i.test(msg)) {
          setPermissionError(
            "Accès au microphone refusé. Autorise le micro dans ton navigateur pour accorder ta basse."
          );
        } else {
          setPermissionError(`Impossible d’ouvrir le micro : ${msg}`);
        }
        stopListening();
      }
    },
    [selectedDeviceId, stopListening]
  );

  // Clean up mic stream when closed or unmounted
  useEffect(() => {
    if (!open && isListening) {
      stopListening();
    }
  }, [open, isListening, stopListening]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  const expectedInfo = useMemo(() => {
    if (!expectedNote || isRest) return null;
    return midiToNoteInfo(expectedNote.realValue);
  }, [expectedNote, isRest]);

  const liveMatch = useMemo<{
    status: LiveNoteMatchStatus;
    headline: string;
    detail: string;
  }>(() => {
    if (!isListening) {
      return {
        status: 'idle',
        headline: 'Écoute inactive',
        detail: 'Active le micro ou ton interface audio',
      };
    }
    if (!expectedInfo) {
      return {
        status: 'listening',
        headline: 'En attente de note',
        detail: 'Joue une corde à vide pour l’accorder, ou lance le morceau',
      };
    }
    if (!pitch) {
      return {
        status: 'listening',
        headline: `Attendue : ${expectedInfo.fullIntl} (${expectedInfo.fullLatin})`,
        detail: 'Joue la note sur ta basse…',
      };
    }

    const confidencePct = Math.round(pitch.confidence * 100);
    if (pitch.confidence < 0.72) {
      return {
        status: 'listening',
        headline: `Signal incertain (${confidencePct}%)`,
        detail: `Attendue : ${expectedInfo.fullIntl} (${expectedInfo.fullLatin}) · Joue la note plus franchement`,
      };
    }

    const samePitchClass = (pitch.midi % 12 + 12) % 12 === (expectedInfo.midi % 12 + 12) % 12;
    const exactMidi = pitch.midi === expectedInfo.midi;
    if (samePitchClass) {
      return {
        status: 'match',
        headline: exactMidi ? `Note juste : ${expectedInfo.fullIntl}` : `Note juste (octave) : ${pitch.note.fullIntl}`,
        detail: `${expectedInfo.fullLatin} validée · ${pitch.frequencyHz.toFixed(1)} Hz · ${confidencePct}%`,
      };
    }

    return {
      status: 'mismatch',
      headline: `Joué : ${pitch.note.fullIntl} (${pitch.note.fullLatin})`,
      detail: `Attendue : ${expectedInfo.fullIntl} (${expectedInfo.fullLatin}) · ${confidencePct}%`,
    };
  }, [isListening, expectedInfo, pitch]);

  useEffect(() => {
    onLiveMatchChange?.(liveMatch.status, pitch?.midi ?? null);
  }, [liveMatch.status, pitch?.midi, onLiveMatchChange]);

  if (!open) return null;

  const strings = [...BASS_TUNING_PRESETS[tuningPreset].strings].sort((a, b) => a.midi - b.midi);
  // Pendant un morceau, on vérifie la note écrite. Toucher une corde repasse à l'accordage.
  const checking = Boolean(expectedInfo) && picked === null;
  const heard = pitch && !checking ? judgeString(pitch.frequencyHz, tuningPreset, picked) : null;
  const cents = Math.max(-50, Math.min(50, heard ? heard.cents : pitch?.cents ?? 0));
  const isInTune = checking ? liveMatch.status === 'match' : heard?.verdict === 'juste';
  const name = (latin: string) => latin.replace(/\d/, '');
  const pickedName = name(strings.find((s) => s.midi === picked)?.latin ?? '');
  const far = heard && Math.abs(heard.cents) >= 80 ? 'Beaucoup trop' : 'Trop';
  const advice = !isListening
    ? 'Active le micro, puis joue une corde à la fois.'
    : checking
    ? liveMatch.headline
    : !heard
    ? picked === null ? 'Joue une corde…' : `Joue la corde de ${pickedName}…`
    : heard.verdict === 'incertain'
    ? picked === null
      ? 'Quelle corde joues-tu ? Touche son nom ci-dessous.'
      : `Ce son est trop loin de ${pickedName}. Vérifie la corde, joue-la à vide, et ne force pas.`
    : heard.verdict === 'juste'
    ? `${name(heard.target.latin)} : c’est juste.`
    : heard.verdict === 'bas'
    ? `${far} bas pour ${name(heard.target.latin)} : tends un peu la corde.`
    : `${far} haut pour ${name(heard.target.latin)} : détends un peu la corde.`;

  return (
    <section aria-label="Accordeur" className="card">
      <div className="flex flex-wrap items-center gap-5">
        <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl bg-bg text-page font-bold text-white">
          {pitch ? pitch.note.fullLatin : '—'}
        </div>
        <div className="min-w-56 flex-1">
          <p role="status" className={`text-lead font-semibold ${isInTune ? 'text-success' : 'text-white'}`}>{advice}</p>
          <div className="relative mt-3 h-3 rounded-full bg-bg" aria-hidden="true">
            <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-control" />
            {pitch && (
              <span
                className={`absolute top-1/2 h-5 w-3 -translate-x-1/2 -translate-y-1/2 rounded ${isInTune ? 'bg-success' : 'bg-accent-ink'}`}
                style={{ left: `${50 + cents * 0.9}%` }}
              />
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Corde à accorder">
            {strings.map((str) => {
              const active = picked === str.midi || (picked === null && heard?.target.midi === str.midi && heard.verdict !== 'incertain');
              return (
                <button
                  key={str.label} type="button" aria-pressed={picked === str.midi}
                  onClick={() => setPicked((p) => (p === str.midi ? null : str.midi))}
                  className={`min-h-11 min-w-11 rounded-lg px-3 text-base ${picked === str.midi ? 'bg-accent font-semibold text-white' : active ? 'font-semibold text-white underline underline-offset-4' : 'text-muted hover:text-white'}`}
                >
                  {name(str.latin)}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-muted">{picked === null ? 'Touche une corde pour n’accorder qu’elle.' : `Tu accordes ${pickedName}. Retouche-la pour revenir au mode automatique.`}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-secondary" onClick={() => (isListening ? stopListening() : void startListening())}>
          {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          {isListening ? 'Couper le micro' : 'Activer le micro'}
        </button>
        {onClose && (
          <button type="button" className="btn btn-quiet" onClick={() => { stopListening(); onClose(); }}>Fermer</button>
        )}
      </div>

      {checking && isListening && (
        <p className={`mt-4 text-base ${liveMatch.status === 'match' ? 'text-success' : liveMatch.status === 'mismatch' ? 'text-warning' : 'text-muted'}`}>
          {liveMatch.detail}
        </p>
      )}
      {permissionError && <p className="mt-4 text-base text-warning">{permissionError}</p>}

      <details className="mt-3 text-base text-muted">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-accent-ink">Autre accordage ou autre micro</summary>
        <div className="flex flex-wrap gap-3">
          <select aria-label="Accordage" value={tuningPreset} onChange={(e) => { setTuningPreset(e.target.value as BassTuningPresetId); setPicked(null); }} className="min-h-11 rounded-lg border border-control bg-bg px-3 text-base text-white">
            <option value="4-standard">4 cordes : Mi La Ré Sol</option>
            <option value="4-drop-d">4 cordes : Ré La Ré Sol</option>
            <option value="5-standard">5 cordes</option>
          </select>
          {audioDevices.length > 1 && (
            <select
              aria-label="Micro"
              value={selectedDeviceId}
              onChange={(e) => {
                setSelectedDeviceId(e.target.value);
                if (isListening) void startListening(e.target.value);
              }}
              className="min-h-11 max-w-full rounded-lg border border-control bg-bg px-3 text-base text-white"
            >
              <option value="">Micro par défaut</option>
              {audioDevices.map((dev, k) => (
                <option key={dev.deviceId || k} value={dev.deviceId}>{dev.label || `Micro ${k + 1}`}</option>
              ))}
            </select>
          )}
        </div>
      </details>
    </section>
  );
}
