/**
 * Runs a learner's BBC BASIC program for a course check, as course-run.ts does
 * for the Spectrum.
 *
 * The check gets a Model B of its own, started from a boot snapshot. The
 * listing becomes the bytes BASIC stores, they go straight into memory where
 * loading a tape would have put them, and RUN is typed. The visible machine on the
 * page starts its program the same way (bbc-machine-worker.ts), so the two
 * can't differ.
 */
import { CheckProblem, fail, type BbcCheck, type BbcNote, type BbcStageMachine, type BbcTyped, type Result } from './course-check';
import { FAULT_POINTER, bbcFault, bbcMode, bbcReport, bbcScreen, bbcStopped, bbcText, bbcTones, bbcVariable, type BbcReport, type Memory } from './bbc-memory';
import { bbcKeyFor } from './bbc-typing';
import { bootedFrom } from './spectrum-boot-snapshot';

/** The parts of @emu198x/player's `Fleet` machine a check uses. */
export interface BbcFleet {
  firmware(id: string, bytes: Uint8Array): void;
  boot(): void;
  step(): void;
  key(name: string, pressed: boolean): void;
  readMemory(address: number, length: number): Uint8Array;
  writeMemory(address: number, bytes: Uint8Array): void;
  save_state(): Uint8Array;
  restore_state(bytes: Uint8Array): void;
  load(slot: string, bytes: Uint8Array): void;
  /** What has been saved to the tape, as a UEF. Throws if nothing has, or it is still saving. */
  export_media(slot: string): Uint8Array;
  free(): void;
}

/** The machine's ROMs, by the ids the emulator and the site's player give them. */
export interface BbcRoms {
  'acorn-bbc-mos': Uint8Array;
  'acorn-bbc-basic': Uint8Array;
  /** The teletext chip's characters. Without them MODE 7, the mode a BBC Micro starts in, shows nothing. */
  'acorn-bbc-saa5050': Uint8Array;
}

export interface BbcTools {
  createBbc(): BbcFleet;
  /** @build198x/web's `buildBasic`. */
  buildBasic(machine: string, source: string, name: string, autorun: boolean): string;
}

/** Frames from power-on to a prompt that takes typing, with a margin. A Model B is ready inside 40. */
const BOOT_FRAMES = 60;

/** Makes Model Bs that are already at the prompt. */
export function bbcFactory<M extends BbcFleet>(create: () => M, roms: BbcRoms): () => M {
  return bootedFrom(() => {
    const machine = create();
    for (const [id, bytes] of Object.entries(roms)) machine.firmware(id, bytes);
    machine.boot();
    return machine;
  }, BOOT_FRAMES);
}

/** Where a program starts on a Model B with no disc system. */
const PAGE = 0x0e00;
/** BASIC II's LOMEM, VARTOP and TOP. Loading a program leaves all three at its end. */
const ENDS = [0x00, 0x02, 0x12];

/**
 * What stops a listing before it runs. The lint has more to say, about laying
 * a listing out as LIST does, but BASIC doesn't mind and nor does this.
 */
const STOPPING = ['unreadable', 'proc-name-gap'];

interface Built { findings: { line: number; rule: string; message: string }[]; program?: number[] }

/** A listing as BASIC stores it, or why the machine wouldn't take it or couldn't run it. */
export function buildBbcBasic(tools: Pick<BbcTools, 'buildBasic'>, source: string): { program: Uint8Array } | { problem: string } {
  const { findings, program } = JSON.parse(tools.buildBasic('acorn-bbc-micro', source, 'program', false)) as Built;
  const stopping = findings.find(({ rule }) => STOPPING.includes(rule));
  if (stopping || !program) {
    const { line, message } = stopping ?? findings[0];
    // The finding counts lines of text; a learner knows a line by its number.
    const number = /^\s*(\d+)/.exec(source.split(/\r?\n/)[line - 1] ?? '')?.[1];
    const where = stopping?.rule === 'proc-name-gap' && number ? `Line ${number}: ` : line ? `Row ${line} of your listing: ` : '';
    // The one finding about no line is a program too big for the machine: "program is …".
    return { problem: `${where}${line ? message : `Your ${message}`}` };
  }
  return { program: Uint8Array.from(program) };
}

