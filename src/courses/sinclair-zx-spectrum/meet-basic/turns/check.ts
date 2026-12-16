/**
 * Meet BASIC, Bust, stage 15: turns, scores and a winner.
 * The check plays a whole game for both players, banking every roll. Turns
 * must alternate, each bank must add one roll, and the game must end when a
 * score reaches 50, naming the player who has it.
 */
import { check, fail, pass } from '../../../../lib/course-check';

const PLAYERS = ['Ada', 'Alan'];
const TARGET = 50;
/** Far more turns than a game lasts when every roll is banked. */
const MOST = 80;

/** Each player's score: the number after their name. */
const scoresOn = (text: string[]) => PLAYERS.map((name) => {
  const row = text.find((line) => new RegExp(`${name}\\D*\\d`).test(line));
  return row ? Number(new RegExp(`${name}\\D*(\\d+)`).exec(row)![1]) : undefined;
});
/** Whose turn it is: the name on a row with no score. */
const turnOn = (text: string[]) => PLAYERS.findIndex((name) => text.some((line) => line.includes(name) && !/\d/.test(line)));
const won = (text: string[]) => text.find((line) => /\bwin/i.test(line));
const over = (text: string[]) => scoresOn(text).findIndex((score) => score !== undefined && score >= TARGET);

export default check({
  language: 'basic',
  run: {
    frames: 100,
    reply(question, before) {
      if (before.length < PLAYERS.length) return PLAYERS[before.length];
      const text = question.screenText();
      return won(text) || over(text) >= 0 || before.length > MOST ? undefined : 'b';
    },
  },
  test(machine) {
    const report = machine.report();
    if (report && report.code !== '0') return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}.`);
    const turns = machine.asked().slice(PLAYERS.length).map((question) => question.screenText()).filter((text) => !won(text));
    if (turns.length < 2 || scoresOn(turns[0]).includes(undefined)) return fail('Keep both names on the screen with their scores after them, so there is a game to check.');
    const last = machine.screenText().slice(0, 22);
    for (let turn = 1; turn < turns.length; turn++) {
      const [was, now] = [turnOn(turns[turn - 1]), turnOn(turns[turn])];
      const [before, after] = [scoresOn(turns[turn - 1]), scoresOn(turns[turn])];
      for (const [player, name] of PLAYERS.entries()) {
        const gained = (after[player] ?? 0) - (before[player] ?? 0);
        if (gained > 6) return fail(`${name} banked a single roll and gained ${gained} points. The turn total has to go back to 0 for each new turn.`);
      }
      if (was >= 0 && was === now) return fail(`${PLAYERS[was]} finished a turn, and then it was ${PLAYERS[was]}'s turn again. It should have been ${PLAYERS[1 - was]}'s.`);
    }
    const passed = over(turns.at(-1)!);
    if (passed >= 0) return fail(`${PLAYERS[passed]} has ${scoresOn(turns.at(-1)!)[passed]} points, but the game carried on. It should stop as soon as a score reaches ${TARGET}.`);
    const winner = won(last);
    if (!winner) return fail('The game stopped without saying who won.');
    const scores = scoresOn(last);
    const best = over(last);
    if (best < 0) return fail(`The game says someone has won, but the scores are ${scores[0]} and ${scores[1]}. Nobody has reached ${TARGET}.`);
    if (!winner.includes(PLAYERS[best])) return fail(`${PLAYERS[best]} has ${scores[best]} points, but the screen says "${winner.trim()}". Look for a winner before the players swap, or the wrong one is named.`);
    return pass(`The check played a whole game, banking every roll. ${PLAYERS[best]} beat ${PLAYERS[1 - best]}, ${scores[best]} to ${scores[1 - best]}, after ${turns.length} turns.`);
  },
});
