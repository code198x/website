/**
 * Preview stage: give a job a name. It exists to prove BBC BASIC stages on the
 * catalogue preview page; no course uses it.
 */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';

const SIGN = 'WET PAINT';
const JOB = 'PROCsign';
const times = (count: number) => ['no times', 'once', 'twice'][count] ?? `${count} times`;

export default bbcCheck({
  run: { frames: 50, commands: [JOB] },
  test(machine) {
    const screen = machine.screenText();
    const report = machine.report();
    if (report?.message === 'No PROC') return fail(`Your program ran on into the procedure and stopped with No PROC at line ${report.line}. Put END before DEF ${JOB}.`);
    if (report) return fail(`Your program stopped with ${report.message} at line ${report.line}.`);

    // Above the typed command is the program's own work; below it, the command's.
    const typed = screen.findIndex((line) => line.startsWith(`>${JOB}`));
    const signs = (lines: string[]) => lines.filter((line) => line.includes(SIGN)).length;
    const own = signs(typed < 0 ? screen : screen.slice(0, typed));
    if (own !== 2) return fail(`Your program showed ${SIGN} ${times(own)}. It should show it twice, by using ${JOB} twice.`);
    if (screen.some((line) => line.includes('No such FN/PROC'))) return fail(`Your program showed ${SIGN} twice. Then the check typed ${JOB} at the prompt, and the BBC Micro answered No such FN/PROC: your program has no job called ${JOB} yet. DEF ${JOB} starts one, and ENDPROC ends it.`);
    const again = signs(screen.slice(typed));
    if (again !== 1) return fail(`Your program showed ${SIGN} twice. Then the check typed ${JOB} at the prompt, and it showed the sign ${times(again)}. It should show it once each time.`);
    return pass(`Your program showed ${SIGN} twice. The check then typed ${JOB} at the prompt, and it showed once more.`);
  },
});
