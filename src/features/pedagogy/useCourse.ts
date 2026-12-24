import { useCallback, useEffect, useState } from 'react';
import type { CourseDataset } from './courseModel';

/** Charge le programme de 26 semaines, une seule fois. */
export function useCourse() {
  const [dataset, setDataset] = useState<CourseDataset | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError('');
    fetch(`${import.meta.env.BASE_URL}data/parcours-basse-v1.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`erreur ${res.status}`);
        return res.json() as Promise<CourseDataset>;
      })
      .then((data) => {
        if (data?.format !== 'basscours.parcours-basse' || !Array.isArray(data.weeks)) throw new Error('format inattendu');
        if (!cancelled) setDataset(data);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(`Le programme n’a pas pu être chargé (${cause instanceof Error ? cause.message : 'erreur inconnue'}).`);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { dataset, error, retry };
}
