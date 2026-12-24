/** The practice challenge after arc 2 of Meet BBC BASIC: a scene from one word, used at least three times. */
import type { BbcStageMachine } from '../../../../lib/course-check';
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { unfinished } from '../train';

/** Two places to try the learner's word, each on a cleared screen. */
const PLACES = [[5, 8], [22, 14]] as const;
const command = ([x, y]: readonly [number, number]) => `PROCshape(${x},${y})`;
/** How much of a shape has to be in view for the check to count it. */
const IN_VIEW = 0.75;

interface Mark { column: number; row: number; look: string }

/** Everything on the screen that isn't bare background. */
function marks(machine: BbcStageMachine): Mark[] {
  const cells = Array.from({ length: 32 * 40 }, (_, at) => ({ row: Math.floor(at / 40), column: at % 40, ...machine.cell(Math.floor(at / 40), at % 40) }));
  const papers = new Map<number, number>();
  for (const { paper } of cells) papers.set(paper, (papers.get(paper) ?? 0) + 1);
  const [[background]] = [...papers].sort(([, a], [, b]) => b - a);
  return cells.filter(({ character, paper }) => character !== ' ' || paper !== background)
    .map(({ row, column, character, paper }) => ({ row, column, look: `${character} ${paper}` }));
}

/** A shape on a cleared screen, without the typed command on the top rows or the prompt at the left. */
const drawn = (machine: BbcStageMachine) => marks(machine).filter(({ row, column }) => row > 1 && column > 0);
const moved = (shape: Mark[], across: number, down: number) => shape.map(({ row, column, look }) => `${column + across},${row + down} ${look}`);

export default bbcCheck({
  run: { frames: 100, commands: PLACES.flatMap((place) => ['CLS', command(place)]) },
  test(machine) {
    const [scene, , one, , other] = machine.moments();
    const stopped = unfinished(scene, (message) => {
      if (message === 'No such FN/PROC') return "Compare the name in that line with the one after DEF, letter by letter.";
      return message === 'Arguments' || message === 'Syntax error' ? 'If that line uses PROCshape, it has to give two numbers, and DEF PROCshape has to ask for two.' : '';
    });
    if (stopped) return stopped;
    const answer = one.screenText().find((line) => /^(No such FN\/PROC|Arguments|Syntax error)/.test(line))?.trim();
    if (answer) return fail(`The check typed ${command(PLACES[0])} at the prompt, and the BBC Micro said ${answer}. Your job has to be called PROCshape, and take two numbers.`);

    const shape = drawn(one);
    if (!shape.length) return fail(`The check cleared the screen and typed ${command(PLACES[0])}, and it drew nothing.`);
    const [across, down] = [PLACES[1][0] - PLACES[0][0], PLACES[1][1] - PLACES[0][1]];
    const there = new Set(moved(drawn(other), 0, 0));
    const expected = moved(shape, across, down);
    if (there.size !== shape.length || !expected.every((mark) => there.has(mark))) {
      return fail(`The check typed ${command(PLACES[0])}, then ${command(PLACES[1])} on a clear screen. The shape should be the same in both places, and it didn't move there whole. Every PRINT TAB in the job has to use both numbers. If they all do, make the shape no more than ten columns wide and ten rows high.`);
    }

    // Count the shape in the scene, using each mark once.
    const left = new Set(moved(marks(scene), 0, 0));
    let copies = 0;
    for (let y = -31; y < 32; y++) {
      for (let x = -39; x < 40; x++) {
        const found = moved(shape, x, y).filter((mark) => left.has(mark));
        if (found.length < Math.max(1, shape.length * IN_VIEW)) continue;
        copies++;
        found.forEach((mark) => left.delete(mark));
      }
    }
    if (copies < 3) return fail(`The check can see your shape ${copies === 1 ? 'once' : `${copies} times`} in the picture your program draws. Use it at least three times, where each one can be seen.`);
    return pass(`Your picture has your shape in it ${copies} times, and PROCshape draws it wherever it is told to.`);
  },
});
