/** Stage 8 of Meet BBC BASIC: ask for a number, and draw that many carriages. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { ROOF, carriages, left, miscounted, unfinished, wheelsAt } from '../train';

const ANSWERS = [3, 1, 4];

export default bbcCheck({
  run: { frames: 100, answers: [String(ANSWERS[0])], again: ANSWERS.slice(1).map((answer) => [String(answer)]) },
  test(machine) {
    for (const [at, run] of machine.moments().entries()) {
      const wrong = unfinished(run) ?? miscounted(run, ANSWERS[at], 'If you used the job more often than that, the carriages are on top of each other: the column has to be worked out from the counter.');
      if (wrong) return wrong;
      for (let carriage = 1; carriage <= ANSWERS[at]; carriage++) if (!wheelsAt(run, left(carriage), ROOF)) return fail(`Carriage ${carriage} has no wheels.`);
    }
    return pass(`The check ran your program three times. It asked for ${carriages(3)}, then 1, then 4, and got what it asked for each time.`);
  },
});
