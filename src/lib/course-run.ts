/**
 * Runs a learner's assembly or BASIC program for a course check.
 *
 * The check gets a machine of its own: a headless 48K, fresh for every
 * attempt, run for the check's frames. The visible machine on the page is
 * left alone. The page and CI call this same function with the same emulator
 * and assembler, so a check that passes in CI behaves the same for a learner.
 */
import { CheckProblem, colourOf, decodeAttribute, fail, type Check, type Report, type Result, type StageMachine } from './course-check';
import { formatAssemblyDiagnostics } from './assembly-diagnostics';
import { readBasicVariable } from './spectrum-basic-variables';

export interface Assembler {
  assemble(dialect: string, source: string): string | undefined;
}

/** The parts of @emu198x/zx-spectrum's headless machine a check uses. */
export interface HeadlessSpectrum {
  runCode(bytes: Uint8Array, origin: number, entry: number): void;
  runBasic(source: string): void;
  keyDown(code: string): boolean;
  keyUp(code: string): boolean;
  /** Runs exactly one frame. (`tick` is for a page's clock: it runs at most a few frames a call.) */
  step(): void;
  readMemory(address: number, length: number): Uint8Array;
  query(path: string): string;
  debugState(): string;
  frameRgba(): Uint8Array;
  frameSize(): Uint32Array;
  debugStep(): bigint;
  free(): void;
}

export interface StageTools {
  assembler: Assembler;
  createSpectrum(): HeadlessSpectrum;
}

interface Assembled {
  bytes: number[];
  origin: number | null;
  start: number | null;
  symbols: Record<string, number>;
}

export function runAssemblyStage(tools: StageTools, source: string, stage: Check, dialect = 'pasmo'): Result {
  const output = tools.assembler.assemble(dialect, source);
  const assembled = output ? (JSON.parse(output) as Assembled | unknown[]) : null;
  if (!assembled || Array.isArray(assembled)) {
    const first = formatAssemblyDiagnostics(assembled ?? 'The source did not assemble.')[0]?.text;
    return fail(`Your program didn't assemble, so there was nothing to check.${first ? ` The assembler said: ${first}` : ''}`);
  }
  if (assembled.origin == null || assembled.start == null) {
    return fail('Your program needs an ORG line for where it goes in memory and an END line naming where it starts.');
  }

  const machine = tools.createSpectrum();
  try {
    try {
      machine.runCode(new Uint8Array(assembled.bytes), assembled.origin, assembled.start);
    } catch (error) {
      return fail(`The Spectrum couldn't start your program: ${String(error).replace(/^Error:\s*/, '')}`);
    }
    return finish(machine, stage, assembled.symbols);
  } catch (error) {
    if (error instanceof CheckProblem) return fail(error.message);
    throw error;
  } finally {
    machine.free();
  }
}

/**
 * Runs a BASIC listing as the ROM would after RUN, typing the check's answers
 * at each INPUT. The listing is entered whole, so a line the ROM would refuse
 * fails the check before anything runs.
 */
export function runBasicStage(tools: Pick<StageTools, 'createSpectrum'>, source: string, stage: Check): Result {
  const machine = tools.createSpectrum();
  try {
    try {
      machine.runBasic(source);
    } catch (error) {
      return fail(`The Spectrum wouldn't take your listing: ${String(error).replace(/^Error:\s*/, '')}`);
    }
    const answers = stage.run.answers ?? [];
    answers.forEach((answer, asked) => {
      let waited = 0;
      while (!atInput(machine)) {
        if (waited++ >= stage.run.frames) throw new CheckProblem(neverAsked(machine, asked, answers.length));
        machine.step();
      }
      for (const character of answer) type(machine, keysFor(character));
      type(machine, ['Enter']);
    });
    return finish(machine, stage, {});
  } catch (error) {
    if (error instanceof CheckProblem) return fail(error.message);
    throw error;
  } finally {
    machine.free();
  }
}

function finish(machine: HeadlessSpectrum, stage: Check, symbols: Record<string, number>): Result {
  runFrames(machine, stage.run.frames);
  // A frame can end partway through an instruction, when the program counter
  // has already moved past the operands it fetched: a correct `jr hold` reads
  // as one byte beyond the program (emu198x#2441). Finish that instruction so
  // the check reads the machine between instructions.
  machine.debugStep();
  return stage.test(view(machine, symbols, stage.run.frames));
}

const FLAGX = 23665;
const ERR_NR = 23610;
/** FLAGX bit 5 is set while the ROM is taking a line for INPUT, clear while editing a command. */
const atInput = (machine: HeadlessSpectrum) => (machine.readMemory(FLAGX, 1)[0] & 0x20) !== 0;

