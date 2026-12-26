import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import {
  METRONOME_PATTERN_OPTIONS,
  METRONOME_SOUND_OPTIONS,
  type MetronomeConfig,
  type MetronomePattern,
  type MetronomeSound,
} from '../lib/customMetronome';
import type { SpeedTrainerConfig } from './Fretboard';

const FIELD = 'min-h-11 rounded-lg border border-control bg-bg px-3 text-base text-white';

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-4 first:border-t-0">
      <h3 className="mb-1 text-lead font-semibold text-white">{title}</h3>
      {children}
    </section>
  );
}

function SettingsRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 text-base text-ink">
      <span>{label}</span>
      {children}
    </div>
  );
}

export function SettingsSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 text-base text-ink">
      {label}
      <input type="checkbox" role="switch" checked={checked} onChange={onChange} className="h-5 w-5 accent-accent-ink" />
    </label>
  );
}

export function SettingsSelect<T extends string | number>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <SettingsRow label={label}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value)!.value)}
        className={FIELD}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </SettingsRow>
  );
}

export function SettingsRange({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (value: number) => void }) {
  return (
    <SettingsRow label={label}>
      <input type="range" aria-label={label} min={0} max={max} step={0.02} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-11 w-40 cursor-pointer accent-accent-ink" />
    </SettingsRow>
  );
}

export function MetronomeSettings({ config, onChange, onTest }: {
  config: MetronomeConfig;
  onChange: (patch: Partial<MetronomeConfig>) => void;
  onTest: () => void;
}) {
  return (
    <>
      <SettingsSelect<MetronomePattern> label="Le clic tombe sur" value={config.pattern} options={METRONOME_PATTERN_OPTIONS} onChange={(pattern) => onChange({ pattern })} />
      <SettingsSelect<MetronomeSound> label="Son du clic" value={config.sound} options={METRONOME_SOUND_OPTIONS.map((o) => ({ value: o.id, label: o.label }))} onChange={(sound) => onChange({ sound })} />
      <SettingsRange label="Volume du clic" value={config.volume} max={1.5} onChange={(volume) => onChange({ volume })} />
      <button type="button" className="btn btn-quiet -ml-2" onClick={onTest}>Écouter le clic</button>
    </>
  );
}

export function SpeedTrainerSettings({ config, onToggle, onChange }: {
  config: SpeedTrainerConfig;
  onToggle: () => void;
  onChange: (patch: Partial<SpeedTrainerConfig>) => void;
}) {
  const number = (label: string, value: number, key: 'startBpm' | 'goalBpm') => (
    <SettingsRow label={label}>
      <input
        type="number" aria-label={label} min={30} max={240} defaultValue={value} key={`${key}-${value}`}
        onBlur={(e) => onChange({ [key]: Math.max(30, Math.min(240, Number(e.target.value) || value)) })}
        className={`${FIELD} w-24`}
      />
    </SettingsRow>
  );
  return (
    <>
      <SettingsSwitch label="Accélérer peu à peu" checked={config.enabled} onChange={onToggle} />
      {config.enabled && (
        <>
          {number('De (BPM)', config.startBpm, 'startBpm')}
          {number('À (BPM)', config.goalBpm, 'goalBpm')}
          <SettingsSelect label="Ajouter" value={config.stepBpm} options={[2, 4, 5, 10].map((v) => ({ value: v, label: `+${v} BPM` }))} onChange={(stepBpm) => onChange({ stepBpm })} />
          <SettingsSelect label="Après" value={config.loopsPerStep} options={[1, 2, 4].map((v) => ({ value: v, label: `${v} tour${v > 1 ? 's' : ''}` }))} onChange={(loopsPerStep) => onChange({ loopsPerStep })} />
        </>
      )}
    </>
  );
}

/** Panneau latéral : par-dessus la partition, sans la redimensionner. */
export function PlayerSettings({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
  }, []);
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Réglages">
      <button type="button" aria-label="Fermer les réglages" className="absolute inset-0 h-full w-full cursor-default bg-black/50" onClick={onClose} tabIndex={-1} />
      <div ref={panel} tabIndex={-1} className="absolute inset-y-0 right-0 w-full max-w-[400px] overflow-y-auto bg-surface px-5 pb-10 pt-4 outline-none">
        <div className="flex items-center justify-between">
          <h2 className="text-section font-bold text-white">Réglages</h2>
          <button type="button" className="btn btn-quiet" onClick={onClose} aria-label="Fermer"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
