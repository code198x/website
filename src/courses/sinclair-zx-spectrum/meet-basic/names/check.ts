/**
 * Meet BASIC, Bust, stage 11: asking and keeping an answer.
 * The program asks for two names and puts both on the screen.
 */
import { check, fail, pass } from '../../../../lib/course-check';

const FIRST = 'Ada';
const SECOND = 'Alan';

export default check({
  language: 'basic',
  run: { frames: 50, answers: [FIRST, SECOND] },
  test(machine) {
    const report = machine.report();
    if (report && report.code !== '0') return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}.`);
    const text = machine.screenText().slice(0, 22).join('\n');
    const first = text.includes(FIRST);
    const second = text.includes(SECOND);
    if (first && second) return pass(`The check answered ${FIRST}, then ${SECOND}, and your program greeted them both.`);
    if (!first && !second) return fail(`The check answered ${FIRST}, then ${SECOND}, but neither name is on the screen afterwards.`);
    if (second) return fail(`The check answered ${FIRST}, then ${SECOND}, but only ${SECOND} is on the screen. If both answers went under the same name, the second one replaced the first.`);
    return fail(`The check answered ${FIRST}, then ${SECOND}, but only ${FIRST} is on the screen. Your program asked for the second name, so print that one too.`);
  },
});
