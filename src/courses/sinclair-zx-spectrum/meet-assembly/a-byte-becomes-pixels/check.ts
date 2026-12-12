/** Stage 3: the first byte of the screen must light the two pixels at each end. */
import { check, fail, pass } from '../../../../lib/course-check';

const WANTED = 0b11000011;
const binary = (byte: number) => byte.toString(2).padStart(8, '0');

export default check({
  run: { frames: 50 },
  test(machine) {
    const found = machine.byte(0x4000);
    if (found === WANTED) return pass('The byte at $4000 is 11000011: two pixels lit at each end, and four dark between them.');
    return fail(`The byte at $4000 is ${binary(found)}. You want ${binary(WANTED)}: a 1 for each lit pixel, reading left to right.`);
  },
});
