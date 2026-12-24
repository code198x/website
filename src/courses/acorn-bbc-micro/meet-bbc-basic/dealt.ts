/**
 * Whole games, without the wait. A check can deal the scores itself: it puts a
 * PROCshove of its own in front of the learner's, which BASIC then uses, and
 * which notes whose turn it was. Z% counts the games, since RUN doesn't clear it.
 */
export const TURNS = 10;

/** One line of BASIC that deals these scores, a list for each game, and writes down each turn's player and row. */
export function dealing(games: number[][]): string {
  const cards = games.map((scores) => scores.map((score) => String(score).padStart(2, '0')).join(''));
  const width = cards[0].length;
  if (cards.some((game) => game.length !== width)) throw new Error('each game needs as many scores');
  return `    0 DEF PROCshove(y%):N%=N%+1:R%=y%:P%=P%*4+player%:score%=VAL(MID$("${cards.join('')}",Z%*${width}+N%*2-1,2)):IF y%<7 OR y%>16 THEN B%=1:ENDPROC ELSE ENDPROC`;
}
/** Two lines more: they run before the learner's program, and count the games. */
export const SETUP = '    1 Z%=Z%+(N%>0)*-1:N%=0:P%=0:B%=0';
