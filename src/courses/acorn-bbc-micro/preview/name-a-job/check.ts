/**
 * Preview stage: give a job a name. It exists to prove BBC BASIC stages on the
 * catalogue preview page; no course uses it.
 */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';

const SIGN = 'WET PAINT';

export default bbcCheck({
  run: { frames: 50, commands: ['PROCsign'] },
  test(machine) {
    const shown = machine.screenText().filter((line) => line.includes(SIGN)).length;
    const report = machine.report();
    if (report?.message === 'No PROC') return fail(`Your program ran on into the procedure and stopped with No PROC at line ${report.line}. Put END before DEF PROCsign.`);
    if (report) return fail(`Your program stopped with ${report.message} at line ${report.line}.`);
    if (machine.screenText().some((line) => line.includes('No such FN/PROC'))) return fail("The BBC Micro doesn't know PROCsign. Start the job with DEF PROCsign, and end it with ENDPROC.");
    if (shown === 3) return pass(`Your program showed the sign twice, and typing PROCsign showed it once more.`);
    return fail(`Your program should show ${SIGN} twice, and PROCsign at the prompt should show it once more. That makes 3, but the screen has ${shown}.`);
  },
});
