/**
 * Meet BASIC, Postcard, stage 9: one ink and one paper per cell.
 * A lit window: one cell flashing, bright yellow ink on blue paper.
 */
import { check, colourName, fail, pass, type Attribute } from '../../../../lib/course-check';

const YELLOW = 6;
const BLUE = 1;

export default check({
  language: 'basic',
  run: { frames: 50 },
  test(machine) {
    const flashing: (Attribute & { row: number; column: number })[] = [];
    for (let row = 0; row < 22; row++) {
      for (let column = 0; column < 32; column++) {
        const cell = machine.attribute(row, column);
        if (cell.flash) flashing.push({ ...cell, row, column });
      }
    }
    if (flashing.some((cell) => cell.ink === YELLOW && cell.paper === BLUE && cell.bright)) {
      return pass('The window flashes bright yellow on blue.');
    }
    if (flashing.length === 0) return fail('No cell flashes yet. FLASH 1 in the PRINT makes that cell swap its ink and paper over and over.');
    const cell = flashing[0];
    const at = `At row ${cell.row}, column ${cell.column}`;
    if (cell.ink === BLUE && cell.paper === YELLOW) return fail(`${at} the ink and paper are swapped: yellow paper with blue ink. The window's light is the ink, so INK 6 and PAPER 1.`);
    if (cell.ink === YELLOW && cell.paper === BLUE) return fail(`${at} the window flashes yellow on blue, but not bright. Add BRIGHT 1, which brightens the whole cell.`);
    return fail(`${at} the window flashes ${colourName(cell.ink)} on ${colourName(cell.paper)}. A lit window is yellow ink (6) on blue paper (1).`);
  },
});
