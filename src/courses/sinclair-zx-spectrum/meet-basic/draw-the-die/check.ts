/**
 * Meet BASIC, Bust, stage 16: a job written once.
 * The die on the screen shows as many pips as the roll beside it, for all six
 * faces. A pip is a group of touching block characters, so it can be any size.
 */
import { blockAt, check, fail, pass, type Asked } from '../../../../lib/course-check';

const FACES = 6;
/** Enough rolls that a face still missing would be very bad luck. */
const MOST = 60;

const rollOn = (question: Asked) => {
  const found = /roll\D*(\d)/i.exec(question.screenText().slice(0, 22).join('\n'));
  return found ? Number(found[1]) : undefined;
};

function pipsOn(question: Asked): number {
  const filled = new Set<number>();
  for (let cell = 0; cell < 22 * 32; cell++) {
    const block = blockAt(question, cell >> 5, cell & 31);
    if (block !== undefined && block > 128) filled.add(cell);
  }
  let pips = 0;
  while (filled.size) {
    const group = [filled.values().next().value!];
    pips++;
    for (let cell = group.pop(); cell !== undefined; cell = group.pop()) {
      if (filled.delete(cell)) group.push(cell - 32, cell + 32, cell - 1, cell + 1);
    }
  }
  return pips;
}

export default check({
  language: 'basic',
  run: {
    frames: 100,
    reply: (question, before) => (new Set([...before, question].map(rollOn)).size > FACES || before.length > MOST ? undefined : ''),
  },
  test(machine) {
    const report = machine.report();
    if (report?.code === '7') return fail('Your program stopped with 7 RETURN without GO SUB. It reached the subroutine at line 500 without GO SUB sending it there, so RETURN had nowhere to go back to.');
    if (report && report.code !== '0') return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}.`);
    const rolls = machine.asked().slice(1);
    if (rolls.length < 2) return fail('Your program should roll again each time ENTER is pressed.');
    if (rolls.some((question) => rollOn(question) === undefined)) return fail('Keep the line that prints each roll, so the die can be checked against it.');
    if (rolls.every((question) => pipsOn(question) === 0)) return fail('The number is there, but no die. The subroutine at line 500 draws one, and nothing sends the program to it yet.');
    for (const question of rolls) {
      const pips = pipsOn(question);
      const roll = rollOn(question);
      if (pips !== roll) return fail(`A ${roll} was rolled, but the die shows ${pips === 1 ? 'one pip' : `${pips} pips`}.`);
    }
    return pass(`The die matched the number for ${rolls.length} rolls, with all six faces among them.`);
  },
});
