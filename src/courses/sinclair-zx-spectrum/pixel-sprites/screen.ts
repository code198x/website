/**
 * What the pixel sprite course's checks know about its pictures, and how they
 * read the Spectrum's screen. The ship and the stars are Meteor Storm's; the
 * same numbers are in each stage's program.
 */
import type { StageMachine } from '../../../lib/course-check';

/** The ship: sixteen rows, each 24 pixels wide, the leftmost pixel in the highest bit. */
export const SHIP = [
  0b000000000001100000000000,
  0b000000000001100000000000,
  0b000000000011110000000000,
  0b000000000010010000000000,
  0b000000000110011000000000,
  0b000000000111111000000000,
  0b000000001111111100000000,
  0b000000011111111110000000,
  0b000000111101101111000000,
  0b000001111101101111100000,
  0b000011111101101111110000,
  0b000011100111111001110000,
  0b000011000011110000110000,
  0b000010000001100000010000,
  0b000000000000000000000000,
  0b000000000000000000000000,
];
export const SHIP_ROW = 160;
export const SHIP_COLUMN = 116;
/** Stage 4's three ships. Their columns' last three bits differ, and no star sits in their bytes. */
export const SHIP_COLUMNS = [77, 116, 187];
/** Eight pixels of the ship's wing, which stages 1 and 2 shift. */
export const WING = 0b11111101;
/** Each star's column and row. */
export const STARS: [number, number][] = [[165, 62], [202, 190], [24, 42], [48, 117], [29, 153], [109, 33], [44, 135], [214, 41], [123, 47], [217, 39], [63, 81], [31, 171], [203, 36], [113, 35], [68, 98], [214, 60], [60, 170], [157, 167], [92, 50], [96, 119], [49, 164], [32, 168], [30, 182], [105, 151], [218, 104], [238, 173], [232, 116], [153, 87], [92, 86], [41, 171], [153, 158], [253, 111], [229, 97], [37, 54], [214, 66], [175, 62], [250, 131], [20, 43], [160, 111], [179, 176], [254, 172], [233, 41], [47, 93], [242, 40], [31, 103], [228, 96], [197, 112], [11, 142], [181, 67], [59, 150], [30, 79], [147, 57], [126, 125], [200, 151], [41, 66], [229, 126]];

/** A pixel as one number, so pixels can be kept in a Set. */
export const pixel = (column: number, row: number) => row * 256 + column;
export const columnOf = (point: number) => point % 256;
export const rowOf = (point: number) => Math.floor(point / 256);
export const starPixels = () => new Set(STARS.map(([column, row]) => pixel(column, row)));

/** Where a row of pixels starts in memory. The rows are not stored in order. */
export const rowAddress = (row: number) => 0x4000 | ((row & 0xc0) << 5) | ((row & 7) << 8) | ((row & 0x38) << 2);

/** Every lit pixel on the screen. */
export function litPixels(machine: StageMachine): Set<number> {
  const lit = new Set<number>();
  for (let row = 0; row < 192; row++) {
    const bytes = machine.bytes(rowAddress(row), 32);
    for (let cell = 0; cell < 32; cell++) {
      for (let bit = 0; bit < 8; bit++) if (bytes[cell] & (0x80 >> bit)) lit.add(pixel(cell * 8 + bit, row));
    }
  }
  return lit;
}

/** The ship's pixels with its left edge at a column. */
export function shipAt(column: number): Set<number> {
  const ship = new Set<number>();
  SHIP.forEach((bits, row) => {
    for (let x = 0; x < 24; x++) if ((bits >> (23 - x)) & 1) ship.add(pixel(column + x, SHIP_ROW + row));
  });
  return ship;
}

export const binary = (byte: number) => byte.toString(2).padStart(8, '0');
/** The pixels of `these` that are not in any of `those`, top to bottom, left to right. */
export const without = (these: Set<number>, ...those: Set<number>[]) =>
  [...these].filter((point) => !those.some((set) => set.has(point))).sort((a, b) => a - b);
