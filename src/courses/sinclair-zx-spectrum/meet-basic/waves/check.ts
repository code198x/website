/**
 * Meet BASIC, Postcard, stage 7: a loop.
 * A FOR loop draws a wave in every column of row h+1.
 */
import { check, fail, pass } from '../../../../lib/course-check';

export default check({
  language: 'basic',
  run: { frames: 100 },
  test(machine) {
    const report = machine.report();
    if (report && report.code !== '0') {
      return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}. Columns are numbered 0 to 31, so the loop needs to stop at 31.`);
    }
    const h = machine.variable('h');
    if (typeof h !== 'number') return fail('The waves go on row h+1, so keep LET h= from the last stage.');
    const row = machine.screenText()[h + 1] ?? '';
    const empty = [...row.padEnd(32).slice(0, 32)].findIndex((character) => character !== '~');
    if (empty === -1) return pass(`Row ${h + 1} has a wave in all 32 columns.`);
    const waves = [...row].filter((character) => character === '~').length;
    if (waves <= 1) return fail(`Row ${h + 1} has ${waves === 0 ? 'no waves' : 'one wave'}. FOR c=0 TO 31 … NEXT c repeats the PRINT for every column, with c counting across.`);
    return fail(`Row ${h + 1} has waves, but column ${empty} is empty. Columns run from 0 to 31: start the loop at 0 and end it at 31.`);
  },
});
