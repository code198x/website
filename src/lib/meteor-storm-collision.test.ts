import { describe, expect, it } from 'vitest';
import { because, gameRockBox, gameShipBox, gap, inspect, overlap, reasons, walk } from './meteor-storm-collision';

describe('Meteor Storm collision walkthrough', () => {
  it('gives a witness for every pair of rules on a one-pixel path', () => {
    const observed = walk.map(([x, y]) => {
      const { box, game, shared } = inspect(x, y);
      return [box, game, shared.length];
    });
    expect(observed).toEqual([
      [true, false, 1], // The game forgives a one-pixel graze.
      [true, false, 0], // Only the bounding box hits.
      [true, true, 1],
      [true, true, 0],  // The game hits although no pixels touch.
    ]);
    for (let i = 1; i < walk.length; i++) {
      const [x, y] = walk[i]!;
      const [prevX, prevY] = walk[i - 1]!;
      expect(Math.abs(x - prevX) + Math.abs(y - prevY)).toBe(1);
    }
  });

  it('draws the game rule as boxes that hit at the same offsets', () => {
    for (let x = -40; x <= 40; x++) for (let y = -40; y <= 40; y++) {
      const overlap = gameRockBox.left + x <= gameShipBox.right && gameRockBox.right + x >= gameShipBox.left
        && gameRockBox.top + y <= gameShipBox.bottom && gameRockBox.bottom + y >= gameShipBox.top;
      expect(overlap, `offset ${x}, ${y}`).toBe(inspect(x, y).game);
    }
  });

  it('agrees when the sprites are apart', () => {
    expect(inspect(26, 18)).toEqual({ box: false, game: false, shared: [] });
  });
});

describe('why each rule decided as it did', () => {
  it('finds the overlap or the gap between two boxes', () => {
    const a = { left: 0, top: 0, right: 3, bottom: 3 };
    expect(overlap(a, { left: 2, top: 3, right: 6, bottom: 6 })).toEqual({ left: 2, top: 3, right: 3, bottom: 3 });
    expect(overlap(a, { left: 4, top: 0, right: 6, bottom: 3 })).toBeNull();
    expect(gap(a, { left: 6, top: 1, right: 8, bottom: 2 })).toEqual({ from: [4, 2], to: [6, 2], across: 2, down: 0 });
    // Touching boxes: the edge they share, so there is something to see.
    expect(gap(a, { left: 4, top: 1, right: 6, bottom: 6 })).toEqual({ from: [4, 1], to: [4, 4], across: 0, down: 0 });
    expect(gap(a, { left: 2, top: 4, right: 6, bottom: 6 })).toEqual({ from: [2, 4], to: [4, 4], across: 0, down: 0 });
  });

  it('marks something for every verdict: a meeting for a hit, a gap for a miss', () => {
    for (const [x, y] of [...walk, [0, -12], [-20, 0], [20, 12]] as const) {
      const verdicts = inspect(x, y);
      const why = reasons(x, y);
      expect(Boolean(why.box.meet), `box at ${x}, ${y}`).toBe(verdicts.box);
      expect(Boolean(why.game.meet), `game at ${x}, ${y}`).toBe(verdicts.game);
      expect(why.pixels.gap === null, `pixels at ${x}, ${y}`).toBe(verdicts.shared.length > 0);
    }
  });

  it('says why, in words, at each step of the walk', () => {
    const [first, second] = walk;
    expect(because('pixels', ...first)).toBe('One pixel belongs to both.');
    expect(because('game', ...first)).toBe('The smaller boxes touch, but don’t overlap.');
    expect(because('box', ...first)).toMatch(/^The boxes overlap by \d+ × \d+ pixels?\.$/);
    expect(because('pixels', ...second)).toBe('No pixel is shared, though two touch.');
    expect(because('box', 0, -14)).toBe('The boxes miss by 3 pixels.');
    expect(because('box', 26, 18)).toBe('The boxes miss by 6 pixels across and 3 down.');
    expect(because('pixels', 0, -14)).toBe('No pixel is shared. The nearest miss by 3 pixels.');
  });
});
