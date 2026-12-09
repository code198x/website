/** Stage 4: the whole ship at column 116, with nothing lit but the ship and the stars. */
import { check, fail, pass } from '../../../../lib/course-check';
import { SHIP_COLUMN, SHIP_ROW, columnOf, litPixels, rowOf, shipAt, starPixels, without } from '../screen';

export default check({
  run: { frames: 10 },
  test(machine) {
    const lit = litPixels(machine);
    const stars = starPixels();
    const missing = without(shipAt(SHIP_COLUMN), lit);
    if (missing.length) {
      for (let column = 0; column <= 232; column++) {
        if (column !== SHIP_COLUMN && without(shipAt(column), lit, stars).length === 0) {
          return fail(`The ship is at column ${column}, not column ${SHIP_COLUMN}.`);
        }
      }
      const rows = missing.map((point) => rowOf(point) - SHIP_ROW);
      return fail(`The ship is not all there at column ${SHIP_COLUMN}: rows ${Math.min(...rows)} to ${Math.max(...rows)} of it differ.`);
    }
    const stray = without(lit, shipAt(SHIP_COLUMN), stars);
    if (stray.length) {
      return fail(`A pixel is lit that is not the ship or a star, at column ${columnOf(stray[0])}, row ${rowOf(stray[0])}.`);
    }
    return pass(`The whole ship is at column ${SHIP_COLUMN}: the right copy for that column, drawn a row at a time.`);
  },
});
