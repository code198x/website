/** What the checks of Keep Moving share: where a walker is, and where it went. */
import { fail, type Look, type Result, type StageMachine } from '../../../lib/course-check';

/**
 * Several frames in a row from `frame`. A program that redraws its walker all
 * the time has it rubbed out for an instant in each step, and one look alone
 * could land there.
 */
export const burst = (frame: number) => Array.from({ length: BURST }, (_, later) => frame + later);
const BURST = 8;

/** The looks a list of bursts took, as one look for each: the fullest screen of the eight. */
export function settled(machine: StageMachine): Look[] {
  const looks = machine.looks();
  const drawn = (look: Look) => look.screenText().join('').replaceAll(' ', '').length;
  return Array.from({ length: looks.length / BURST }, (_, at) => looks
    .slice(at * BURST, (at + 1) * BURST)
    .reduce((fullest, look) => (drawn(look) > drawn(fullest) ? look : fullest)));
}

/** The part of the screen a program prints on; the two rows below it belong to INPUT and reports. */
const PRINTED = 22;

export interface Move {
  /** The columns the walker left and reached, counting the side of it that went first. */
  from: number;
  to: number;
  rows: number[];
  /** Copies left behind along the way. */
  copies: number;
}

/** What moved between two looks, from the characters that came and went; undefined if nothing did. */
export function moved(before: Look, after: Look): Move | undefined {
  const [then, now] = [before, after].map((look) => look.screenText().slice(0, PRINTED));
  const came: number[][] = [];
  const went: number[][] = [];
  then.forEach((row, at) => {
    for (let column = 0; column < 32; column++) {
      const [was, is] = [row[column] ?? ' ', now[at]?.[column] ?? ' '];
      if (was === is) continue;
      if (is !== ' ') came.push([at, column]);
      if (was !== ' ') went.push([at, column]);
    }
  });
  if (!came.length) return undefined;
  const columns = (cells: number[][]) => cells.map(([, column]) => column);
  // With nothing rubbed out, the walker set off from beside the trail it left.
  const right = went.length ? Math.max(...columns(came)) > Math.max(...columns(went)) : leads(then, came);
  const side = right ? Math.max : Math.min;
  const to = side(...columns(came));
  return {
    from: went.length ? side(...columns(went)) : right ? Math.min(...columns(came)) - 1 : Math.max(...columns(came)) + 1,
    to,
    rows: [...new Set(came.map(([row]) => row))],
    copies: Math.max(0, came.length - went.length),
  };
}

/** Whether a trail runs right from where the walker stood. */
const leads = (then: string[], came: number[][]) => came.some(([row, column]) => (then[row][column - 1] ?? ' ') !== ' ');

const FLAGX = 23665;
/** What to say if the program has stopped, or is waiting at INPUT; undefined if it is still going. */
export function stopped(machine: StageMachine, waiting: string): Result | undefined {
  const report = machine.report();
  if (report?.code === '0') return fail('Your program came to an end. It needs to go back and look at the keys again.');
  if (report) return fail(`Your program stopped with ${report.code} ${report.message}, at line ${report.line}.`);
  if (machine.byte(FLAGX) & 0x20) return fail(`INPUT is waiting for someone to type and press ENTER, so ${waiting}. INKEY$ doesn't wait.`);
  return undefined;
}

/**
 * Whether a look shows a program that has stopped. A key still held is then
 * taken as typing, which wipes the report away, but either one is below the
 * rows a program prints on.
 */
export const hasStopped = (look: Look) => look.screenText().slice(PRINTED).some((row) => row.trim() !== '');
