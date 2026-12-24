/**
 * What a course stage's check is made of.
 *
 * A check reads what the learner's program did, never its source, so any
 * correct program passes. An art stage's check reads the learner's art
 * instead, with the lint's findings beside it. Each check is a small module under src/courses/,
 * built from these helpers, with every message written for a learner. The
 * same check runs in the page and in CI (src/lib/course-checks.test.ts),
 * against the same emulator. See docs/plans/2026-12-02-course-challenges.md.
 */

import type { BbcCell, BbcReport, BbcTone } from './bbc-memory';
import type { BasicValue } from './spectrum-basic-variables';
import type { Finding, SpriteFrame } from './sprite-tools';

export type { BasicArray, BasicValue } from './spectrum-basic-variables';
export { asPrinted } from './spectrum-basic-variables';
export { BBC_COLOURS } from './bbc-memory';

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

/** The report a BASIC program stopped with, such as `0 OK, 30:1`. */
export interface Report {
  /** The report's code: `0` for OK, `2` for Variable not found, `9` for STOP. */
  code: string;
  message: string;
  line: number;
  statement: number;
}

/** One note the beeper played while a check listened. */
export interface Note {
  /** The frame it started in, counted from the start of the check's run. */
  start: number;
  /** How many frames it sounded for: 50 to a second. */
  frames: number;
  /** Its pitch in hertz, from the beeper's waveform. Middle C, `BEEP l,0`, is about 262. */
  hz: number;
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
  /**
   * A BASIC variable's value: `n`, `score`, `n$`, `a()` or `a$()`. Undefined
   * if the program has no such variable. Compare numbers with `asPrinted`.
   */
  variable(name: string): BasicValue | undefined;
  /** The report a BASIC program stopped with; undefined while it is still running, or waiting at INPUT. */
  report(): Report | undefined;
  /**
   * The notes the beeper played during the run, in order. Only a check whose
   * `run` has `listen: true` can ask; any other fails with a CheckProblem.
   */
  sound(): Note[];
  /** Each question the program asked, in order, in a check whose `run` has `reply`. */
  asked(): Asked[];
  /** The screen on each of the frames the check's `run` gives in `looks`, in that order. */
  looks(): Look[];
  /** In a prompt stage, each line typed, up to one the Spectrum never finished. */
  typed(): Typed[];
  /** In a prompt stage, whether the program in memory is the one the stage started with. */
  holdsProgram(): boolean;
}

/** A line typed at a Spectrum's prompt, and what came of it. */
export interface Typed {
  line: string;
  /** The report it ended with, `0 OK` or an error; undefined if it never got that far. */
  report?: Report;
  /** The Spectrum put its flashing `?` in the line instead of doing it. No line was typed after it. */
  refused?: boolean;
  /** The Spectrum was still busy with it when the check stopped waiting. No line was typed after it. */
  busy?: boolean;
  /** It saved a program, so the machine was then switched off and on with that tape in the recorder. */
  saved?: boolean;
}

/** The screen as it stood at one moment of a check's run. */
export interface Look {
  screenText(): string[];
  /** A byte of the screen: the picture from 16384, the attributes from 22528. */
  byte(address: number): number;
}

/** The machine as it stood when a program asked a question with INPUT. */
export interface Asked extends Look {
  /** What the check typed, without its ENTER; undefined if it left the question. */
  answer?: string;
  /** The notes played since the question before, in a check that listens, counted from when its answer was typed. */
  sound(): Note[];
}

/** A key held down during a check's run, as a player would hold it. */
export interface HeldKey {
  /** The key: a letter, digit or space as `answers` types it, or `enter`. */
  key: string;
  /** The frame to press it, counted from the start of the run (after any answers). */
  at: number;
  /** How many frames to hold it before letting go. */
  frames: number;
}

