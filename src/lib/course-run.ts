/**
 * Runs a learner's assembly or BASIC program for a course check.
 *
 * The check gets a machine of its own: a headless 48K, fresh for every
 * attempt (the worker starts it from a boot snapshot, which gives the same
 * machine; see spectrum-boot-snapshot.ts), run for the check's frames. The visible machine on the page is
 * left alone. The page and CI call this same function with the same emulator
 * and assembler, so a check that passes in CI behaves the same for a learner.
 */
import { expandAssemblyIncludes } from './assembly-includes';
import { CheckProblem, colourOf, decodeAttribute, fail, type Asked, type Check, type HeldKey, type Look, type Note, type Result, type StageMachine, type Typed } from './course-check';
import { formatAssemblyDiagnostics } from './assembly-diagnostics';
import { readBasicVariable } from './spectrum-basic-variables';
import { readReport, screenText } from './spectrum-report';
import { promptLines, typeAtPrompt, type PromptMachine } from './spectrum-prompt';
import { keysFor } from './spectrum-typing';

export interface Assembler {
  assemble(dialect: string, source: string): string | undefined;
}

/** The parts of @emu198x/zx-spectrum's headless machine a check uses. */
export interface HeadlessSpectrum extends PromptMachine {
  runCode(bytes: Uint8Array, origin: number, entry: number): void;
  runBasic(source: string): void;
  /** Runs exactly one frame. (`tick` is for a page's clock: it runs at most a few frames a call.) */
  step(): void;
  /** Puts a tape in the deck, stopped. */
  load(slot: string, kind: string, bytes: Uint8Array): void;
  debugState(): string;
  frameRgba(): Uint8Array;
  frameSize(): Uint32Array;
  debugStep(): bigint;
  /** Matches the audio buffer to a sample rate; a check listens at SAMPLE_RATE. */
  configureAudio(sampleRate: number, channels: number, capacity: number): void;
  setAudioEnabled(enabled: boolean): void;
  /** The audio buffered since the last drain. */
  audioDrain(): Float32Array;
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

/** `look`, if given, sees the machine after the check has read it, before it is freed. */
export function runAssemblyStage(
  tools: StageTools, source: string, stage: Check, dialect = 'pasmonext', look?: (machine: HeadlessSpectrum) => void,
): Result {
  // A stage's companion files stand in for the learner's `include` lines.
  const output = tools.assembler.assemble(dialect, stage.files ? expandAssemblyIncludes(source, stage.files) : source);
  const assembled = output ? (JSON.parse(output) as Assembled | unknown[]) : null;
  if (!assembled || Array.isArray(assembled)) {
    const first = formatAssemblyDiagnostics(assembled ?? 'The source did not assemble.')[0]?.text;
    return fail(`Your program didn't assemble, so there was nothing to check.${first ? ` The assembler said: ${first}` : ''}`);
  }
  if (assembled.origin == null || assembled.start == null) {
    return fail('Your program needs an ORG line for where it goes in memory and an END line naming where it starts.');
  }

  const machine = tools.createSpectrum();
  const ear = stage.run.listen ? listen(machine) : undefined;
  try {
    try {
      machine.runCode(new Uint8Array(assembled.bytes), assembled.origin, assembled.start);
    } catch (error) {
      return fail(`The Spectrum couldn't start your program: ${String(error).replace(/^Error:\s*/, '')}`);
    }
    const result = finish(machine, stage, assembled.symbols, ear);
    look?.(machine);
    return result;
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
  if (stage.run.prompt) return runPrompt(tools, source, stage, stage.run.prompt.program);
  const machine = tools.createSpectrum();
  const ear = stage.run.listen ? listen(machine) : undefined;
  try {
    try {
      machine.runBasic(source);
    } catch (error) {
      return fail(`The Spectrum wouldn't take your listing: ${String(error).replace(/^Error:\s*/, '')}`);
    }
    const asked = stage.run.reply && converse(machine, stage.run.reply, stage.run.frames, ear);
    const answers = stage.run.answers ?? [];
    answers.forEach((answer, asked) => {
      let waited = 0;
      while (!atInput(machine)) {
        if (waited++ >= stage.run.frames) throw new CheckProblem(neverAsked(machine, asked, answers.length));
        machine.step();
      }
      typeLine(machine, answer);
    });
    return finish(machine, stage, {}, ear, asked);
  } catch (error) {
    if (error instanceof CheckProblem) return fail(error.message);
    throw error;
  } finally {
    machine.free();
  }
}

/** Where the program in memory starts, and where it ends and the variables begin. */
const PROG = 23635;
const VARS = 23627;
function programIn(machine: HeadlessSpectrum): string {
  const [start, end] = [PROG, VARS].map((address) => machine.readMemory(address, 2)).map(([low, high]) => low | (high << 8));
  return machine.readMemory(start, end - start).join();
}

/**
 * Runs the prompt stage's program, then types the learner's lines at the
 * Spectrum's prompt, and asks the check about what came of them.
 */
function runPrompt(tools: Pick<StageTools, 'createSpectrum'>, source: string, stage: Check, program: string): Result {
  const lines = promptLines(source);
  if ('problem' in lines) return fail(lines.problem);
  let machine = tools.createSpectrum();
  try {
    machine.runBasic(program);
    const held = programIn(machine);
    const typing = typeAtPrompt(() => machine, lines, stage.run.frames);
    let step = typing.next();
    for (; !step.done; step = typing.next()) {
      if (step.value.doing === 'switching') {
        machine.free();
        machine = tools.createSpectrum();
        machine.load('tape-1', 'tape', step.value.tape);
      } else machine.step();
    }
    return stage.test({ ...view(machine, {}, stage.run.frames), typed: () => step.value as Typed[], holdsProgram: () => programIn(machine) === held });
  } catch (error) {
    if (error instanceof CheckProblem) return fail(error.message);
    throw error;
  } finally {
    machine.free();
  }
}

function finish(machine: HeadlessSpectrum, stage: Check, symbols: Record<string, number>, ear?: Ear, asked?: Asked[]): Result {
  ear?.hear();
  ear?.startRun();
  const looks = play(machine, stage.run, ear);
  // A frame can end partway through an instruction, when the program counter
  // has already moved past the operands it fetched: a correct `jr hold` reads
  // as one byte beyond the program (emu198x#2441). Finish that instruction so
  // the check reads the machine between instructions.
  machine.debugStep();
  return stage.test(view(machine, symbols, stage.run.frames, ear?.notes(), asked, looks));
}

/** The screen's picture and attributes. */
const SCREEN = 0x4000;
const SCREEN_LENGTH = 0x1b00;
/** Frames between looks for a report: reading the screen's text takes longer than a frame. */
const REPORT_EVERY = 10;

/** Keeps the screen as it is now, to be read after the machine has moved on. */
function look(machine: HeadlessSpectrum): Look {
  const text = screenText(machine);
  const screen = machine.readMemory(SCREEN, SCREEN_LENGTH);
  return { screenText: () => text, byte: (address) => screen[address - SCREEN] };
}

/**
 * Answers each INPUT until `reply` leaves one, the program stops, or it runs
 * for `patience` frames without asking.
 */
function converse(machine: HeadlessSpectrum, reply: NonNullable<Check['run']['reply']>, patience: number, ear?: Ear): Asked[] {
  const asked: Asked[] = [];
  let since = ear?.now() ?? 0;
  for (;;) {
    for (let waited = 1; !atInput(machine); waited++) {
      if (waited > patience || (waited % REPORT_EVERY === 0 && readReport(machine))) return asked;
      machine.step();
    }
    const from = since;
    const to = ear?.now() ?? 0;
    const question: Asked = {
      ...look(machine),
      sound() {
        if (!ear) throw new CheckProblem(NOT_LISTENING);
        return ear.notes({ from, to });
      },
    };
    question.answer = reply(question, [...asked]);
    asked.push(question);
    if (question.answer === undefined) return asked;
    // The program carries on as ENTER goes down, before the typing is over.
    since = ear?.now() ?? 0;
    typeLine(machine, question.answer);
  }
}

/**
 * Runs the check's frames one at a time, pressing and letting go of its held
 * keys on their frames, and handing each frame's audio to the ear. Gives back
 * the looks it took.
 */
function play(machine: HeadlessSpectrum, { frames, keys: held = [], looks = [] }: Check['run'], ear?: Ear): Look[] {
  const taken: Look[] = [];
  const keys = held.map((hold) => ({ ...hold, codes: codesFor(hold.key) }));
  for (let frame = 0; frame < frames; frame++) {
    for (const hold of keys) {
      if (frame === hold.at) hold.codes.forEach((code) => machine.keyDown(code));
      if (frame === hold.at + hold.frames) [...hold.codes].reverse().forEach((code) => machine.keyUp(code));
    }
    if (looks.includes(frame)) taken.push(look(machine));
    machine.step();
    ear?.hear();
  }
  for (const hold of keys) {
    if (hold.at < frames && hold.at + hold.frames >= frames) [...hold.codes].reverse().forEach((code) => machine.keyUp(code));
  }
  return taken;
}

function codesFor(key: string): string[] {
  if (key.toLowerCase() === 'enter') return ['Enter'];
  const codes = key.length === 1 ? keysFor(key) : null;
  if (!codes) throw new Error(`a check can't hold "${key}": give one letter, digit or space, or enter`);
  return codes;
}

/** The rate a check listens at. The beeper's notes sit far below half of it. */
const SAMPLE_RATE = 44_100;
const NOT_LISTENING = 'This check asks what your program played, but it was written without listening. That is a fault in the check, not your program.';
/** A frame whose waveform swings less than this is silent; a sounding beeper swings by most of the range. */
const LOUD = 0.05;
/** A frame's pitch may drift this far (as a fraction) and still be the same note. */
const SAME_NOTE = 0.08;

/** Samples in one frame at SAMPLE_RATE: 50 frames a second. */
const FRAME_SAMPLES = SAMPLE_RATE / 50;

interface Ear {
  /** Takes the audio buffered since last time, a frame's worth at a time. */
  hear(): void;
  /** Marks where the check's run begins, so notes count their frames from there. */
  startRun(): void;
  /** Takes what has sounded so far and gives the frame it has reached. */
  now(): number;
  /** The notes so far, counted from the start of the run; or those between two frames `now` gave, counted from the first. */
  notes(between?: { from: number; to: number }): Note[];
}

/**
 * Turns on the machine's audio and listens a frame at a time, from as soon as
 * the machine exists, since a listing starts running before the check's own
 * frames do. Each frame's pitch comes from how often the waveform crosses its
 * middle: two crossings are one cycle. Consecutive sounding frames at about
 * the same pitch make a note, so `BEEP .2,0` is one note of about ten frames
 * at about 262 Hz. A note that began before the run has a negative start.
 */
function listen(machine: HeadlessSpectrum): Ear {
  machine.configureAudio(SAMPLE_RATE, 1, SAMPLE_RATE * 60);
  machine.setAudioEnabled(true);
  const pitches: (number | undefined)[] = [];
  let pending = new Float32Array(0);
  let runStart = 0;
  return {
    hear: take,
    startRun() {
      runStart = pitches.length;
    },
    now() {
      take();
      return pitches.length;
    },
    notes(between) {
      const base = between?.from ?? runStart;
      const notes: Note[] = [];
      let current: { start: number; frames: number; total: number } | undefined;
      const end = () => {
        if (current) notes.push({ start: current.start - base, frames: current.frames, hz: Math.round(current.total / current.frames) });
        current = undefined;
      };
      pitches.forEach((hz, frame) => {
        if (between && (frame < between.from || frame >= between.to)) return;
        if (hz === undefined) return end();
        if (current && Math.abs(hz - current.total / current.frames) <= SAME_NOTE * hz) {
          current.frames++;
          current.total += hz;
          return;
        }
        end();
        current = { start: frame, frames: 1, total: hz };
      });
      end();
      return notes;
    },
  };

  function take() {
    const fresh = machine.audioDrain();
    const samples = new Float32Array(pending.length + fresh.length);
    samples.set(pending);
    samples.set(fresh, pending.length);
    let at = 0;
    for (; at + FRAME_SAMPLES <= samples.length; at += FRAME_SAMPLES) pitches.push(pitch(samples.subarray(at, at + FRAME_SAMPLES)));
    pending = samples.slice(at);
  }
}

/** A frame's pitch in hertz, or undefined if the beeper was quiet or only clicked. */
function pitch(samples: Float32Array): number | undefined {
  if (samples.length === 0) return undefined;
  let low = Infinity;
  let high = -Infinity;
  for (const sample of samples) {
    if (sample < low) low = sample;
    if (sample > high) high = sample;
  }
  if (high - low < LOUD) return undefined;
  const middle = (high + low) / 2;
  const margin = (high - low) / 4;
  let crossings = 0;
  let first = 0;
  let last = 0;
  let side = 0;
  samples.forEach((sample, at) => {
    const now = sample > middle + margin ? 1 : sample < middle - margin ? -1 : 0;
    if (now !== 0 && side !== 0 && now !== side) {
      if (crossings === 0) first = at;
      last = at;
      crossings++;
    }
    if (now !== 0) side = now;
  });
  // A click, or the edge of a note, crosses once or twice; a note crosses many times a frame.
  if (crossings < 3) return undefined;
  // Time the crossings themselves, not the whole frame, so a frame the note
  // starts or ends partway through still gives the note's pitch.
  return (crossings - 1) / 2 / ((last - first) / SAMPLE_RATE);
}

const FLAGX = 23665;
/** FLAGX bit 5 is set while the ROM is taking a line for INPUT, clear while editing a command. */
const atInput = (machine: HeadlessSpectrum) => (machine.readMemory(FLAGX, 1)[0] & 0x20) !== 0;

function neverAsked(machine: HeadlessSpectrum, asked: number, wanted: number): string {
  const stopped = readReport(machine);
  const ending = stopped ? ` It stopped with ${stopped.code} ${stopped.message}, ${stopped.line}:${stopped.statement}.${asked > 0 && stopped.code === '2' ? ' If the answer is a word, the name it goes under needs a $ at the end.' : ''}` : '';
  if (asked === 0) return `This stage types an answer when your program asks with INPUT, but your program didn't ask.${ending}`;
  return `This stage has ${wanted} answers to type, but your program asked with INPUT only ${asked === 1 ? 'once' : `${asked} times`}.${ending}`;
}

const runFrames = (machine: HeadlessSpectrum, frames: number) => {
  for (let frame = 0; frame < frames; frame++) machine.step();
};

/** Types a check's answer, then ENTER. */
function typeLine(machine: HeadlessSpectrum, answer: string) {
  for (const character of answer) {
    const keys = keysFor(character);
    if (!keys) throw new Error(`a check's answer can't type "${character}" on a Spectrum`);
    type(machine, keys);
  }
  type(machine, ['Enter']);
}

/** Presses the keys together, as a typist would hold shift, then lets go. */
function type(machine: HeadlessSpectrum, keys: string[]) {
  // The ROM reads the keyboard once a frame. A few frames down and a few up
  // types each key once, at about a typist's speed, well short of auto-repeat.
  for (const key of keys) machine.keyDown(key);
  runFrames(machine, 4);
  for (const key of [...keys].reverse()) machine.keyUp(key);
  runFrames(machine, 4);
}

function notAPrompt(): never {
  throw new CheckProblem('This check asks what was typed at the prompt, but it runs a listing. That is a fault in the check, not your program.');
}

function view(machine: HeadlessSpectrum, symbols: Record<string, number>, frames: number, notes?: Note[], asked?: Asked[], looks: Look[] = []): StageMachine {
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
    screenText: () => screenText(machine),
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
    sound() {
      if (!notes) throw new CheckProblem(NOT_LISTENING);
      return notes;
    },
    asked() {
      if (!asked) throw new CheckProblem('This check asks what your program asked, but it was written without replying. That is a fault in the check, not your program.');
      return asked;
    },
    looks: () => looks,
    typed: () => notAPrompt(),
    holdsProgram: () => notAPrompt(),
  };
}
