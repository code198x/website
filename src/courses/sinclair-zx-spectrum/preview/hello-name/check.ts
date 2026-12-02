/**
 * Preview stage: greet the learner by the name they type. It exists to prove
 * BASIC stages on the catalogue preview page; no course uses it.
 */
import { check, fail, pass } from '../../../../lib/course-check';

const NAME = 'Grace';

export default check({
  language: 'basic',
  run: { frames: 50, answers: [NAME] },
  test(machine) {
    const report = machine.report();
    if (report && report.code !== '0') {
      const hint = report.code === '2' ? ' If that line is your INPUT, a name is text, so it needs a string variable, such as n$.' : '';
      return fail(`Your program stopped with ${report.code} ${report.message}, ${report.line}:${report.statement}, when it was given the name ${NAME}.${hint}`);
    }
    if (machine.screenText().some((line) => line.includes(NAME))) return pass(`Your program printed the name it was given, ${NAME}.`);
    return fail(`Your program was given the name ${NAME} but didn't print it. PRINT the variable INPUT put it in.`);
  },
});
