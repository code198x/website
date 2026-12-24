/** Stage 6 of Meet BBC BASIC: forty rails from a loop. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { unfinished } from '../train';

const ROW = 20;

export default bbcCheck({
  run: { frames: 100 },
  test(machine) {
    const stopped = unfinished(machine, (message) => {
      if (message === 'No such variable') return 'It was asked to use a variable that nothing has given a value. FOR gives the counter its first one.';
      return message === 'No FOR' ? 'There is a NEXT with no FOR before it.' : '';
    });
    if (stopped) return stopped;
    const laid = Array.from({ length: 40 }, (_, column) => machine.cell(ROW, column).ink !== undefined);
    const count = laid.filter(Boolean).length;
    const spilled = [ROW + 1, ROW + 2].some((row) => machine.screenText()[row].trim());
    if (count === 0) return fail(`There are no rails on row ${ROW}.`);
    if (count === 1 && laid[0]) return fail("There's only one rail. Either the loop has no NEXT to send it round again, or it draws all forty in the same place: TAB needs the counter where the column goes.");
    if (count === 39 && !laid[0]) return fail('Nearly: column 0 is bare. The columns are numbered from 0, not from 1.');
    if (count < 40) return fail(`There are rails in ${count} of the 40 columns. The first is column 0 and the last is column 39.`);
    if (spilled) return fail("All 40 rails are there, but one more has spilled on to a row below. Columns 0 to 39 are 40 columns already, so there is no column 40.");
    return pass('Forty rails, from one side of the screen to the other.');
  },
});
