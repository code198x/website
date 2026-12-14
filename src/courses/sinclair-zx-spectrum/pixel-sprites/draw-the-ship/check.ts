/**
 * Stage 5: three ships, each at its own column, with nothing lit but the ships
 * and the stars. The columns' last three bits differ, so a routine that picks
 * one fixed copy cannot pass.
 */
import { ADDRESS, PLOT, STARFIELD, HELPERS, SHIP_COPIES } from '../lib/files';
import { check, fail, pass } from '../../../../lib/course-check';
import { SHIP_COLUMNS, columnOf, litPixels, rowOf, shipAt, starPixels, without } from '../screen';

export default check({
  files: { ...ADDRESS, ...PLOT, ...STARFIELD, ...HELPERS, ...SHIP_COPIES },
  run: { frames: 10 },
  test(machine) {
    const lit = litPixels(machine);
    const stars = starPixels();
    for (const wanted of SHIP_COLUMNS) {
      if (without(shipAt(wanted), lit).length === 0) continue;
      for (let column = wanted - 7; column <= wanted + 7; column++) {
        if (column !== wanted && without(shipAt(column), lit, stars).length === 0) {
          const copy = column % 8;
          return fail(`The ship meant for column ${wanted} is at column ${column}: it was drawn with copy ${copy}, and column ${wanted} needs copy ${wanted % 8}.`);
        }
      }
      return fail(`The ship meant for column ${wanted} is not all there. Its copy number should be 0 to 7: the column's last three bits.`);
    }
    const stray = without(lit, ...SHIP_COLUMNS.map(shipAt), stars);
    if (stray.length) {
      return fail(`A pixel is lit that is not a ship or a star, at column ${columnOf(stray[0])}, row ${rowOf(stray[0])}.`);
    }
    return pass(`All three ships are where they were meant to be, at columns ${SHIP_COLUMNS.join(', ')}, each drawn with the copy that fits.`);
  },
});
