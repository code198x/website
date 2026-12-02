/**
 * Sinclair BASIC variables, read from a 48K's memory.
 *
 * The ROM keeps them between the system variables VARS and E_LINE, ending
 * with $80. Each starts with a byte whose top three bits give its kind and
 * whose low five give its first letter (a = 1). The layouts are those of the
 * ZX Spectrum BASIC manual, chapter 24, "The memory".
 */

export type BasicValue = number | string | BasicArray;
export interface BasicArray {
  /** Dimensions as declared by DIM, outermost first. */
  dims: number[];
  /** Elements in the order the ROM stores them, last subscript fastest. For a
   *  character array each element is one row: the last dimension's characters. */
  values: (number | string)[];
}

type Read = (address: number, length: number) => number[];

const VARS = 23627;
const word = (read: Read, address: number) => {
  const [low, high] = read(address, 2);
  return low | (high << 8);
};

/** The value of a Spectrum 5-byte number. */
export function decodeNumber(bytes: number[]): number {
  const [exponent, b1, b2, b3, b4] = bytes;
  if (exponent === 0) {
    // Small integer form: 0, sign byte (0 or $FF), value low, value high, 0.
    const value = b2 | (b3 << 8);
    return b1 === 0xff ? value - 0x10000 : value;
  }
  const negative = (b1 & 0x80) !== 0;
  // The top mantissa bit is implicitly 1; the stored bit holds the sign.
  const mantissa = (((b1 | 0x80) * 2 ** 24) + (b2 << 16) + (b3 << 8) + b4) / 2 ** 32;
  const value = mantissa * 2 ** (exponent - 128);
  return negative ? -value : value;
}

/**
 * A number as PRINT shows it: eight significant figures. Compare with this,
 * not exactly: the ROM stores the literal 0.5 as 0.4999999998835847.
 */
export const asPrinted = (value: number) => Number(value.toPrecision(8));

const text = (bytes: number[]) => String.fromCharCode(...bytes);

/**
 * Finds a variable by its BASIC name: `n`, `score`, `n$`, `a()` for the numeric
 * array a, or `a$()` for the character array a$. Names are matched as BASIC
 * matches them, ignoring case and spaces. Undefined if the program has no
 * variable of that name.
 */
export function readBasicVariable(read: Read, name: string): BasicValue | undefined {
  const wanted = name.toLowerCase().replace(/\s+/g, '');
  const array = wanted.endsWith('()');
  const base = array ? wanted.slice(0, -2) : wanted;
  const isString = base.endsWith('$');
  const letters = isString ? base.slice(0, -1) : base;
  if (!/^[a-z][a-z0-9]*$/.test(letters)) throw new Error(`"${name}" isn't a BASIC variable name`);
  if ((isString || array) && letters.length !== 1) return undefined;
  const letter = letters.charCodeAt(0) & 0x1f;

  let at = word(read, VARS);
  for (let guard = 0; guard < 10_000; guard++) {
    const head = read(at, 1)[0];
    if (head === 0x80) return undefined;
    const kind = head >> 5;
    const matches = (head & 0x1f) === letter;
    switch (kind) {
      case 0b011: { // number, one-letter name
        if (matches && !isString && !array && letters.length === 1) return decodeNumber(read(at + 1, 5));
        at += 6;
        break;
      }
      case 0b101: { // number, longer name: later characters follow, the last with bit 7 set
        let end = at + 1;
        const rest: number[] = [];
        for (;;) {
          const byte = read(end++, 1)[0];
          rest.push(byte & 0x7f);
          if (byte & 0x80) break;
        }
        const full = String.fromCharCode(0x60 | (head & 0x1f)) + text(rest).toLowerCase();
        if (!isString && !array && full === letters) return decodeNumber(read(end, 5));
        at = end + 5;
        break;
      }
      case 0b111: { // FOR control variable: value, limit, step, line, statement
        if (matches && !isString && !array && letters.length === 1) return decodeNumber(read(at + 1, 5));
        at += 19;
        break;
      }
      case 0b010: { // string
        const length = word(read, at + 1);
        if (matches && isString && !array) return text(read(at + 3, length));
        at += 3 + length;
        break;
      }
      case 0b100: // numeric array
      case 0b110: { // character array
        const length = word(read, at + 1);
        const characters = kind === 0b110;
        if (matches && array && characters === isString) return readArray(read, at + 3, characters);
        at += 3 + length;
        break;
      }
      default:
        throw new Error(`unrecognised BASIC variable at ${at}: byte ${head}`);
    }
  }
  throw new Error('the BASIC variables area has no end marker');
}

function readArray(read: Read, at: number, characters: boolean): BasicArray {
  const count = read(at, 1)[0];
  const dims = Array.from({ length: count }, (_, i) => word(read, at + 1 + i * 2));
  let element = at + 1 + count * 2;
  const total = dims.reduce((product, size) => product * size, 1);
  const values: (number | string)[] = [];
  if (characters) {
    const row = dims[dims.length - 1];
    for (let i = 0; i < total / row; i++, element += row) values.push(text(read(element, row)));
  } else {
    for (let i = 0; i < total; i++, element += 5) values.push(decodeNumber(read(element, 5)));
  }
  return { dims, values };
}
