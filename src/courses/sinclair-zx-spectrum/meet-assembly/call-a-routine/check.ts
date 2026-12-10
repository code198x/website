/** Stage 8: the character must be in the first cell and the fifth, and the program must have come back. */
import { check, fail, pass } from '../../../../lib/course-check';
import { CHARACTER, cell, same } from '../screen';

export default check({
  run: { frames: 50 },
  test(machine) {
    if (!same(cell(machine, 0), CHARACTER)) return fail('The first character is gone from the top-left cell. Leave the first call as it was.');
    const second = cell(machine, 4);
    if (second.every((byte) => byte === 0)) return fail('The cell four cells to the right is empty. Point DE at $4004 before the second call, and point HL back at character: the first call moved it past the picture.');
    if (!same(second, CHARACTER)) {
      return fail('What is in the cell four to the right is not the character. The first call moved HL past the picture: point it back at character before calling again.');
    }
    const hold = machine.symbol('hold');
    const pc = machine.register('pc');
    if (pc < hold || pc > hold + 1) {
      return fail('Both characters are drawn, but the program never came back to hold. JP jumps without leaving an address to return to, so RET went somewhere else. Use CALL.');
    }
    return pass('Two characters from one routine. Each CALL left its return address on the stack, and each RET used it.');
  },
});