export interface Check {
  /** The language the learner writes; assembly unless it says otherwise. */
  language?: 'assembly' | 'basic';
  run: {
    /**
     * How long the learner's program runs before the check reads the machine.
     * With answers, it is also the longest the check waits for each INPUT.
     */
    frames: number;
    /**
     * BASIC only: answers typed, in order, each time the program stops at an
     * INPUT, each followed by ENTER. Letters, digits, spaces and the
     * punctuation on the Spectrum's keys can be typed.
     */
    answers?: string[];
    /**
     * BASIC only, in place of `answers`: gives the answer to each INPUT for as
     * long as the program asks, for a game whose length the dice decide. It
     * sees the question and those before it. Undefined leaves the program
     * waiting there. The check reads the questions back with `machine.asked()`.
     */
    reply?: (question: Asked, before: Asked[]) => string | undefined;
    /**
     * Keys held during the run, so a program that polls with INKEY$ or reads
     * the keyboard port can be driven. They act after any answers are typed.
     */
    keys?: HeldKey[];
    /**
     * Frames to look at the screen on, earliest first, counted as `keys`
     * counts them, for a program that never ends. The check reads them back
     * with `machine.looks()`.
     */
    looks?: number[];
    /**
     * BASIC only: makes this a prompt stage. The editor holds lines for the
     * prompt, not a listing. `program` is run first, then each line is typed
     * in turn. When a line saves the program, a key is pressed as the ROM
     * asks, then the machine is switched off and on with the tape in the
     * recorder. Only `frames` goes with it: the longest wait for a line.
     */
    prompt?: { program: string };
    /** Listen to the beeper during the run, so `machine.sound()` can say what it played. */
    listen?: boolean;
  };
  /**
   * Assembly only: companion files the learner's program may `include`, by
   * name. They hold finished routines and data, so the editor shows only the
   * part the stage is about. The stage's page shows them beside the editor,
   * read-only, and the check assembles the learner's program with them.
   */
  files?: Record<string, string>;
  test(machine: StageMachine): Result;
}

/** One note a BBC Micro's sound channel played during a check's run. */
export interface BbcNote extends BbcTone {
  /** The frame it started in, counted from the start of the run (after any answers). */
  start: number;
  /** How many frames it sounded for: 50 to a second. */
  frames: number;
}

/** A line typed at a BBC Micro's prompt, and what came of it. */
export interface BbcTyped {
  line: string;
  /** The error it gave, such as `Mistake`; undefined if it gave none. */
  error?: string;
  /** It saved a program, and the recorder was recording. */
  saved?: boolean;
  /** It sent a program to the recorder, which wasn't recording. */
  missed?: boolean;
  /** The machine was still busy with it at the check. */
  busy?: boolean;
  /** The machine was switched off after it, before anything else was typed. */
  off?: boolean;
}

/** A BBC Micro after the learner's program has run, as a check sees it. */
export interface BbcStageMachine {
  /** How many frames the program ran for. */
  readonly frames: number;
  byte(address: number): number;
  bytes(address: number, length: number): number[];
  /** The screen mode, 0 to 7. */
  mode(): number;
  /** Text on the screen, one string per character row. */
  screenText(): string[];
  /** One character cell, with its colours by number (`BBC_COLOURS`). In MODE 7, only the character is read. */
  cell(row: number, column: number): BbcCell;
  /** A BASIC variable's value: `n%`, `score`, `n$` or `A%`. Undefined if the program has no such variable. */
  variable(name: string): number | string | undefined;
  /** Whether the program is still going, or waiting at INPUT. */
  running(): boolean;
  /** The error the program stopped with; undefined if it is still running, or ended without one. */
  report(): BbcReport | undefined;
  /**
   * The notes each sound channel played during the run, in the order they
   * started. Two the same, one straight after the other, read as one long note.
   */
  sound(): BbcNote[];
  /**
   * The machine as each run left it, then as each command did, the first run
   * first. Fewer than the check asked for if a run didn't end cleanly.
   */
  moments(): BbcStageMachine[];
  /** The machine as it was during the last run, a moment every `run.film` frames. */
  film(): BbcStageMachine[];
  /** In a prompt stage, each line typed, up to one the machine never finished. */
  typed(): BbcTyped[];
  /** In a prompt stage, whether the program in memory is the one the stage started with. */
  holdsProgram(): boolean;
}

