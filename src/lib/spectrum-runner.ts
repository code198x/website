/**
 * Drives a browser Spectrum for a page component.
 *
 * The machine, its pacing loop, and its keyboard live here rather than in a
 * component's script, because two components now run one — the read-only embed
 * that shows a unit's outcome, and the sandbox that runs what the reader just
 * assembled. A second copy of the loop is a second place for the pacing to go
 * wrong, and pacing is the part that is silently wrong when it is wrong: a
 * machine running 20% fast still looks like a Spectrum.
 */
import init, { Spectrum } from '@emu198x/zx-spectrum';
import { classify, type ProgramExtent, type Verdict } from './verdict';
import type { AudioSink } from './lesson-audio';
import type { PromptMachine } from './spectrum-prompt';
import { SpectrumKeyboard } from './spectrum-keyboard';

export type { ProgramExtent, Verdict } from './verdict';

/** One wasm instantiation per page, however many machines are on it. */
let ready: Promise<unknown> | null = null;
const wasmReady = () => (ready ??= init().catch(error => {
  // A failed download must not poison every subsequent Restart attempt.
  ready = null;
  throw error;
}));

/**
 * Frames to wait for the boot prompt before giving up on a tape.
 *
 * A cold 48K reaches it in under a hundred; the +2A and +3 take longer to draw
 * their loader menu. Generous because the cost of being wrong is a lesson that
 * never loads, and waiting costs nothing when the machine arrives sooner.
 */
const BOOT_FRAMES = 400;

export type MediaKind = 'tape' | 'snapshot';

export type DebugSourcePosition = {
  pc: number | null;
  source: { file: string; line: number } | null;
  status: string;
};

type SourceDebugger = {
  loadDebugInfo(sidecar: string, origin: number, image: Uint8Array): void;
  debugSource(): string;
  debugRunToLine(file: string, line: number): boolean;
  debugStepSource(): string;
};

/** Frames between checks. Half a second — cheap, and faster than a reader reacts. */
const WATCH_INTERVAL_FRAMES = 25;

export class SpectrumRunner {
  #spectrum: Spectrum;
  #canvas: HTMLCanvasElement;
  #keyboard: SpectrumKeyboard;
  #keyListeners = new AbortController();
  #frame = 0;
  #last = 0;
  #wanted = false;
  #visible = true;
  #disposed = false;
  #onError: (message: string) => void;
  /** Where the machine's sound goes, or null for a silent machine. */
  #audio: AudioSink | null = null;

  #extent: ProgramExtent | null = null;
  #onVerdict: ((verdict: Verdict) => void) | null = null;
  #sinceCheck = 0;
  /**
   * Whether a tape has been seen playing, and how long since it stopped.
   *
   * Nothing is judged while the tape loads: the program counter is in the
   * ROM's loader, which is outside the program's bytes and looks exactly like
   * a program that ran off the end.
   *
   * The tape stopping is the start signal rather than sighting the program
   * counter inside the program, because the programs that fail fastest are the
   * ones this cannot catch: unit 1's is four bytes, so a check twice a second
   * would never once find the counter inside it.
   */
  #tapePlayed = false;
  #direct = false;
  #onFrame: (() => void) | null = null;
  #checksSinceTape = 0;
  #verdictGiven = false;
  /**
   * Whether the reader stopped the tape partway.
   *
   * A stopped tape is otherwise the sign that loading has finished. A reader
   * who stops it to add a POKE to the loader has not finished loading, and
   * judging the program counter then would report the ROM's editor as a
   * program that ran off the end.
   */
  #tapeHeld = false;

