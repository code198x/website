/** Stage 16 of Meet BBC BASIC: what a coin scores in every column. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { broken, complaint, isLine, score } from '../shove';

const [FROM, TO] = [2, 45];

export default bbcCheck({
  run: {
    frames: 400,
    keys: [{ key: ' ', at: 72, frames: 5 }],
    unfinished: "The check pressed the space bar once, and your program hasn't finished. If the coin never went, the function may have no answer. A function's answer starts with an equals sign, and without one the machine runs on into the lines below.",
    commands: ['CLS', `FOR c%=${FROM} TO ${TO}:PRINT ;FNscore(c%);",";:NEXT`],
  },
  test(machine) {
    const [run, , typed] = machine.moments();
    const wrong = broken(run, (message) => message === 'No FN' ? 'A function has to finish with an answer: a line that starts with an equals sign.' : '');
    if (wrong) return wrong;
    const problem = complaint(typed);
    if (problem) return fail(`The check asked FNscore about every column, and the BBC Micro said ${problem}.`);
    const list = /NEXT\s*((?:-?[\d.]+,)+)/.exec(typed.screenText().join(''))?.[1].split(',').slice(0, -1).map(Number) ?? [];
    if (list.length !== TO - FROM + 1) return fail('The check asked FNscore about every column, and it stopped answering part of the way.');
    const at = list.findIndex((given, place) => given !== score(FROM + place));
    if (at < 0) return pass('FNscore was right for every column from 2 to 45: beds, lines, short of the board and off the end.');
    const column = FROM + at;
    const where = column < 13 ? 'which is short of the first line' : column > 38 ? 'which is off the end of the board' : isLine(column) ? 'which is on a line' : `which is in bed ${score(column)}`;
    return fail(`A coin at column ${column}, ${where}, should score ${score(column)}. FNscore gave ${list[at]}.`);
  },
});
