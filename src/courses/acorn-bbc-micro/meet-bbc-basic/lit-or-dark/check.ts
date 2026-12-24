/** Stage 10 of Meet BBC BASIC: each window lit or dark, by chance. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { BLACK, RED, ROOF, YELLOW, left, miscounted, unfinished } from '../train';

/** Two trains of four carriages: 24 windows, so a fair program can't look like an unfair one by luck. */
const WANTED = 4;

export default bbcCheck({
  run: { frames: 150, answers: [String(WANTED)], again: [[String(WANTED)]] },
  test(machine) {
    const trains: number[][][] = [];
    for (const run of machine.moments()) {
      const wrong = unfinished(run) ?? miscounted(run, WANTED, 'Keep LOCAL n% in PROCcarriage.');
      if (wrong) return wrong;
      trains.push([1, 2, 3, 4].map((carriage) => [1, 3, 5].map((across) => run.cell(ROOF + 1, left(carriage) + across).paper)));
    }
    const windows = trains.flat(2);
    const same = (colours: number[]) => new Set(colours).size === 1;
    if (windows.includes(RED)) return fail('Some windows are still red, so they look like part of the wall. A dark window is black. ELSE says what to do when the choice goes the other way, and COLOUR 128 is black.');
    if (windows.some((colour) => colour !== YELLOW && colour !== BLACK)) return fail('Each window should be yellow or black.');
    if (windows.every((colour) => colour === BLACK)) return fail('Every window is dark, on two trains. RND(2) is 1 or 2, and never 0, so check what you compare it with. If that is right, one choice is being made for the whole train, and each window needs its own.');
    if (windows.every((colour) => colour === YELLOW)) return fail('Every window is lit, on two trains. Either nothing is chosen yet, or one choice is made for the whole train and came out the same twice. Each window needs a choice of its own.');
    if (trains.every((train) => same(train.flat()))) return fail('The choice is made once for the whole train, so its windows are all the same. Each window needs a choice of its own.');
    if (trains.flat().every(same)) return fail('Every window is the same as the others in its carriage. The choice is made before the loop that draws them. Make it inside, once for each window.');
    const lit = trains.map((train) => train.flat().filter((colour) => colour === YELLOW).length);
    return pass(`The check drew two trains. The first had ${lit[0]} of its 12 windows lit, and the second had ${lit[1]}.`);
  },
});
