/** Stage 6: the cell must show the learner's own eight bytes, and they must be a picture. */
import { check, fail, pass } from '../../../../lib/course-check';
import { CHARACTER, cell, lit, same } from '../screen';

export default check({
  run: { frames: 50 },
  test(machine) {
    const data = machine.bytes(machine.symbol('character'), 8);
    if (same(data, CHARACTER)) return fail('The eight bytes are still the supplied character. Change them to draw one of your own.');
    const pixels = lit(data);
    if (pixels < 8) return fail(`Your character has only ${pixels} ${pixels === 1 ? 'pixel' : 'pixels'} lit. Light at least eight, so there is something to see.`);
    if (!same(cell(machine, 0), data)) return fail('The cell on the screen does not match your eight bytes. Leave the instructions that copy them as they were.');
    return pass(`Your character is on the screen, ${pixels} pixels of it. The instructions did not change: only the data did.`);
  },
});
