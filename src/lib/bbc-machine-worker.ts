/**
 * The BBC Micro a learner sees and types into, for a course stage.
 *
 * It is in a worker because emulating a frame takes a good part of a frame's
 * time, which the page's thread can't spare. The listing beside it and the
 * program in its memory are kept the same: the page sends a changed listing
 * here (`program`), and gets one back when the program is changed on the
 * machine. A prompt stage has no listing, and its check is given this machine.
 */
import initBuild198x, { buildBasic } from '@build198x/web';
import initFleet, { Fleet } from '@emu198x/player/modules/acorn-bbc-micro/emu198x_fleet_web.js';
import { KeyQueue } from './bbc-keyboard';
import { bbcText, type Memory } from './bbc-memory';
import { bbcFactory, bbcStrokes, buildBbcBasic, capsLocked, changeBbcProgram, type BbcRoms, type Stroke } from './bbc-run';
import { listProgram, storedProgram } from './bbc-listing';
import { BbcSession, type BbcSessionView, type BbcSnapshot, type RecorderPress } from './bbc-session';

export type BbcMachineRequest = { id: number } & (
  | { do: 'start'; roms: BbcRoms; source: string; prompt?: { program?: string } }
  | { do: 'program' | 'run'; source: string }
  | { do: 'frame'; elapsed: number; text: boolean; /** Samples a second of sound, or null for none. */ rate: number | null }
  | { do: 'key'; key: string; down: boolean }
  | { do: 'type'; line: string }
  | { do: 'press'; button: RecorderPress }
  | { do: 'snapshot' }
);
export interface BbcFrame { /** Left and right in turn, while the page wants sound. */ audio?: Float32Array; pixels: Uint8Array; width: number; height: number; text?: string; session?: BbcSessionView; /** The program, if it was changed on the machine. */ listing?: string }
export type BbcMachineReply = { id: number } & (
  | { started: true }
  | { problem: string }
  | { placed: boolean }
  | { frame: BbcFrame | null }
  | { snapshot: BbcSnapshot | null }
  | { typed: true | { untypable: string } }
  | { error: string }
);

/** Frames to catch up in one go. Past this the page was away, and the time is let go. */
const MOST_FRAMES = 4;

let ready: Promise<unknown> | null = null;
let create: (() => Fleet) | null = null;
let machine: Fleet | null = null;
/** The program the listing and the machine last agreed on. A prompt stage has no listing, so none. */
let shared: Uint8Array | undefined;
/** A program to run, once the machine is free for it. */
let next: { program: Uint8Array; stopped?: boolean } | undefined;
let owed = 0;
let strokes: Stroke[] = [];
/** The machine as the learner works it, with a note of what has been typed. `machine` is its machine. */
let session: BbcSession<Fleet> | undefined;
/** The machine whose sound the page is taking, and its rate. Switching off and on makes another machine. */
let heard: { machine: Fleet; rate: number } | undefined;
const press = (key: string, down: boolean) => session!.key(key, down);
const newKeys = () => new KeyQueue(press);
let keys = newKeys();
let current: Stroke | undefined;

const memory: Memory = (address, length) => machine!.readMemory(address, length);
const typeLine = (line: string) => {
  const added = bbcStrokes(line, capsLocked(memory));
  if ('untypable' in added) return added;
  strokes.push(...added);
  return true;
};

/** Before each frame: lets go of a stroke that has had its frames, and presses the next. */
function typeOn() {
  if (current?.frames === 0) {
    current.down.forEach((key) => press(key, false));
    current = undefined;
  }
  if (!current && strokes.length) {
    current = { ...strokes.shift()! };
    current.down.forEach((key) => press(key, true));
  }
  if (current) current.frames--;
}

/** Lets go of everything, for a machine that has just started or been switched off. */
function clearKeys() {
  strokes = [];
  keys = newKeys();
  current = undefined;
}

/** Three frames down and three up, as a typed key has. */
const ESCAPE: Stroke[] = [{ down: ['escape'], frames: 3 }, { down: [], frames: 3 }];
/** An empty listing is a program too: BASIC's, after NEW. */
const NOTHING = Uint8Array.of(0x0d, 0xff);
const build = (source: string) => (source.trim() ? buildBbcBasic({ buildBasic }, source) : { program: NOTHING });
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((byte, at) => byte === b[at]);

/** The machine's program as a listing, if it has been changed there since the page last had it. */
function changedListing(): string | undefined {
  if (!shared || next || !session?.atPrompt) return undefined;
  const program = storedProgram(memory);
  if (!program || same(program, shared)) return undefined;
  shared = program;
  return listProgram(memory, program);
}

