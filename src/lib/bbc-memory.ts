/**
 * Reads what a BASIC program did on a BBC Micro Model B, from its memory.
 *
 * MOS 1.20 and BASIC II keep their workspace at fixed addresses, which is why
 * bbc-firmware.ts accepts those versions and no others. The MOS's are in Bray,
 * Dickens and Holmes, *The Advanced User Guide for the BBC Micro* (1983), and
 * BASIC's in Plumbley, *The BASIC ROM User Guide* (1984). Each reading here is
 * tried against the real ROMs in bbc-run.test.ts. Nothing here changes the
 * machine.
 */

export type Memory = (address: number, length: number) => Uint8Array;

/** The BBC's colours by number, as `VDU 19` takes them. Eight more, from 8, flash between a pair. */
export const BBC_COLOURS = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'] as const;

export interface BbcCell {
  /** The character shown: a space for a blank cell, undefined for a pattern that isn't in the character set. */
  character: string | undefined;
  /** The colour of the character, or undefined in a blank cell. */
  ink: number | undefined;
  paper: number;
}

/** The error a BASIC program stopped with. */
export interface BbcReport {
  /** The number `ERR` gives. */
  code: number;
  message: string;
  /** The line `ERL` gives. */
  line: number;
}

/** A note one of the sound channels is playing. */
export interface BbcTone {
  /** As `SOUND` takes them: 0 is noise, 1 to 3 are tones. */
  channel: number;
  /** 1 to 15, louder upwards: what `SOUND` takes as -1 to -15. */
  loudness: number;
  pitch: number;
}

const MODE = 0x0355;
const SCREEN_START = 0x0350;
const PALETTE = 0x036f;
const TEXT_POINTER = 0x0b;
const ERL = 0x08;
const FAULT = 0xfd;
const FONT = 0xc000;
/** Where `VDU 23` puts the shapes of characters 224 to 255. */
const SOFT_FONT = 0x0c00;
const KEYWORDS = 0x8071;

const word = (memory: Memory, address: number) => {
  const [low, high] = memory(address, 2);
  return low | (high << 8);
};

interface Layout { columns: number; rows: number; bits: 1 | 2 | 4; from: number }
/** Each bitmap mode's text grid, bits a pixel, and the bottom of its screen memory. */
const LAYOUTS: Layout[] = [
  { columns: 80, rows: 32, bits: 1, from: 0x3000 },
  { columns: 40, rows: 32, bits: 2, from: 0x3000 },
  { columns: 20, rows: 32, bits: 4, from: 0x3000 },
  { columns: 80, rows: 25, bits: 1, from: 0x4000 },
  { columns: 40, rows: 32, bits: 1, from: 0x5800 },
  { columns: 20, rows: 32, bits: 2, from: 0x5800 },
  { columns: 40, rows: 25, bits: 1, from: 0x6000 },
];
const TOP_OF_SCREEN = 0x8000;
const TELETEXT = { columns: 40, rows: 25, from: 0x7c00 };

export const bbcMode = (memory: Memory): number => memory(MODE, 1)[0];

/** The eight logical colours in one row of a cell, left to right. */
function pixels(bytes: Uint8Array, row: number, bits: 1 | 2 | 4): number[] {
  const across = 8 / bits;
  const row8: number[] = [];
  for (let part = 0; part < bits; part++) {
    const byte = bytes[part * 8 + row];
    for (let pixel = 0; pixel < across; pixel++) {
      // A pixel's bits are spread through the byte, the highest first.
      let colour = 0;
      for (let bit = 0; bit < bits; bit++) colour = (colour << 1) | ((byte >> (7 - pixel - bit * across)) & 1);
      row8.push(colour);
    }
  }
  return row8;
}

/** Every character cell on a bitmap screen, or a MODE 7 screen's characters, by row and column. */
export function bbcScreen(memory: Memory): BbcCell[][] {
  const mode = bbcMode(memory);
  const start = word(memory, SCREEN_START);
  if (mode === 7) {
    const { columns, rows, from } = TELETEXT;
    const screen = memory(from, TOP_OF_SCREEN - from);
    return Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column) => {
      const code = screen[(start - from + row * columns + column) % screen.length] & 0x7f;
      // Below 32 is a control code, which shows as a blank.
      return { character: code < 32 ? ' ' : String.fromCharCode(code), ink: undefined, paper: 0 };
    }));
  }
  const { columns, rows, bits, from } = LAYOUTS[mode];
  const screen = memory(from, TOP_OF_SCREEN - from);
  const palette = memory(PALETTE, 16);
  const shapes = characterShapes(memory);
  const size = bits * 8;
  return Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column) => {
    const at = start - from + (row * columns + column) * size;
    const bytes = Uint8Array.from({ length: size }, (_, offset) => screen[(at + offset) % screen.length]);
    const grid = Array.from({ length: 8 }, (_, line) => pixels(bytes, line, bits));
    const used = [...new Set(grid.flat())];
    if (used.length === 1) return { character: ' ', ink: undefined, paper: palette[used[0]] };
    for (const ink of used.length === 2 ? used : []) {
      const shape = grid.map((line) => line.reduce((byte, colour) => (byte << 1) | Number(colour === ink), 0)).join();
      const character = shapes.get(shape);
      if (character) return { character, ink: palette[ink], paper: palette[used.find((colour) => colour !== ink)!] };
    }
    return { character: undefined, ink: undefined, paper: palette[grid[0][0]] };
  }));
}

