/** Stage 4: every star in the table is lit, and nothing else is. */
import { ADDRESS, HELPERS, STAR_TABLE } from '../lib/files';
import { check, fail, pass } from '../../../../lib/course-check';
import { STARS, columnOf, litPixels, rowOf, starPixels, without } from '../screen';

export default check({
  files: { ...ADDRESS, ...HELPERS, ...STAR_TABLE },
  run: { frames: 10 },
  test(machine) {
    const lit = litPixels(machine);
    const stars = starPixels();
    const missing = without(stars, lit);
    if (missing.length) {
      return fail(`${missing.length} of the ${STARS.length} stars are not lit; the first is at column ${columnOf(missing[0])}, row ${rowOf(missing[0])}.`);
    }
    const stray = without(lit, stars);
    if (stray.length) {
      return fail(`A pixel is lit that is not a star, at column ${columnOf(stray[0])}, row ${rowOf(stray[0])}.`);
    }
    return pass(`All ${STARS.length} stars are lit, each one pixel, and nothing else is.`);
  },
});
