/** Stage 3 of Meet BBC BASIC: the sign as a procedure, used twice. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';

const JOB = 'PROCsign';
const UNKNOWN = 'No such FN/PROC';
const times = (count: number) => ['no times', 'once', 'twice'][count] ?? `${count} times`;

export default bbcCheck({
  run: { frames: 50, commands: [JOB] },
  test(machine) {
    const screen = machine.screenText();
    const report = machine.report();
    if (report?.message === 'No PROC') return fail(`Your program carried on into the procedure, and stopped with No PROC at line ${report.line}. It needs an END before DEF ${JOB}.`);
    if (report?.message === UNKNOWN) return fail(`Your program stopped with ${UNKNOWN} at line ${report.line}: there is no job by that name. Compare the name in that line with the one after DEF, letter by letter. To a BBC Micro, small letters and capitals are different.`);
    if (report) return fail(`Your program stopped with ${report.message} at line ${report.line}.`);

    // Above the typed command is the program's own work; below it, the command's.
    const typed = screen.findIndex((line) => line.startsWith(`>${JOB}`));
    const signs = (lines: string[]) => lines.filter((line) => line.includes('WET PAINT')).length;
    const own = signs(typed < 0 ? screen : screen.slice(0, typed));
    const again = typed < 0 ? 0 : signs(screen.slice(typed));
    const unknown = screen.some((line) => line.includes(UNKNOWN));
    if (own === 0) return fail(`Your program ran, but it didn't show the sign. DEF ${JOB} only says what the job is. Put ${JOB} on a line of its own to have it done.`);
    if (!unknown && again > 1) return fail(`The check typed ${JOB} at the prompt, and it showed the sign ${times(again)}. The job should show it once. The program shows it twice by doing the job twice.`);
    if (own !== 2) return fail(`Your program showed the sign ${times(own)}. It should show it twice, by doing ${JOB} twice.${own === 1 && !unknown ? ' If it already does, the job may have no ENDPROC, so the machine never comes back for the second one.' : ''}`);
    if (unknown) return fail(`Your program showed the sign twice. Then the check typed ${JOB} at the prompt, and the BBC Micro said ${UNKNOWN}: it hasn't been taught that word. DEF ${JOB} starts the job, and ENDPROC ends it.`);
    if (again !== 1) return fail(`Your program showed the sign twice. Then the check typed ${JOB} at the prompt, and it showed the sign ${times(again)}. It should show it once each time.`);
    return pass(`Your program showed the sign twice. Then the check typed ${JOB} at the prompt, and the BBC Micro showed it again: it knows the word now. Select the screen and type it yourself.`);
  },
});
