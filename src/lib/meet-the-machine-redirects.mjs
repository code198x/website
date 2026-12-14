/**
 * Meet the Machine's five lessons became the five stages of a course on
 * 10 December 2026. Each lesson's address goes to the stage that holds its
 * text, both under /systems/ and at the older root address that feeds once
 * published.
 */
const STAGES = ['a-machine-from-1982', 'between-two-frames', 'two-colours-per-square', 'one-bit-of-sound', 'where-48k-goes'];
const COURSE = '/systems/sinclair-zx-spectrum/machine/meet-the-machine';

export function meetTheMachineRedirects() {
  const redirects = { '/sinclair-zx-spectrum/machine/meet-the-machine': `${COURSE}/` };
  STAGES.forEach((stage, place) => {
    const unit = `unit-${String(place + 1).padStart(2, '0')}`;
    redirects[`${COURSE}/${unit}`] = `${COURSE}/${stage}/`;
    redirects[`/sinclair-zx-spectrum/machine/meet-the-machine/${unit}`] = `${COURSE}/${stage}/`;
  });
  return redirects;
}
