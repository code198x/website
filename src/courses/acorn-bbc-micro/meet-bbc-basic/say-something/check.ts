/** Stage 1 of Meet BBC BASIC: red text on a yellow screen, from the prompt. */
import { BBC_COLOURS, bbcAnswered, bbcCheck, fail, pass } from '../../../../lib/course-check';

const RED = 1;
const YELLOW = 3;

export default bbcCheck({
  run: { frames: 100, prompt: {} },
  test(machine) {
    const answered = bbcAnswered(machine, ({ line, error }) => {
      if (/COLOR/i.test(line)) return 'COLOUR is spelt with a U.';
      if (error === 'Mistake') return "It doesn't know that command, so look at how it's spelt.";
      if (error === 'No such variable' && /PRINT/.test(line)) return 'Text to print needs quotation marks round it.';
      return '';
    });
    if (answered) return answered;
    if (machine.mode() !== 1) return fail(`The screen is in MODE ${machine.mode()}, and the colours here are MODE 1's. Keep MODE 1 as your first line.`);

    const rows = machine.screenText();
    const cells = rows.map((_, row) => Array.from({ length: 40 }, (_, column) => machine.cell(row, column)));
    // What was typed starts with the prompt; anything else was printed.
    const printed = cells.filter((row, at) => !rows[at].startsWith('>')).flat().filter(({ ink }) => ink !== undefined);
    const everywhere = cells.flat().every(({ paper }) => paper === YELLOW);
    if (!printed.length) {
      return everywhere
        ? fail("The screen is yellow, but there's no name on it. If you did print one, it was printed in yellow too: choose a different colour for the text after CLS.")
        : fail('Nothing has been printed yet. PRINT needs your name after it, in quotation marks.');
    }
    const [{ ink, paper }] = printed;
    if (ink !== RED) return fail(`Your text is ${BBC_COLOURS[ink!]}, and it's on ${BBC_COLOURS[paper]}. It should be red on yellow.`);
    if (paper !== YELLOW) return fail(`Your text is red, but the colour behind it is ${BBC_COLOURS[paper]}. Choose yellow for the background after MODE 1, which sets the colours back to white on black.`);
    if (!everywhere) return fail('Only the text is on yellow. COLOUR 130 is for what comes after it. Clear the screen once you have chosen it, and the whole screen turns yellow.');
    return pass('Your name is in red, on a screen that is yellow from edge to edge.');
  },
});
