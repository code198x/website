/** Stage 17 of Meet BBC BASIC: ten coins, two scores and a winner. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { TURNS, SETUP, dealing } from '../dealt';
import { broken } from '../shove';

/** A win for each player, and a draw. Players take turns, so player 1 has the first, third and so on. */
const GAMES = [
  [3, 1, 4, 0, -5, 2, 5, 1, 2, 0],
  [1, 5, 0, 4, 2, 3, -5, 1, 1, 2],
  [2, 3, 3, 0, 0, 5, 4, -5, 1, 7],
];
const total = (scores: number[], player: number) => scores.filter((_, turn) => turn % 2 === player - 1).reduce((sum, score) => sum + score, 0);
const RESULTS = ['Player 1 wins', 'Player 2 wins', 'A draw'];

export default bbcCheck({
  run: { frames: 120, before: `${dealing(GAMES)}\n${SETUP}`, again: [[], []] },
  test(machine) {
    for (const [at, game] of machine.moments().entries()) {
      const wrong = broken(game);
      if (wrong) return wrong;
      if (game.running()) return fail("The check dealt your program ten shoves, and it hadn't finished after them. A game is ten coins.");
      const turns = Number(game.variable('N%'));
      if (turns !== TURNS) return fail(`Your game had ${turns} coins. It should have ten, five for each player.`);
      const deal = Number(game.variable('P%'));
      const players = Array.from({ length: TURNS }, (_, turn) => (deal >> (2 * (TURNS - 1 - turn))) & 3);
      if (new Set(players).size === 1) return fail(`Player ${players[0]} had every turn. player% has to change each time round, from the number of the turn.`);
      if (players.some((player, turn) => player !== (turn % 2) + 1)) return fail(players[0] === 2 ? 'The players take turns, but Player 1 goes first.' : 'The players should take turns: 1, 2, 1, 2, and so on.');
      const right = [1, 2].map((player) => total(GAMES[at], player));
      const kept = [game.variable('one%'), game.variable('two%')];
      if (kept[0] === right[1] && kept[1] === right[0] && right[0] !== right[1]) return fail('The turns are right, but each score went to the wrong player.');
      if (kept.some((score, player) => score !== right[player])) return fail(`The turns are right, but the scores aren't. The check dealt player 1 a total of ${right[0]} and player 2 a total of ${right[1]}, and your program made them ${kept[0]} and ${kept[1]}.`);
      const said = RESULTS.filter((result) => game.screenText().some((line) => line.toLowerCase().includes(result.toLowerCase())));
      const winner = right[0] === right[1] ? 2 : right[0] > right[1] ? 0 : 1;
      if (!said.length) return fail(winner === 2 ? `The scores were ${right[0]} each, a draw, and your program didn't say so.` : `The scores were ${right[0]} and ${right[1]}, and your program didn't say who won. The check looks for the words "${RESULTS[winner]}".`);
      if (said.length > 1 || said[0] !== RESULTS[winner]) return fail(`The scores were ${right[0]} and ${right[1]}, and your program said "${said.join('" and "')}". It should say "${RESULTS[winner]}".`);
    }
    return pass('The check dealt your program three games: a win for player 1, a win for player 2, and a draw. It kept the scores and called all three.');
  },
});
