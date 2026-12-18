// A ghost and a brick wall under the Spectrum's colour rule: each square, eight pixels by eight, shows two colours.
// The ghost's grid is our own drawing. Row 0 is the top of its head.
const ghostRows = [
  '.....######.....',
  '...##########...',
  '..############..',
  '.#########..###.',
  '.#########..###.',
  '################',
  '################',
  '#########...####',
  '################',
  '################',
  '################',
  '################',
  '################',
  '#####.#####.####',
  '.###...###...##.',
  '..#.....#.....#.',
];

export const CELL = 8;
export const columns = 9;
export const rows = 5;
/** One pixel short of the wall: the next step right is the first that clashes. */
export const start = [24, 16] as const;
export const limits = { x: [0, columns * CELL - 16], y: [0, rows * CELL - 16] } as const;

export type Colour = 'black' | 'white' | 'red';
export type Winner = 'white' | 'red';

/** Three squares wide and four tall, in two offset courses to a square. */
function brick(x: number, y: number) {
  if (x < 5 * CELL || x >= 8 * CELL || y < CELL) return false;
  return y % 4 !== 3 && x % 8 !== (y % 8 < 4 ? 0 : 4);
}

/** What each pixel would be with no limit. The ghost stands in front, so the wall shows only around it. */
function wanted(ghostX: number, ghostY: number, x: number, y: number): Colour {
  const row = ghostRows[y - ghostY];
  if (row?.[x - ghostX] === '#') return 'white';
  // Its eye and mouth are holes in the ghost, not windows onto the bricks.
  if (row && x > ghostX + row.indexOf('#') && x < ghostX + row.lastIndexOf('#') && y - ghostY < 13) return 'black';
  return brick(x, y) ? 'red' : 'black';
}

/**
 * The picture the Spectrum can show. A square that wants all three colours
 * has a place for only two, so the winner's colour takes over the other's.
 */
export function picture(ghostX: number, ghostY: number, winner: Winner) {
  const loser: Winner = winner === 'white' ? 'red' : 'white';
  const pixels: Record<Winner, [number, number][]> = { white: [], red: [] };
  const clashes: [number, number][] = [];
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const square: [number, number, Colour][] = [];
    for (let y = row * CELL; y < (row + 1) * CELL; y++) for (let x = column * CELL; x < (column + 1) * CELL; x++)
      square.push([x, y, wanted(ghostX, ghostY, x, y)]);
    const clash = new Set(square.map(([, , colour]) => colour)).size > 2;
    if (clash) clashes.push([column, row]);
    for (const [x, y, colour] of square) if (colour !== 'black') pixels[clash && colour === loser ? winner : colour].push([x, y]);
  }
  return { ...pixels, clashes };
}
