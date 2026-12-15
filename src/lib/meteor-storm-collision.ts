// Normal ship and medium rock, shift 0, from Code198x code-samples e82785e.
// https://github.com/code198x/code-samples/blob/e82785e739fc4dd4d5a71e74565a505bfb53ed91/sinclair-zx-spectrum/assembly/meteor-storm/art-prototype/assets.inc
const shipRows = [0x001800, 0x001800, 0x003C00, 0x002400, 0x006600, 0x007E00, 0x00FF00, 0x01FF80, 0x03DBC0, 0x07DBE0, 0x0FDBF0, 0x0E7E70, 0x0C3C30, 0x081810, 0x000000, 0x000000];
const rockRows = [0x003800, 0x01FF00, 0x03FF80, 0x07FFE0, 0x0F17D0, 0x0F03A0, 0x07E750, 0x03FAA0, 0x01F540, 0x006A80, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000];

// Box rules and coordinates match the prototype's verification/boxes.py.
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
export const walk = [[10, -1], [11, -1], [11, 0], [11, 1]] as const;
export const limits = { x: [-20, 20], y: [-14, 14] } as const;
const shipY = 160;
const reach = 12;
const nose = 7;
const top = 154 - shipY;
const wing = 160 - shipY;
const bottom = 172 - shipY;

export const gameZones = [
  { left: 1 - nose, right: nose - 1, top, bottom: wing - 1 },
  { left: 1 - reach, right: reach - 1, top: wing, bottom: bottom - 1 },
];

// The same rule drawn as boxes, one in the rock and two in the ship, so a
// picture can show it where the sprites are. An overlap with either ship box
// is a hit at exactly the offsets gameZones gives (see the test).
export const gameRockBox: Bounds = { left: 6, top: 2, right: 17, bottom: 6 };
export const gameShipBoxes: readonly Bounds[] = [
  { left: 11, top: 0, right: 12, bottom: 5 },
  { left: 6, top: 6, right: 17, bottom: 13 },
];

const shipPixels = new Set(ship.map(([x, y]) => `${x},${y}`));

export function inspect(dx: number, dy: number) {
  const box = rockBox.left + dx <= shipBox.right && rockBox.right + dx >= shipBox.left
    && rockBox.top + dy <= shipBox.bottom && rockBox.bottom + dy >= shipBox.top;
  const game = gameZones.some(r => r.left <= dx && dx <= r.right && r.top <= dy && dy <= r.bottom);
  const shared = rock.map(([x, y]) => [x + dx, y + dy] as const)
    .filter(([x, y]) => shipPixels.has(`${x},${y}`));
  return { box, game, shared };
}

export function pixelPath(points: readonly Point[]) {
  return points.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('');
}
