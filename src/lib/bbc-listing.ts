/** Reads a BBC BASIC program back out of the machine as text: what LIST shows. */
import { keywordNames, type Memory } from './bbc-memory';

/** BASIC II's PAGE, held as its high byte. */
const PAGE_HIGH = 0x18;
const LINE_START = 0x0d;
/** A line number after GOTO and the like: a token, then the number in three bytes. */
const LINE_NUMBER = 0x8d;
const QUOTE = 0x22;
/** The rest of the line after these is kept as typed. */
const DATA = 0xdc;
const REM = 0xf4;
/** HIMEM, LOMEM, PAGE, PTR and TIME have a second token for when they are being set. */
const SETTING = { from: 0xcf, to: 0xd3, apart: 0x40 };

/** The program's bytes, from its first line to its end marker. Undefined if it isn't whole, as while a line is going in. */
export function storedProgram(memory: Memory): Uint8Array | undefined {
  const page = memory(PAGE_HIGH, 1)[0] << 8;
  const bytes = memory(page, 0x8000 - page);
  for (let at = 0; at + 1 < bytes.length;) {
    if (bytes[at] !== LINE_START) return undefined;
    if (bytes[at + 1] & 0x80) return bytes.slice(0, at + 2);
    if (bytes[at + 3] < 4) return undefined;
    at += bytes[at + 3];
  }
  return undefined;
}

/** A stored program as a listing. The keywords' names come from the BASIC ROM. */
export function listProgram(memory: Memory, program: Uint8Array): string {
  const names = keywordNames(memory);
  const lines: string[] = [];
  for (let at = 0; !(program[at + 1] & 0x80); at += program[at + 3]) {
    // LIST lines the numbers up in five columns.
    let text = String((program[at + 1] << 8) | program[at + 2]).padStart(5);
    let quoted = false;
    let asTyped = false;
    for (let place = at + 4; place < at + program[at + 3]; place++) {
      const byte = program[place];
      if (byte === QUOTE) quoted = !quoted;
      if (byte < 0x80 || quoted || asTyped) text += String.fromCharCode(byte);
      else if (byte === LINE_NUMBER) {
        const [top, low, high] = program.slice(place + 1, place + 4);
        text += (((top << 4) & 0xc0) ^ high) << 8 | (((top << 2) & 0xc0) ^ low);
        place += 3;
      } else {
        text += names.get(byte) ?? (byte >= SETTING.from && byte <= SETTING.to ? names.get(byte - SETTING.apart) : undefined) ?? '?';
        asTyped = byte === REM || byte === DATA;
      }
    }
    lines.push(text);
  }
  return lines.length ? `${lines.join('\n')}\n` : '';
}
