/** Stage 15 of Meet BBC BASIC: a function that says how far a shove goes. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { broken, coins, complaint } from '../shove';

/** Force, polish and distance. The polishes are exact in BASIC's numbers, so nothing is lost by rounding. */
const ASKED = [[10, 0.03125], [20, 0.03125], [30, 0.03125], [20, 0.015625]] as const;
const distance = (force: number, polish: number) => Math.floor(force * force * polish);

export default bbcCheck({
  run: {
    frames: 400,
    keys: [{ key: ' ', at: 72, frames: 5 }],
    unfinished: "The check pressed the space bar once, and your program hasn't finished. If the coin never went, the function may have no answer. A function's answer starts with an equals sign, and without one the machine runs on into the lines below.",
    commands: ASKED.flatMap(([force, polish]) => ['CLS', `polish=${polish}:PRINT "=";FNdistance(${force})`]),
  },
  test(machine) {
    const [run, ...typed] = machine.moments();
    const wrong = broken(run, (message) => {
      if (message === 'No such FN/PROC') return 'A function starts with DEF FN, not DEF PROC, and its name has to match the one you use.';
      return message === 'No FN' ? 'A function has to finish with an answer: a line that starts with an equals sign.' : '';
    });
    if (wrong) return wrong;

    for (const [at, [force, polish]] of ASKED.entries()) {
      const machineThen = typed[at * 2 + 1];
      const problem = complaint(machineThen);
      if (problem) return fail(`The check typed PRINT FNdistance(${force}) at the prompt, and the BBC Micro said ${problem}. ${problem === 'No such FN/PROC' ? 'It needs a function by that name.' : 'A function has to finish with an answer: an equals sign, then the sum.'}`);
      const shown = machineThen.screenText().map((line) => /^= *(-?[\d.]+)/.exec(line)?.[1]).find(Boolean);
      if (shown === undefined) return fail(`The check typed PRINT FNdistance(${force}) at the prompt, and no number came back.`);
      if (Math.floor(Number(shown)) === distance(force, polish)) continue;
      if (at === 3) return fail(`FNdistance is right on one board, but not on another. The check changed polish, and the distance should have changed with it.`);
      return fail(`With polish at ${polish}, FNdistance(${force}) gave ${shown}. It should be ${distance(force, polish)}. Twice the force goes four times as far, so the force is multiplied by itself, and then by polish.`);
    }
    const [force, polish] = [run.variable('power%'), run.variable('polish')];
    const [rest] = coins(run, 10);
    if (typeof force === 'number' && typeof polish === 'number') {
      const wanted = 2 + distance(force, polish);
      if (wanted <= 38 && rest !== wanted) return fail(`FNdistance gives the right answers, but the coin stopped at column ${rest ?? 'none'} and not at ${wanted}. The line that slides the coin has to use it.`);
    }
    return pass('FNdistance gave the right answer for three forces, and for a board with a different polish. The coin went where it said.');
  },
});
