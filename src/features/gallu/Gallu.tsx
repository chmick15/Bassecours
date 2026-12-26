import { useEffect, useRef, useState } from 'react';
import art from '../../assets/images/gallu.webp';
import layers from '../../assets/images/gallu-calques.webp';
import { playBassReferenceMidi } from '../../lib/bassTonePlayer';
import { galluBus, galluReact } from './galluBus';
import { createPuppet, VIEW, type Puppet } from './galluRig';
import { createJukebox, galluPlace, PAUSE_MS } from './galluTunes';

const nextNote = createJukebox();
/** Le premier clic d'une série : jamais deux fois de suite le même geste. */
const HELLOS = ['coucou', 'pirouette', 'rock'] as const;
let hello = 0;

interface GalluProps {
  /** Classes de largeur ; la hauteur suit. */
  className?: string;
  /** Phrase en cours : Gallu remue le bec le temps de la lire. */
  speech?: string;
  onTouch?: () => void;
}

/** Gallu, vivant : il respire, regarde, écoute la musique et joue avec toi. Un clic, une note ; plusieurs clics, un air connu. */
export function Gallu({ className = 'w-40', speech, onTouch }: GalluProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const puppet = useRef<Puppet | null>(null);
  const speechRef = useRef(speech);
  speechRef.current = speech;
  /** Tant que la marionnette n'est pas prête, ou sans carte graphique, on montre l'illustration. */
  const [alive, setAlive] = useState(false);

  const [flying, setFlying] = useState<number[]>([]);
  /** Le titre de l'air, donné à la fin pour laisser le temps de le reconnaître. */
  const [titre, setTitre] = useState('');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const announce = (text: string) => {
    setTitre(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setTitre(''), 4000);
  };

  const speak = () => {
    if (speechRef.current) puppet.current?.talk(Math.min(4500, 500 + speechRef.current.length * 42));
  };

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let cancelled = false;
    let visible = true;
    const image = new Image();
    const sync = () => (visible && !document.hidden ? puppet.current?.start() : puppet.current?.stop());
    const seen = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    const sized = new ResizeObserver(() => puppet.current?.resize());
    image.onload = () => {
      if (cancelled) return;
      puppet.current = createPuppet(node, image, shadow.current, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (!puppet.current) return;
      setAlive(true);
      seen.observe(node);
      sized.observe(node);
      sync();
      speak();
    };
    image.src = layers;
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelled = true;
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener('visibilitychange', sync);
      puppet.current?.dispose();
      puppet.current = null;
    };
  }, []);

  useEffect(speak, [speech]);

  const touch = () => {
    // Pendant un exercice, il salue sans jouer : ses notes gêneraient la musique.
    if (galluBus.playing) return galluReact('coucou');
    const now = performance.now();
    const note = nextNote(now);
    galluBus.combo = note.rang;
    galluReact(note.fin ? 'final' : note.rang === 1 ? HELLOS[hello++ % HELLOS.length] : 'joue');
    playBassReferenceMidi(note.midi, 0.8, 0.35);
    // La corde qu'on entend est celle qu'on voit vibrer.
    Object.assign(galluBus, galluPlace(note.midi), { pluckAt: now });
    setFlying((list) => [...list.slice(-7), now]);
    window.clearTimeout(timer.current);
    if (note.fin) announce(note.titre);
    else {
      setTitre('');
      // Arrêté en route : s'il a joué assez de notes, il dit quand même ce que c'était.
      if (note.rang >= 6) timer.current = window.setTimeout(() => announce(note.titre), PAUSE_MS);
    }
    // Un seul conseil par série : la bulle ne change pas à chaque note.
    if (note.rang === 1) onTouch?.();
  };

  return (
    <button type="button" onClick={touch} aria-label={onTouch ? 'Gallu : un autre conseil, et une note' : 'Gallu : jouer une note'} className={`relative block shrink-0 touch-manipulation select-none rounded-2xl ${className}`} style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}` }}>
      <span ref={shadow} aria-hidden="true" className="absolute bottom-[3.5%] left-[49%] h-[5%] w-[56%] rounded-[50%] bg-black" style={{ transform: 'translateX(-50%)', opacity: 0.55 }} />
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" style={{ opacity: alive ? 1 : 0 }} />
      {!alive && <img src={art} alt="" className="absolute" style={{ width: `${(1024 / VIEW.w) * 100}%`, maxWidth: 'none', left: `${(-VIEW.x / VIEW.w) * 100}%`, top: 0 }} />}
      {flying.map((id, i) => (
        <span key={id} aria-hidden="true" className="gallu-note" style={{ left: `${30 + ((id * 7) % 45)}%` }} onAnimationEnd={() => setFlying((list) => list.filter((x) => x !== id))}>{i % 2 ? '♫' : '♪'}</span>
      ))}
      <span role="status" className="absolute inset-x-0 bottom-0 z-10 flex justify-center">
        {titre && <span className="rounded-lg bg-raised px-2 py-1 text-center text-xs font-semibold leading-tight text-white shadow-lg">♪ {titre}</span>}
      </span>
    </button>
  );
}
