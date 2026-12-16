/**
 * Meet BASIC, Bust, stage 14: going back.
 * ENTER rolls again and adds to the same total; b ends the turn. The check
 * rolls three more times, then banks.
 */
import { check, fail, pass } from '../../../../lib/course-check';

const MORE = 3;
// Typing takes time, and RANDOMIZE works from the time: with a quick ENTER the first roll is always a 1.
const START = 'ready to roll';

const numbersAfter = (text: string[], word: RegExp) => text.flatMap((row) => {
  const found = word.exec(row);
  return found ? [Number(found[1])] : [];
});

export default check({
  language: 'basic',
  run: {
    frames: 100,
    reply: (_, before) => (before.length === 0 ? START : before.length <= MORE ? '' : before.length === MORE + 1 ? 'b' : undefined),
  },
  test(machine) {
    const report = machine.report();
    if (report && report.code !== '0') return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}.`);
    const text = machine.screenText().slice(0, 22);
    const rolls = numbersAfter(text, /roll\D*(\d+)/i);
    const asked = machine.asked().length - 1;
    const bust = rolls.includes(1);
    if (rolls.length === 0) return fail('Keep the line that prints each roll, so there is something to check.');
    if (!bust && asked <= 1) return fail('ENTER was pressed to roll again, but the turn ended there. Nothing goes back to the line that rolls yet.');
    if (asked > MORE + 1) return fail('b was typed to bank, but the program rolled again. It should only go back if the answer isn\'t "b".');
    if (!bust && rolls.length === MORE + 1 && new Set(rolls).size === 1) return fail(`Every roll was the same roll: ${rolls[0]}. Go back as far as the line that rolls the die, not just the one that prints it.`);
    const kept = numbersAfter(text, /keep\D*(\d+)/i).at(-1);
    if (kept === undefined) return fail('The turn ended without saying how many points you keep.');
    const total = bust ? 0 : rolls.reduce((sum, roll) => sum + roll, 0);
    if (kept !== total) return fail(`The rolls were ${rolls.join(', ')}, which make ${total}, but you kept ${kept}. If the total starts again at every roll, the program is going back too far.`);
    if (bust) return pass(`A 1 came up after ${rolls.length} rolls, so the turn ended with nothing. Run it on the screen, and try banking too.`);
    return pass(`ENTER rolled again ${MORE} times, and b ended the turn with ${total} points.`);
  },
});
