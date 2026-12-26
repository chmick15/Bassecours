import { Play } from 'lucide-react';
import { useState } from 'react';
import { playBassReferenceMidi } from '../../lib/bassTonePlayer';

interface ClefNote { nom: string; midi: number; /** 0 = ligne du bas, puis une marche par ligne ou interligne. */ step: number; ou: string; vide?: boolean }

/** La basse sonne une octave plus bas que ce qui est écrit : c'est l'usage pour tous les bassistes. */
const NOTES: ClefNote[] = [
  { nom: 'Mi', midi: 28, step: -2, ou: 'corde de Mi à vide. Sous la portée, sur une petite ligne ajoutée.', vide: true },
  { nom: 'Fa', midi: 29, step: -1, ou: 'corde de Mi, case 1. Juste sous la portée.' },
  { nom: 'Sol', midi: 31, step: 0, ou: 'corde de Mi, case 3. Sur la ligne 1, tout en bas.' },
  { nom: 'La', midi: 33, step: 1, ou: 'corde de La à vide. Entre les lignes 1 et 2.', vide: true },
  { nom: 'Si', midi: 35, step: 2, ou: 'corde de La, case 2. Sur la ligne 2.' },
  { nom: 'Do', midi: 36, step: 3, ou: 'corde de La, case 3. Entre les lignes 2 et 3.' },
  { nom: 'Ré', midi: 38, step: 4, ou: 'corde de Ré à vide. Sur la ligne 3, au milieu.', vide: true },
  { nom: 'Mi', midi: 40, step: 5, ou: 'corde de Ré, case 2. Entre les lignes 3 et 4.' },
  { nom: 'Fa', midi: 41, step: 6, ou: 'corde de Ré, case 3. Sur la ligne 4, entre les deux points de la clé.' },
  { nom: 'Sol', midi: 43, step: 7, ou: 'corde de Sol à vide. Entre les lignes 4 et 5.', vide: true },
];
const CHOICES = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
const TOTAL = 10;

const y = (step: number) => 96 - step * 7;

function Staff({ note }: { note: ClefNote }) {
  const up = note.step < 4;
  return (
    <svg viewBox="0 0 280 130" className="h-36 w-full max-w-[320px] rounded-xl bg-bg text-white" role="img" aria-label="Une note à lire sur la portée, en clé de fa">
      {[0, 2, 4, 6, 8].map((s) => <line key={s} x1={18} x2={262} y1={y(s)} y2={y(s)} stroke="currentColor" strokeOpacity={s === 6 ? 0.8 : 0.35} strokeWidth={s === 6 ? 1.6 : 1.1} />)}
      {/* Clé de fa : elle s'enroule sur la ligne 4, celle du Fa, entourée de ses deux points. */}
      <g className="text-accent-ink">
        <circle cx={36} cy={y(6)} r={4.6} fill="currentColor" />
        <path d={`M32 ${y(6)} C32 38 62 36 62 58 C62 76 46 88 30 95`} fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" />
        <circle cx={71} cy={y(7)} r={2.6} fill="currentColor" />
        <circle cx={71} cy={y(5)} r={2.6} fill="currentColor" />
      </g>
      {note.step <= -2 && <line x1={147} x2={183} y1={y(-2)} y2={y(-2)} stroke="currentColor" strokeWidth={1.4} />}
      <ellipse cx={165} cy={y(note.step)} rx={9.5} ry={6.6} transform={`rotate(-16 165 ${y(note.step)})`} fill="currentColor" />
      <line x1={up ? 173.6 : 156.4} x2={up ? 173.6 : 156.4} y1={y(note.step)} y2={y(note.step) + (up ? -40 : 40)} stroke="currentColor" strokeWidth={1.8} />
    </svg>
  );
}

const draw = (openOnly: boolean, not?: ClefNote): ClefNote => {
  const pool = NOTES.filter((n) => (!openOnly || n.vide) && n !== not);
  return pool[Math.floor(Math.random() * pool.length)];
};

/** Dix notes à lire en clé de fa. */
export function ClefTrainer() {
  const [openOnly, setOpenOnly] = useState(true);
  const [note, setNote] = useState(() => draw(true));
  const [n, setN] = useState(0);
  const [score, setScore] = useState(0);
  const [given, setGiven] = useState<string | null>(null);

  const start = (only: boolean) => {
    setOpenOnly(only);
    setNote(draw(only, note));
    setN(0);
    setScore(0);
    setGiven(null);
  };
  const answer = (nom: string) => {
    setGiven(nom);
    if (nom === note.nom) setScore((s) => s + 1);
    playBassReferenceMidi(note.midi, 0.85, 0.55);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Notes à lire">
        <button type="button" className="btn btn-secondary" aria-pressed={openOnly} onClick={() => start(true)}>Cordes à vide</button>
        <button type="button" className="btn btn-secondary" aria-pressed={!openOnly} onClick={() => start(false)}>Cases 0 à 3</button>
      </div>
      <div className="card">
        {n >= TOTAL ? (
          <div role="status">
            <p className="text-lead font-semibold text-white">{score} bonnes réponses sur {TOTAL}</p>
            <p className="mt-1 text-base text-muted">{score >= 8 ? (openOnly ? 'Passe aux cases 0 à 3.' : 'Tu lis la première position.') : 'Repère d’abord la ligne du Fa, entre les deux points de la clé, puis compte.'}</p>
            <button type="button" className="btn btn-secondary mt-4" onClick={() => start(openOnly)}>Refaire une série</button>
          </div>
        ) : (
          <div className="flex flex-col gap-5 md:flex-row">
            <div className="md:w-[320px]"><Staff note={note} /></div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted">Question {n + 1} sur {TOTAL}</p>
              <p className="mt-1 text-lead font-semibold text-white">Quelle est cette note ?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {CHOICES.map((c) => (
                  <button key={c} type="button" disabled={given !== null} onClick={() => answer(c)} className={`btn btn-secondary min-w-14 ${given !== null && c === note.nom ? 'btn-right' : ''}`}>{c}</button>
                ))}
              </div>
              {given !== null && (
                <div className="mt-4" role="status">
                  <p className="text-base leading-relaxed text-ink">{given === note.nom ? 'Oui.' : 'Non.'} {note.nom} : {note.ou}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="btn btn-primary" onClick={() => { setN(n + 1); setNote(draw(openOnly, note)); setGiven(null); }}>{n + 1 === TOTAL ? 'Voir le résultat' : 'Note suivante'}</button>
                    <button type="button" className="btn btn-quiet" onClick={() => playBassReferenceMidi(note.midi, 0.85, 0.55)}><Play className="h-5 w-5" /> Entendre</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
