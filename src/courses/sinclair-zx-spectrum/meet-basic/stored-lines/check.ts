/**
 * Meet BASIC, Hello, Spectrum, stage 2: lines, RUN and LIST.
 * RUN goes in line-number order, and programs count in tens so a line can go
 * between two others. The starting verse is missing its middle line and has
 * a misspelling. Adding line 15 or renumbering both pass: the check reads
 * only what RUN printed.
 */
import { check, fail, pass } from '../../../../lib/course-check';

export const VERSE = ['The sea is dark tonight', 'The boats are tied up tight', 'The lighthouse keeps its light'];

export default check({
  language: 'basic',
  run: { frames: 50 },
  test(machine) {
    const printed = machine.screenText().slice(0, VERSE.length).map((line) => line.trimEnd());
    if (printed.every((line, row) => line === VERSE[row])) return pass('The verse prints in order, every line there and spelled right.');
    const sorted = (lines: string[]) => [...lines].sort().join('\n');
    if (sorted(printed) === sorted(VERSE)) {
      return fail('Every line is there and spelled right, but they print in the wrong order. RUN goes in line-number order, so the middle line needs a number between the other two, such as 15.');
    }
    const lines = printed.filter((line) => line !== '');
    if (lines.length < VERSE.length) {
      return fail(`The verse has ${VERSE.length} lines, but only ${lines.length} printed: "${VERSE[1]}" is missing. Add it with a number between 10 and 20, such as 15, and it runs between them.`);
    }
    const row = printed.findIndex((line, at) => line !== VERSE[at] && !VERSE.includes(line));
    const at = row === -1 ? printed.findIndex((line, index) => line !== VERSE[index]) : row;
    return fail(`Row ${at + 1} reads "${printed[at]}". Check its spelling against the verse.`);
  },
});
