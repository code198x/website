/** Practice after arc 1: a cyan border, a striped byte and its colours, from an empty editor. */
import { COLOURS, check, fail, pass } from '../../../../lib/course-check';

const STRIPES = 0b10101010;
const binary = (byte: number) => byte.toString(2).padStart(8, '0');

export default check({
  run: { frames: 50 },
  test(machine) {
    const border = machine.border();
    if (border !== 5) return fail(`The border is ${COLOURS[border]}, not cyan. Cyan is colour 5, sent to port $FE.`);
    const pixels = machine.byte(0x4000);
    if (pixels !== STRIPES) {
      return fail(`The pixel byte at $4000 is ${binary(pixels)}, not ${binary(STRIPES)}. Only the stripes go there; the colour goes to $5800.`);
    }
    const { ink, paper } = machine.attribute(0, 0);
    if (ink === 7 && paper === 2) return pass('A cyan border, stripes at the top-left, and white ink on red paper. You wrote all of it.');
    if (ink === 2 && paper === 7) {
      return fail('The cell is red ink on white paper: the wrong way round. The ink\'s number goes in as it is, and the paper\'s is multiplied by 8.');
    }
    return fail(`The cell is ${COLOURS[ink]} ink on ${COLOURS[paper]} paper. You want white ink, 7, on red paper, 2.`);
  },
});
