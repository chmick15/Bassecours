import { useEffect, useRef } from 'react';
import { addMeasuredPracticeTime, type CourseProgressState } from './courseProgressStore';

const STEP = 15;

/**
 * Compte le temps de travail tout seul. Il avance tant que la musique joue, ou pendant 5 minutes après le dernier geste ;
 * il s'arrête si l'écran est caché. `sessionId` null : rien à compter sur cet écran.
 */
export function usePracticeClock(sessionId: string | null, onProgressChange: (updater: (prev: CourseProgressState) => CourseProgressState) => void, playing: boolean): void {
  const lastSign = useRef(Date.now());
  const playingRef = useRef(playing);
  playingRef.current = playing;
  useEffect(() => {
    if (!sessionId) return;
    let since = Date.now();
    lastSign.current = since;
    const seen = () => {
      lastSign.current = Date.now();
    };
    const count = () => {
      const now = Date.now();
      const seconds = Math.min(STEP, Math.round((now - since) / 1000));
      since = now;
      if (seconds <= 0 || document.hidden || (!playingRef.current && now - lastSign.current > 5 * 60_000)) return;
      onProgressChange((prev) => addMeasuredPracticeTime(prev, sessionId, seconds));
    };
    window.addEventListener('pointerdown', seen);
    window.addEventListener('keydown', seen);
    const id = window.setInterval(count, STEP * 1000);
    return () => {
      window.removeEventListener('pointerdown', seen);
      window.removeEventListener('keydown', seen);
      window.clearInterval(id);
      count();
    };
  }, [sessionId, onProgressChange]);
}
