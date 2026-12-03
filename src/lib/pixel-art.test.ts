import { describe, expect, it } from 'vitest';
import { PixelArt } from './pixel-art';

const red = [215, 0, 0, 255] as const;

describe('PixelArt', () => {
  it('starts filled and reads back what was set', () => {
    const art = new PixelArt(3, 2, [0, 0, 0, 255]);
    expect(art.pixel(2, 1)).toEqual([0, 0, 0, 255]);
    expect(art.set(2, 1, red)).toBe(true);
    expect(art.pixel(2, 1)).toEqual([...red]);
    expect(art.pixel(1, 1)).toEqual([0, 0, 0, 255]);
  });

  it('ignores pixels off the edge and repeats of the same colour', () => {
    const art = new PixelArt(2, 2);
    expect(art.set(2, 0, red)).toBe(false);
    expect(art.set(-1, 0, red)).toBe(false);
    art.set(0, 0, red);
    expect(art.set(0, 0, red)).toBe(false);
  });

  it('undoes a whole stroke at once, and keeps no step for a stroke that changed nothing', () => {
    const art = new PixelArt(4, 1);
    const before = new Uint8Array(art.rgba);
    art.begin();
    art.set(0, 0, red);
    art.set(1, 0, red);
    art.end();
    art.begin();
    art.set(0, 0, red);
    art.end();
    expect(art.canUndo).toBe(true);
    expect(art.undo()).toBe(true);
    expect(art.rgba).toEqual(before);
    expect(art.canUndo).toBe(false);
    expect(art.undo()).toBe(false);
  });

  it('replaces pixels as one undoable step and refuses another size', () => {
    const art = new PixelArt(2, 1);
    const other = new PixelArt(2, 1, red);
    art.replace(other);
    expect(art.pixel(1, 0)).toEqual([...red]);
    other.set(1, 0, [0, 0, 0, 255]);
    expect(art.pixel(1, 0)).toEqual([...red]);
    art.undo();
    expect(art.pixel(1, 0)).toEqual([0, 0, 0, 255]);
    expect(() => art.replace(new PixelArt(1, 2))).toThrow(/2×1/);
  });

  it('copies on from(), so the copy is independent', () => {
    const art = new PixelArt(1, 1);
    const copy = PixelArt.from(art);
    copy.set(0, 0, red);
    expect(art.pixel(0, 0)).toEqual([0, 0, 0, 255]);
  });
});