/** Puts the program in at the prompt. */
function change(program: Uint8Array) {
  if (!same(program, shared!)) changeBbcProgram(machine!, program);
  shared = program;
}

/** Runs what the page asked for: stops what is going, or a line half typed, then types RUN. */
function runNext() {
  if (!next || current || strokes.length || !keys.idle) return;
  if (!next.stopped) {
    next.stopped = true;
    if (!session!.atPrompt || session!.line) strokes.push(...ESCAPE);
  } else if (session!.atPrompt) {
    change(next.program);
    next = undefined;
    typeLine('RUN');
  }
}

async function handle(request: BbcMachineRequest): Promise<BbcMachineReply> {
  const { id } = request;
  if (request.do === 'start') {
    await (ready ??= Promise.all([initFleet(), initBuild198x()]));
    const program = request.prompt ? request.prompt.program : request.source;
    const built = program === undefined ? undefined : buildBbcBasic({ buildBasic }, program);
    // The machine starts whatever its listing is like; the page then says what is wrong with it.
    const stored = built && 'program' in built ? built.program : undefined;
    const make = (create ??= bbcFactory(() => new Fleet('acorn-bbc-micro', 'acorn-bbc-micro-b'), request.roms));
    machine?.free();
    machine = null;
    shared = next = undefined;
    clearKeys();
    owed = 0;
    session = new BbcSession(make, stored);
    machine = session.machine;
    if (!request.prompt) {
      shared = stored ?? NOTHING;
      if (stored) typeLine('RUN');
    }
    return { id, started: true };
  }
  if (!machine || !session) throw new Error('the BBC Micro has not started');
  if (request.do === 'key') keys.add(request.key, request.down);
  if (request.do === 'type') return { id, typed: typeLine(request.line) };
  if (request.do === 'press') {
    if (request.button === 'off') clearKeys();
    session.press(request.button);
    machine = session.machine;
  }
  if (request.do === 'program' || request.do === 'run') {
    const built = build(request.source);
    if ('problem' in built) return { id, problem: built.problem };
    if (request.do === 'run') {
      next = { program: built.program };
      return { id, placed: true };
    }
    // Nothing to put in, whatever the machine is doing.
    if (same(built.program, next?.program ?? shared!)) return { id, placed: true };
    if (!session.atPrompt || strokes.length || next) return { id, placed: false };
    change(built.program);
    return { id, placed: true };
  }
  // Switched off, there is no machine to look at.
  if (request.do === 'snapshot') return { id, snapshot: !session.off ? session.snapshot() : null };
  if (request.do !== 'frame') return { id, typed: true };
  const { rate } = request;
  if (rate === null) heard = undefined;
  else if (heard?.machine !== machine || heard.rate !== rate) {
    machine.configure_audio(rate);
    // Anything it made before now belongs to another moment.
    machine.audio();
    heard = { machine, rate };
  }
  const each = machine.frame_ms();
  owed = Math.min(owed + request.elapsed, MOST_FRAMES * each);
  if (owed < each) return { id, frame: null };
  for (; owed >= each; owed -= each) {
    runNext();
    typeOn();
    // A line being typed for the learner has the keyboard until it is in; their own keys wait their turn.
    if (!current && !strokes.length) keys.next();
    session.step();
  }
  const off = session.off;
  const pixels = machine.pixels();
  // A switched-off screen is black.
  if (off) pixels.forEach((_, at) => { pixels[at] = at % 4 === 3 ? 255 : 0; });
  return { id, frame: { audio: heard && !off ? machine.audio() : undefined, pixels, width: machine.width(), height: machine.height(), session: session.view(), listing: request.text ? changedListing() : undefined, text: request.text ? off ? '' : bbcText(memory).map((row) => row.trimEnd()).join('\n').trimEnd() : undefined } };
}

// One at a time: a start waits for the WebAssembly, and nothing may overtake it.
let last = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<BbcMachineRequest>) => {
  last = last.then(async () => {
    const reply = await handle(data).catch((error): BbcMachineReply => ({ id: data.id, error: String(error).replace(/^Error:\s*/, '') }));
    if ('frame' in reply && reply.frame) self.postMessage(reply, { transfer: [reply.frame.pixels.buffer, ...(reply.frame.audio ? [reply.frame.audio.buffer] : [])] });
    else if ('snapshot' in reply && reply.snapshot) self.postMessage(reply, { transfer: [reply.snapshot.state.buffer] });
    else self.postMessage(reply);
  });
};