  private constructor(
    spectrum: Spectrum,
    canvas: HTMLCanvasElement,
    onError: (message: string) => void,
  ) {
    this.#spectrum = spectrum;
    this.#keyboard = new SpectrumKeyboard((code, down) => {
      if (down) spectrum.keyDown(code); else spectrum.keyUp(code);
    });
    this.#canvas = canvas;
    this.#onError = onError;
    this.#attachKeys();
  }

  /** Builds a 48K on the ROM inside the package. Nothing is fetched for it. */
  static async create(
    canvas: HTMLCanvasElement,
    onError: (message: string) => void,
  ): Promise<SpectrumRunner> {
    await wasmReady();
    const spectrum = await Spectrum.createBundled(canvas);
    return new SpectrumRunner(spectrum, canvas, onError);
  }

  /**
   * Loads a program and, for a tape, drives the ROM to load it.
   *
   * Mounting a tape is not loading it: the machine has to boot, be told
   * `LOAD ""`, and have the transport started. The emulator does that through
   * the real ROM, so the firmware initialises the machine on the way and the
   * program can call ROM routines afterwards.
   */
  load(bytes: Uint8Array, kind: MediaKind, format?: string) {
    if (kind === 'snapshot') {
      this.#spectrum.loadSnapshot(bytes, format ?? 'sna');
      return;
    }
    this.#spectrum.load('tape-1', 'tape', bytes);
    this.#spectrum.autoload(BOOT_FRAMES);
    this.#tapeHeld = false;
  }

  /** Whether this emulator build can stop and restart the tape. */
  get hasTapeControls(): boolean {
    return typeof (this.#spectrum as unknown as {transport?: unknown}).transport === 'function';
  }

  /**
   * Presses the deck's PLAY (`true`) or STOP (`false`).
   *
   * STOP keeps the tape's place and PLAY resumes from it, so a reader can
   * `MERGE ""` a loader, stop the tape, add a line and play the rest.
   */
  setTapePlaying(playing: boolean) {
    const machine = this.#spectrum as unknown as {
      transport?: (slot: string, playing: boolean) => void;
    };
    if (!machine.transport) throw Error('Tape controls are unavailable in this emulator build.');
    machine.transport('tape-1', playing);
    this.#tapeHeld = !playing && this.tapeState().position < 1;
  }

  /** Whether this emulator build can rewind the tape. */
  get hasTapeRewind(): boolean {
    return typeof (this.#spectrum as unknown as {rewind?: unknown}).rewind === 'function';
  }

  /**
   * Presses the deck's REWIND: back to the start, stopped.
   *
   * The player types `LOAD ""` and plays the tape at once, and the ROM has the
   * loader in well under a second. Rewind is how a reader gets back to it to
   * `MERGE ""` instead.
   */
  rewindTape() {
    const machine = this.#spectrum as unknown as {rewind?: (slot: string) => void};
    if (!machine.rewind) throw Error('Tape rewind is unavailable in this emulator build.');
    machine.rewind('tape-1');
    this.#tapeHeld = true;
  }

  /** Whether this emulator build can search the tape for blocks. */
  get hasTapeBlockSearch(): boolean {
    return typeof (this.#spectrum as unknown as {nextBlock?: unknown}).nextBlock === 'function';
  }

  /**
   * Searches the tape for the previous or next block, by the gaps between
   * blocks, and returns whether it moved. Previous goes to the start of the
   * block playing first, as a CD player's back button does.
   */
  seekTapeBlock(direction: 'previous' | 'next'): boolean {
    const machine = this.#spectrum as unknown as {
      previousBlock?: (slot: string) => boolean;
      nextBlock?: (slot: string) => boolean;
    };
    const seek = direction === 'next' ? machine.nextBlock : machine.previousBlock;
    if (!seek) throw Error('Tape block search is unavailable in this emulator build.');
    const moved = seek.call(this.#spectrum, 'tape-1');
    // A stopped tape put somewhere new is still being loaded.
    if (!this.tapeState().playing) this.#tapeHeld = true;
    return moved;
  }

  /**
   * The tape's state for a page to show: loaded, playing, how far through
   * (0–1), and which block of how many (0 blocks on a build without search).
   */
  tapeState(): {loaded: boolean; playing: boolean; position: number; block: number; blocks: number} {
    const position = this.#ask('tape.progress');
    const block = this.#ask('tape.block');
    const blocks = this.#ask('tape.blocks');
    return {
      loaded: this.#ask('tape.loaded') === true,
      playing: this.#ask('tape.playing') === true,
      position: typeof position === 'number' ? position : 0,
      block: typeof block === 'number' ? block : 0,
      blocks: typeof blocks === 'number' ? blocks : 0,
    };
  }

  /** Boot the ROM, install bytes in RAM and call through RANDOMIZE USR. */
  runCode(bytes: Uint8Array, origin: number, entry: number): boolean {
    const machine = this.#spectrum as unknown as {
      runCode?: (bytes: Uint8Array, origin: number, entry: number) => void;
    };
    // The published package predates this API; retain its tape path until
    // the browser package release reaches normal builds.
    if (!machine.runCode) return false;
    machine.runCode(bytes, origin, entry);
    this.#direct = true;
    return true;
  }

  /**
   * Boots the ROM, puts a BASIC listing in memory and has the ROM RUN it. The
   * screen starts clear, where a tape leaves its "Program:" line on it.
   * Throws if the listing can't be converted.
   */
  runBasic(source: string) {
    this.#spectrum.runBasic(source);
  }

  /** Puts a tape in the deck, stopped, for a person or the page to LOAD. */
  insertTape(bytes: Uint8Array) {
    this.#spectrum.load('tape-1', 'tape', bytes);
  }

  /** The machine itself, for typing at its prompt. */
  get prompt(): PromptMachine {
    return this.#spectrum;
  }

  debugState(): unknown {
    const machine=this.#spectrum as unknown as {debugState?:()=>string};
    if(!machine.debugState) throw Error('Debugging is unavailable in this emulator build.');
    return JSON.parse(machine.debugState());
  }

  debugStep() {
    const machine=this.#spectrum as unknown as {debugStep?:()=>unknown};
    if(!machine.debugStep) throw Error('Debugging is unavailable in this emulator build.');
    this.wanted=false;
    machine.debugStep();
  }

  debugRunTo(address:number): boolean {
    const machine=this.#spectrum as unknown as {debugRunTo?:(address:number)=>boolean};
    if(!machine.debugRunTo) throw Error('Debugging is unavailable in this emulator build.');
    this.wanted=false;
    return machine.debugRunTo(address);
  }

  #sourceDebugger(): SourceDebugger {
    const machine = this.#spectrum as unknown as Partial<SourceDebugger>;
    if (!machine.loadDebugInfo || !machine.debugRunToLine || !machine.debugSource || !machine.debugStepSource) {
      throw Error('Source debugging is unavailable in this emulator build.');
    }
    return machine as SourceDebugger;
  }

  loadDebugInfo(sidecar: string, origin: number, image: Uint8Array) {
    this.#sourceDebugger().loadDebugInfo(sidecar, origin, image);
  }

  debugSource(): DebugSourcePosition {
    return JSON.parse(this.#sourceDebugger().debugSource());
  }

  debugRunToLine(file: string, line: number): boolean {
    const machine = this.#sourceDebugger();
    this.wanted = false;
    return machine.debugRunToLine(file, line);
  }

  debugStepSource(): DebugSourcePosition {
    const machine = this.#sourceDebugger();
    this.wanted = false;
    return JSON.parse(machine.debugStepSource());
  }

  /** Deliver queued key edges and retain that completed frame for the debugger. */
  recordDebugFrame(build: string): number {
    this.wanted = false;
    this.#spectrum.startRewind(build);
    this.#spectrum.step();
    const range = JSON.parse(this.#spectrum.rewindRange()) as { last: number } | null;
    if (!range) throw Error('The frame before the collision check could not be recorded.');
    return range.last;
  }

  /** Restore the single frame recorded just before the breakpoint search. */
  rewindDebugFrame(frame: number) {
    this.#spectrum.beginRewind(frame);
    try {
      const progress = JSON.parse(this.#spectrum.advanceRewind()) as { done: boolean };
      if (!progress.done) throw Error('The frame before the collision check could not be restored.');
    } finally {
      this.#spectrum.cancelRewind();
    }
  }

  enableRoutineTrace(stop: number) {
    const machine = this.#spectrum as unknown as {enableRoutineTrace?: (stop: number) => void};
    if (!machine.enableRoutineTrace) throw Error('Routine recording is unavailable in this emulator build.');
    machine.enableRoutineTrace(stop);
  }

  routineTrace(): unknown {
    const machine = this.#spectrum as unknown as {routineTrace: () => string};
    return JSON.parse(machine.routineTrace());
  }

  enableScreenWriteTrace() {
    const machine = this.#spectrum as unknown as {enableScreenWriteTrace?: (address: number, length: number) => void};
    if (!machine.enableScreenWriteTrace) throw Error('Recorded writes are unavailable in this emulator build.');
    machine.enableScreenWriteTrace(0x4000, 0x800);
  }

  screenWriteTrace(): {writes: {pc: number; addr: number; value: number}[]; full: boolean} {
    const machine = this.#spectrum as unknown as {screenWriteTrace: () => string};
    return JSON.parse(machine.screenWriteTrace());
  }

  /** Read actual visible RAM; optional until the new browser API is released. */
  readMemory(address: number, length: number): Uint8Array | null {
    const machine = this.#spectrum as unknown as {
      readMemory?: (address: number, length: number) => Uint8Array;
    };
    return machine.readMemory?.(address, length) ?? null;
  }

  screenText(): string[] { return JSON.parse(this.#spectrum.query('screen.text.lines')); }

  observeFrame(callback: () => void) { this.#onFrame = callback; }

  /**
   * Sends the machine's sound to `sink`, or silences it with null.
   *
   * The emulator resamples to the sink's rate, the way the site player asks
   * for its AudioContext's rate. Sound is output only: the machine runs the
   * same frames with it on or off.
   */
  setAudio(sink: AudioSink | null) {
    if (this.#disposed || sink === this.#audio) return;
    if (this.#audio) this.#audio.active = false;
    this.#audio = sink;
    if (sink) {
      this.#spectrum.configureAudio(sink.sampleRate, 2, sink.sampleRate / 2);
      this.#spectrum.setAudioEnabled(true);
      // Anything buffered before now belongs to another moment.
      this.#spectrum.audioDrain();
    } else {
      this.#spectrum.setAudioEnabled(false);
    }
    this.#sync();
  }

  /** Whether the reader has asked for the machine to run. */
  set wanted(value: boolean) {
    this.#wanted = value;
    this.#sync();
  }

  get wanted(): boolean {
    return this.#wanted;
  }

  /** Whether the machine is on screen. A page may hold several. */
  set visible(value: boolean) {
    this.#visible = value;
    this.#sync();
  }

  stop() {
    if (this.#frame !== 0) cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    if (this.#audio) this.#audio.active = false;
  }

  /**
   * Stops the machine for good and releases it.
   *
   * A page that assembles repeatedly builds a machine per attempt, and a
   * wasm object is not collected by dropping the last reference to it — each
   * abandoned Spectrum keeps its 48K and its framebuffers until it is freed.
   */
  dispose() {
    this.releaseKeys();
    this.#keyListeners.abort();
    this.stop();
    this.#disposed = true;
    this.#audio = null;
    this.#spectrum.free();
  }

  /**
   * Watches a running program and reports the first thing that goes wrong.
   *
   * Reports once. A machine that has run off the end goes on being off the
   * end, and repeating that at two checks a second would bury the reader
   * rather than tell them anything.
   */
  watch(extent: ProgramExtent, onVerdict: (verdict: Verdict) => void) {
    this.#extent = extent;
    this.#onVerdict = onVerdict;
    this.#tapePlayed = false;
    this.#checksSinceTape = 0;
    this.#verdictGiven = false;
    this.#sinceCheck = 0;
  }

  #ask(path: string): unknown {
    try {
      return JSON.parse(this.#spectrum.query(path));
    } catch {
      // A machine that cannot answer is not evidence of anything; the next
      // check asks again.
      return null;
    }
  }

  #check() {
    const extent = this.#extent;
    if (!extent || extent.origin === null || this.#verdictGiven) return;

    // Still loading: say nothing.
    if (this.#ask('tape.playing') === true) {
      this.#tapePlayed = true;
      this.#checksSinceTape = 0;
      return;
    }
    if (!this.#direct && !this.#tapePlayed) return;
    // Stopped by the reader partway through: still loading.
    if (this.#tapeHeld) {
      this.#checksSinceTape = 0;
      return;
    }

    // The ROM needs a moment after the tape stops to hand over to the program.
    // Judging inside that window would report every successful load as a
    // failure.
    if (++this.#checksSinceTape < 3) return;

    const pc = this.#ask('cpu.instruction_pc');

    const verdict = classify(
      {
        pc: typeof pc === 'number' ? pc : null,
        halted: this.#ask('cpu.halted') === true,
        interruptsEnabled: this.#ask('cpu.iff1') === true,
        booted: this.#ask('boot.detected') === true,
      },
      extent,
    );
    if (verdict) {
      this.#verdictGiven = true;
      this.#onVerdict?.(verdict);
    }
  }

  #sync() {
    if (this.#disposed) return;
    if (this.#wanted && this.#visible) {
      if (this.#frame === 0) {
        this.#last = performance.now();
        this.#frame = requestAnimationFrame(this.#tick);
      }
      if (this.#audio) this.#audio.active = true;
    } else {
      this.stop();
    }
  }

  // Elapsed real time, not one frame per callback: the Spectrum runs at
  // 50.08 Hz and the display usually does not. While a tape plays the machine
  // runs ahead of the clock, so a load takes about a second rather than the
  // seventeen it takes on the bench.
  #tick = (now: number) => {
    // Checked on the way in, because stop() can land while a tick is already
    // executing: cancelAnimationFrame kills the *pending* callback, and this
    // one would then reschedule itself on the way out and resurrect a machine
    // its owner has finished with. A page that assembles six times would be
    // running six Spectrums, each slower than the last.
    if (this.#disposed || !this.#wanted || !this.#visible) {
      this.#frame = 0;
      return;
    }
    try {
      this.#spectrum.tick(now - this.#last);
      if (this.#audio) this.#audio.push(this.#spectrum.audioDrain());
      this.#onFrame?.();
      if (this.#extent && ++this.#sinceCheck >= WATCH_INTERVAL_FRAMES) {
        this.#sinceCheck = 0;
        this.#check();
      }
    } catch (error) {
      this.#onError(`The machine stopped: ${error}`);
      this.stop();
      return;
    }
    this.#last = now;
    this.#frame = requestAnimationFrame(this.#tick);
  };

  // Keys reach the machine only while the screen has focus, so a reader
  // scrolling with the arrow keys does not drive the Spectrum.
  setKey(code: string, down: boolean): boolean {
    if (this.#disposed) return false;
    return down ? this.#keyboard.press(code) : this.#keyboard.release(code);
  }

  releaseKeys() {
    this.#keyboard.releaseAll();
  }

  #attachKeys() {
    const options = {signal: this.#keyListeners.signal};
    this.#canvas.addEventListener('keydown', (event) => {
      if (this.setKey(event.code, true)) event.preventDefault();
    }, options);
    this.#canvas.addEventListener('keyup', (event) => {
      if (this.setKey(event.code, false)) event.preventDefault();
    }, options);
    this.#canvas.addEventListener('blur', () => this.releaseKeys(), options);
    window.addEventListener('blur', () => this.releaseKeys(), options);
  }
}
