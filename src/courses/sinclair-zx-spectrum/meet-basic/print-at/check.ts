/**
 * Meet BASIC, Postcard, stage 5: a place on the screen.
 * A moon at row 2, column 25, and a boat starting at row 15, column 10.
 */
import { check, fail, pass } from '../../../../lib/course-check';

const find = (text: string[], what: string) => {
  for (let row = 0; row < 22; row++) {
    const column = (text[row] ?? '').indexOf(what);
    if (column !== -1) return { row, column };
  }
  return undefined;
};

const where = (place: { row: number; column: number }) => `row ${place.row}, column ${place.column}`;

export default check({
  language: 'basic',
  run: { frames: 50 },
  test(machine) {
    const text = machine.screenText();
    const moon = find(text, 'O');
    const boat = find(text, '<=>');
    for (const [name, found, row, column] of [['moon', moon, 2, 25], ['boat', boat, 15, 10]] as const) {
      if (found && found.row === row && found.column === column) continue;
      if (!found) return fail(`There's no ${name} on the screen. PRINT AT ${row},${column}; then the ${name} in quotes puts it there.`);
      if (found.row === column && found.column === row) {
        return fail(`The ${name} is at ${where(found)}: the numbers are swapped. In PRINT AT the row comes first, then the column.`);
      }
      return fail(`The ${name} starts at ${where(found)}, not row ${row}, column ${column}. Rows count down from 0 at the top; columns count across from 0 at the left.`);
    }
    return pass('The moon is at row 2, column 25, and the boat starts at row 15, column 10.');
  },
});