/** The machine's own character shapes: the ROM's, and the ones a program has made. */
function characterShapes(memory: Memory): Map<string, string> {
  const shapes = new Map<string, string>();
  const add = (from: number, first: number, count: number) => {
    const bytes = memory(from, count * 8);
    for (let place = 0; place < count; place++) {
      const shape = bytes.slice(place * 8, place * 8 + 8);
      // Text wins where a program has made a shape the ROM already has.
      if (shape.some((line) => line) && !shapes.has(shape.join())) shapes.set(shape.join(), String.fromCharCode(first + place));
    }
  };
  add(FONT, 32, 95);
  add(SOFT_FONT, 224, 32);
  return shapes;
}

/** Text on the screen, one string per row; `�` stands for a pattern that isn't a character. */
export const bbcText = (memory: Memory): string[] =>
  bbcScreen(memory).map((row) => row.map((cell) => cell.character ?? '�').join(''));

/**
 * A BASIC variable's value: `n%`, `score`, `n$`, or a resident integer such as
 * `A%`. Undefined if the program has made no such variable.
 *
 * Variables sit in a linked list for each first character. An entry is the
 * next entry's address, the rest of the name ended by a zero, then the value.
 */
export function bbcVariable(memory: Memory, name: string): number | string | undefined {
  if (!/^([A-Za-z_][A-Za-z0-9_]*[%$]?|@%)$/.test(name)) throw new Error(`"${name}" isn't a BBC BASIC variable a check can read`);
  if (/^[@A-Z]%$/.test(name)) return int32(memory(0x0400 + 4 * (name.charCodeAt(0) - 0x40), 4));
  const rest = name.slice(1);
  let entry = word(memory, 0x0400 + 2 * name.charCodeAt(0));
  // A damaged list could lead round in a circle; no program has this many names.
  for (let steps = 0; entry > 0xff && steps < 4096; steps++) {
    const found = memory(entry + 2, rest.length + 1);
    if (found[rest.length] === 0 && [...rest].every((letter, at) => found[at] === letter.charCodeAt(0))) {
      const value = entry + 2 + rest.length + 1;
      if (name.endsWith('%')) return int32(memory(value, 4));
      if (name.endsWith('$')) {
        const [low, high, , length] = memory(value, 4);
        return length ? text(memory(low | (high << 8), length)) : '';
      }
      return real(memory(value, 5));
    }
    entry = word(memory, entry);
  }
  return undefined;
}

const text = (bytes: Uint8Array) => String.fromCharCode(...bytes);
const int32 = (bytes: Uint8Array) => bytes[0] | (bytes[1] << 8) | (bytes[2] << 16) | (bytes[3] << 24);

/** BASIC II's five-byte number: an exponent, then a fraction whose top bit, always 1, holds the sign. */
function real([exponent, first, ...others]: Uint8Array): number {
  if (!exponent && !first && others.every((byte) => !byte)) return 0;
  const fraction = [first | 0x80, ...others].reduce((sum, byte) => sum * 256 + byte, 0) / 2 ** 32;
  return (first & 0x80 ? -1 : 1) * fraction * 2 ** (exponent - 128);
}

/** Whether BASIC is back at its prompt: it is then reading its line buffer, not the program. */
export const bbcStopped = (memory: Memory): boolean => memory(TEXT_POINTER + 1, 1)[0] === 0x07;

/** The error the program stopped with; undefined if it is still running or ended without one. */
export function bbcReport(memory: Memory): BbcReport | undefined {
  const line = word(memory, ERL);
  if (!bbcStopped(memory) || !line) return undefined;
  return { ...bbcFault(memory), line };
}

/** Where the MOS keeps the address of the last error. Cleared, it says whether a line typed at the prompt gave one. */
export const FAULT_POINTER = FAULT;

/** The last error, whether a program or a line typed at the prompt gave it. */
export function bbcFault(memory: Memory): { code: number; message: string } {
  const bytes = memory(word(memory, FAULT), 64);
  const end = bytes.indexOf(0, 1);
  const names = keywordNames(memory);
  const message = [...bytes.slice(1, end < 0 ? undefined : end)]
    .map((byte) => (byte < 0x80 ? String.fromCharCode(byte) : names.get(byte) ?? '?')).join('');
  return { code: bytes[0], message };
}

/** BASIC's keywords by token, from the ROM: its messages are stored with their keywords shortened. */
export function keywordNames(memory: Memory): Map<number, string> {
  const table = memory(KEYWORDS, 0x300);
  const names = new Map<number, string>();
  let at = 0;
  while (at < table.length) {
    let name = '';
    while (table[at] < 0x80 && at < table.length) name += String.fromCharCode(table[at++]);
    if (!/^[A-Z(]+\$?\(?$/.test(name)) break;
    names.set(table[at], name);
    at += 2;
  }
  return names;
}

/** The notes sounding now, from the MOS's sound workspace. */
export function bbcTones(memory: Memory): BbcTone[] {
  const loud = memory(0x0808, 4);
  const pitches = memory(0x0830, 4);
  return [0, 1, 2, 3].flatMap((channel) => {
    // Held as eighths below full, signed; a resting channel reads below nothing.
    const loudness = Math.round((((loud[channel] << 24) >> 24) + 57) / 8);
    return loudness > 0 ? [{ channel, loudness, pitch: pitches[channel] }] : [];
  });
}
