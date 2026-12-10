/** What Meet Assembly's checks share: the supplied character, and reading a cell of the top row. */
import type { StageMachine } from '../../../lib/course-check';

/** The character the course supplies, top row first. */
export const CHARACTER = [0b00011000, 0b00111100, 0b01111110, 0b11011011, 0b11111111, 0b00111100, 0b01100110, 0b01000010];

export const binary = (byte: number) => byte.toString(2).padStart(8, '0');

/** The eight pixel bytes of a cell in the screen's top row, by column 0–31. Each row is 256 bytes below the last. */
export const cell = (machine: StageMachine, column: number) =>
  Array.from({ length: 8 }, (_, row) => machine.byte(0x4000 + column + row * 0x100));

export const same = (a: number[], b: number[]) => a.length === b.length && a.every((byte, place) => byte === b[place]);

/** How many pixels are lit in some bytes. */
export const lit = (bytes: number[]) => bytes.reduce((total, byte) => total + binary(byte).replaceAll('0', '').length, 0);
