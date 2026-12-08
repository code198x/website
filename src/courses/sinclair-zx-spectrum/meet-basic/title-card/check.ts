/**
 * Meet BASIC, Hello, Spectrum, stage 3: a title card.
 * The learner's name, in colours of its own, near the top of the screen.
 * The name is theirs, so the check reads its colours, never its letters.
 */
import { check, colourName, fail, pass } from '../../../../lib/course-check';

const TOP_ROWS = 4;

export default check({
  language: 'basic',
  run: { frames: 50 },
  test(machine) {
    // A cell well away from the top shows the screen's own colours.
    const screen = machine.attribute(16, 31);
    const text = machine.screenText();
    const cells: { row: number; column: number }[] = [];
    for (let row = 0; row < TOP_ROWS; row++) {
      [...(text[row] ?? '')].forEach((character, column) => {
        if (character !== ' ') cells.push({ row, column });
      });
    }
    if (cells.length === 0) {
      const lower = text.slice(TOP_ROWS, 22).some((line) => line.trim() !== '');
      return fail(lower
        ? 'Your name is on the screen, but not near the top. A title card goes in rows 0 to 3: PRINT starts at row 0, or use PRINT AT to choose the row.'
        : 'There is no text in rows 0 to 3. PRINT your name in quotes, such as PRINT "Ada".');
    }
    for (const { row, column } of cells) {
      const cell = machine.attribute(row, column);
      if (cell.ink === cell.paper) {
        return fail(`At row ${row}, column ${column} the ink and paper are both ${colourName(cell.ink)}, so the letter is invisible. Give INK and PAPER different colours.`);
      }
      if (cell.paper === screen.paper && cell.bright === screen.bright) {
        return fail(`Your name is in the screen's own colours, ${colourName(cell.paper)} paper, so it doesn't stand out as a card. Put PAPER and INK in the PRINT, such as PRINT PAPER 2; INK 7;"Ada".`);
      }
    }
    return pass('Your name stands out in colours of its own at the top of the screen.');
  },
});