/** Puts a stored program where loading it would have, ready for RUN. */
export function placeBbcProgram(machine: Pick<BbcFleet, 'writeMemory'>, program: Uint8Array) {
  const end = PAGE + program.length;
  machine.writeMemory(PAGE, program);
  for (const address of ENDS) machine.writeMemory(address, Uint8Array.of(end & 0xff, end >> 8));
}

/** One step of typing: the keys to hold, and how many frames for. Three are enough for the MOS to see a key or its release. */
export interface Stroke { down: string[]; frames: number }
const KEY_FRAMES = 3;
const stroke = (...down: string[]): Stroke[] => [{ down, frames: KEY_FRAMES }, { down: [], frames: KEY_FRAMES }];
const ENTER = stroke('enter');

/** The MOS's keyboard state: bit 4 is clear while Caps Lock is on, as it is at power-on. */
const KEYBOARD_STATE = 0x025a;
export const capsLocked = (memory: Memory) => (memory(KEYBOARD_STATE, 1)[0] & 0x10) === 0;

/**
 * The strokes that type a line as written and press RETURN, pressing Caps Lock
 * where the line changes between capitals and small letters, and leaving it as
 * it was. Undefined at a character a BBC Micro has no key for.
 */
export function bbcStrokes(line: string, locked: boolean): Stroke[] | { untypable: string } {
  const strokes: Stroke[] = [];
  let caps = locked;
  const lock = (wanted: boolean) => {
    if (caps !== wanted) strokes.push(...stroke('caps'));
    caps = wanted;
  };
  for (const character of line) {
    const chord = bbcKeyFor(character);
    if (!chord) return { untypable: character };
    if (/[A-Za-z]/.test(character)) lock(/[A-Z]/.test(character));
    strokes.push(...(chord.shift ? stroke('shift', chord.key) : stroke(chord.key)));
  }
  lock(locked);
  return [...strokes, ...ENTER];
}

/** `afterEnter` is called on each frame from RETURN going down: a command can start, or finish, before the key is up. */
function typeLine(machine: BbcFleet, line: string, beforeEnter?: () => void, afterEnter?: () => void) {
  const strokes = bbcStrokes(line, capsLocked((address, length) => machine.readMemory(address, length)));
  if ('untypable' in strokes) throw new Error(`a check can't type "${strokes.untypable}" on a BBC Micro`);
  for (const [at, { down, frames }] of strokes.entries()) {
    const entering = at >= strokes.length - ENTER.length;
    if (at === strokes.length - ENTER.length) beforeEnter?.();
    down.forEach((key) => machine.key(key, true));
    for (let frame = 0; frame < frames; frame++) {
      machine.step();
      if (entering) afterEnter?.();
    }
    [...down].reverse().forEach((key) => machine.key(key, false));
  }
}

/** The lines a prompt stage's editor holds, or why the first of them can't be typed. */
export function promptLines(text: string): string[] | { problem: string } {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  for (const line of lines) {
    const strokes = bbcStrokes(line, true);
    if ('untypable' in strokes) return { problem: `This line has a character that isn't on a BBC Micro's keys, ${strokes.untypable}: ${line}` };
  }
  return lines;
}

/** What the machine and its tape recorder are doing with a file. `asking` is the MOS waiting for RETURN. */
export type TapeState = 'asking' | 'saving' | 'searching' | 'loading';
/** What a prompt stage's machine is doing, frame by frame. While it is `off` there is nothing to step. */
export type PromptState = 'typing' | 'waiting' | TapeState | 'rewinding' | 'off' | 'on';
/** The machine a prompt stage types at, which changes when it is switched off and on, and the tape in its recorder. */
export interface PromptHost<M extends BbcFleet> { machine: M; tape?: BbcTape; create(): M }
/** A saved tape, and the name of the file last saved on it. */
export interface BbcTape { bytes: Uint8Array; name: string }

const TAPE = 'tape-1';
/** Frames given to each thing that happens after a save: long enough to see it, and to read what the page says about it. */
const REWIND_FRAMES = 100;
const OFF_FRAMES = 125;
const ON_FRAMES = 75;
const ASKING_FRAMES = 90;
/** The MOS's text cursor row. */
const CURSOR_ROW = 0x0319;
/** Frames between looks for the MOS's request for RETURN. */
const LOOK_EVERY = 10;

