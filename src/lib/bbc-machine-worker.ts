/**
 * The BBC Micro a learner sees and types into, for a course stage.
 *
 * It is in a worker because emulating a frame takes a good part of a frame's
 * time, which the page's thread can't spare. It starts a program exactly as a check does
 * (bbc-run.ts), except that RUN is typed where the learner can watch it. In a
 * prompt stage it types the learner's own lines instead, as the check does.
 */
import initBuild198x, { buildBasic } from '@build198x/web';
import initFleet, { Fleet } from '@emu198x/player/modules/acorn-bbc-micro/emu198x_fleet_web.js';
import { KeyQueue } from './bbc-keyboard';
import { bbcText, type Memory } from './bbc-memory';
import { bbcFactory, bbcStrokes, buildBbcBasic, capsLocked, holdsAnyProgram, placeBbcProgram, promptLines, savedTape, switchedOn, tapeState, typeAtPrompt, type BbcRoms, type BbcTape, type PromptHost, type PromptState, type Stroke } from './bbc-run';

export type BbcMachineRequest = { id: number } & (
  | { do: 'start'; roms: BbcRoms; source: string; prompt?: { program?: string; tape?: true } }
  | { do: 'frame'; elapsed: number; text: boolean }
  | { do: 'key'; key: string; down: boolean }
  | { do: 'type'; line: string }
  | { do: 'rewind' }
  | { do: 'power' }
);
export interface BbcFrame { pixels: Uint8Array; width: number; height: number; text?: string; prompt?: PromptState | 'done'; tape?: BbcTapeView }
/** A tape stage's memory, tape and recorder, for the picture of them under the screen. */
export interface BbcTapeView { doing?: PromptState; program: boolean; name?: string }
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
/** A prompt stage's lines being typed, and what that is up to. */
let typing: ReturnType<typeof typeAtPrompt> | undefined;
let prompt: PromptState | 'done' | undefined;
/** A tape stage's recorder: the tape in it, and what it was last seen doing. */
let recorder: { tape?: BbcTape; doing?: PromptState } | undefined;
/** Frames left of being switched off, or of being switched on again. */
let power = 0;
const OFF_FRAMES = 60;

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

/** Moves a prompt stage's typing on a frame. True while the machine is switched off. */
function promptOn(): boolean {
  const step = typing!.next();
  prompt = step.done ? 'done' : step.value;
  if (step.done) typing = undefined;
  return prompt === 'off';
}

/** What the learner's own typing has the recorder doing, once the page's typing is over. */
function watchTape() {
  if (!recorder || typing) return;
  const was = recorder.doing;
  recorder.doing = tapeState(memory);
  if (was === 'saving' && !recorder.doing) recorder.tape = savedTape(machine!);
}

async function handle(request: BbcMachineRequest): Promise<BbcMachineReply> {
  const { id } = request;
  if (request.do === 'start') {
    await (ready ??= Promise.all([initFleet(), initBuild198x()]));
    const lines = request.prompt && promptLines(request.source);
    if (lines && 'problem' in lines) return { id, problem: lines.problem };
    const program = request.prompt ? request.prompt.program : request.source;
    const built = program === undefined ? undefined : buildBbcBasic({ buildBasic }, program);
    if (built && 'problem' in built) return { id, problem: built.problem };
    const make = (create ??= bbcFactory(() => new Fleet('acorn-bbc-micro', 'acorn-bbc-micro-b'), request.roms));
    machine?.free();
    machine = null;
    machine = make();
    strokes = [];
    keys = newKeys();
    current = undefined;
    owed = 0;
    if (built) placeBbcProgram(machine, built.program);
    typing = prompt = undefined;
    power = 0;
    recorder = request.prompt?.tape ? {} : undefined;
    if (lines) {
      const host: PromptHost<Fleet> = {
        get machine() { return machine!; },
        set machine(next) { machine = next; },
        set tape(next) { if (recorder) recorder.tape = next; },
        get tape() { return recorder?.tape; },
        create: make,
      };
      typing = typeAtPrompt(host, lines, Infinity);
    } else typeLine('RUN');
    return { id, started: true };
  }
  if (!machine) throw new Error('the BBC Micro has not started');
  if (request.do === 'key') keys.add(request.key, request.down);
  if (request.do === 'type') return { id, typed: typeLine(request.line) };
  if (request.do === 'rewind' && recorder?.tape && !typing) machine.load('tape-1', recorder.tape.bytes);
  if (request.do === 'power' && !typing && !power) {
    power = OFF_FRAMES;
    strokes = [];
    keys = newKeys();
    current = undefined;
  }
  if (request.do !== 'frame') return { id, typed: true };
  const each = machine.frame_ms();
  owed = Math.min(owed + request.elapsed, MOST_FRAMES * each);
  if (owed < each) return { id, frame: null };
  let off = false;
  for (; owed >= each; owed -= each) {
    if (typing) off = promptOn();
    if (power) {
      off = --power > 0;
      if (!off) {
        machine.free();
        machine = null;
        machine = switchedOn(create!, recorder?.tape);
      }
    }
    if (off) continue;
    // The lines being typed have the keyboard until they are done.
    if (typing) {
      machine.step();
      continue;
    }
    typeOn();
    keys.next();
    machine.step();
  }
  if (request.text && !off) watchTape();
  const pixels = machine.pixels();
  const tape = recorder && { doing: off ? 'off' as const : typing ? prompt as PromptState : recorder.doing, program: !off && holdsAnyProgram(memory), name: recorder.tape?.name };
  // A switched-off screen is black.
  if (off) pixels.forEach((_, at) => { pixels[at] = at % 4 === 3 ? 255 : 0; });
  return { id, frame: { pixels, width: machine.width(), height: machine.height(), prompt, tape, text: request.text ? off ? '' : bbcText(memory).map((row) => row.trimEnd()).join('\n').trimEnd() : undefined } };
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
