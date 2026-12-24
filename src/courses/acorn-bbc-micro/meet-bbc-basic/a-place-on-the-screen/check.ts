/** Stage 5 of Meet BBC BASIC: a cab for the engine, from two blocks. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { isRed, unfinished } from '../train';

type Place = [column: number, row: number];
const across = (from: number, to: number, row: number): Place[] => Array.from({ length: to - from + 1 }, (_, at) => [from + at, row]);
const CAB = [...across(5, 7, 15), ...across(5, 7, 16)];
const ENGINE = [...across(2, 2, 16), ...across(1, 7, 17), ...across(1, 7, 18)];

export default bbcCheck({
  run: { frames: 50 },
  test(machine) {
    const stopped = unfinished(machine);
    if (stopped) return stopped;
    const red = ([column, row]: Place) => isRed(machine, column, row);
    const missing = CAB.filter((place) => !red(place));
    const wanted = new Set([...CAB, ...ENGINE].map(String));
    const stray = Array.from({ length: 32 }, (_, row) => across(0, 39, row)).flat().filter((place) => red(place) && !wanted.has(String(place)));
    if (!ENGINE.every(red)) return fail('Part of the engine you were given has gone. The cab goes on top of it, and the rest stays as it was.');
    if (stray.some(([column, row]) => row === 5 && column >= 15)) return fail("There's a red block near the top of the screen, at column 15 of row 5. The two numbers are the wrong way round: TAB takes the column first, then the row.");
    if (!stray.length && missing.length === CAB.length) return fail("There's no cab to see. A space only shows in the colour behind it, so the cab has to be printed while that is red. Printed after COLOUR 128 it is black on black. The spaces need quotation marks round them too.");
    if (stray.length) return fail(`There's red at column ${stray[0][0]} of row ${stray[0][1]}, where there shouldn't be. The cab fills columns 5, 6 and 7 of rows 15 and 16, and nothing else.`);
    if (missing.length) return fail(`The cab isn't all there: column ${missing[0][0]} of row ${missing[0][1]} is still black. It fills columns 5, 6 and 7 of rows 15 and 16.`);
    return pass('The engine has its cab, three columns wide and two rows high.');
  },
});
