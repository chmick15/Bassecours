import { STACCATO } from './tabNotation';
import * as alphaTab from '@coderline/alphatab';

/** Les trois sons de public/soundfont/slapbass.sf2. */
export const SLAP_THUMB = 36;
export const SLAP_POP = 37;
export const SLAP_TOC = 120;

/**
 * Donne à chaque note d'une basse slappée le son de son geste : pouce, pop ou toc.
 * Le geste vient de la partition (S et P) ; sinon, le pouce prend les deux cordes graves et l'index les deux aiguës.
 */
export function applySlapSounds(score: alphaTab.model.Score): number {
  const { AutomationType, Automation } = alphaTab.model;
  let done = 0;
  for (const track of score.tracks) {
    const beats = track.staves.filter((s) => !s.isPercussion).flatMap((s) => s.bars.flatMap((b) => b.voices.flatMap((v) => v.beats)));
    if (![SLAP_THUMB, SLAP_POP].includes(track.playbackInfo.program) && !beats.some((b) => b.slap || b.pop)) continue;
    track.playbackInfo.program = SLAP_THUMB;
    let now = SLAP_THUMB;
    for (const beat of beats) {
      beat.automations = beat.automations.filter((a) => a.type !== AutomationType.Instrument);
      const note = beat.notes[0];
      // Une note liée ou glissée garde le son de la précédente : la main droite n'a pas rejoué.
      if (!note || note.isTieDestination || note.isHammerPullDestination || note.slideOrigin?.slideOutType === alphaTab.model.SlideOutType.Legato) continue;
      const pop = beat.pop || beat.text === 'P' || (!beat.slap && (!beat.text || beat.text === STACCATO) && note.string > note.beat.voice.bar.staff.tuning.length - 2);
      const want = note.isDead ? SLAP_TOC : pop ? SLAP_POP : SLAP_THUMB;
      done++;
      if (want === now) continue;
      now = want;
      const change = new Automation();
      change.type = AutomationType.Instrument;
      change.value = want;
      change.isVisible = false;
      beat.automations.push(change);
    }
  }
  return done;
}
