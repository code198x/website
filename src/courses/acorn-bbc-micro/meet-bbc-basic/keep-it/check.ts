/** Stage 4 of Meet BBC BASIC: saved to tape, switched off, and loaded back. */
import { bbcAnswered, bbcCheck, fail, pass } from '../../../../lib/course-check';
import sign from '../name-a-job/reference.bas?raw';

const named = (line: string) => /"([^"]*)"/.exec(line)?.[1] ?? '';

export default bbcCheck({
  // A save of this size takes about 12 seconds and a load about 7; a machine still busy after 16 won't find its file.
  run: { frames: 800, prompt: { program: sign } },
  test(machine) {
    const typed = machine.typed();
    const saved = typed.findIndex((entry) => entry.saved);
    const answered = bbcAnswered(machine, ({ line, error }) => {
      if (error === 'No such variable' && /^(SAVE|LOAD|CHAIN)/.test(line)) return 'The name needs quotation marks round it.';
      if (error === 'No such FN/PROC' && saved >= 0) return 'It had been switched off, so it had forgotten PROCsign. Load the program back first.';
      if (error === 'Mistake') return "It doesn't know that command, so look at how it's spelt.";
      return '';
    });
    if (answered) return answered;
    const busy = typed.find((entry) => entry.busy);
    if (saved < 0) {
      if (busy) return fail(`The BBC Micro is still searching, because there's nothing on the tape. Save the sign first.`);
      return fail('Nothing has been saved yet, so your sign would be lost when the machine was switched off. SAVE puts it on the tape.');
    }
    if (busy) return fail(`The BBC Micro is still searching the tape. Your sign was saved as ${named(typed[saved].line)}, and this line asks for ${named(busy.line)}: ${busy.line}.`);
    if (machine.holdsProgram()) return pass('Your sign was saved, the machine was switched off and on, and the sign came back from the tape. The BBC Micro on this page is still going through it, because a tape takes its time.');
    if (typed.slice(saved + 1).some(({ line }) => /^RUN/.test(line))) return fail('Your sign is on the tape. But when the machine came back on it had nothing to run: its memory was empty. Load the sign back first.');
    return fail("Your sign is on the tape. But when the machine was switched back on, its memory was empty, and nothing has loaded the sign back yet.");
  },
});