/** What the screen says is happening with the tape: undefined if the machine is back at its prompt. */
export function tapeState(memory: Memory): TapeState | undefined {
  const rows = bbcText(memory);
  const at = rows.findLastIndex((row) => /^(>|RECORD then RETURN|Searching|Loading)/.test(row));
  if (at < 0 || rows[at].startsWith('>')) return undefined;
  if (rows[at].startsWith('RECORD')) return memory(CURSOR_ROW, 1)[0] > at ? 'saving' : 'asking';
  return rows[at].startsWith('Loading') ? 'loading' : 'searching';
}

/** The tape in the recorder after a save. The MOS shows a file's name, last block and length as it goes. */
export function savedTape(machine: BbcFleet): BbcTape {
  const shown = bbcText((address, length) => machine.readMemory(address, length)).map((row) => /^(\S{1,10}) +[0-9A-F]{2} [0-9A-F]{4}/.exec(row)?.[1]);
  return { bytes: machine.export_media(TAPE), name: shown.findLast(Boolean) ?? '' };
}

/** Whether BASIC has a program in memory. PAGE is at &18, and an empty program is a RETURN and &FF. */
export const holdsAnyProgram = (memory: Memory) => memory((memory(0x18, 1)[0] << 8) + 1, 1)[0] < 0x80;

/** The machine after it has been switched off and on, with the tape wound back. */
export function switchedOn<M extends BbcFleet>(create: () => M, tape?: BbcTape): M {
  const machine = create();
  if (tape) machine.load(TAPE, tape.bytes);
  return machine;
}

/**
 * Types lines at the prompt, each when the machine is ready for it, for the
 * check and the visible machine alike. The caller steps the machine once for
 * each state this gives.
 */
export function* typeAtPrompt<M extends BbcFleet>(host: PromptHost<M>, lines: string[], patience: number): Generator<PromptState, BbcTyped[]> {
  const memory: Memory = (address, length) => host.machine.readMemory(address, length);
  const typed: BbcTyped[] = [];
  function* press(strokes: Stroke[], beforeEnter?: () => void, doing: PromptState = 'typing'): Generator<PromptState> {
    for (const [at, { down, frames }] of strokes.entries()) {
      if (at === strokes.length - ENTER.length) beforeEnter?.();
      down.forEach((key) => host.machine.key(key, true));
      for (let frame = 0; frame < frames; frame++) yield doing;
      [...down].reverse().forEach((key) => host.machine.key(key, false));
    }
  }
  for (const line of lines) {
    const entry: BbcTyped = { line };
    typed.push(entry);
    const strokes = bbcStrokes(line, capsLocked(memory));
    if ('untypable' in strokes) throw new Error(`"${strokes.untypable}" isn't on a BBC Micro's keys`);
    host.machine.writeMemory(FAULT_POINTER, Uint8Array.of(0, 0));
    yield* press(strokes, () => forgetLine(host.machine));
    let saving = false;
    let doing: TapeState | undefined;
    for (let waited = 0; !waitingForLine(memory, PROMPT_BUFFER); waited++) {
      if (waited >= patience) {
        entry.busy = true;
        return typed;
      }
      if (waited % LOOK_EVERY === 0) doing = tapeState(memory);
      if (!saving && doing === 'asking') {
        saving = true;
        // Long enough to be read before it is answered.
        for (let frame = 0; frame < ASKING_FRAMES; frame++) yield 'asking';
        yield* press(ENTER, undefined, 'asking');
      }
      yield saving ? 'saving' : doing ?? 'waiting';
    }
    if (memory(FAULT_POINTER, 2).some(Boolean)) entry.error = bbcFault(memory).message;
    else if (saving) {
      entry.saved = true;
      host.tape = savedTape(host.machine);
      for (let frame = 0; frame < REWIND_FRAMES; frame++) yield 'rewinding';
      for (let frame = 0; frame < OFF_FRAMES; frame++) yield 'off';
      host.machine.free();
      host.machine = switchedOn(host.create, host.tape);
      for (let frame = 0; frame < ON_FRAMES; frame++) yield 'on';
    }
  }
  return typed;
}

