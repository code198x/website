/**
 * Meet BASIC, Hello, Spectrum, stage 4: saving and loading.
 * The title card is saved to tape. The Spectrum is switched off and on, and
 * the card is loaded back and run.
 */
import { check, fail, pass } from '../../../../lib/course-check';
import card from '../title-card/reference.bas?raw';

const named = (line: string) => /"([^"]*)"/.exec(line)?.[1] ?? '';

export default check({
  language: 'basic',
  // The card takes about nine seconds to save and as long to load: 450 frames each.
  run: { frames: 800, prompt: { program: card } },
  test(machine) {
    const typed = machine.typed();
    const saved = typed.findIndex((entry) => entry.saved);
    const last = typed.at(-1)!;
    if (last.refused) {
      const hint = /^(SAVE|LOAD)/i.test(last.line) ? ' The name after it needs quotation marks round it.' : '';
      return fail(`The Spectrum wouldn't take this line: ${last.line}. It puts a flashing ? where the trouble starts.${hint}`);
    }
    const stopped = typed.find(({ report }) => report && report.code !== '0');
    if (stopped) {
      const hint = stopped.report!.code === 'F' ? ' A name to save under needs at least one character, and at most ten.' : '';
      return fail(`The Spectrum answered ${stopped.report!.code} ${stopped.report!.message} to this line: ${stopped.line}.${hint}`);
    }
    if (saved < 0) {
      if (last.busy) return fail('The Spectrum is still waiting for a program to load, because there is nothing on the tape. Save your card first.');
      return fail('Nothing has been saved yet, so the card would be lost when the Spectrum was switched off. SAVE puts it on a tape.');
    }
    const after = typed.slice(saved + 1);
    if (last.busy) return fail(`The Spectrum is still looking for its program. The card was saved as "${named(typed[saved].line)}", and this line asks for "${named(last.line)}". Use the same name, or no name at all.`);
    if (!machine.holdsProgram()) {
      if (after.some(({ line }) => /^RUN/i.test(line))) return fail('The card is on the tape. But the Spectrum had just been switched on, so there was nothing in its memory to run. Load the card first.');
      return fail('The card is on the tape. But the Spectrum has been switched off and on, its memory is empty, and nothing has loaded the card back yet.');
    }
    if (!after.some(({ report }) => report && report.line > 0)) return fail('The card was saved, and it came back from the tape. It is in memory again, but you won\'t see it until you run it.');
    return pass('The card was saved, the Spectrum was switched off and on, and the card came back from the tape. The Spectrum on this page may still be going through it, because a tape takes its time.');
  },
});
