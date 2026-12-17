/**
 * Meet BASIC, Keep Moving, stage 20: staying on the screen.
 * Holding a key for longer than the screen is wide leaves the walker at the
 * edge, with the program still running.
 */
import { check, fail, pass } from '../../../../lib/course-check';
import { burst, hasStopped, moved, settled, stopped } from '../walking';

export default check({
  language: 'basic',
  run: {
    frames: 820,
    keys: [{ key: 'p', at: 100, frames: 330 }, { key: 'o', at: 450, frames: 360 }],
    looks: [90, 420, 750, 800].flatMap(burst),
  },
  test(machine) {
    const [start, right, left, later] = settled(machine);
    if (hasStopped(right)) return fail('P was held, and the walker walked off the right of the screen. There is no column 32, so the program stopped.');
    const there = moved(start, right);
    if (there && there.to !== 31) return fail(`P was held for a long time, and the walker got no further than column ${there.to}. The last column is 31.`);
    const turned = moved(left, later);
    if (there && (hasStopped(later) || (turned && turned.to > turned.from))) return fail('O was held, and the walker went past column 0. The Spectrum takes no notice of a minus sign there, so it turned round and walked back.');
    const ended = stopped(machine, 'the walker stands still');
    if (ended) return ended;
    if (!there) return fail('P was held, but nothing on the screen moved.');
    const back = moved(right, later);
    if (!back) return fail('The walker stops at the right-hand edge, but then O no longer moves it.');
    if (there.copies || back.copies) return fail('The walker left copies of itself behind. Keep the line that rubs it out before it is drawn again.');
    if (back.to !== 0) return fail(`O was held for a long time, and the walker got no further than column ${back.to}. The first column is 0.`);
    return pass('The walker stopped in column 31 and in column 0, and the program kept running with the keys still held.');
  },
});
