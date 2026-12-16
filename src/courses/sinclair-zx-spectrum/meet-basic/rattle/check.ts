/**
 * Meet BASIC, Bust, stage 17: a sound.
 * The check listens to a game. Every roll makes a sound, and a bust also has
 * a note lower than any a good roll makes.
 */
import { check, fail, pass, type Asked } from '../../../../lib/course-check';

const PLAYERS = ['Ada', 'Alan'];
const MOST = 40;

const rollOn = (question: Asked) => {
  const found = /roll\s+(\d)/i.exec(question.screenText().slice(0, 22).join('\n'));
  return found ? Number(found[1]) : undefined;
};
const lowest = (questions: Asked[]) => Math.min(...questions.flatMap((question) => question.sound().map((note) => note.hz)));

export default check({
  language: 'basic',
  run: {
    frames: 150,
    listen: true,
    reply(_, before) {
      if (before.length < PLAYERS.length) return PLAYERS[before.length];
      const busts = before.filter((question) => rollOn(question) === 1).length;
      return (busts >= 1 && before.length > 6) || before.length > MOST ? undefined : 'b';
    },
  },
  test(machine) {
    const report = machine.report();
    if (report && report.code !== '0') return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}.`);
    const rolls = machine.asked().slice(PLAYERS.length).filter((question) => rollOn(question) !== undefined);
    const busts = rolls.filter((question) => rollOn(question) === 1);
    const good = rolls.filter((question) => rollOn(question) !== 1);
    if (!busts.length || !good.length) return fail('Keep the line that prints each roll, so the sounds can be checked against it.');
    if (rolls.every((question) => question.sound().length === 0)) return fail('The game still plays, but without a sound. BEEP needs a length and a pitch.');
    const silent = good.find((question) => question.sound().length === 0);
    if (silent) return fail(`A ${rollOn(silent)} was rolled without a sound. The rattle goes with every roll, not only a bust.`);
    const [low, usual] = [lowest(busts), lowest(good)];
    if (low < usual * 0.95) return pass(`Every roll rattled, and a bust had a lower note of its own. The check listened to ${rolls.length} rolls.`);
    if (low > usual * 1.05 || busts.some((question) => question.sound().length > good[0].sound().length)) return fail('A bust has a note of its own, but it isn\'t lower than the rattle. Pitches below 0 are lower than middle C.');
    return fail('A bust sounds the same as every roll. It needs a low note that no other roll has.');
  },
});