/** A check on a BBC BASIC program, run on a Model B with the learner's own ROMs. */
export interface BbcCheck {
  kind: 'bbc-basic';
  run: {
    /** How long the program runs before the check reads the machine. Also the longest wait for each INPUT or command. */
    frames: number;
    /** Answers typed, in order, each time the program asks with INPUT. */
    answers?: string[];
    /**
     * More runs after the first, each with its own answers: RUN is typed again
     * on the same machine, unless the program is still going or stopped with an error.
     */
    again?: string[][];
    /** Keys held during the run, for a program that uses INKEY or GET. They act after any answers. */
    keys?: HeldKey[];
    /**
     * Lines put in front of the learner's program, numbered from 0, to deal it
     * known events: BASIC uses the first DEF of a name it finds, and steps over
     * a one-line DEF when it runs into it. The visible machine doesn't have them.
     */
    before?: string;
    /** Keeps the machine every so many frames of the run, for `machine.film()`. */
    film?: number;
    /** Commands typed at the prompt, in order, once the program has finished. */
    commands?: string[];
    /** What to say if the program is still going when it is time for a command, in place of the usual words. */
    unfinished?: string;
    /**
     * Makes this a prompt stage: there is no listing. The learner types into
     * the BBC Micro itself, and the check judges that machine as it stands.
     * `program`, if given, is in memory first. The fixtures are scripts: lines
     * to type, and buttons such as `[Record]` (bbc-run.ts). `frames` is the
     * longest wait after each.
     */
    prompt?: {
      program?: string;
      /** The stage is about the tape, so the page shows the recorder beside the screen. */
      tape?: true;
    };
    /** The listing on the page is the program in the visible BBC's memory: a change to either shows in the other. The check still runs it on a machine of its own. */
    share?: true;
  };
  test(machine: BbcStageMachine): Result;
}

/** Sprite art, as an art stage's check sees it. */
export interface StageArt {
  readonly width: number;
  readonly height: number;
  /** A pixel's colour number, 0–15, with black as 0; undefined if see-through or not a Spectrum colour. */
  colour(x: number, y: number): number | undefined;
  /** Whether the mask covers the background at a pixel; undefined without a mask or where it is neither black nor white. */
  covers(x: number, y: number): boolean | undefined;
  /** What the lint found wrong, as `build198x image lint` reports it; empty when the Spectrum can show the art. */
  readonly findings: readonly Finding[];
  /** The bytes `build198x image sprite` writes for the art; undefined while there are findings. */
  readonly bytes: SpriteFrame | undefined;
}

export interface ArtCheck {
  kind: 'art';
  /** The art the stage's editor holds. */
  art: {
    width: number;
    height: number;
    /** Whether the stage has a mask layer. */
    mask?: boolean;
    /** The sprite's paper colour; black unless given. */
    paper?: number;
  };
  /**
   * A program that shows the art on the Spectrum. The art's bytes are added
   * after its source, labelled `bitmap`, `mask` and `attributes`, then END
   * `start`; the check then gets the machine after `frames` frames.
   */
  display?: { source: string; frames: number };
  /** `machine` is there when the stage has a display program and the art encoded. */
  test(art: StageArt, machine?: StageMachine): Result;
}

export const check = (definition: Check): Check => definition;
export const artCheck = (definition: Omit<ArtCheck, 'kind'>): ArtCheck => ({ kind: 'art', ...definition });
export const bbcCheck = (definition: Omit<BbcCheck, 'kind'>): BbcCheck => ({ kind: 'bbc-basic', ...definition });
/** In a prompt stage: the error the BBC Micro answered the latest line with, as a failed result. Earlier mistakes have been put right, or show in the outcome. `hint` says more about it. */
export function bbcAnswered(machine: BbcStageMachine, hint: (typed: BbcTyped) => string = () => ''): Result | undefined {
  const typed = machine.typed().at(-1);
  return typed?.error ? fail(`The BBC Micro answered ${typed.error} to this line: ${typed.line}. ${hint(typed)}`.trim()) : undefined;
}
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

