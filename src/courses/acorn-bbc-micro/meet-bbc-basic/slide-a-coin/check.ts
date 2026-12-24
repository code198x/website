/** Stage 11 of Meet BBC BASIC: a coin that goes on until it reaches a column. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { broken, coins } from '../shove';

const ROW = 10;
const STOP = 25;

export default bbcCheck({
  run: { frames: 150 },
  test(machine) {
    const wrong = broken(machine, (message) => message === 'No REPEAT' ? 'UNTIL goes back to the nearest REPEAT, so there has to be one before it.' : '');
    if (wrong) return wrong;
    const reached = coins(machine, ROW);
    if (machine.running()) {
      return fail(Number(machine.variable('x%')) > STOP
        ? `Your program hasn't finished. The coin went past column ${STOP} without stopping there, so if UNTIL waits for x% to equal it, the two are never equal.`
        : "Your program hasn't finished. Each time round, x% has to get closer to what UNTIL is waiting for. Look for the line that adds 1 to it, and make sure it's inside the loop.");
    }
    const last = Math.max(...reached);
    if (reached.length <= 1) return fail("There's only one coin, where it started. The line that draws it has to be done again for each new column.");
    if (last !== STOP) return fail(`The coin got as far as column ${last}. It should stop at column ${STOP}. Think about what x% is when UNTIL looks at it: has 1 been added to it yet?`);
    const gap = Array.from({ length: STOP - 2 }, (_, at) => at + 2).find((column) => !reached.includes(column));
    if (gap) return fail(`The coin got to column ${STOP}, but it missed column ${gap}. It should start at column 2 and go one column at a time.`);
    return pass(`The coin went from column 2 to column ${STOP}, and the program stopped. It has left a trail, which is the next thing to see to.`);
  },
});
