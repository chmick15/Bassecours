import galluMascot from '../assets/images/gallu_character_1797694147077.jpg';
import galluBassPlay from '../assets/images/gallu_bass_play_1797695005470.jpg';
import galluBassCoach from '../assets/images/gallu_bass_coach_1797695005475.jpg';

export { galluMascot };

type GalluPose = 'default' | 'play' | 'coach';
type GalluAnimation = 'none' | 'idle' | 'groove' | 'cheer';

const POSE_SRC: Record<GalluPose, string> = {
  default: galluMascot,
  play: galluBassPlay,
  coach: galluBassCoach,
};

interface GalluAvatarProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  pose?: GalluPose;
  animation?: GalluAnimation;
  showNotes?: boolean;
  className?: string;
}

export function GalluAvatar({
  size = 'md',
  pose = 'default',
  animation = 'idle',
  showNotes,
  className = '',
}: GalluAvatarProps) {
  const dims =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
      ? 'h-16 w-16 rounded-xl'
      : size === 'xl'
      ? 'h-24 w-24 rounded-2xl'
      : 'h-11 w-11 rounded-xl';
  const animClass =
    animation === 'cheer'
      ? 'gallu-anim-cheer'
      : animation === 'groove'
      ? 'gallu-anim-groove'
      : animation === 'idle'
      ? 'gallu-anim-idle'
      : '';
  const shouldShowNotes = showNotes ?? (animation === 'groove' || animation === 'cheer');
  const ringClass =
    animation === 'cheer'
      ? 'border-[#e3c28d] shadow-[0_0_16px_rgba(227,194,141,0.45)]'
      : animation === 'groove'
      ? 'border-[#8a4fd1] shadow-[0_0_12px_rgba(138,79,209,0.35)]'
      : 'border-[#3f355c]';

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center">
      {animation === 'cheer' && (
        <span
          aria-hidden="true"
          className="gallu-ring-cheer pointer-events-none absolute inset-0 rounded-xl border-2 border-[#e3c28d]/75"
        />
      )}
      {shouldShowNotes && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
          <span className="gallu-note-1 absolute -top-1 left-0 text-[11px] font-bold text-[#e3c28d] drop-shadow">
            ♪
          </span>
          <span className="gallu-note-2 absolute -top-1 right-0 text-[11px] font-bold text-[#d7b8f7] drop-shadow">
            ♫
          </span>
          {animation === 'cheer' && (
            <span className="gallu-note-3 absolute -top-2 left-1/2 -translate-x-1/2 text-[10px] font-bold text-emerald-300 drop-shadow">
              ✦
            </span>
          )}
        </span>
      )}
      <div
        className={`relative shrink-0 overflow-hidden border bg-[#161320] transition-colors duration-300 ${dims} ${ringClass} ${animClass} ${className}`}
      >
        <img
          src={POSE_SRC[pose]}
          alt="Gallu, guide de Bass Cours avec sa basse"
          className="h-full w-full object-cover object-center"
          referrerPolicy="no-referrer"
        />
      </div>
    </div>
  );
}

