
const NOTE_NAMES_INTL = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const NOTE_NAMES_LATIN = ['Do', 'Do#', 'Ré', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si'];

export interface FormattedNoteInfo {
  midi: number;
  intl: string;
  latin: string;
  octave: number;
  fullIntl: string;
  fullLatin: string;
}

export function midiToNoteInfo(midi: number): FormattedNoteInfo {
  const clamped = Math.max(0, Math.min(127, Math.round(midi)));
  const pc = clamped % 12;
  const octave = Math.floor(clamped / 12) - 1;
  const intl = NOTE_NAMES_INTL[pc];
  const latin = NOTE_NAMES_LATIN[pc];
  return {
    midi: clamped,
    intl,
    latin,
    octave,
    fullIntl: `${intl}${octave}`,
    fullLatin: `${latin}${octave}`,
  };
}
