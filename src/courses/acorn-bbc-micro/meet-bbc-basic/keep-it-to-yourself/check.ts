/** Stage 9 of Meet BBC BASIC: a loop inside a procedure spoils the count outside it. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { ROOF, YELLOW, carriages, left, miscounted, unfinished } from '../train';

const ANSWERS = [3, 1, 4];

export default bbcCheck({
  run: { frames: 100, answers: [String(ANSWERS[0])], again: ANSWERS.slice(1).map((answer) => [String(answer)]) },
  test(machine) {
    for (const [at, run] of machine.moments().entries()) {
      const wrong = unfinished(run, (message) => message === 'Not LOCAL' ? 'LOCAL only works inside a procedure. The main program has nobody to keep a secret from.' : '')
        ?? miscounted(run, ANSWERS[at], 'Something inside the loop is still changing n%.');
      if (wrong) return wrong;
      for (let carriage = 1; carriage <= ANSWERS[at]; carriage++) {
        const windows = [1, 3, 5].filter((across) => run.cell(ROOF + 1, left(carriage) + across).paper === YELLOW).length;
        if (windows !== 3) return fail(`The number of carriages is right, but carriage ${carriage} has ${windows || 'no'} lit window${windows === 1 ? '' : 's'}. Each one should keep its three windows.`);
      }
    }
    return pass(`The check asked for ${carriages(3)}, then 1, then 4. It got them all, each with three windows.`);
  },
});
