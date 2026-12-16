/**
 * Meet BASIC, Hello, Spectrum, stage 1: border, paper and ink.
 * A one-line program makes the border blue and the whole screen yellow.
 * The bottom two rows belong to the ROM's messages, which take the border's
 * colour, so the check reads the 22 rows a program prints in.
 */
import { check, colourName, fail, pass } from '../../../../lib/course-check';

const BLUE = 1;
const YELLOW = 6;

export default check({
  language: 'basic',
  run: { frames: 50 },
  test(machine) {
    const border = machine.border();
    if (border !== BLUE) {
      return fail(`The border is ${colourName(border)}, not blue. BORDER takes a colour's number, and the table has one for each.`);
    }
    for (let row = 0; row < 22; row++) {
      for (let column = 0; column < 32; column++) {
        const { paper } = machine.attribute(row, column);
        if (paper === YELLOW) continue;
        if (row === 0 && column === 0 && paper === 7) {
          return fail('The border is blue, but the screen is still white. PAPER only chooses the colour for whatever is printed next. CLS clears the whole screen to it.');
        }
        return fail(`The screen is ${colourName(paper)} at row ${row}, column ${column}, not yellow. PAPER chooses a colour by its number, and CLS after it fills every cell.`);
      }
    }
    return pass('The border is blue and every cell of the screen is yellow.');
  },
});
