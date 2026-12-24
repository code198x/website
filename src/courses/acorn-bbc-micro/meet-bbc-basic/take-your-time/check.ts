/** Stage 12 of Meet BBC BASIC: one coin, slowing as it comes to rest. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { broken, coins, spoiled } from '../shove';

const ROW = 10;
const STOP = 25;
const FILM = 3;

export default bbcCheck({
  run: { frames: 500, film: FILM },
  test(machine) {
    const wrong = broken(machine);
    if (wrong) return wrong;
    if (machine.running()) return fail("Your program is still going after ten seconds. Either the slide is very slow, or a loop never ends.");
    const film = machine.film().map((picture) => coins(picture, ROW));
    // One coin can be drawn a moment before the last is rubbed out.
    if (film.some((seen) => seen.length > 2)) return fail('The coin still leaves a trail as it goes. It has to be rubbed out each time round, before it is drawn in its next place.');
    const [rest, ...others] = coins(machine, ROW);
    if (rest === undefined) return fail("There's no coin on the row at the end. It was rubbed out in its last place too.");
    if (others.length) return fail(`There are ${others.length + 1} coins on the row at the end. There should be one.`);
    if (rest !== STOP) return fail(`The coin came to rest at column ${rest}. It should stop at column ${STOP}, as it did before.`);
    const marks = spoiled(machine, ROW);
    if (marks.length) return fail(`The coin has rubbed out part of the board: the line at column ${marks[0]} has gone. PROCrow(${ROW}) draws the whole row again, lines and all.`);

    const reached = (column: number) => film.findIndex((seen) => Math.max(...seen, 0) >= column) * FILM;
    const early = reached(11) - reached(4);
    const late = reached(25) - reached(18);
    if (late <= early * 1.25 && early <= late * 1.25 || late + early < 30) return fail(`The coin goes at the same speed all the way, or too fast to tell. It should slow down as it comes to rest, so the wait has to get longer as x% gets bigger.`);
    if (late < early) return fail('The coin speeds up as it goes. It should slow down, so the wait has to get longer each time and not shorter.');
    return pass(`One coin, no trail, and the board as good as new. Seven columns near the start took it ${(early / 50).toFixed(1)} seconds, and the last seven took ${(late / 50).toFixed(1)}.`);
  },
});
