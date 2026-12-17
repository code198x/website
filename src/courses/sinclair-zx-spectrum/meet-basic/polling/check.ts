/**
 * Meet BASIC, Keep Moving, stage 18: not waiting.
 * A count goes up the whole time, and P is on the screen only while it is held.
 */
import { check, fail, pass, type Look } from '../../../../lib/course-check';
import { stopped } from '../walking';

/** The numbers on each row, so a count can be found wherever it is printed. */
const numbers = (look: Look) => look.screenText().slice(0, 22).map((row) => Number(/\d+/.exec(row)?.[0] ?? NaN));
const countsOf = (from: Look, to: Look) => {
  const after = numbers(to);
  const row = numbers(from).findIndex((number, at) => after[at] > number);
  return row < 0 ? undefined : { from: numbers(from)[row], to: after[row] };
};
/** The cells holding a P, as INKEY$ gives it. */
const ps = (look: Look) => look.screenText().slice(0, 22).flatMap((row, at) => [...row].flatMap((character, column) => (character === 'p' ? [at * 32 + column] : [])));

export default check({
  language: 'basic',
  run: { frames: 300, keys: [{ key: 'p', at: 100, frames: 50 }], looks: [40, 95, 145, 200, 295] },
  test(machine) {
    const ended = stopped(machine, 'the count has stopped');
    if (ended) return ended;
    const [start, before, held, after, end] = machine.looks();
    const counted = countsOf(after, end);
    if (!countsOf(start, before) || !counted) return fail('Your program stopped counting while no key was held. The count should go up whether or not anyone is at the keys.');
    const shown = ps(held).filter((cell) => !ps(before).includes(cell));
    if (!shown.length) return fail('The count kept going, but the screen never showed p while P was held. The keys have to be looked at every time round.');
    if (shown.some((cell) => ps(end).includes(cell))) return fail('P was let go, but p is still on the screen. A space printed after the key rubs out the old one.');
    return pass(`The count never stopped: it had reached ${counted.to}. While P was held the screen showed it, and no longer.`);
  },
});
