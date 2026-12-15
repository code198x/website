import { describe, expect, it } from 'vitest';
import { gameRockBox, gameShipBoxes, inspect, walk } from './meteor-storm-collision';

describe('Meteor Storm collision walkthrough', () => {
  it('gives a witness for every pair of rules on a one-pixel path', () => {
    const observed = walk.map(([x, y]) => {
      const { box, game, shared } = inspect(x, y);
      return [box, game, shared.length];
    });
    expect(observed).toEqual([
      [true, false, 1], // The game forgives a one-pixel graze.
      [true, false, 0], // Only the bounding box hits.
      [true, true, 0],  // The game hits before opaque pixels touch.
      [true, true, 4],
    ]);
    for (let i = 1; i < walk.length; i++) {
      const [x, y] = walk[i]!;
      const [prevX, prevY] = walk[i - 1]!;
      expect(Math.abs(x - prevX) + Math.abs(y - prevY)).toBe(1);
    }
  });

  it('draws the game rule as boxes that hit at the same offsets', () => {
    for (let x = -40; x <= 40; x++) for (let y = -40; y <= 40; y++) {
      const overlap = gameShipBoxes.some(s => gameRockBox.left + x <= s.right && gameRockBox.right + x >= s.left
        && gameRockBox.top + y <= s.bottom && gameRockBox.bottom + y >= s.top);
      expect(overlap, `offset ${x}, ${y}`).toBe(inspect(x, y).game);
    }
  });

  it('agrees when the sprites are apart', () => {
    expect(inspect(26, 16)).toEqual({ box: false, game: false, shared: [] });
  });
});
