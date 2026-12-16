/**
 * Preview stage: a loop inside a procedure spoils the loop outside it, because
 * both count with n%. It exists to prove BBC BASIC stages on the catalogue
 * preview page; no course uses it.
 */
import { BBC_COLOURS, bbcCheck, fail, pass } from '../../../../lib/course-check';

const WANTED = 3;
const RED = BBC_COLOURS.indexOf('red');
/** Where carriage 1, 2 and on start, the row their roofs are on, and the row of their windows. */
const left = (carriage: number) => 1 + 8 * carriage;
const ROOF = 16;
const WINDOWS = 17;

export default bbcCheck({
  run: { frames: 150, answers: [String(WANTED)] },
  test(machine) {
    const report = machine.report();
    if (report) return fail(`Your program stopped with ${report.message} at line ${report.line}.${report.message === 'Not LOCAL' ? ' LOCAL only works inside a procedure.' : ''}`);
    if (machine.mode() !== 1) return fail('Your program needs to draw the train in MODE 1.');
    const carriages = [1, 2, 3, 4].filter((carriage) => machine.cell(ROOF, left(carriage)).paper === RED);
    if (carriages.length !== WANTED) {
      const hint = carriages.length === 1 ? ' Look at what PROCcarriage does to n%.' : '';
      return fail(`It was asked for ${WANTED} carriages, and drew ${carriages.length}.${hint}`);
    }
    const windows = carriages.every((carriage) => [1, 3, 5].every((across) => machine.cell(WINDOWS, left(carriage) + across).paper !== RED));
    return windows
      ? pass(`It was asked for ${WANTED} carriages, and drew ${WANTED}, each with its windows.`)
      : fail(`It drew ${WANTED} carriages, but each one needs its three windows.`);
  },
});
