/** Stage 1: the wing must end up three pixels right, with the carried pixels in the second byte. */
import { HELPERS } from '../lib/files';
import { check, fail, pass } from '../../../../lib/course-check';
import { WING, binary, rowAddress } from '../screen';

export default check({
  files: { ...HELPERS },
  run: { frames: 10 },
  test(machine) {
    const [first, second] = machine.bytes(rowAddress(64), 2);
    const moved = (WING << 8) >> 3;
    const wanted = [(moved >> 8) & 255, moved & 255];
    if (first === wanted[0] && second === wanted[1]) {
      return pass('The wing is three pixels right, and the three pixels that left the first byte are at the start of the second.');
    }
    if (first === wanted[0] && second === 0) {
      return fail('The first byte is right, but the second is empty: the pixels that fell off the first byte were lost. RR L catches each one as SRL H drops it.');
    }
    return fail(`The two bytes are ${binary(first)} ${binary(second)}; three pixels right is ${binary(wanted[0])} ${binary(wanted[1])}.`);
  },
});
