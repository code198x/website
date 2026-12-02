/** Variables written by the real 48K ROM, read back by name. */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, expect, it } from 'vitest';
import init, { Spectrum } from '@emu198x/zx-spectrum';
import { asPrinted, decodeNumber, readBasicVariable } from './spectrum-basic-variables';

let machine: Spectrum;
const read = (address: number, length: number) => Array.from(machine.readMemory(address, length));
const variable = (name: string) => readBasicVariable(read, name);

beforeAll(async () => {
  const require = createRequire(import.meta.url);
  await init({ module_or_path: await readFile(require.resolve('@emu198x/zx-spectrum/emu198x_spectrum_web_bg.wasm')) });
  machine = Spectrum.createHeadlessBundled();
  machine.runBasic([
    '10 LET a=7',
    '20 LET b=-300',
    '30 LET c=3.25',
    '40 LET d=100000',
    '50 LET e=-0.5',
    '60 LET score=42',
    '70 LET Hi Score=99',
    '80 LET n$="Jo"',
    '90 LET e$=""',
    '100 DIM s(2,3)',
    '110 LET s(2,3)=6: LET s(1,1)=1',
    '120 DIM t$(2,4)',
    '130 LET t$(1)="cat": LET t$(2)="frog"',
    '140 FOR i=1 TO 3: NEXT i',
  ].join('\n'));
  for (let frame = 0; frame < 100; frame++) machine.step();
});
afterAll(() => machine.free());

it('reads numbers in both of the ROM\'s forms', () => {
  expect(variable('a')).toBe(7);
  expect(variable('b')).toBe(-300);
  expect(variable('c')).toBe(3.25);
  expect(variable('d')).toBe(100000);
  // The ROM's decimal conversion stores the literal 0.5 as 7F 7F FF FF FF,
  // a shade under a half; PRINT rounds it back to 0.5.
  expect(variable('e')).toBe(-0.4999999998835847);
  expect(asPrinted(variable('e') as number)).toBe(-0.5);
});

it('reads long names as BASIC matches them, ignoring case and spaces', () => {
  expect(variable('score')).toBe(42);
  expect(variable('SCORE')).toBe(42);
  expect(variable('hiscore')).toBe(99);
  expect(variable('Hi Score')).toBe(99);
});

it('reads strings, including an empty one', () => {
  expect(variable('n$')).toBe('Jo');
  expect(variable('N$')).toBe('Jo');
  expect(variable('e$')).toBe('');
});

it('reads a FOR loop\'s control variable after the loop', () => {
  expect(variable('i')).toBe(4);
});

it('reads numeric and character arrays', () => {
  expect(variable('s()')).toEqual({ dims: [2, 3], values: [1, 0, 0, 0, 0, 6] });
  expect(variable('t$()')).toEqual({ dims: [2, 4], values: ['cat ', 'frog'] });
});

it('keeps kinds apart and reports a missing variable as undefined', () => {
  // n is not n$, and s is not s().
  expect(variable('n')).toBeUndefined();
  expect(variable('s')).toBeUndefined();
  expect(variable('zz')).toBeUndefined();
  expect(variable('q$')).toBeUndefined();
});

it('decodes the 5-byte forms from the manual', () => {
  expect(decodeNumber([0, 0, 1, 0, 0])).toBe(1);
  expect(decodeNumber([0, 0xff, 0xff, 0xff, 0])).toBe(-1);
  // 0.5: exponent $80, mantissa $00 00 00 00 with the implicit top bit.
  expect(decodeNumber([0x80, 0, 0, 0, 0])).toBe(0.5);
  expect(decodeNumber([0x80, 0x80, 0, 0, 0])).toBe(-0.5);
  expect(decodeNumber([0x7f, 0x7f, 0xff, 0xff, 0xff])).toBe(0.4999999998835847);
});

it('rounds as PRINT does, to eight significant figures', () => {
  expect(asPrinted(0.4999999998835847)).toBe(0.5);
  expect(asPrinted(1 / 3)).toBe(0.33333333);
  expect(asPrinted(123456789)).toBe(123456790);
});
