/** Stage 1: the border must be green once the program is holding still. */
import { COLOURS, check, fail, pass } from '../../../../lib/course-check';

export default check({
  run: { frames: 50 },
  test(machine) {
    const border = machine.border();
    if (border === 4) return pass('The border is green: A held 4, and OUT sent it to the border.');
    // A Spectrum that has just started has a white border, so white means nothing reached it.
    if (border === 7) return fail('The border is still white, so nothing reached it. Port $FE is the border\'s: keep that number as it was, and change the number that goes into A.');
    return fail(`The border is ${COLOURS[border]}, not green. Green is colour 4: put 4 in A before OUT ($FE),A.`);
  },
});
