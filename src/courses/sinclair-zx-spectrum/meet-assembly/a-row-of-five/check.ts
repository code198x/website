/** Practice after arc 2: the learner's own character in five neighbouring cells of the top row. */
import { check, fail, pass } from '../../../../lib/course-check';
import { cell, lit, same } from '../screen';

export default check({
  run: { frames: 50 },
  test(machine) {
    const cells = Array.from({ length: 32 }, (_, column) => cell(machine, column));
    const drawn = cells.map((bytes, column) => ({ bytes, column })).filter(({ bytes }) => bytes.some((byte) => byte !== 0));
    if (drawn.length === 0) return fail('Nothing is drawn in the top row of the screen yet.');
    const first = drawn[0];
    if (drawn.length === 1) return fail('Only one cell holds a character. Five drawings in the same place look like one: move DE along a cell for each.');
    if (drawn.some(({ bytes }) => !same(bytes, first.bytes))) {
      return fail('The cells do not all hold the same eight rows. Each row of a character is 256 bytes below the last, and each cell is one byte to the right.');
    }
    const together = drawn.every(({ column }, place) => column === first.column + place);
    if (drawn.length !== 5 || !together) {
      return fail(`${drawn.length} cells hold your character${together ? '' : ', and they are not side by side'}. You want five, next to each other.`);
    }
    const pixels = lit(first.bytes);
    if (pixels < 8) return fail(`Your character has only ${pixels} ${pixels === 1 ? 'pixel' : 'pixels'} lit. Light at least eight.`);
    return pass('Five of your character, side by side, and the cells either side are empty. You wrote all of it.');
  },
});
