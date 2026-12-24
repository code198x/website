/** Stage 2 of Meet BBC BASIC: a misspelt command and a missing line. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';

const SIGN = ['WET PAINT', 'DO NOT SIT HERE', 'THANK YOU'];
const plain = (text: string) => text.toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

export default bbcCheck({
  run: { frames: 50, share: true },
  test(machine) {
    const report = machine.report();
    if (report?.message === 'Mistake') return fail(`The BBC Micro stopped and said Mistake at line ${report.line}. It doesn't know a command in that line, so look at how it's spelt.`);
    if (report) {
      const quotes = /^(Missing "|No such variable)$/.test(report.message) ? ' The words to print need a quotation mark at each end.' : '';
      return fail(`The BBC Micro stopped and said ${report.message} at line ${report.line}.${quotes}`);
    }

    const rows = machine.screenText().map((row) => row.trim());
    const shown = rows.slice(rows.indexOf('>RUN') + 1, rows.lastIndexOf('>')).map(plain).filter(Boolean);
    const missing = SIGN.find((line) => !shown.includes(line));
    if (missing) return fail(`The program ran to its end, but ${missing} isn't there. The sign needs all three lines.`);
    const places = SIGN.map((line) => shown.indexOf(line));
    if (places.some((place, at) => at > 0 && place < places[at - 1])) return fail(`All three lines are there, but DO NOT SIT HERE isn't in the middle. The machine does lines in number order, so give it a number between the other two.`);
    if (shown.length > SIGN.length) return fail(`All three lines are there, but the program showed ${shown.length} lines. The sign has only three.`);
    return pass('Three lines, in order, and the program reached its end with no error.');
  },
});
