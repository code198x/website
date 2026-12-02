/**
 * Preview stage: make the border green. It exists to prove the course
 * challenge component on the catalogue preview page; no course uses it.
 */
import { COLOURS, check, fail, pass } from '../../../../lib/course-check';

export default check({
  run: { frames: 50 },
  test(machine) {
    const border = machine.border();
    if (border === 4) return pass('The border is green: your OUT sent colour 4 to the border.');
    return fail(`The border is ${COLOURS[border]}, not green. Green is colour 4: put 4 in A before OUT ($FE),A.`);
  },
});
