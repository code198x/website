/**
 * A BBC Micro the learner types into.
 *
 * It notes each line entered at the prompt and what came of it, and works a
 * cassette recorder the way a real one is worked: nothing is saved unless
 * Record is down, and nothing is found unless the tape has been wound back and
 * is playing. The page's machine (bbc-machine-worker.ts) and the checks'
 * fixtures (`runBbcScript`) use the same one.
 */
import type { BbcTyped } from './course-check';
import { FAULT_POINTER, bbcFault, bbcText, type Memory } from './bbc-memory';
import { PROMPT_BUFFER, forgetLine, holdsAnyProgram, placeBbcProgram, waitingForLine, type BbcFleet } from './bbc-run';

/** What the MOS is doing with a tape. `asking` is it waiting for RETURN before a save. */
export type TapeState = 'asking' | 'saving' | 'searching' | 'loading';
/** The key that is down on the recorder. */
export type RecorderKey = 'stopped' | 'record' | 'play';
export type RecorderPress = 'record' | 'play' | 'rewind' | 'off' | 'on';

/** The machine, its memory and its recorder, for the page to show. */
export interface BbcSessionView {
  off: boolean;
  /** A line it was given is still going, such as a RUN. */
  busy: boolean;
  doing?: TapeState;
  key: RecorderKey;
  rewinding: boolean;
  /** There is a program in the BBC's memory. */
  program: boolean;
  /** The name of the file on the tape. */
  name?: string;
  /** The tape is at its start. */
  wound: boolean;
  last?: BbcTyped;
}
/** What a check needs of a session: the machine as it stands, and what was typed to get there. */
export interface BbcSnapshot { state: Uint8Array; typed: BbcTyped[] }

const TAPE = 'tape-1';
/** A UEF with nothing on it but a moment's silence. The emulator's own blank tape is no bytes at all, which it then refuses. */
const BLANK = Uint8Array.of(...new TextEncoder().encode('UEF File!'), 0, 10, 0, 0x12, 0x01, 2, 0, 0, 0, 1, 0);
/** Frames between looks at the screen for what the MOS says about the tape. */
const LOOK_EVERY = 10;
/** Frames the reels take to wind back: long enough to see. */
const REWIND_FRAMES = 60;
/** Where the MOS has a line typed at the prompt, and the most it takes. */
const LINE = 0x0700;
const LINE_LENGTH = 239;
const RETURN = 0x0d;
/** The MOS's text cursor, column then row, and the text window's left and right columns. */
const CURSOR = 0x0318;
const WINDOW_LEFT = 0x0308;
const WINDOW_RIGHT = 0x030a;

/** What the screen says is happening with the tape: undefined if the machine is back at its prompt. */
export function tapeState(memory: Memory): TapeState | undefined {
  const rows = bbcText(memory);
  const at = rows.findLastIndex((row) => /^(>|RECORD then RETURN|Searching|Loading)/.test(row));
  if (at < 0 || rows[at].startsWith('>')) return undefined;
  if (rows[at].startsWith('RECORD')) return memory(CURSOR + 1, 1)[0] > at ? 'saving' : 'asking';
  return rows[at].startsWith('Loading') ? 'loading' : 'searching';
}

/** The file the MOS last showed going past. It gives the name, the last block and the length. */
const shownFile = (memory: Memory) => bbcText(memory).map((row) => /^(\S{1,10}) +[0-9A-F]{2}\b/.exec(row)?.[1]).findLast(Boolean);

export class BbcSession<M extends BbcFleet> {
  machine: M;
  readonly typed: BbcTyped[] = [];
  off = false;
  #create: () => M;
  #key: RecorderKey = 'stopped';
  #tape?: { bytes: Uint8Array; name: string };
  #wound = true;
  #rewinding = 0;
  #doing?: TapeState;
  /** The line the machine is busy with. Without one, it is at its prompt. */
  #open?: BbcTyped;
  #saving = false;
  /** The file went out while Record was up. */
  #missed = false;
  /** The line being typed so far, and the column it started in. */
  #line = '';
  #column = 0;
  #frame = 0;

  constructor(create: () => M, program?: Uint8Array) {
    this.#create = create;
    this.machine = create();
    if (program) placeBbcProgram(this.machine, program);
    this.#ready();
  }

  #memory: Memory = (address, length) => this.machine.readMemory(address, length);

