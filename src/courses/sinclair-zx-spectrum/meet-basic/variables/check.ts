/**
 * Meet BASIC, Postcard, stage 6: a number with a name.
 * The sea's row is a variable h, the boats sit on row h-1, and h has
 * moved from the starting row 12, so the whole sea moved with one number.
 */
import { check, fail, pass } from '../../../../lib/course-check';

const START = 12;
const SEA = '-'.repeat(32);

export default check({
  language: 'basic',
  run: { frames: 50 },
  test(machine) {
    const report = machine.report();
    if (report && report.code !== '0') return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}. Rows run from 0 to 21, so h needs to be between 1 and 21.`);
    const h = machine.variable('h');
    if (typeof h !== 'number') return fail('The program has no variable called h yet. LET gives a number a name, and here h is the sea\'s row.');
    if (h === START) return fail(`h is still ${START}, where the sea started. Change the number in LET h= to move the whole sea.`);
    const text = machine.screenText();
    if ((text[h] ?? '').slice(0, 32) !== SEA) return fail(`h is ${h}, but the sea isn't on row ${h}. Its PRINT AT needs h for the row, so that the sea follows it.`);
    if (!(text[h - 1] ?? '').includes('<=>')) return fail(`The sea is on row ${h}, but no boat is on row h-1, which is row ${h - 1}. The boats need h in their PRINT AT too, or the sea moves without them.`);
    return pass(`The sea follows h to row ${h}, with the boats on row ${h - 1}.`);
  },
});
