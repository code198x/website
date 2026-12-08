/**
 * Meet BASIC, Postcard, stage 8: building pictures from blocks.
 * A lighthouse two cells wide, built from block characters (CHR$ 128–143),
 * at least two rows tall. Screen text reads block graphics as `?`, so the
 * check reads each cell's pixels with blockAt.
 */
import { blockAt, check, fail, pass } from '../../../../lib/course-check';

export default check({
  language: 'basic',
  run: { frames: 50 },
  test(machine) {
    const block = (row: number, column: number) => {
      const code = blockAt(machine, row, column);
      return code !== undefined && code > 128;
    };
    let blocks = 0;
    for (let row = 0; row < 22; row++) {
      for (let column = 0; column < 31; column++) {
        if (block(row, column)) blocks++;
        // Two side by side, with two more right under them.
        if (row < 21 && block(row, column) && block(row, column + 1) && block(row + 1, column) && block(row + 1, column + 1)) {
          return pass(`Your lighthouse stands at column ${column}, built from block graphics.`);
        }
      }
    }
    if (blocks === 0) {
      const drawn = machine.screenText().slice(0, 22).some((line) => line.trim() !== '');
      return fail(drawn
        ? 'Your lighthouse is drawn, but its characters aren\'t block graphics. CHR$ 128 to CHR$ 143 are the sixteen block shapes, or type them in graphics mode.'
        : 'There\'s nothing on the screen yet. PRINT AT a row and column, then CHR$ and a block\'s number, such as CHR$ 143 for a full block.');
    }
    return fail(`There are block graphics on the screen, but not stacked into a lighthouse. Put two side by side, with two more one above another under them: the same columns on the next row.`);
  },
});
