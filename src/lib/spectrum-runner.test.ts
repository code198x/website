import {afterEach, expect, it, vi} from 'vitest';

const api = vi.hoisted(() => ({init: vi.fn(), create: vi.fn()}));
vi.mock('@emu198x/zx-spectrum', () => ({default: api.init, Spectrum: {createBundled: api.create}}));
afterEach(() => {vi.unstubAllGlobals(); vi.resetAllMocks(); vi.resetModules();});

it('retries a failed WASM download and shares a successful initialization', async () => {
  api.init.mockRejectedValueOnce(new Error('download failed')).mockResolvedValue(undefined);
  const machines = Array.from({length: 2}, () => ({free: vi.fn()}));
  api.create.mockResolvedValueOnce(machines[0]).mockResolvedValueOnce(machines[1]);
  vi.stubGlobal('window', new EventTarget());
  const {SpectrumRunner} = await import('./spectrum-runner');
  const canvas = new EventTarget() as HTMLCanvasElement;
  await expect(SpectrumRunner.create(canvas, vi.fn())).rejects.toThrow('download failed');
  const runners = await Promise.all([SpectrumRunner.create(canvas, vi.fn()), SpectrumRunner.create(canvas, vi.fn())]);
  expect(api.init).toHaveBeenCalledTimes(2);
  expect(api.create).toHaveBeenCalledTimes(2);
  runners.forEach(runner => runner.dispose());
  machines.forEach(machine => expect(machine.free).toHaveBeenCalledOnce());
});

/** A machine whose tape a test drives, sitting in the ROM editor once the tape stops. */
function tapeMachine() {
  const tape = {playing: true, progress: 0.1, block: 0};
  const cpu = {rawPc: 0x10b0, instructionPc: 0x10b0 as number | null, halted: false, iff1: true};
  const answers: Record<string, () => unknown> = {
    'tape.loaded': () => true,
    'tape.playing': () => tape.playing,
    'tape.progress': () => tape.progress,
    'tape.block': () => tape.block,
    'tape.blocks': () => 4,
    'cpu.pc': () => cpu.rawPc,
    'cpu.instruction_pc': () => cpu.instructionPc,
    'cpu.halted': () => cpu.halted,
    'cpu.iff1': () => cpu.iff1,
    'boot.detected': () => true,
  };
  const machine = {
    free: vi.fn(), load: vi.fn(), autoload: vi.fn(), tick: vi.fn(), audioDrain: vi.fn(),
    query: (path: string) => JSON.stringify(answers[path]()),
    transport: vi.fn((_slot: string, playing: boolean) => {tape.playing = playing;}),
    rewind: vi.fn(() => {tape.playing = false; tape.progress = 0;}),
    nextBlock: vi.fn(() => {tape.block += 1; tape.progress = 0.5; return true;}),
    previousBlock: vi.fn(() => {tape.block -= 1; return true;}),
  };
  return {machine, tape, cpu};
}

async function tapeRunner(machine: unknown) {
  api.init.mockResolvedValue(undefined);
  api.create.mockResolvedValue(machine);
  let frame: FrameRequestCallback | null = null;
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('performance', {now: () => 0});
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {frame = callback; return 1;});
  vi.stubGlobal('cancelAnimationFrame', () => {frame = null;});
  const {SpectrumRunner} = await import('./spectrum-runner');
  const runner = await SpectrumRunner.create(new EventTarget() as HTMLCanvasElement, vi.fn());
  const onVerdict = vi.fn();
  runner.load(new Uint8Array(), 'tape');
  runner.watch({origin: 0x8000, length: 16}, onVerdict);
  runner.visible = true;
  runner.wanted = true;
  /** Runs `checks` of the runner's half-second checks. */
  const run = (checks: number) => {for (let i = 0; i < checks * 25; i++) frame?.(i * 20);};
  return {runner, onVerdict, run};
}

it('waits while the reader has stopped the tape partway, then judges after it finishes', async () => {
  const {machine, tape} = tapeMachine();
  const {runner, onVerdict, run} = await tapeRunner(machine);
  run(2);
  runner.setTapePlaying(false);
  expect(machine.transport).toHaveBeenLastCalledWith('tape-1', false);
  run(10);
  expect(onVerdict).not.toHaveBeenCalled();

  runner.setTapePlaying(true);
  run(2);
  tape.playing = false;
  tape.progress = 1;
  run(4);
  expect(onVerdict).toHaveBeenCalledOnce();
  runner.dispose();
});

