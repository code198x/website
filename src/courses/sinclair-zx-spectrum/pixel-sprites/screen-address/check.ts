/**
 * Stage 3: a sloping line, one pixel on each of the screen's 192 rows, at the
 * column with the same number. It is unbroken only if every row's address is right.
 */
import { PLOT, HELPERS } from '../lib/files';
import { check, fail, pass } from '../../../../lib/course-check';
import { columnOf, litPixels, pixel, rowOf, without } from '../screen';

export default check({
  files: { ...PLOT, ...HELPERS },
  run: { frames: 10 },
  test(machine) {
    const lit = litPixels(machine);
    const line = new Set(Array.from({ length: 192 }, (_, row) => pixel(row, row)));
    const missing = without(line, lit).map(rowOf);
    if (missing.length) {
      return fail(`Rows ${missing[0]} to ${missing.at(-1)} of the line are not where they belong: ${missing.length} of its 192 pixels are missing. Rows 0 to 63 are the top third, 64 to 127 the middle and 128 to 191 the bottom.`);
    }
    const stray = without(lit, line);
    if (stray.length) {
      return fail(`A pixel is lit that is not on the line, at column ${columnOf(stray[0])}, row ${rowOf(stray[0])}.`);
    }
    return pass('The line runs unbroken from corner to corner: all 192 rows are where they belong.');
  },
});