/** A Spectrum colour number, 0–15, by name: `red`, or `bright red` from 8 up. */
export function colourName(index: number): string {
  return index >= 8 ? `bright ${COLOURS[index - 8]}` : COLOURS[index];
}

const counted = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const listed = (words: string[]) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

/**
 * A lint finding in a learner's words: where the problem is, and what the
 * Spectrum needs instead. Cells are named column first, as the editor's
 * status line names them.
 */
export function explain(finding: Finding): string {
  switch (finding.rule) {
    case 'size':
      return finding.expected
        ? `The sprite is ${finding.width} × ${finding.height} pixels; this one needs to be ${finding.expected[0]} × ${finding.expected[1]}.`
        : `The sprite is ${finding.width} × ${finding.height} pixels. Make both sides whole cells: multiples of ${finding.cell_width} across and ${finding.cell_height} down.`;
    case 'mask-size':
      return `The mask is ${finding.mask_width} × ${finding.mask_height} pixels but the sprite is ${finding.width} × ${finding.height}. Make them the same size.`;
    case 'see-through':
      return `Cell ${finding.cell.column},${finding.cell.row} has ${counted(finding.pixels, 'see-through pixel')}. The Spectrum can't show see-through pixels: give each one a colour, or make it paper.`;
    case 'off-palette':
      return `Cell ${finding.cell.column},${finding.cell.row} has ${counted(finding.pixels, 'pixel')} in ${finding.colour}, which isn't a Spectrum colour. The nearest is ${finding.nearest}, ${colourName(finding.nearest)}.`;
    case 'cell-colours': {
      const where = `Cell ${finding.cell.column},${finding.cell.row}`;
      const names = finding.colours.map(colourName);
      // Black is the same at both levels, so it never makes a cell mixed.
      const base = new Set(finding.colours.map((c) => c & 7));
      return base.size > 2
        ? `${where} uses ${counted(base.size, 'colour')}: ${listed(names)}. Each 8×8 cell can show only two.`
        : `${where} mixes bright and normal colours: ${listed(names)}. A cell's two colours are both bright or both not.`;
    }
    case 'mask-colours':
      return `Cell ${finding.cell.column},${finding.cell.row} of the mask has ${counted(finding.pixels, 'pixel')} that ${finding.pixels === 1 ? "isn't" : "aren't"} black or white. A mask pixel is black to cover the background, or white to let it show.`;
    case 'mask-gap':
      return `In cell ${finding.cell.column},${finding.cell.row}, ${counted(finding.pixels, 'sprite pixel')} ${finding.pixels === 1 ? 'has' : 'have'} white in the mask, so the background would show through the sprite. Make the mask black under ${finding.pixels === 1 ? 'it' : 'them'}.`;
  }
}

/**
 * The block graphic in a cell, as its character code 128–143, or undefined if
 * the cell's pixels aren't one of the sixteen quarter-block shapes. Screen
 * text can't tell block graphics apart (they read as `?`), so this reads the
 * cell's eight pixel rows: each quarter is 4 × 4 pixels, all ink or all
 * paper. An empty cell reads as 128, like a space. The code adds 1 for the
 * top right quarter, 2 top left, 4 bottom right and 8 bottom left.
 */
export function blockAt(machine: Pick<StageMachine, 'byte'>, row: number, column: number): number | undefined {
  const pixels = Array.from({ length: 8 }, (_, line) =>
    machine.byte(0x4000 + ((row & 0x18) << 8) + (line << 8) + ((row & 7) << 5) + column));
  const quarter = (lines: number[], mask: number) => {
    const values = lines.map((line) => pixels[line] & mask);
    if (values.every((value) => value === mask)) return 1;
    if (values.every((value) => value === 0)) return 0;
    return undefined;
  };
  const top = [0, 1, 2, 3];
  const bottom = [4, 5, 6, 7];
  const parts = [quarter(top, 0x0f), quarter(top, 0xf0), quarter(bottom, 0x0f), quarter(bottom, 0xf0)];
  if (parts.some((part) => part === undefined)) return undefined;
  return 128 + parts[0]! + 2 * parts[1]! + 4 * parts[2]! + 8 * parts[3]!;
}