/** Types a prompt stage's lines on a fresh machine, then asks the check about it. */
function runBbcPrompt(tools: BbcTools, source: string, stage: BbcCheck, program: string | undefined): Result {
  const lines = promptLines(source);
  if ('problem' in lines) return fail(`The check can't type your lines yet. ${lines.problem}`);
  if (!lines.length) return fail('There is nothing to type yet. Put each line you want typed on a line of its own.');
  const built = program === undefined ? undefined : buildBbcBasic(tools, program);
  if (built && 'problem' in built) throw new Error(built.problem);
  const host: PromptHost<BbcFleet> = { machine: tools.createBbc(), create: () => tools.createBbc() };
  const memory: Memory = (address, length) => host.machine.readMemory(address, length);
  try {
    if (!waitingForLine(memory, PROMPT_BUFFER)) throw new Error("the BBC Micro didn't reach its prompt");
    if (built) placeBbcProgram(host.machine, built.program);
    const typing = typeAtPrompt(host, lines, stage.run.frames);
    let step = typing.next();
    for (; !step.done; step = typing.next()) if (step.value !== 'off') host.machine.step();
    return stage.test(view(memory, stage.run.frames, [], step.value, built?.program));
  } catch (error) {
    if (error instanceof CheckProblem) return fail(error.message);
    throw error;
  } finally {
    host.machine.free();
  }
}

/** The lowest line number a learner may use where a check adds lines of its own. */
const FIRST_LINE = 10;

/** Runs a listing on a fresh machine, typing the check's answers at each INPUT, then asks the check about it. */
export function runBbcStage(tools: BbcTools, source: string, stage: BbcCheck): Result {
  if (stage.run.prompt) return runBbcPrompt(tools, source, stage, stage.run.prompt.program);
  const built = buildBbcBasic(tools, source);
  if ('problem' in built) return fail(`The BBC Micro can't run your listing yet. ${built.problem}`);
  let { program } = built;
  if (stage.run.before) {
    const first = Math.min(...[...source.matchAll(/^\s*(\d+)/gm)].map(([, number]) => Number(number)));
    if (first < FIRST_LINE) return fail(`The check needs the lines below ${FIRST_LINE} for itself. Start your program at line ${FIRST_LINE}.`);
    const both = buildBbcBasic(tools, `${stage.run.before}\n${source}`);
    if ('problem' in both) throw new Error(`the check's own lines: ${both.problem}`);
    program = both.program;
  }
  const machine = tools.createBbc();
  const memory: Memory = (address, length) => machine.readMemory(address, length);
  try {
    if (!waitingForLine(memory, PROMPT_BUFFER)) throw new Error("the BBC Micro didn't reach its prompt");
    placeBbcProgram(machine, program);
    const moments: BbcStageMachine[] = [];
    /** Keeps the machine as it is now, for a check to look back at. */
    const now = (notes: BbcNote[], report = bbcReport(memory)): BbcStageMachine => {
      const kept = machine.readMemory(0, 0x10000);
      return { ...view((address, length) => kept.slice(address, address + length), stage.run.frames, notes), report: () => report };
    };
    const keep = (notes: BbcNote[], report?: BbcReport) => moments.push(now(notes, report));
    let film: BbcStageMachine[] = [];
    let ear = listen(memory);
    const runWith = (answers: string[]) => {
      typeLine(machine, 'RUN', () => forgetLine(machine));
      answers.forEach((answer, asked) => {
        let waited = 0;
        while (!waitingForLine(memory, INPUT_BUFFER)) {
          if (bbcStopped(memory) || waited++ >= stage.run.frames) throw new CheckProblem(neverAsked(memory, asked, answers.length));
          machine.step();
        }
        typeLine(machine, answer, () => forgetLine(machine));
      });
      ear = listen(memory);
      film = [];
      play(machine, stage, (frame) => {
        ear.hear();
        if (stage.run.film && frame % stage.run.film === 0) film.push(now([]));
      });
      keep(ear.notes());
    };
    runWith(stage.run.answers ?? []);
    for (const answers of stage.run.again ?? []) {
      if (!bbcStopped(memory) || bbcReport(memory)) break;
      runWith(answers);
    }
    // A command that fails would put its own error in the place of the program's.
    const report = bbcReport(memory);
    for (const command of stage.run.commands ?? []) {
      if (!bbcStopped(memory)) throw new CheckProblem(stage.run.unfinished ?? 'This stage types a command when your program has finished, but your program is still running.');
      const heard = listen(memory);
      typeLine(machine, command, () => forgetLine(machine), heard.hear);
      for (let frame = 0; frame < stage.run.frames && !waitingForLine(memory, PROMPT_BUFFER); frame++) {
        machine.step();
        heard.hear();
      }
      keep(heard.notes(), report);
    }
    return stage.test({ ...view(memory, stage.run.frames, ear.notes()), moments: () => moments, film: () => film, ...(stage.run.commands && { report: () => report }) });
  } catch (error) {
    if (error instanceof CheckProblem) return fail(error.message);
    throw error;
  } finally {
    machine.free();
  }
}

