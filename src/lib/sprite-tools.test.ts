import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { beforeAll, describe, expect, it } from 'vitest';
import { descale, loadSpriteTools, type Pixels } from './sprite-tools';

beforeAll(async () => {
  const require = createRequire(import.meta.url);
  await loadSpriteTools(await readFile(require.resolve('@build198x/web/build198x_web_bg.wasm')));
});

/** RGBA art whose pixel (x, y) is the colour `colour(x, y)` returns. */
function art(width: number, height: number, colour: (x: number, y: number) => [number, number, number, number]): Pixels {
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) rgba.set(colour(x, y), (y * width + x) * 4);
  }
  return { width, height, rgba };
}

const RED: [number, number, number, number] = [215, 0, 0, 255];
const BLACK: [number, number, number, number] = [0, 0, 0, 255];
const CLEAR: [number, number, number, number] = [0, 0, 0, 0];

/** A 4 × 2 sprite with a red diagonal and one see-through corner. */
const sprite = (x: number, y: number) => (x === 3 && y === 1 ? CLEAR : x === y ? RED : BLACK);

describe('descale', () => {
  it('reduces a 4× export to the sprite, keeping each colour and its alpha', () => {
    const big = art(16, 8, (x, y) => sprite(Math.floor(x / 4), Math.floor(y / 4)));
    const reduced = descale(big, [4, 2]);
    expect(reduced.refused).toBeUndefined();
    if (reduced.refused) return;
    expect([reduced.width, reduced.height, reduced.scale]).toEqual([4, 2, [4, 4]]);
    expect(Uint8Array.from(reduced.rgba)).toEqual(art(4, 2, sprite).rgba);
  });

  it('takes different enlargements across and down', () => {
    const wide = art(8, 6, (x, y) => sprite(Math.floor(x / 2), Math.floor(y / 3)));
    const reduced = descale(wide, [4, 2]);
    expect(reduced.refused).toBeUndefined();
    if (!reduced.refused) expect(reduced.scale).toEqual([2, 3]);
  });

  it('refuses smoothly resized art rather than averaging it', () => {
    const blurred = art(8, 4, (x, y) => (x === 1 && y === 0 ? [107, 0, 0, 255] : sprite(Math.floor(x / 2), Math.floor(y / 2))));
    const reduced = descale(blurred, [4, 2]);
    expect(reduced.refused).toBe('mixed');
    if (reduced.refused === 'mixed') expect(reduced.first).toEqual({ column: 0, row: 0 });
  });
});
