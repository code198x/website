/**
 * Types lines at a 48K's prompt, for a prompt stage's check and for the
 * Spectrum on its page.
 *
 * A 48K takes a command's first word from one key: at the K cursor, S is
 * SAVE. So SAVE is typed as S, and what follows it a character at a time.
 */
import type { Typed } from './course-check';
import { readReport, screenText, type ReportSource } from './spectrum-report';
import { keysFor } from './spectrum-typing';

/** The parts of a Spectrum needed to type at it. */
export interface PromptMachine extends ReportSource {
  keyDown(code: string): boolean;
  keyUp(code: string): boolean;
  /** What SAVE has written, as a .tap. Empty if nothing. */
  savedTape(): Uint8Array;
  /** Presses the tape deck's PLAY or STOP. */
  transport(slot: string, playing: boolean): void;
}

/** What the machine is doing, for a page to say. `switching` hands over the tape to put in a machine that has just been switched on. */
export type PromptState = { doing: 'typing' | 'working' | 'saving' | 'loading' } | { doing: 'switching'; tape: Uint8Array };

/** The word on each letter key at the K cursor, from the Spectrum's own keyboard. */
const KEYWORDS: Record<string, string> = {
  NEW: 'A', BORDER: 'B', CONTINUE: 'C', DIM: 'D', REM: 'E', FOR: 'F', 'GO TO': 'G', 'GO SUB': 'H', INPUT: 'I',
  LOAD: 'J', LIST: 'K', LET: 'L', PAUSE: 'M', NEXT: 'N', POKE: 'O', PRINT: 'P', PLOT: 'Q', RUN: 'R', SAVE: 'S',
  RANDOMIZE: 'T', IF: 'U', CLS: 'V', DRAW: 'W', CLEAR: 'X', RETURN: 'Y', COPY: 'Z',
};
const COMMAND = new RegExp(`^(${Object.keys(KEYWORDS).join('|')})(?![a-z]) ?`, 'i');

/** The keys that type one command, or why it can't be typed. */
function strokesFor(line: string): string[][] | { problem: string } {
  const command = COMMAND.exec(line);
  if (!command) return { problem: `This stage types commands, and this line doesn't start with one it knows: ${line}` };
  const strokes = [[`Key${KEYWORDS[command[1].toUpperCase()]}`]];
  for (const character of line.slice(command[0].length)) {
    const keys = keysFor(character);
    if (!keys) return { problem: `"${character}" isn't on a Spectrum's keys: ${line}` };
    strokes.push(keys);
  }
  return strokes;
}

/** The lines a prompt stage's editor holds, or why they can't be typed. */
export function promptLines(text: string): string[] | { problem: string } {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return { problem: 'There is nothing to type yet. Put each command on a line of its own.' };
  for (const line of lines) {
    const strokes = strokesFor(line);
    if ('problem' in strokes) return strokes;
  }
  return lines;
}

/** Frames a key is down, then up: a typist's speed, and long enough for the ROM to see. */
const KEY_FRAMES = 5;
/** Frames a page leaves something on the screen to be read: a second. */
export const READ_FRAMES = 50;
/** Frames between looks at the screen's text, which takes longer to read than a frame to run. */
const LOOK_EVERY = 5;
/** Rows at the foot of the screen a line at the prompt can take. */
const PROMPT_ROWS = 3;

/**
 * Types each line once the Spectrum has finished with the one before. The
 * caller runs the machine for a frame at each state this gives, except at
 * `switching`: there it replaces the machine `at` gives, with the tape in it.
 * `reading` is how many frames to leave each thing that a person would read.
 */
export function* typeAtPrompt(at: () => PromptMachine, lines: string[], patience: number, reading = 0): Generator<PromptState, Typed[]> {
  const typed: Typed[] = [];
  function* wait(frames: number, state: PromptState): Generator<PromptState> {
    for (let frame = 0; frame < frames; frame++) yield state;
  }
  function* press(keys: string[]): Generator<PromptState> {
    for (const key of keys) at().keyDown(key);
    yield* wait(KEY_FRAMES, { doing: 'typing' });
    for (const key of [...keys].reverse()) at().keyUp(key);
    yield* wait(KEY_FRAMES, { doing: 'typing' });
  }
  /** Runs on until the screen shows what is wanted. False if it never did. */
  function* until(shown: () => unknown, state: PromptState): Generator<PromptState, boolean> {
    for (let waited = 0; waited < patience; waited += LOOK_EVERY) {
      if (shown()) return true;
      yield* wait(LOOK_EVERY, state);
    }
    return false;
  }

  if (!(yield* until(() => readReport(at()), { doing: 'working' }))) throw new Error("the stage's own program didn't finish");
  yield* wait(reading, { doing: 'working' });
  for (const line of lines) {
    const entry: Typed = { line };
    typed.push(entry);
    const strokes = strokesFor(line);
    if ('problem' in strokes) throw new Error(strokes.problem);
    for (const keys of strokes) yield* press(keys);
    yield* press(['Enter']);
    const loading = /^LOAD/i.test(line);
    if (loading) at().transport('tape-1', true);
    let saving = false;
    const word = COMMAND.exec(line)![1].toUpperCase();
    const settled = () => {
      if (readReport(at())) return true;
      const foot = screenText(at()).slice(-PROMPT_ROWS);
      // A line the ROM carries out is cleared away. One it refuses stays, with a ? in it.
      const row = foot.findIndex((text) => text.trim().startsWith(word));
      if (row >= 0 && foot.slice(row).join('').includes('?')) return true;
      return !saving && (saving = foot.some((text) => text.startsWith('Start tape')));
    };
    let done = yield* until(settled, { doing: loading ? 'loading' : 'working' });
    if (saving && !readReport(at())) {
      yield* wait(reading, { doing: 'saving' });
      yield* press(['Enter']);
      done = yield* until(settled, { doing: 'saving' });
    }
    entry.report = readReport(at());
    if (!entry.report) {
      entry[done ? 'refused' : 'busy'] = true;
      return typed;
    }
    if (saving && entry.report.code === '0') {
      entry.saved = true;
      yield* wait(reading, { doing: 'saving' });
      yield { doing: 'switching', tape: at().savedTape() };
      if (!(yield* until(() => screenText(at()).some((row) => row.includes('1982')), { doing: 'working' }))) throw new Error("the Spectrum didn't start again");
    }
    yield* wait(reading / 2, { doing: 'working' });
  }
  return typed;
}
