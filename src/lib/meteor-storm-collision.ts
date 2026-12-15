// The ship and the meteor at shift 0, and the rule that decides a hit, from the
// published game. https://github.com/code198x/code-samples/tree/1ac5d9a399f5993d4946d5a7099ca55a6844d510/sinclair-zx-spectrum/assembly/meteor-storm/checkpoints/loading-screen
const shipRows = [0x000000, 0x001800, 0x001800, 0x003C00, 0x003C00, 0x007E00, 0x00FF00, 0x01DB80, 0x03FFC0, 0x07FFE0, 0x0FFFF0, 0x0CFF30, 0x00FF00, 0x006600, 0x004200, 0x000000];
const rockRows = [0x007E00, 0x03FF80, 0x0FDFC0, 0x3F03F0, 0x7F83F8, 0xFFFDFC, 0xF9FFFC, 0xF1F7F8, 0x7FF3F0, 0x1FFFC0, 0x07FF00, 0x00F800];

// The rock moves relative to the ship's frame origin, with down positive.
export type Point = readonly [x: number, y: number];
type Bounds = { left: number; top: number; right: number; bottom: number };

function pixels(rows: readonly number[]): Point[] {
  return rows.flatMap((row, y) => Array.from({ length: 24 }, (_, x) => x)
    .filter(x => (row & (1 << (23 - x))) !== 0).map(x => [x, y] as const));
}

function bounds(p: readonly Point[]): Bounds {
  return {
    left: Math.min(...p.map(([x]) => x)), top: Math.min(...p.map(([, y]) => y)),
    right: Math.max(...p.map(([x]) => x)), bottom: Math.max(...p.map(([, y]) => y)),
  };
}

export const ship = pixels(shipRows);
export const rock = pixels(rockRows);
export const shipBox = bounds(ship);
export const rockBox = bounds(rock);
export const walk = [[11, -7], [12, -7], [12, -6], [13, -6]] as const;
export const limits = { x: [-22, 22], y: [-15, 14] } as const;

/* The game compares the two sprites' positions. With the ship at Y 160 it needs
   a rock from Y 154 to 171, less than 16 pixels to either side. */
const shipY = 160;
const gameHit = (dx: number, dy: number) => shipY + dy >= 154 && shipY + dy < 172 && Math.abs(dx) < 16;

// The same rule as the boxes the game's own comment describes: rows 2 to 9 of
// the rock against rows 3 to 13 of the ship. A test holds the two together.
export const gameRockBox: Bounds = { left: 4, top: 2, right: 19, bottom: 9 };
export const gameShipBox: Bounds = { left: 4, top: 3, right: 19, bottom: 13 };

const shipPixels = new Set(ship.map(([x, y]) => `${x},${y}`));

export function inspect(dx: number, dy: number) {
  const box = rockBox.left + dx <= shipBox.right && rockBox.right + dx >= shipBox.left
    && rockBox.top + dy <= shipBox.bottom && rockBox.bottom + dy >= shipBox.top;
  const game = gameHit(dx, dy);
  const shared = rock.map(([x, y]) => [x + dx, y + dy] as const)
    .filter(([x, y]) => shipPixels.has(`${x},${y}`));
  return { box, game, shared };
}

export function pixelPath(points: readonly Point[]) {
  return points.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('');
}
