/**
 * Meet BASIC, Bust, stage 12: a random roll.
 * Sixty whole numbers from 1 to 6, with a 1 and a 6 among them, that aren't
 * the sixty a Spectrum gives every time when RANDOMIZE is missing.
 */
import { check, fail, pass } from '../../../../lib/course-check';

const ROLLS = 60;

/** The rolls a Spectrum just switched on gives without RANDOMIZE: the ROM's own sum, from its starting seed of 0. */
function unshuffled(count: number): string {
  let seed = 0;
  return Array.from({ length: count }, () => {
    seed = ((seed + 1) * 75) % 65537 - 1;
    return Math.floor((seed / 65536) * 6) + 1;
  }).join();
}

export default check({
  language: 'basic',
  run: { frames: 150, answers: [''] },
  test(machine) {
    const report = machine.report();
    if (report && report.code !== '0') return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}.`);
    const printed = machine.screenText().slice(0, 22).join('\n').match(/[\d.]+/g) ?? [];
    if (printed.some((number) => number.includes('.'))) return fail('There are still parts of a number after the decimal point, and a die only has whole numbers. INT takes those parts off, once the sum it needs is in brackets.');
    if (printed.some((number) => number.length > 1)) return fail(`One of the numbers on the screen is ${printed.find((number) => number.length > 1)}. Print a space after each roll, so that they don't run together.`);
    const rolls = printed.map(Number);
    if (rolls.includes(0)) return fail('One of the rolls is a 0. INT (RND*6) counts from 0 to 5, and a die counts from 1 to 6.');
    const odd = rolls.find((roll) => roll > 6);
    if (odd) return fail(`One of the rolls is a ${odd}, and a die stops at 6.`);
    if (rolls.length !== ROLLS) return fail(`There are ${rolls.length} rolls on the screen, and there should be ${ROLLS}.`);
    if (!rolls.includes(6)) return fail('In sixty rolls there was no 6 at all. Check the number RND is multiplied by.');
    if (!rolls.includes(1)) return fail('In sixty rolls there was no 1 at all. A die counts from 1.');
    if (rolls.join() === unshuffled(ROLLS)) return fail('These are dice rolls, but they are the same sixty that every Spectrum gives when it has just been switched on. Put RANDOMIZE back, before the first roll.');
    return pass(`Sixty rolls, all from 1 to 6. This time there were ${rolls.filter((roll) => roll === 1).length} ones and ${rolls.filter((roll) => roll === 6).length} sixes.`);
  },
});
