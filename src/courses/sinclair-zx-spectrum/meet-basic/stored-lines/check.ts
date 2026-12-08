/**
 * Meet BASIC, Hello, Spectrum, stage 2: lines, RUN and LIST.
 * The verse must print in order and spelled right. The learner fixes it by
 * retyping lines; the check reads only what RUN printed.
 */
import { check, fail, pass } from '../../../../lib/course-check';

export const VERSE = ['The sea is dark tonight', 'The boats are tied up tight', 'The lighthouse keeps its light'];

export default check({
  language: 'basic',
  run: { frames: 50 },
  test(machine) {
    const printed = machine.screenText().slice(0, VERSE.length).map((line) => line.trimEnd());
    if (printed.every((line, row) => line === VERSE[row])) return pass('The verse prints in order, every word spelled right.');
    const sorted = (lines: string[]) => [...lines].sort().join('\n');
    if (sorted(printed) === sorted(VERSE)) {
      return fail('Every line is spelled right, but they print in the wrong order. RUN goes in line-number order, so give the first line of the verse the lowest number.');
    }
    const row = printed.findIndex((line, at) => line !== VERSE[at] && !VERSE.includes(line));
    const at = row === -1 ? printed.findIndex((line, index) => line !== VERSE[index]) : row;
    return fail(`Row ${at + 1} reads "${printed[at]}". Check its spelling against the verse, then type that line again with the same number to replace it.`);
  },
});
