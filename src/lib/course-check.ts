/**
 * What a course stage's check is made of.
 *
 * A check reads what the learner's program did, never its source, so any
 * correct program passes. Each check is a small module under src/courses/,
 * built from these helpers, with every message written for a learner. The
 * same check runs in the page and in CI (src/lib/course-checks.test.ts),
 * against the same emulator. See docs/plans/2026-12-02-course-challenges.md.
 */

export interface Result {
  passed: boolean;
  message: string;
}

/** The Spectrum's eight colours, by the number BORDER, INK and PAPER take. */
export const COLOURS = ['black', 'blue', 'red', 'magenta', 'green', 'cyan', 'yellow', 'white'] as const;

export interface Attribute {
  ink: number;
  paper: number;
  bright: boolean;
  flash: boolean;
  value: number;
}

/** The machine after the learner's program has run, as a check sees it. */
export interface StageMachine {
  /** How many frames the program ran for. */
  readonly frames: number;
  byte(address: number): number;
  bytes(address: number, length: number): number[];
  /** A label's address in the learner's program; fails the check if the label is missing. */
  symbol(name: string): number;
  /** Text on the screen, one string per character row. */
  screenText(): string[];
  /** The attribute of one 8×8 cell, row 0–23 and column 0–31. */
  attribute(row: number, column: number): Attribute;
  /** The border colour, 0–7, read from the picture. */
  border(): number;
  /** A CPU register by name, such as `a`, `hl` or `pc`, read between instructions. */
  register(name: string): number;
}

export interface Check {
  /** How long the learner's program runs before the check reads the machine. */
  run: { frames: number };
  test(machine: StageMachine): Result;
}

export const check = (definition: Check): Check => definition;
export const pass = (message: string): Result => ({ passed: true, message });
export const fail = (message: string): Result => ({ passed: false, message });

/** `$2A`, or `$5800` with width 4: the notation the lessons use. */
export const hex = (value: number, width = 2) => '$' + value.toString(16).toUpperCase().padStart(width, '0');

/**
 * Thrown by a machine view when the program lacks something the check needs,
 * such as a label. The runner turns it into a failed result with this message.
 */
export class CheckProblem extends Error {}

export function decodeAttribute(value: number): Attribute {
  return { ink: value & 7, paper: (value >> 3) & 7, bright: (value & 0x40) !== 0, flash: (value & 0x80) !== 0, value };
}

/**
 * The Spectrum colour number nearest an RGB pixel. Each colour is some
 * mix of full blue (bit 0), red (bit 1) and green (bit 2), at normal or
 * bright level, so each channel is either clearly on or clearly off.
 */
export function colourOf(red: number, green: number, blue: number): number {
  return (blue > 96 ? 1 : 0) | (red > 96 ? 2 : 0) | (green > 96 ? 4 : 0);
}
