/** What the checks of the "Night train" arc share: where the train is, and how to read it. */
import type { BbcStageMachine, Result } from '../../../lib/course-check';
import { BBC_COLOURS, fail } from '../../../lib/course-check';

export const RED = BBC_COLOURS.indexOf('red');
export const YELLOW = BBC_COLOURS.indexOf('yellow');
export const BLACK = BBC_COLOURS.indexOf('black');

/** The engine's columns 1 to 7, a carriage's width and height, and the row a carriage's roof is on. */
export const WIDE = 7;
export const TALL = 3;
export const ROOF = 16;
/** Where carriage 1, 2, 3 or 4 starts. */
export const left = (carriage: number) => 1 + 8 * carriage;
export const isRed = (machine: BbcStageMachine, column: number, row: number) => machine.cell(row, column).paper === RED;

/** Whether a whole red carriage body, with nothing red just before or after it, has its top left corner here. Windows don't matter. */
export function bodyAt(machine: BbcStageMachine, x: number, y: number): boolean {
  const roof = Array.from({ length: WIDE }, (_, across) => x + across);
  return roof.every((column) => isRed(machine, column, y) && isRed(machine, column, y + 2))
    && [x, x + WIDE - 1].every((column) => isRed(machine, column, y + 1))
    && [x - 1, x + WIDE].every((column) => column < 0 || column > 39 || !isRed(machine, column, y));
}

export const wheelsAt = (machine: BbcStageMachine, x: number, y: number) =>
  [x + 1, x + 5].every((column) => machine.cell(y + TALL, column).ink !== undefined);

export const carriages = (count: number) => `${count} carriage${count === 1 ? '' : 's'}`;

/** What is wrong if the program stopped with an error, never stopped, or left MODE 1. `hint` says more about an error. */
export function unfinished(machine: BbcStageMachine, hint: (message: string) => string = () => ''): Result | undefined {
  const report = machine.report();
  if (report) return fail(`Your program stopped with ${report.message} at line ${report.line}. ${hint(report.message)}`.trim());
  if (machine.running()) return fail("Your program hasn't finished. Look for a loop that never ends.");
  if (machine.mode() !== 1) return fail(`The screen is in MODE ${machine.mode()}. Keep MODE 1 as the first line: these places and colours are MODE 1's.`);
  return undefined;
}

/** What is wrong with the number of carriages drawn for an answer, if anything. `one` is said when only one is there. */
export function miscounted(machine: BbcStageMachine, wanted: number, one = ''): Result | undefined {
  if (isRed(machine, 1, ROOF)) return fail('The first carriage is on top of the engine. When the count starts at 0, 1+8*n% is 1, which is where the engine is.');
  const drawn = [1, 2, 3, 4].filter((carriage) => bodyAt(machine, left(carriage), ROOF)).length;
  if (drawn === wanted) return undefined;
  const reddest = Array.from({ length: 32 }, (_, at) => at + 8).filter((column) => isRed(machine, column, ROOF)).length;
  if (reddest > drawn * WIDE) return fail(`The check asked for ${carriages(wanted)}, and they aren't evenly spaced. The first starts at column 9, and each of the others starts eight columns after the one before.`);
  return fail(`The check asked for ${carriages(wanted)}, and it drew ${drawn}.${drawn === 1 && one ? ` ${one}` : drawn > wanted ? ' The answer says where the loop should stop.' : ''}`);
}
