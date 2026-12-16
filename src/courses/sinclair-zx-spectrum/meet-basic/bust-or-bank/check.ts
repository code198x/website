/**
 * Meet BASIC, Bust, stage 13: a decision.
 * Each row shows a roll and the total after it. The total grows by the roll,
 * except that a 1 takes it back to 0.
 */
import { check, fail, pass } from '../../../../lib/course-check';

export default check({
  language: 'basic',
  run: { frames: 150, answers: [''] },
  test(machine) {
    const report = machine.report();
    if (report && report.code !== '0') return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}.`);
    const rows = machine.screenText().slice(0, 22)
      .map((row) => (row.match(/\d+/g) ?? []).map(Number))
      .filter((numbers) => numbers.length >= 2)
      .map((numbers) => ({ roll: numbers[0], total: numbers.at(-1)! }));
    if (rows.length < 10) return fail('Keep the line that prints each roll and its total, so there is something to check.');
    let before = 0;
    let lost = 0;
    let gained = false;
    for (const { roll, total } of rows) {
      const wanted = roll === 1 ? 0 : before + roll;
      if (total !== wanted) {
        if (roll !== 1) return fail(`A ${roll} was rolled, and the total went from ${before} to ${total}. Only a 1 loses the total. Any other roll is added to it.`);
        if (before === 0) gained = true;
        else if (total === 1) return fail('A 1 was rolled, and the total went to 0, but then the 1 was added to it. The line that adds the roll has to leave a 1 alone.');
        else return fail(`A 1 was rolled, and the total ${total === before ? `stayed at ${total}` : `went from ${before} to ${total}`}. A 1 should take it back to 0.`);
      }
      if (roll === 1 && before > 0) lost++;
      before = total;
    }
    if (gained) return fail('A 1 was rolled, and it was added to the total. A 1 should leave the total at 0.');
    if (!lost) return fail('Every total is right so far, but no 1 came up with a total to lose. Give it more rolls: change the number after TO.');
    return pass(`Every roll was added to the total, except the ones, which took it back to 0. That happened ${lost === 1 ? 'once' : lost === 2 ? 'twice' : `${lost} times`} with points to lose.`);
  },
});
