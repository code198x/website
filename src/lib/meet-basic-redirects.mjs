/**
 * Meet BASIC became a course of 22 stages on 17 December 2026. Each of the
 * fifteen lessons it replaced goes to the stage nearest its subject, both
 * under /systems/ and at the older root address that feeds once published.
 *
 * The numbered lessons before those (unit-01 to unit-15, with no words in the
 * address) keep their topics and fragment ids as reference lessons.
 */
const BASIC = '/systems/sinclair-zx-spectrum/basic';
const COURSE = `${BASIC}/meet-basic`;

/** Where each replaced lesson went, for this file and for older redirects that led to it. */
export const MEET_BASIC_STAGES = {
  'unit-01-make-the-spectrum-answer': `${COURSE}/hello-spectrum/colours-everywhere/`,
  'unit-02-remember-and-save': `${COURSE}/hello-spectrum/keep-it/`,
  'unit-03-ask-and-use-the-answer': `${COURSE}/bust/names/`,
  'unit-04-a-story-worth-sharing': `${COURSE}/bust/names/`,
  'unit-05-give-a-useful-clue': `${COURSE}/bust/bust-or-bank/`,
  'unit-06-keep-guessing': `${COURSE}/bust/roll-again/`,
  'unit-07-choose-a-new-secret': `${COURSE}/bust/rolling/`,
  'unit-08-feedback-and-another-round': `${COURSE}/bust/rattle/`,
  'unit-09-choose-an-answer': `${COURSE}/bust/rolling/`,
  'unit-10-give-the-answer-a-rhythm': `${COURSE}/postcard/waves/`,
  'unit-11-write-the-repeated-job-once': `${COURSE}/bust/draw-the-die/`,
  'unit-12-put-it-somewhere': `${COURSE}/postcard/print-at/`,
  'unit-13-make-it-move': `${COURSE}/keep-moving/walker/`,
  'unit-14-let-the-player-steer': `${COURSE}/keep-moving/edges/`,
  'unit-15-one-press-one-step': `${COURSE}/keep-moving/ready-steady/`,
};

export function meetBasicRedirects() {
  const redirects = { '/sinclair-zx-spectrum/basic/meet-basic': `${COURSE}/` };
  for (const [lesson, stage] of Object.entries(MEET_BASIC_STAGES)) {
    redirects[`${COURSE}/${lesson}`] = stage;
    redirects[`/sinclair-zx-spectrum/basic/meet-basic/${lesson}`] = stage;
  }
  for (let number = 1; number <= 15; number += 1) {
    const unit = `unit-${String(number).padStart(2, '0')}`;
    redirects[`${COURSE}/${unit}`] = `${BASIC}/basic-reference/${unit}`;
    redirects[`/sinclair-zx-spectrum/basic/meet-basic/${unit}`] = `${BASIC}/basic-reference/${unit}`;
  }
  return redirects;
}
