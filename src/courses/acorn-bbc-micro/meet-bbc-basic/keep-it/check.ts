/** Stage 4 of Meet BBC BASIC: saved to tape, switched off, and loaded back. */
import { bbcAnswered, bbcCheck, fail, pass } from '../../../../lib/course-check';
import sign from '../name-a-job/reference.bas?raw';

/** The tape doesn't mind capitals or small letters. */
const named = (line: string) => (/"([^"]*)"/.exec(line)?.[1] ?? '').split(' ')[0].toUpperCase();

export default bbcCheck({
  // A save of this size takes about 12 seconds and a load about 7; a machine still busy after 16 won't find its file.
  run: { frames: 800, prompt: { program: sign, tape: true } },
  test(machine) {
    const typed = machine.typed();
    const last = typed.at(-1);
    const saved = typed.findIndex((entry) => entry.saved);
    const off = saved >= 0 && typed.slice(saved).some((entry) => entry.off);
    if (off && machine.holdsProgram()) return pass('Your sign was saved, the machine was switched off and on, and the sign came back from the tape.');

    const answered = bbcAnswered(machine, ({ line, error }) => {
      if (error === 'No such variable' && /^(SAVE|LOAD|CHAIN)/.test(line)) return 'The name needs quotation marks round it.';
      if (error === 'No such FN/PROC' && off) return 'It had been switched off, so it had forgotten PROCsign. Load the program back first.';
      if (error === 'Mistake') return "It doesn't know that command, so look at how it's spelt.";
      return '';
    });
    if (saved < 0) {
      if (typed.some((entry) => entry.off)) return fail('The machine was switched off before the sign was saved, so the sign has gone. Press "Start again" for a BBC Micro that has it.');
      if (answered) return answered;
      if (last?.missed) return fail("The BBC Micro sent your sign, but the recorder wasn't recording, so there's nothing on the tape. Save it again, and press Record before RETURN.");
      if (last?.busy && /^SAVE/.test(last.line)) return fail('The save isn\'t finished. If the screen says RECORD then RETURN, the BBC Micro is waiting for you to press Record, and then RETURN. Otherwise, wait for the > to come back.');
      if (last?.busy) return fail("The BBC Micro is still searching, because there's nothing on the tape. Press Escape to stop it, then save the sign.");
      return fail('Nothing has been saved yet, so your sign would be lost when the machine was switched off. SAVE puts it on the tape.');
    }
    if (!off) return fail('Your sign is on the tape, but it was still in the memory too. Switch the machine off and on, then bring the sign back from the tape.');
    if (answered) return answered;
    if (last?.busy) {
      const wanted = named(last.line);
      const kept = named(typed[saved].line);
      if (wanted && wanted !== kept) return fail(`The BBC Micro is still searching the tape. Your sign was saved as ${kept}, and this line asks for ${wanted}: ${last.line}.`);
      return fail("The BBC Micro is still looking for your sign. If the tape is past it, or isn't playing, it won't be found. Wind it back, then press Play.");
    }
    if (last && /^RUN/.test(last.line)) return fail('Your sign is on the tape. But when the machine came back on it had nothing to run: its memory was empty. Load the sign back first.');
    return fail('Your sign is on the tape. But when the machine was switched back on, its memory was empty, and nothing has loaded the sign back yet.');
  },
});
