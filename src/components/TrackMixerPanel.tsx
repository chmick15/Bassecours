import * as alphaTab from '@coderline/alphatab';
import { Eye, EyeOff, Sliders, Volume2, VolumeX, X } from 'lucide-react';
import { useState } from 'react';
import {
  ClefChoice,
  DisplayMode,
  getProgramLabel,
  getRoleLabel,
  GM_PRESETS,
  TrackAdaptationConfig,
} from '../lib/instrumentAdapter';
import { MASTERING_PRESET_INFO, MasteringPreset } from '../lib/audioMastering';

interface TrackMixerPanelProps {
  tracks: alphaTab.model.Track[];
  configs: Record<number, TrackAdaptationConfig>;
  visibleTrackIndexes: number[];
  focusTrackIndex: number;
  masterVolume: number;
  masteringPreset: MasteringPreset;
  onMasteringPresetChange: (preset: MasteringPreset) => void;
  onMasterVolumeChange: (volume: number) => void;
  onToggleTrackVisible: (trackIndex: number) => void;
  onSelectFocusTrack: (trackIndex: number) => void;
  onUpdateTrackConfig: (trackIndex: number, patch: Partial<TrackAdaptationConfig>, reRenderScore: boolean) => void;
  onClose?: () => void;
}

export function TrackMixerPanel({
  tracks,
  configs,
  visibleTrackIndexes,
  focusTrackIndex,
  masterVolume,
  masteringPreset,
  onMasteringPresetChange,
  onMasterVolumeChange,
  onToggleTrackVisible,
  onSelectFocusTrack,
  onUpdateTrackConfig,
  onClose,
}: TrackMixerPanelProps) {
  const [expandedTrack, setExpandedTrack] = useState<number | null>(null);

  return (
    <aside className="flex flex-col gap-4">
      <section className="rounded-card bg-surface p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-section font-bold text-white">
            Volume de chaque instrument
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted tabular-nums">
              {visibleTrackIndexes.length}/{tracks.length}
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="btn btn-quiet min-w-11 px-0"
                aria-label="Fermer le mixeur"
              >
                <X className="h-5 w-5.5" />
              </button>
            )}
          </div>
        </div>

        {/* Mastering Studio Audio (EQ, compression, présence basse) */}
        <div className="mt-4">
          <span className="mb-1.5 block text-sm font-medium text-muted">
            Rendu Audio Studio
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['songsterr', 'Songsterr'],
                ['bass_focus', 'Focus Basse'],
                ['natural', 'Naturel'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onMasteringPresetChange(key)}
                aria-pressed={masteringPreset === key}
                className="btn btn-secondary px-2"
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-sm text-muted">
            {MASTERING_PRESET_INFO[masteringPreset].description}
          </p>
        </div>

        {/* Master Volume */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-1.5 text-accent-ink">
              <Volume2 className="h-5 w-5.5" />
              Volume général
            </span>
            <span className="font-semibold text-white tabular-nums">
              {Math.round(masterVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={masterVolume}
            onChange={(e) => onMasterVolumeChange(Number(e.target.value))}
            className="h-8 w-full cursor-pointer accent-accent-ink"
            aria-label="Volume général"
          />
        </div>
      </section>

      <section className="rounded-card bg-surface p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lead font-semibold text-white">Pistes</h3>
          <span className="text-sm text-muted">Œil : voir la piste · M : la couper · S : elle seule</span>
        </div>

        {tracks.length === 0 ? (
          <p className="text-sm text-muted">Aucune piste chargée.</p>
        ) : (
          <div className="divide-y divide-line">
            {tracks.map((track) => {
              const cfg = configs[track.index];
              if (!cfg) return null;
              const isVisible = visibleTrackIndexes.includes(track.index);
              const isFocused = focusTrackIndex === track.index;
              const isExpanded = expandedTrack === track.index;
              const isPercussion = Boolean(track.staves[0]?.isPercussion || cfg.role === 'drums');

              return (
                <div key={track.index} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectFocusTrack(track.index)}
                      className="min-h-11 min-w-40 flex-1 text-left"
                      title="Suivre cette piste sur le manche de basse"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm text-muted tabular-nums">
                          {String(track.index + 1).padStart(2, '0')}
                        </span>
                        <span
                          className={`truncate text-base font-semibold ${
                            isFocused ? 'text-accent-ink' : 'text-ink'
                          }`}
                        >
                          {track.name}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-muted">
                        <span>{getRoleLabel(cfg.role)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{getProgramLabel(cfg.program, isPercussion)}</span>
                        {isFocused && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-accent-ink">Focus manche</span>
                          </>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleTrackVisible(track.index)}
                        aria-pressed={isVisible}
                        title={isVisible ? 'Masquer de la partition' : 'Afficher sur la partition'}
                        aria-label={isVisible ? `Masquer ${track.name} de la partition` : `Afficher ${track.name} sur la partition`}
                        className="btn btn-secondary min-w-11 px-0"
                      >
                        {isVisible ? <Eye className="h-5 w-5.5" /> : <EyeOff className="h-5 w-5.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTrackConfig(track.index, { muted: !cfg.muted }, false)
                        }
                        aria-pressed={cfg.muted}
                        title="Couper cette piste (Mute)"
                        aria-label={`Couper ${track.name}`}
                        className="btn btn-secondary min-w-11 px-0"
                      >
                        M
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTrackConfig(track.index, { solo: !cfg.solo }, false)
                        }
                        aria-pressed={cfg.solo}
                        title="Écouter uniquement cette piste (Solo)"
                        aria-label={`Écouter seulement ${track.name}`}
                        className="btn btn-secondary min-w-11 px-0"
                      >
                        S
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedTrack(isExpanded ? null : track.index)}
                        aria-expanded={isExpanded}
                        title="Régler clef, tablature et instrument"
                        aria-pressed={isExpanded}
                        aria-label={`Régler ${track.name}`}
                        className="btn btn-secondary min-w-11 px-0"
                      >
                        <Sliders className="h-5 w-5.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    {cfg.muted ? (
                      <VolumeX className="h-5 w-5.5 shrink-0 text-muted" />
                    ) : (
                      <Volume2 className="h-5 w-5.5 shrink-0 text-muted" />
                    )}
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={cfg.volume}
                      onChange={(e) =>
                        onUpdateTrackConfig(track.index, { volume: Number(e.target.value) }, false)
                      }
                      className="h-8 min-w-0 flex-1 cursor-pointer accent-accent-ink"
                      aria-label={`Volume ${track.name}`}
                    />
                    <span className="w-12 text-right text-sm text-muted tabular-nums">
                      {Math.round(cfg.volume * 100)}%
                    </span>
                  </div>

                  {isExpanded && !isPercussion && (
                    <div className="mt-3 space-y-2.5 rounded-lg bg-raised p-3 text-sm">
                      <div>
                        <label className="mb-1 block text-sm text-muted">Clé de lecture</label>
                        <select
                          value={cfg.clefChoice}
                          onChange={(e) =>
                            onUpdateTrackConfig(
                              track.index,
                              { clefChoice: e.target.value as ClefChoice },
                              true
                            )
                          }
                          className="field w-full"
                        >
                          <option value="auto">
                            Automatique ({cfg.role === 'bass' || cfg.role === 'piano_lh' ? 'Clé de Fa' : 'Clé de Sol'})
                          </option>
                          <option value="F4">Clé de Fa (F4)</option>
                          <option value="G2">Clé de Sol (G2)</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-sm text-muted">Affichage</label>
                        <select
                          value={cfg.displayMode}
                          onChange={(e) =>
                            onUpdateTrackConfig(
                              track.index,
                              { displayMode: e.target.value as DisplayMode },
                              true
                            )
                          }
                          className="field w-full"
                        >
                          <option value="both">Partition + Tablature</option>
                          <option value="standard">Partition seule</option>
                          <option value="tab">Tablature seule</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-sm text-muted">Instrument SoundFont</label>
                        <select
                          value={cfg.program}
                          onChange={(e) =>
                            onUpdateTrackConfig(
                              track.index,
                              { program: Number(e.target.value) },
                              true
                            )
                          }
                          className="field w-full"
                        >
                          {GM_PRESETS.map((preset) => (
                            <option key={preset.program} value={preset.program}>
                              {preset.category} · {preset.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </aside>
  );
}
