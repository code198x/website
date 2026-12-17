/**
 * Meet BASIC, Keep Moving, stage 19: erase and redraw.
 * Holding P walks the walker right and O walks it left, and only one is ever
 * on the screen.
 */
import { check, fail, pass } from '../../../../lib/course-check';
import { burst, moved, settled, stopped } from '../walking';

export default check({
  language: 'basic',
  run: {
    frames: 220,
    keys: [{ key: 'p', at: 100, frames: 40 }, { key: 'o', at: 160, frames: 30 }],
    looks: [90, 145, 200].flatMap(burst),
  },
  test(machine) {
    const ended = stopped(machine, 'the walker stands still');
    if (ended) return ended;
    const [start, right, left] = settled(machine);
    const there = moved(start, right);
    if (!there) return fail('P was held, but nothing on the screen moved.');
    if (there.copies) return fail(`The walker left a copy of itself at every step: ${there.copies} of them. Print a space where it was standing, then draw it in the new place.`);
    if (there.to < there.from) return fail('P was held, and the walker went left. P is on the right of the keyboard, so it should walk right.');
    const back = moved(right, left);
    if (!back) return fail("P walks to the right. O doesn't move the walker yet.");
    if (back.copies) return fail('The walker rubs itself out on the way right, but it left a copy of itself going left.');
    if (back.to > back.from) return fail('O was held, and the walker went right. It should walk left.');
    return pass(`P walked it from column ${there.from} to ${there.to}, O brought it back to ${back.to}, and nothing was left behind.`);
  },
});
