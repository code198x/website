/** What the checks of the "Shove" arc share: where things are on the board, and how to read them. */
import type { BbcStageMachine, Result } from '../../../lib/course-check';
import { BBC_COLOURS, fail } from '../../../lib/course-check';

export const RED = BBC_COLOURS.indexOf('red');
const YELLOW = BBC_COLOURS.indexOf('yellow');
/** The board's first and last columns. The lines between the beds are 13, 18 and on to 38. */
export const BOARD = { from: 2, to: 38 };
export const isLine = (column: number) => column >= 13 && (column - 13) % 5 === 0;
/** The rows the power bar and the messages are on. */
const BAR = 21;

/** The columns with a coin on them in a row of the board. */
export const coins = (machine: BbcStageMachine, row: number): number[] =>
  Array.from({ length: 40 }, (_, column) => column).filter((column) => column >= BOARD.from && machine.cell(row, column).character === 'O');

/** Columns of a row whose colour isn't the board's, leaving out coins. */
export const spoiled = (machine: BbcStageMachine, row: number): number[] =>
  Array.from({ length: BOARD.to - BOARD.from + 1 }, (_, at) => BOARD.from + at).filter((column) => {
    const { character, paper } = machine.cell(row, column);
    return character !== 'O' && (paper === YELLOW) === isLine(column);
  });

/** How long the power bar is. */
export const bar = (machine: BbcStageMachine): number =>
  Array.from({ length: 40 }, (_, column) => machine.cell(BAR, column).paper).filter((paper) => paper === RED).length;

export const score = (column: number) => (column > 38 ? -5 : column < 13 || isLine(column) ? 0 : Math.floor((column - 13) / 5) + 1);

/** What is wrong if the program stopped with an error, or left MODE 1. `hint` says more about an error. */
export function broken(machine: BbcStageMachine, hint: (message: string) => string = () => ''): Result | undefined {
  const report = machine.report();
  if (report) return fail(`Your program stopped with ${report.message} at line ${report.line}. ${hint(report.message)}`.trim());
  if (machine.mode() !== 1) return fail(`The screen is in MODE ${machine.mode()}. Keep MODE 1 as the first line: these places and colours are MODE 1's.`);
  return undefined;
}

/** The message a typed command was answered with, if it was one of these errors. */
export const complaint = (machine: BbcStageMachine) =>
  machine.screenText().map((line) => line.trim()).find((line) => /^(No such (FN\/PROC|variable)|Arguments|Syntax error|Mistake|Type mismatch|No FN|No PROC)$/.test(line));
