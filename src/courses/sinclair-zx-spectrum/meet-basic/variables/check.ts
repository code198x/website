/**
 * Meet BASIC, Postcard, stage 6: a number with a name.
 * The horizon's row is a variable h, the boats sit on row h-1, and h has
 * moved from the starting row 12, so the whole sea moved with one number.
 */
import { check, fail, pass } from '../../../../lib/course-check';

const START = 12;
const HORIZON = '-'.repeat(32);

export default check({
  language: 'basic',
  run: { frames: 50 },
  test(machine) {
    const report = machine.report();
    if (report && report.code !== '0') return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}. Rows run from 0 to 21, so h needs to be between 1 and 21.`);
    const h = machine.variable('h');
    if (typeof h !== 'number') return fail('This stage needs a variable called h for the horizon\'s row: LET h=15, then PRINT AT h,0; for the horizon.');
    if (h === START) return fail(`h is still ${START}, where the sea started. Change the number in LET h= to move the whole sea.`);
    const text = machine.screenText();
    if ((text[h] ?? '').slice(0, 32) !== HORIZON) return fail(`h is ${h}, but the horizon isn't on row ${h}. Print it with PRINT AT h,0; so it follows h.`);
    if (!(text[h - 1] ?? '').includes('<=>')) return fail(`The horizon is on row ${h}, but no boat is on row h-1, row ${h - 1}. PRINT AT h-1, then the column, keeps the boats on the water when h changes.`);
    return pass(`The horizon follows h to row ${h}, with the boats on row ${h - 1}.`);
  },
});
