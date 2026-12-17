import { describe, expect, it } from 'vitest';
import { CELL, limits, picture, start } from './colour-clash';

/** The colours lit in each square, for checking against the two-colour limit. */
function squares({ white, red }: ReturnType<typeof picture>) {
  const found = new Map<string, { colours: Set<string>; lit: number }>();
  for (const [colour, pixels] of Object.entries({ white, red })) for (const [x, y] of pixels) {
    const key = `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
    const square = found.get(key) ?? { colours: new Set(), lit: 0 };
    square.colours.add(colour);
    square.lit++;
    found.set(key, square);
  }
  return found;
}

describe('the ghost and the wall', () => {
  it('starts clear of the wall, with nothing clashing', () => {
    expect(picture(...start, 'white').clashes).toEqual([]);
  });

  it('changes a whole square when the ghost moves one pixel into it', () => {
    const before = picture(24, 16, 'white');
    const after = picture(25, 16, 'white');
    expect(before.clashes).toEqual([]);
    expect(after.clashes).toEqual([[5, 2], [5, 3]]);
    expect(before.red.length - after.red.length).toBeGreaterThan(50);
  });

  it('never shows a square more than two colours, wherever the ghost stands', () => {
    for (const winner of ['white', 'red'] as const)
      for (let x = limits.x[0]; x <= limits.x[1]; x++) for (let y = limits.y[0]; y <= limits.y[1]; y++)
        for (const { colours, lit } of squares(picture(x, y, winner)).values())
          expect(colours.size + (lit < CELL * CELL ? 1 : 0)).toBeLessThanOrEqual(2);
  });

  it('keeps every pixel lit, and lets the choice decide only the colour', () => {
    const white = picture(34, 14, 'white');
    const red = picture(34, 14, 'red');
    const lit = (p: typeof white) => [...p.white, ...p.red].map(String).sort();
    expect(lit(white)).toEqual(lit(red));
    expect(white.clashes).toEqual(red.clashes);
    expect(white.white.length).toBeGreaterThan(red.white.length);
  });

  it('gives the colours back when the ghost leaves', () => {
    picture(30, 16, 'red');
    const { white, red, clashes } = picture(...start, 'red');
    expect(clashes).toEqual([]);
    expect(red.every(([x]) => x >= 40)).toBe(true);
    expect(white.every(([x]) => x < 40)).toBe(true);
  });
});
