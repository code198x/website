/** Stage 14 of Meet BBC BASIC: a key pressed too soon doesn't count. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { broken, coins } from '../shove';

const FILM = 10;
/** The first shove, a press while its coin is sliding, and the second shove. */
const FIRST = 70;
const EARLY = 95;
const SECOND = 330;
const press = (at: number) => ({ key: ' ', at, frames: 5 });

export default bbcCheck({
  run: { frames: 560, film: FILM, keys: [press(FIRST), press(EARLY), press(SECOND)] },
  test(machine) {
    const wrong = broken(machine, (message) => message === 'Bad command' ? 'The machine\'s operating system didn\'t know that * command.' : '');
    if (wrong) return wrong;
    const film = machine.film();
    const before = film[SECOND / FILM - 1];
    if (!coins(film[EARLY / FILM + 1 | 0], 7).length && !coins(before, 7).length) return fail("The check's first press didn't shove the first coin. The keyboard queue is emptied so often that a real press is lost: empty it once, before the bar starts to move.");
    if (coins(before, 8).length) return fail('The check pressed the space bar once for the first coin, and once too soon, while that coin was sliding. Then the second coin went without a press of its own. The early press was still in the queue when the bar asked for a key.');
    if (!coins(machine, 8).length) return fail("The early press was ignored, which is right. But when the check pressed the space bar for the second coin, that didn't shove it either.");
    if (coins(machine, 9).length) return fail('The third coin went without a press.');
    return pass('The check pressed a key while the first coin was sliding, and nothing came of it. The second coin waited for a press of its own.');
  },
});