it('judges as soon as a tape that ran out by itself has stopped', async () => {
  const {machine, tape} = tapeMachine();
  const {runner, onVerdict, run} = await tapeRunner(machine);
  run(2);
  tape.playing = false;
  tape.progress = 1;
  run(4);
  expect(onVerdict).toHaveBeenCalledOnce();
  runner.dispose();
});

it('waits for an instruction outside the program before reporting that it ran off the end', async () => {
  const {machine, tape, cpu} = tapeMachine();
  const {runner, onVerdict, run} = await tapeRunner(machine);
  try {
    run(2);
    tape.playing = false;
    tape.progress = 1;
    cpu.rawPc = 0x8010;
    cpu.instructionPc = 0x800e;
    run(4);
    expect(onVerdict).not.toHaveBeenCalled();

    cpu.instructionPc = null;
    run(3);
    expect(onVerdict).not.toHaveBeenCalled();

    cpu.instructionPc = 0x8010;
    run(3);
    expect(onVerdict).toHaveBeenCalledExactlyOnceWith({kind: 'ran-off-the-end', pc: 0x8010});
  } finally {
    runner.dispose();
  }
});

it('reports a permanent halt when there is no active instruction address', async () => {
  const {machine, tape, cpu} = tapeMachine();
  const {runner, onVerdict, run} = await tapeRunner(machine);
  try {
    run(2);
    tape.playing = false;
    tape.progress = 1;
    cpu.rawPc = 0x8010;
    cpu.instructionPc = null;
    cpu.halted = true;
    run(4);
    expect(onVerdict).not.toHaveBeenCalled();

    cpu.iff1 = false;
    run(3);
    expect(onVerdict).toHaveBeenCalledExactlyOnceWith({kind: 'halted-forever'});
  } finally {
    runner.dispose();
  }
});

it('reports a build without tape transport rather than failing silently', async () => {
  const {machine} = tapeMachine();
  const {transport: _, ...older} = machine;
  const {runner} = await tapeRunner(older);
  expect(runner.hasTapeControls).toBe(false);
  expect(() => runner.setTapePlaying(false)).toThrow('Tape controls are unavailable');
  runner.dispose();
});

it('holds its verdict after a rewind until the reloaded tape has finished', async () => {
  const {machine, tape} = tapeMachine();
  const {runner, onVerdict, run} = await tapeRunner(machine);
  run(2);
  // Straight from playing: REWIND stops the tape itself.
  runner.rewindTape();
  expect(machine.rewind).toHaveBeenCalledWith('tape-1');
  expect(runner.tapeState()).toMatchObject({playing: false, position: 0});
  run(10);
  expect(onVerdict).not.toHaveBeenCalled();
  runner.dispose();
});

it('reports a build without rewind rather than failing silently', async () => {
  const {machine} = tapeMachine();
  const {rewind: _, ...older} = machine;
  const {runner} = await tapeRunner(older);
  expect(runner.hasTapeRewind).toBe(false);
  expect(() => runner.rewindTape()).toThrow('Tape rewind is unavailable');
  runner.dispose();
});

it('searches blocks, and holds its verdict while a stopped tape is moved', async () => {
  const {machine, tape} = tapeMachine();
  const {runner, onVerdict, run} = await tapeRunner(machine);
  run(2);
  tape.playing = false;
  tape.progress = 0.3;
  expect(runner.seekTapeBlock('next')).toBe(true);
  expect(machine.nextBlock).toHaveBeenCalledWith('tape-1');
  expect(runner.tapeState()).toMatchObject({block: 1, blocks: 4});
  run(10);
  expect(onVerdict).not.toHaveBeenCalled();
  runner.seekTapeBlock('previous');
  expect(machine.previousBlock).toHaveBeenCalledWith('tape-1');
  expect(runner.tapeState().block).toBe(0);
  runner.dispose();
});

it('reports a build without block search rather than failing silently', async () => {
  const {machine} = tapeMachine();
  const {nextBlock: _next, previousBlock: _previous, ...older} = machine;
  const {runner} = await tapeRunner(older);
  expect(runner.hasTapeBlockSearch).toBe(false);
  expect(() => runner.seekTapeBlock('next')).toThrow('Tape block search is unavailable');
  runner.dispose();
});