/** The pages BASIC has the MOS read a line into: one at its prompt, one for INPUT. */
const PROMPT_BUFFER = 0x07;
const INPUT_BUFFER = 0x06;
/** The MOS's line reader keeps its buffer's address here, and the highest character it takes there. */
const LINE_BUFFER_HIGH = 0xe9;
const LINE_HIGHEST = 0x02b5;

/** Whether the machine is reading a line into a buffer, and hasn't had this one's RETURN. */
const waitingForLine = (memory: Memory, page: number) => memory(LINE_BUFFER_HIGH, 1)[0] === page && memory(LINE_HIGHEST, 1)[0] === 0xff;

/**
 * Marks the line being read as answered. The MOS doesn't clear its settings
 * when a line ends, so without this one INPUT would look like two. The next line sets
 * them afresh, and RETURN, all that is left of this one, isn't held to them.
 */
const forgetLine = (machine: BbcFleet) => machine.writeMemory(LINE_HIGHEST, Uint8Array.of(0));

function neverAsked(memory: Memory, asked: number, wanted: number): string {
  const stopped = bbcReport(memory);
  const ending = stopped ? ` It stopped with ${stopped.message} at line ${stopped.line}.` : '';
  if (asked === 0) return `This stage types an answer when your program asks with INPUT, but your program didn't ask.${ending}`;
  return `This stage has ${wanted} answers to type, but your program asked with INPUT only ${asked === 1 ? 'once' : `${asked} times`}.${ending}`;
}

/** Runs the check's frames, pressing and letting go of its held keys on theirs. */
function play(machine: BbcFleet, stage: BbcCheck, after: (frame: number) => void) {
  const held = (stage.run.keys ?? []).map((hold) => {
    const chord = hold.key === 'enter' ? { key: 'enter', shift: false } : bbcKeyFor(hold.key);
    if (!chord) throw new Error(`a check can't hold "${hold.key}" on a BBC Micro`);
    return { ...hold, names: chord.shift ? ['shift', chord.key] : [chord.key] };
  });
  for (let frame = 0; frame < stage.run.frames; frame++) {
    for (const hold of held) {
      if (frame === hold.at) hold.names.forEach((name) => machine.key(name, true));
      if (frame === hold.at + hold.frames) [...hold.names].reverse().forEach((name) => machine.key(name, false));
    }
    machine.step();
    after(frame);
  }
}

/** Notes what each sound channel plays, a frame at a time. */
function listen(memory: Memory): { hear(): void; notes(): BbcNote[] } {
  const notes: BbcNote[] = [];
  const open = new Map<number, BbcNote>();
  let frame = 0;
  return {
    hear() {
      const tones = bbcTones(memory);
      for (const channel of open.keys()) if (!tones.some((tone) => tone.channel === channel)) open.delete(channel);
      for (const tone of tones) {
        const current = open.get(tone.channel);
        if (current && current.pitch === tone.pitch && current.loudness === tone.loudness) {
          current.frames++;
          continue;
        }
        const note = { ...tone, start: frame, frames: 1 };
        open.set(tone.channel, note);
        notes.push(note);
      }
      frame++;
    },
    notes: () => notes,
  };
}

function view(memory: Memory, frames: number, notes: BbcNote[], typed: BbcTyped[] = [], program?: Uint8Array): BbcStageMachine {
  let screen: ReturnType<typeof bbcScreen> | undefined;
  return {
    frames,
    byte: (address) => memory(address, 1)[0],
    bytes: (address, length) => Array.from(memory(address, length)),
    mode: () => bbcMode(memory),
    screenText: () => bbcText(memory),
    cell(row, column) {
      screen ??= bbcScreen(memory);
      const cell = screen[row]?.[column];
      if (!cell) throw new Error(`MODE ${bbcMode(memory)} has no cell at row ${row}, column ${column}`);
      return cell;
    },
    variable: (name) => bbcVariable(memory, name),
    running: () => !bbcStopped(memory),
    report: () => bbcReport(memory),
    sound: () => notes,
    moments: () => [],
    film: () => [],
    typed: () => typed,
    holdsProgram: () => !!program && memory(PAGE, program.length).every((byte, at) => byte === program[at]),
  };
}
