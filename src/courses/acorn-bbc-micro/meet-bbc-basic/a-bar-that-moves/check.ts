/** Stage 13 of Meet BBC BASIC: a bar that keeps moving until a key is pressed. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { RED, bar, broken } from '../shove';

const FILM = 5;
/** Late enough for the bar to have turned back at the far end. */
const PRESS = 220;

export default bbcCheck({
  run: { frames: 320, film: FILM, keys: [{ key: ' ', at: PRESS, frames: 6 }] },
  test(machine) {
    const wrong = broken(machine);
    if (wrong) return wrong;
    const film = machine.film().map(bar);
    const before = film.slice(0, PRESS / FILM);
    const longest = Math.max(...before);
    if (before.at(-1)! <= 1 && longest <= 1) {
      return machine.film()[PRESS / FILM - 1].running()
        ? fail('The bar waits for a key before it moves. GET stops the whole program until one is pressed. INKEY gives up after a time you choose, and the program goes on.')
        : fail('The bar stopped before anybody pressed a key. When no key comes, INKEY gives -1, so the loop should go on for as long as it gets -1.');
    }
    const spilled = machine.film().slice(0, PRESS / FILM).some((picture) => [22, 23, 24, 25].some((row) => [39, 0, 1, 2].some((column) => picture.cell(row, column).paper === RED)));
    if (spilled) return fail('The bar never turns back. It ran off the right of the screen, and on to the rows below. The line that makes it turn round at 0 and at 38 has to stay.');
    const fell = before.some((length, at) => at > 0 && length < before[at - 1]);
    if (longest < 30) return fail(`Nobody pressed a key, and the longest the bar got was ${longest}. It should fill up all the way to 38, then empty.`);
    if (!fell) return fail('The bar fills up and never empties. The line that makes it turn round at 0 and at 38 has to stay.');
    if (machine.running()) return fail('The check pressed the space bar, and the bar carried on. A key should end the loop. INKEY gives -1 when there is no key, and something else when there is.');
    const power = machine.variable('power%');
    return pass(`The bar filled and emptied by itself. Then the check pressed the space bar, and it stopped${typeof power === 'number' ? ` at ${power}` : ''}.`);
  },
});
