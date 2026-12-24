/** Stage 7 of Meet BBC BASIC: a carriage that is told where to go. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { ROOF, bodyAt, isRed, unfinished, wheelsAt } from '../train';

/** Somewhere the learner's program never draws. */
const [X, Y] = [25, 4];
const TYPED = `PROCcarriage(${X},${Y})`;

export default bbcCheck({
  run: { frames: 100, commands: [TYPED] },
  test(machine) {
    const [program, typed] = machine.moments();
    const stopped = unfinished(program, (message) => {
      if (message === 'Arguments') return 'Arguments are the numbers in brackets. The line that uses PROCcarriage has to give as many as DEF PROCcarriage asks for.';
      return message === 'Syntax error' ? "If that line gives PROCcarriage its numbers, DEF PROCcarriage doesn't ask for any yet." : '';
    });
    if (stopped) return stopped;
    const [first, second] = [9, 17].map((x) => bodyAt(program, x, ROOF));
    if (first && !second) {
      if (isRed(program, 18, ROOF)) return fail('The second carriage is in the wrong place. The first ends at column 15, so with one empty column between them the second starts at column 17.');
      return fail("There's only one carriage to see. Your program needs to use PROCcarriage twice, with different numbers. If it already does, it has drawn both carriages in the same place, because there are still old numbers inside the job.");
    }
    if (!first || !second) return fail('There should be two whole carriages behind the engine, one starting at column 9 and one at column 17, both with their roofs on row 16.');
    if (![9, 17].every((x) => wheelsAt(program, x, ROOF))) return fail("Both carriages are there, but one of them has no wheels. The line that draws the wheels needs to use the new numbers too.");
    const answer = typed.screenText().find((line) => /^(Arguments|Syntax error)/.test(line));
    if (answer) return fail(`Your program drew two carriages. Then the check typed ${TYPED} at the prompt, and the BBC Micro said ${answer.trim()}. The job should take two numbers: the column and the row.`);
    if (!bodyAt(typed, X, Y) || !wheelsAt(typed, X, Y)) return fail(`Your program drew two carriages. Then the check typed ${TYPED}, and there wasn't a whole carriage at column ${X}, row ${Y}. Look inside the job for a line that doesn't use both: the number for the column and the number for the row.`);
    return pass(`Two carriages, side by side. Then the check typed ${TYPED} at the prompt, and a third appeared there. Your word goes wherever you send it.`);
  },
});
