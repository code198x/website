/**
 * The BBC Micro a learner sees and types into, for a course stage.
 *
 * It is in a worker because emulating a frame takes a good part of a frame's
 * time, which the page's thread can't spare. It starts a program exactly as a check does
 * (bbc-run.ts), except that RUN is typed where the learner can watch it.
 */
import initBuild198x, { buildBasic } from '@build198x/web';
import initFleet, { Fleet } from '@emu198x/player/modules/acorn-bbc-micro/emu198x_fleet_web.js';
import { KeyQueue } from './bbc-keyboard';
import { bbcText, type Memory } from './bbc-memory';
import { bbcFactory, bbcStrokes, buildBbcBasic, capsLocked, placeBbcProgram, type BbcRoms, type Stroke } from './bbc-run';

export type BbcMachineRequest = { id: number } & (
  | { do: 'start'; roms: BbcRoms; source: string }
  | { do: 'frame'; elapsed: number; text: boolean }
  | { do: 'key'; key: string; down: boolean }
  | { do: 'type'; line: string }
);
export interface BbcFrame { pixels: Uint8Array; width: number; height: number; text?: string }
export type BbcMachineReply = { id: number } & (
  | { started: true }
  | { problem: string }
  | { frame: BbcFrame | null }
  | { typed: true | { untypable: string } }
  | { error: string }
);

/** Frames to catch up in one go. Past this the page was away, and the time is let go. */
const MOST_FRAMES = 4;

let ready: Promise<unknown> | null = null;
let create: (() => Fleet) | null = null;
let machine: Fleet | null = null;
let owed = 0;
let strokes: Stroke[] = [];
const newKeys = () => new KeyQueue((key, down) => machine!.key(key, down));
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
    current.down.forEach((key) => machine!.key(key, false));
    current = undefined;
  }
  if (!current && strokes.length) {
    current = { ...strokes.shift()! };
    current.down.forEach((key) => machine!.key(key, true));
  }
  if (current) current.frames--;
}

async function handle(request: BbcMachineRequest): Promise<BbcMachineReply> {
  const { id } = request;
  if (request.do === 'start') {
    await (ready ??= Promise.all([initFleet(), initBuild198x()]));
    const built = buildBbcBasic({ buildBasic }, request.source);
    if ('problem' in built) return { id, problem: built.problem };
    create ??= bbcFactory(() => new Fleet('acorn-bbc-micro', 'acorn-bbc-micro-b'), request.roms);
    machine?.free();
    machine = null;
    machine = create();
    strokes = [];
    keys = newKeys();
    current = undefined;
    owed = 0;
    placeBbcProgram(machine, built.program);
    typeLine('RUN');
    return { id, started: true };
  }
  if (!machine) throw new Error('the BBC Micro has not started');
  if (request.do === 'key') keys.add(request.key, request.down);
  if (request.do === 'type') return { id, typed: typeLine(request.line) };
  if (request.do !== 'frame') return { id, typed: true };
  const each = machine.frame_ms();
  owed = Math.min(owed + request.elapsed, MOST_FRAMES * each);
  if (owed < each) return { id, frame: null };
  for (; owed >= each; owed -= each) {
    typeOn();
    keys.next();
    machine.step();
  }
  return { id, frame: { pixels: machine.pixels(), width: machine.width(), height: machine.height(), text: request.text ? bbcText(memory).map((row) => row.trimEnd()).join('\n').trimEnd() : undefined } };
}

// One at a time: a start waits for the WebAssembly, and nothing may overtake it.
let last = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<BbcMachineRequest>) => {
  last = last.then(async () => {
    const reply = await handle(data).catch((error): BbcMachineReply => ({ id: data.id, error: String(error).replace(/^Error:\s*/, '') }));
    if ('frame' in reply && reply.frame) self.postMessage(reply, { transfer: [reply.frame.pixels.buffer] });
    else self.postMessage(reply);
  });
};