  key(name: string, down: boolean) {
    if (this.off) return;
    if (name === 'enter' && down && !this.#open) forgetLine(this.machine);
    this.machine.key(name, down);
  }

  press(button: RecorderPress) {
    if (button === 'off') {
      this.off = true;
      const last = this.typed.at(-1);
      if (last) last.off = true;
      this.#open = this.#doing = undefined;
      this.#saving = false;
    } else if (button === 'on') {
      if (!this.off) return;
      this.off = false;
      this.machine.free();
      this.machine = this.#create();
      this.#insert();
      this.#ready();
    } else if (button === 'rewind') {
      this.#key = 'stopped';
      this.#wound = true;
      this.#rewinding = REWIND_FRAMES;
      this.#insert();
    } else if (this.#key !== button) {
      this.#key = button;
      this.#insert();
    }
  }

  /** Lets the machine hear the tape only while it is playing, and from the start. */
  #insert() {
    if (this.off || this.#saving) return;
    if (this.#tape && this.#wound && this.#key === 'play') this.machine.load(TAPE, this.#tape.bytes);
    else this.machine.load(TAPE, BLANK);
  }

  /**
   * The machine is waiting for a line. Clears where it goes, so that what is typed can be told from what was there.
   * `ahead` is how much of the line is already in: keys pressed while the last one was still going.
   */
  #ready(ahead = 0) {
    this.#open = this.#doing = undefined;
    this.#saving = this.#missed = false;
    this.#line = '';
    this.#column = this.#memory(CURSOR, 1)[0] - ahead;
    this.machine.writeMemory(LINE + ahead, new Uint8Array(LINE_LENGTH - ahead));
    this.machine.writeMemory(FAULT_POINTER, Uint8Array.of(0, 0));
  }

  /** The line so far. A deleted character stays in the MOS's buffer, so the cursor says how much of it counts. */
  #typing(buffer: Uint8Array): string {
    const filled = Math.max(0, buffer.indexOf(0));
    // After Escape the prompt comes a moment later, so the start is wherever the cursor is until something is typed.
    if (!filled) this.#column = this.#memory(CURSOR, 1)[0];
    const width = this.#memory(WINDOW_RIGHT, 1)[0] - this.#memory(WINDOW_LEFT, 1)[0] + 1;
    const past = (filled - (this.#memory(CURSOR, 1)[0] - this.#column)) % width;
    return String.fromCharCode(...buffer.slice(0, Math.max(0, filled - ((past + width) % width))));
  }

  step() {
    if (this.#rewinding) this.#rewinding--;
    if (this.off) return;
    this.machine.step();
    if (!this.#open) {
      const buffer = this.#memory(LINE, LINE_LENGTH);
      if (!buffer.includes(RETURN)) {
        // Escape gives the line up, and an error.
        if (this.#memory(FAULT_POINTER, 2).some(Boolean) && waitingForLine(this.#memory, PROMPT_BUFFER)) this.#ready();
        else this.#line = this.#typing(buffer);
        return;
      }
      this.#open = { line: this.#line.trim() };
      if (this.#open.line) this.typed.push(this.#open);
    }
    if (waitingForLine(this.#memory, PROMPT_BUFFER)) this.#finish(this.#open);
    else if (this.#frame++ % LOOK_EVERY === 0) this.#watch();
  }

  #watch() {
    this.#doing = tapeState(this.#memory);
    if (this.#doing !== 'saving') return;
    this.#saving = true;
    // The tape hears a tone first, so Record is in time if it is down before the file starts.
    const after = bbcText(this.#memory).findLastIndex((row) => row.startsWith('RECORD then RETURN'));
    if (this.#key !== 'record' && bbcText(this.#memory).slice(after + 1).some((row) => row.trim())) this.#missed = true;
  }

  #finish(entry: BbcTyped) {
    if (this.#memory(FAULT_POINTER, 2).some(Boolean)) entry.error = bbcFault(this.#memory).message;
    else if (this.#saving) {
      if (this.#missed || this.#key !== 'record') entry.missed = true;
      else {
        entry.saved = true;
        this.#tape = { bytes: this.machine.export_media(TAPE), name: shownFile(this.#memory) ?? '' };
        this.#wound = false;
      }
    } else if (this.#doing === 'loading') this.#wound = false;
    const tape = this.#saving || this.#doing === 'loading';
    this.#ready(this.#typedAhead());
    if (tape) this.#insert();
  }

  /** How many characters the cursor is past the prompt. */
  #typedAhead(): number {
    const [column, row] = this.#memory(CURSOR, 2);
    if (!bbcText(this.#memory)[row]?.startsWith('>')) return 0;
    return Math.max(0, column - this.#memory(WINDOW_LEFT, 1)[0] - 1);
  }

  /** At its prompt, so what is in its memory can be read or changed. */
  get atPrompt(): boolean { return !this.off && !this.#open; }

  /** What has been typed at the prompt since the last RETURN. */
  get line(): string { return this.#line; }

  /** Nothing will change until the learner does something. */
  waiting(): boolean {
    return this.off || !this.#open || this.#doing === 'asking' || (this.#doing === 'searching' && !(this.#key === 'play' && this.#wound));
  }

  view(): BbcSessionView {
    return { off: this.off, busy: !!this.#open, doing: this.#doing, key: this.#key, rewinding: this.#rewinding > 0, program: !this.off && holdsAnyProgram(this.#memory), name: this.#tape?.name, wound: this.#wound, last: this.typed.at(-1) };
  }

  snapshot(): BbcSnapshot {
    return { state: this.machine.save_state(), typed: this.typed.map((entry) => (entry === this.#open ? { ...entry, busy: true } : { ...entry })) };
  }
}
