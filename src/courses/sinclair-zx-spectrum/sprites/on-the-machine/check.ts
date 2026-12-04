/**
 * Stage 6, on the machine: show a masked sprite over a striped backdrop
 * with no box around it. The encoded bytes go into a supplied display
 * program (display.asm) that runs on the Spectrum, and the check reads the
 * screen it leaves: the ink drawn, the stripes cleared only where the mask is
 * black, and some stripes still showing around the shape.
 */
import { artCheck, explain, fail, pass, type StageMachine } from '../../../../lib/course-check';
import display from './display.asm?raw';

/** Where display.asm draws the sprite: character column 15, row 11. */
const LEFT = 15 * 8;
const TOP = 11 * 8;

/** One screen pixel, set or clear, from the Spectrum's display file. */
function lit(machine: StageMachine, x: number, y: number): boolean {
  const address = 0x4000 | ((y & 0xc0) << 5) | ((y & 0x07) << 8) | ((y & 0x38) << 2) | (x >> 3);
  return (machine.byte(address) & (0x80 >> (x & 7))) !== 0;
}

export default artCheck({
  art: { width: 16, height: 16, mask: true },
  display: { source: display, frames: 10 },
  test(art, machine) {
    if (art.findings.length) return fail(explain(art.findings[0]));
    if (!machine) return fail("The display program didn't run.");
    // Each pixel the sprite covers should be ink or clear; each it doesn't, ink or the stripe.
    let missing = 0;
    let wrong = 0;
    let stripes = 0;
    for (let y = 0; y < art.height; y++) {
      for (let x = 0; x < art.width; x++) {
        const on = lit(machine, LEFT + x, TOP + y);
        const ink = !!art.colour(x, y);
        const stripe = (TOP + y) % 2 === 0;
        if (ink && !on) missing++;
        else if (on !== (ink || (!art.covers(x, y) && stripe))) wrong++;
        if (!ink && stripe && on) stripes++;
      }
    }
    if (missing) return fail(`${missing} of the sprite's ink pixels didn't reach the screen.`);
    if (wrong) return fail(`${wrong} pixels on the screen don't match the sprite and its mask.`);
    if (!stripes) {
      return fail('The stripes are gone from the whole sprite, so it sits in a black box. Make the mask white wherever the stripes should show.');
    }
    return pass('The sprite is on the Spectrum with the stripes around it: the mask cleared a place for it, and the ink went on top.');
  },
});
