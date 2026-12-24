/** The practice challenge after arc 3 of Meet BBC BASIC: one player, and as few coins as possible. */
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { SETUP, dealing } from '../dealt';
import { broken } from '../shove';

/** A quick game, one that goes past 15 without landing on it, and one that needs more coins than the board has rows. */
const GAMES = [
  [5, 5, 5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [5, 4, -5, 5, 0, 3, 4, 1, 1, 1, 1, 1, 1, 1],
  [1, 2, 0, 1, 2, -5, 3, 4, 0, 1, 2, 5, 1, 1],
];
const GOAL = 15;
/** How many coins a game takes, and what they come to. */
function played(scores: number[]) {
  let total = 0;
  const coins = scores.findIndex((score) => (total += score) >= GOAL) + 1;
  return { coins, total };
}

export default bbcCheck({
  run: { frames: 250, before: `${dealing(GAMES)}\n${SETUP}`, again: [[], []] },
  test(machine) {
    for (const [at, game] of machine.moments().entries()) {
      const { coins, total } = played(GAMES[at]);
      const wrong = broken(game);
      if (wrong) return wrong;
      const used = Number(game.variable('N%'));
      if (used > coins) return fail(`The check dealt a game that came to ${total} with coin ${coins}, and yours carried on. It ends as soon as the total is 15 or more.`);
      if (game.running()) return fail(`Your game used ${used} coins and then stopped asking for more, but it hasn't finished.`);
      if (used < coins) return fail(`The check dealt a game that needed ${coins} coins to reach 15, and yours stopped after ${used}. The game goes on until the total is 15 or more, however many coins that takes.`);
      if (game.variable('B%') === 1) return fail(`That game needed ${coins} coins, and one of them was shoved along a row that isn't on the board. There are only ten rows, 7 to 16. Clear the board when they are full, or use the same row each time.`);
      const said = game.screenText().some((line) => new RegExp(`\\b${coins} coins`, 'i').test(line));
      if (!said) return fail(`The game took ${coins} coins. Say how many when it ends: the check looks for the words "${coins} coins".`);
    }
    return pass(`The check dealt your game three times. It took ${GAMES.map((game) => played(game).coins).join(', then ')} coins, and yours counted them all.`);
  },
});
