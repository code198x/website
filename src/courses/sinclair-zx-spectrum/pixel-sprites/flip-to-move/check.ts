/**
 * Stage 6: the check holds P, then O, and reads the screen afterwards. The
 * ship must have moved, every star must have survived, and no trail may be
 * left. It finds the ship by its picture, so it does not count frames.
 */
import { FLIP, ADDRESS, PLOT, STARFIELD, HELPERS, SHIP_COPIES } from '../lib/files';
import { check, fail, pass } from '../../../../lib/course-check';
import { SHIP_COLUMN, SHIP_ROW, columnOf, litPixels, rowOf, shipAt, starPixels, without } from '../screen';

export default check({
  files: { ...FLIP, ...ADDRESS, ...PLOT, ...STARFIELD, ...HELPERS, ...SHIP_COPIES },
  run: {
    frames: 80,
    keys: [
      { key: 'p', at: 10, frames: 40 },
      { key: 'o', at: 55, frames: 15 },
    ],
  },
  test(machine) {
    const lit = litPixels(machine);
    const stars = starPixels();
    // A star under the ship is flipped off, so those pixels may differ.
    let found: number | undefined;
    for (let column = 8; column <= 224 && found === undefined; column++) {
      if (without(shipAt(column), lit, stars).length === 0) found = column;
    }
    if (found === undefined) {
      const onShipRows = without(lit, stars).filter((point) => rowOf(point) >= SHIP_ROW && rowOf(point) < SHIP_ROW + 16);
      if (onShipRows.length > shipAt(0).size) {
        return fail('The ship left a trail: its rows hold more lit pixels than one ship has, so the ship cannot be picked out. Flip the ship off at its old place before it moves.');
      }
      return fail('The ship cannot be found whole on its row after moving.');
    }
    if (found === SHIP_COLUMN) return fail(`The ship is still at column ${SHIP_COLUMN}: it did not move when P and O were held.`);
    const ship = shipAt(found);
    const stray = without(lit, ship, stars);
    if (stray.length) {
      return fail(`The ship left a trail: ${stray.length} pixels are lit that should not be, the first at column ${columnOf(stray[0])}, row ${rowOf(stray[0])}. Flip the ship off at its old place before it moves.`);
    }
    const lost = without(stars, lit, ship);
    if (lost.length) {
      const some = lost.length === 1 ? '1 of the stars is gone; it' : `${lost.length} of the stars are gone; the first`;
      return fail(`${some} was at column ${columnOf(lost[0])}, row ${rowOf(lost[0])}. Flipping pixels puts back what was underneath; writing or clearing bytes does not.`);
    }
    return pass(`The ship moved to column ${found}, every star is still there and nothing was left behind.`);
  },
});
