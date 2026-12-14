/** Stage 4: the first cell must be yellow ink on blue paper, with its pixels as they were. */
import { COLOURS, check, fail, pass } from '../../../../lib/course-check';

const PIXELS = 0b11000011;
const INK = 6;
const PAPER = 1;
const binary = (byte: number) => byte.toString(2).padStart(8, '0');

export default check({
  run: { frames: 50 },
  test(machine) {
    const pixels = machine.byte(0x4000);
    if (pixels !== PIXELS) {
      return fail(`The pixel byte at $4000 is now ${binary(pixels)}; it was ${binary(PIXELS)}. The colour goes in a different byte, at $5800.`);
    }
    const { ink, paper } = machine.attribute(0, 0);
    if (ink === INK && paper === PAPER) return pass('The cell is yellow ink on blue paper, and its eight pixels are unchanged.');
    if (ink === PAPER && paper === INK) {
      return fail('The cell is blue ink on yellow paper: the wrong way round. The ink\'s number goes in as it is, and the paper\'s is multiplied by 8.');
    }
    return fail(`The cell is ${COLOURS[ink]} ink on ${COLOURS[paper]} paper. You want yellow ink, 6, on blue paper, 1: the byte is the ink plus 8 times the paper.`);
  },
});
