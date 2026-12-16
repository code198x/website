/**
 * Meet BASIC, Postcard, the arc's last stage: the whole postcard.
 * The harbour in one program, at night, with its window lit and a greeting.
 * Everything else about it is the learner's to change, so the check asks only
 * that each part is still there somewhere.
 */
import { blockAt, check, colourName, fail, pass, type StageMachine } from '../../../../lib/course-check';

const dark = (colour: number) => colour === 0 || colour === 1;

/** Two blocks side by side, with two more right under them. */
function lighthouse(machine: StageMachine): boolean {
  const block = (row: number, column: number) => (blockAt(machine, row, column) ?? 128) > 128;
  for (let row = 0; row < 21; row++) {
    for (let column = 0; column < 31; column++) {
      if (block(row, column) && block(row, column + 1) && block(row + 1, column) && block(row + 1, column + 1)) return true;
    }
  }
  return false;
}

export default check({
  language: 'basic',
  run: { frames: 200 },
  test(machine) {
    const report = machine.report();
    if (report && report.code !== '0') {
      return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}. Rows go from 0 to 21 and columns from 0 to 31.`);
    }
    const text = machine.screenText().slice(0, 22);
    const missing = [
      !text.some((line) => line.includes('~'.repeat(32))) && 'row of waves',
      !text.some((line) => line.includes('<=>')) && 'boat',
      !lighthouse(machine) && 'lighthouse',
    ].filter(Boolean);
    if (missing.length === 3) return fail('The harbour isn\'t on the screen. CLS wipes everything drawn before it, so it has to come first.');
    if (missing.length > 0) return fail(`The postcard has lost its ${missing.join(' and its ')}. "Start again" brings every part back.`);

    const papers = new Array<number>(8).fill(0);
    const flashing = [];
    let hidden: { row: number; column: number; colour: number } | undefined;
    for (let row = 0; row < 22; row++) {
      for (let column = 0; column < 32; column++) {
        const cell = machine.attribute(row, column);
        papers[cell.paper]++;
        const drawn = (text[row][column] ?? ' ') !== ' ';
        if (drawn && cell.ink === cell.paper) hidden ??= { row, column, colour: cell.ink };
        else if (drawn && cell.flash) flashing.push({ row, column });
      }
    }
    const paper = papers.indexOf(Math.max(...papers));
    if (!dark(paper)) return fail(`It's still day: most of the paper is ${colourName(paper)}. Night here is black or blue.`);
    if (!dark(machine.border())) return fail(`The border is ${colourName(machine.border())}, so night stops at the edge of the picture. Make it black or blue too.`);
    if (hidden) return fail(`At row ${hidden.row}, column ${hidden.column} the ink and paper are the same colour, ${colourName(hidden.colour)}, so nobody can see what is there.`);
    if (flashing.length === 0) return fail('No window is flashing. Its line does run, but look at what is printed in the same place afterwards.');
    // The moon may be a letter O, so a greeting needs two letters together.
    if (!text.some((line) => /\p{L}{2,}/u.test(line))) return fail('There\'s no greeting on the postcard yet. PRINT one where there is room for it.');
    return pass('A harbour at night, with a light in the window and your greeting on it. The postcard is finished, and it is yours to keep changing.');
  },
});
