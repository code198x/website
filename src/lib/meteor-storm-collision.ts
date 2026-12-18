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

/* What each rule's verdict rests on, to draw on the picture: where the two
   areas meet, or the shortest way across the gap between them. */
export type Gap = { from: Point; to: Point; across: number; down: number };
export type Reason = { meet: Bounds | null; gap: Gap | null };

const moved = (b: Bounds, dx: number, dy: number): Bounds => ({ left: b.left + dx, top: b.top + dy, right: b.right + dx, bottom: b.bottom + dy });

/** The rectangle two boxes share, or null. Edges are inclusive, as pixels are. */
export function overlap(a: Bounds, b: Bounds): Bounds | null {
  const meet = { left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) };
  return meet.left <= meet.right && meet.top <= meet.bottom ? meet : null;
}

/**
 * The empty pixels between two boxes that don't overlap, and a line across them
 * from edge to edge. Boxes that touch get the edge they share instead.
 */
export function gap(a: Bounds, b: Bounds): Gap {
  // One axis: the facing edges and the pixels between them, or the stretch both cover.
  const axis = (lowA: number, highA: number, lowB: number, highB: number) => {
    if (highA < lowB) return { from: highA + 1, to: lowB, apart: lowB - highA - 1, shared: null };
    if (highB < lowA) return { from: lowA, to: highB + 1, apart: lowA - highB - 1, shared: null };
    const [low, high] = [Math.max(lowA, lowB), Math.min(highA, highB) + 1];
    return { from: (low + high) / 2, to: (low + high) / 2, apart: 0, shared: [low, high] as const };
  };
  const x = axis(a.left, a.right, b.left, b.right);
  const y = axis(a.top, a.bottom, b.top, b.bottom);
  if (!x.apart && !y.apart) {
    if (x.shared && !y.shared) return { from: [x.shared[0], y.from], to: [x.shared[1], y.from], across: 0, down: 0 };
    if (y.shared && !x.shared) return { from: [x.from, y.shared[0]], to: [x.from, y.shared[1]], across: 0, down: 0 };
  }
  return { from: [x.from, y.from], to: [x.to, y.to], across: x.apart, down: y.apart };
}

/** The ship's and rock's nearest pixels, centre to centre, and how many empty pixels lie between them. */
export function nearest(dx: number, dy: number): Gap {
  let best: Gap | null = null, bestDistance = Infinity;
  for (const [sx, sy] of ship) for (const [rx, ry] of rock) {
    const [x, y] = [rx + dx, ry + dy];
    const distance = (x - sx) ** 2 + (y - sy) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { from: [sx + .5, sy + .5], to: [x + .5, y + .5], across: Math.max(0, Math.abs(x - sx) - 1), down: Math.max(0, Math.abs(y - sy) - 1) };
    }
  }
  return best!;
}

/** For each rule, where its two areas meet, or the gap it found between them. */
export function reasons(dx: number, dy: number): Record<'box' | 'game' | 'pixels', Reason> {
  const pair = (a: Bounds, b: Bounds): Reason => {
    const rockAt = moved(b, dx, dy);
    const meet = overlap(a, rockAt);
    return { meet, gap: meet ? null : gap(a, rockAt) };
  };
  const shared = inspect(dx, dy).shared.length > 0;
  return { box: pair(shipBox, rockBox), game: pair(gameShipBox, gameRockBox), pixels: { meet: null, gap: shared ? null : nearest(dx, dy) } };
}

/** One sentence on why a rule said what it did. */
export function because(rule: 'box' | 'game' | 'pixels', dx: number, dy: number): string {
  const { meet, gap: apart } = reasons(dx, dy)[rule];
  const what = { box: 'The boxes', game: 'The smaller boxes', pixels: 'The nearest' }[rule];
  const plural = (n: number) => `${n} pixel${n === 1 ? '' : 's'}`;
  const distance = (g: Gap) => {
    if (!g.across && !g.down) return rule === 'pixels' ? 'No pixel is shared, though two touch.' : `${what} touch, but don’t overlap.`;
    const by = g.across && g.down ? `${plural(g.across)} across and ${g.down} down` : plural(g.across || g.down);
    return `${rule === 'pixels' ? 'No pixel is shared. ' : ''}${what} miss by ${by}.`;
  };
  if (rule === 'pixels') {
    const count = inspect(dx, dy).shared.length;
    return count ? `${count === 1 ? 'One pixel belongs' : `${count} pixels belong`} to both.` : distance(apart!);
  }
  if (meet) {
    const [w, h] = [meet.right - meet.left + 1, meet.bottom - meet.top + 1];
    return `${what} overlap by ${w} × ${h} pixel${w * h === 1 ? '' : 's'}.`;
  }
  return distance(apart!);
}
