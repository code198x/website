/** Stage 7: the loop must draw all eight rows in the cell, and nothing below it. */
import { check, fail, pass } from '../../../../lib/course-check';
import { CHARACTER, binary, cell, same } from '../screen';

export default check({
  run: { frames: 50 },
  test(machine) {
    const found = cell(machine, 0);
    const across = machine.bytes(0x4000, 8);
    if (same(across, CHARACTER)) {
      return fail('The eight rows are side by side along the top of the screen. Adding 1 to DE moves one byte right; the row below is 256 further on, which is 1 added to D.');
    }
    if (found.slice(1).every((byte) => byte === 0)) {
      return fail(found[0] === CHARACTER[0]
        ? 'Every turn copied the same byte to the same place. HL and DE both need to move on before DJNZ.'
        : 'All eight rows landed on the first row, each over the last. DE needs to move down a row each turn.');
    }
    const wrong = found.findIndex((byte, row) => byte !== CHARACTER[row]);
    if (wrong >= 0) return fail(`Row ${wrong + 1} is ${binary(found[wrong])}; it should be ${binary(CHARACTER[wrong])}. HL needs to move on to the next byte of the picture each turn.`);
    // $4800 is where a ninth turn's row would land; $4020 is the cell below.
    if (machine.byte(0x4800) !== 0 || machine.byte(0x4020) !== 0) return fail('The loop wrote below the eighth row. B should count exactly eight turns.');
    return pass('Eight turns, eight rows: HL moved along the picture and DE moved down the screen.');
  },
});