function neverAsked(machine: HeadlessSpectrum, asked: number, wanted: number): string {
  const stopped = readReport(machine);
  const ending = stopped ? ` It stopped with ${stopped.code} ${stopped.message}, ${stopped.line}:${stopped.statement}.` : '';
  if (asked === 0) return `This stage types an answer when your program asks with INPUT, but your program didn't ask.${ending}`;
  return `This stage has ${wanted} answers to type, but your program asked with INPUT only ${asked === 1 ? 'once' : `${asked} times`}.${ending}`;
}

const runFrames = (machine: HeadlessSpectrum, frames: number) => {
  for (let frame = 0; frame < frames; frame++) machine.step();
};

/** Presses the keys together, as a typist would hold shift, then lets go. */
function type(machine: HeadlessSpectrum, keys: string[]) {
  // The ROM reads the keyboard once a frame. A few frames down and a few up
  // types each key once, at about a typist's speed, well short of auto-repeat.
  for (const key of keys) machine.keyDown(key);
  runFrames(machine, 4);
  for (const key of [...keys].reverse()) machine.keyUp(key);
  runFrames(machine, 4);
}

/** Symbol shift with a key, from the legends on a 48K's keys. */
const SYMBOLS: Record<string, string> = {
  '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', $: 'Digit4', '%': 'Digit5', '&': 'Digit6', "'": 'Digit7',
  '(': 'Digit8', ')': 'Digit9', _: 'Digit0', '<': 'KeyR', '>': 'KeyT', ';': 'KeyO', '"': 'KeyP',
  '^': 'KeyH', '-': 'KeyJ', '+': 'KeyK', '=': 'KeyL', ':': 'KeyZ', '£': 'KeyX', '?': 'KeyC',
  '/': 'KeyV', '*': 'KeyB', ',': 'KeyN', '.': 'KeyM',
};

function keysFor(character: string): string[] {
  if (/^[a-z]$/.test(character)) return [`Key${character.toUpperCase()}`];
  if (/^[A-Z]$/.test(character)) return ['ShiftLeft', `Key${character}`];
  if (/^[0-9]$/.test(character)) return [`Digit${character}`];
  if (character === ' ') return ['Space'];
  if (SYMBOLS[character]) return ['AltLeft', SYMBOLS[character]];
  throw new Error(`a check's answer can't type "${character}" on a Spectrum`);
}

const REPORT_CODES = '0123456789ABCDEFGHIJKLMNOPQR';

/**
 * The report on the screen's bottom lines, if ERR_NR agrees with it. A
 * running program has ERR_NR at 255, the same as `0 OK`, so the screen is
 * what tells a finished program from a running one.
 */
function readReport(machine: HeadlessSpectrum): Report | undefined {
  const code = REPORT_CODES[(machine.readMemory(ERR_NR, 1)[0] + 1) & 0xff];
  const lines = (JSON.parse(machine.query('screen.text.lines')) as string[]).slice(-2);
  for (const line of lines.reverse()) {
    const found = /^([0-9A-R]) (.+), (\d+):(\d+)\s*$/.exec(line);
    if (found && found[1] === code) return { code, message: found[2], line: Number(found[3]), statement: Number(found[4]) };
  }
  return undefined;
}

function view(machine: HeadlessSpectrum, symbols: Record<string, number>, frames: number): StageMachine {
  const bytes = (address: number, length: number) => Array.from(machine.readMemory(address, length));
  const byte = (address: number) => bytes(address, 1)[0];
  let registers: Record<string, string> | null = null;
  return {
    frames,
    byte,
    bytes,
    symbol(name) {
      const address = symbols[name] ?? symbols[name.toLowerCase()];
      if (!Number.isInteger(address)) throw new CheckProblem(`This stage needs a label called ${name} in your program.`);
      return address;
    },
    screenText: () => JSON.parse(machine.query('screen.text.lines')) as string[],
    attribute: (row, column) => decodeAttribute(byte(0x5800 + row * 32 + column)),
    border() {
      const [width] = machine.frameSize();
      const pixels = machine.frameRgba();
      // A pixel inside the top border, clear of the picture area.
      const at = (4 * width + 4) * 4;
      return colourOf(pixels[at], pixels[at + 1], pixels[at + 2]);
    },
    register(name) {
      registers ??= (JSON.parse(machine.debugState()) as { cpu: Record<string, string> }).cpu;
      const value = registers[name.toLowerCase()];
      if (typeof value !== 'string') throw new CheckProblem(`There is no register called ${name}.`);
      return parseInt(value.replace('$', ''), 16);
    },
    variable: (name) => readBasicVariable(bytes, name),
    report: () => readReport(machine),
  };
}
