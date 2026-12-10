/** Stage 5: all eight rows of the cell must match the character. */
import { check, fail, hex, pass } from '../../../../lib/course-check';
import { CHARACTER, binary, cell } from '../screen';

export default check({
  run: { frames: 50 },
  test(machine) {
    const found = cell(machine, 0);
    const wrong = found.findIndex((byte, row) => byte !== CHARACTER[row]);
    if (wrong < 0) return pass('All eight rows are drawn, each 256 bytes below the last.');
    if (wrong < 7 && found[6] === CHARACTER[7]) {
      return fail('Row 8 was written over the seventh row, at $4600. The eighth row is 256 further on, at $4700.');
    }
    if (wrong < 7) return fail(`Row ${wrong + 1} is ${binary(found[wrong])}; it was ${binary(CHARACTER[wrong])}. Only row 8 needs writing.`);
    if (machine.byte(0x4601) === CHARACTER[7]) {
      return fail('Row 8 went one byte further on, to $4601. That is the cell to the right. The row below is 256 further on: $4700.');
    }
    return fail(`Row 8, at ${hex(0x4700, 4)}, is ${binary(found[7])}. It should be ${binary(CHARACTER[7])}.`);
  },
});
