/**
 * Runs a learner's assembly program for a course check.
 *
 * The check gets a machine of its own: a headless 48K, fresh for every
 * attempt, run for the check's frames. The visible machine on the page is
 * left alone. The page and CI call this same function with the same emulator
 * and assembler, so a check that passes in CI behaves the same for a learner.
 */
import { CheckProblem, colourOf, decodeAttribute, fail, type Check, type Result, type StageMachine } from './course-check';
import { formatAssemblyDiagnostics } from './assembly-diagnostics';

export interface Assembler {
  assemble(dialect: string, source: string): string | undefined;
}

/** The parts of @emu198x/zx-spectrum's headless machine a check uses. */
export interface HeadlessSpectrum {
  runCode(bytes: Uint8Array, origin: number, entry: number): void;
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
    for (let frame = 0; frame < stage.run.frames; frame++) machine.step();
    // A frame can end partway through an instruction, when the program counter
    // has already moved past the operands it fetched: a correct `jr hold` reads
    // as one byte beyond the program (emu198x#2441). Finish that instruction so
    // the check reads the machine between instructions.
    machine.debugStep();
    return stage.test(view(machine, assembled.symbols, stage.run.frames));
  } catch (error) {
    if (error instanceof CheckProblem) return fail(error.message);
    throw error;
  } finally {
    machine.free();
  }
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
  };
}
