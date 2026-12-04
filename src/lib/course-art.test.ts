import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { beforeAll, describe, expect, it } from 'vitest';
import { artCheck, CheckProblem, colourName, explain, fail, pass } from './course-check';
import { runArtStage, stageArt } from './course-art';
import { PixelArt, type Colour } from './pixel-art';
import { loadSpriteTools, profileOf } from './sprite-tools';

let colour: (index: number) => Colour;
beforeAll(async () => {
  const require = createRequire(import.meta.url);
  await loadSpriteTools(await readFile(require.resolve('@build198x/web/build198x_web_bg.wasm')));
  const palette = profileOf('sinclair-zx-spectrum').palette.colours;
  colour = (index) => {
    const value = Number.parseInt(palette[index].slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255];
  };
});

const stage = (mask = false, width = 8, height = 8) =>
  artCheck({ art: { width, height, mask }, test: () => pass('fine') });

/** Black paper with the given pixels drawn as [x, y, colour]. */
function drawn(width: number, height: number, pixels: [number, number, number][]) {
  const art = new PixelArt(width, height, colour(0));
  for (const [x, y, c] of pixels) art.set(x, y, colour(c));
  return art;
}

/** A mask: black under the given pixels, white elsewhere. */
function masked(width: number, height: number, covered: [number, number][]) {
  const mask = new PixelArt(width, height, colour(7));
  for (const [x, y] of covered) mask.set(x, y, colour(0));
  return mask;
}

describe('stageArt', () => {
  it('reads colours, the mask and the bytes build198x writes', () => {
    const art = stageArt(stage(true), drawn(8, 8, [[0, 0, 2]]), masked(8, 8, [[0, 0]]));
    expect(art.findings).toEqual([]);
    expect(art.colour(0, 0)).toBe(2);
    expect(art.colour(1, 0)).toBe(0);
    expect(art.colour(8, 0)).toBeUndefined();
    expect(art.covers(0, 0)).toBe(true);
    expect(art.covers(1, 0)).toBe(false);
    // Leftmost pixel in bit 7, ink as 1; mask black (cover) as 0; red ink on black paper.
    expect(art.bytes).toEqual({
      bitmap: [0x80, 0, 0, 0, 0, 0, 0, 0],
      mask: [0x7f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff],
      attributes: [0x02],
    });
  });

  it('numbers black 0, not 8, and has no mask to read without one', () => {
    const art = stageArt(stage(), drawn(8, 8, [[0, 0, 8]]));
    expect(art.colour(0, 0)).toBe(0);
    expect(art.covers(0, 0)).toBeUndefined();
  });

  it('gives no bytes while the lint finds something', () => {
    const art = stageArt(stage(), drawn(8, 8, [[0, 0, 2], [1, 0, 5]]));
    expect(art.findings.map((f) => f.rule)).toEqual(['cell-colours']);
    expect(art.bytes).toBeUndefined();
  });

  it('holds the art to the stage’s size', () => {
    const art = stageArt(stage(false, 16, 8), drawn(8, 8, []));
    expect(art.findings.map((f) => f.rule)).toEqual(['size']);
  });
});

describe('explain', () => {
  const finding = (stageArgs: Parameters<typeof stage>, art: PixelArt, mask?: PixelArt) => {
    const [found] = stageArt(stage(...stageArgs), art, mask).findings;
    expect(found, 'the lint should find a problem').toBeDefined();
    return explain(found);
  };

  it('counts a cell’s colours when there are too many', () => {
    expect(finding([], drawn(8, 8, [[0, 0, 2], [1, 0, 5]])))
      .toBe('Cell 0,0 uses 3 colours: black, red and cyan. Each 8×8 cell can show only two.');
  });

  it('says when a cell mixes bright and normal colours', () => {
    const art = new PixelArt(16, 8, colour(1));
    art.set(9, 0, colour(10));
    expect(finding([false, 16, 8], art))
      .toBe("Cell 1,0 mixes bright and normal colours: blue and bright red. A cell's two colours are both bright or both not.");
  });

  it('names the size the stage needs', () => {
    expect(finding([false, 16, 8], drawn(8, 8, [])))
      .toBe('The sprite is 8 × 8 pixels; this one needs to be 16 × 8.');
  });

  it('points at a gap in the mask', () => {
    expect(finding([true], drawn(8, 8, [[0, 0, 2], [1, 0, 2]]), masked(8, 8, [[0, 0]])))
      .toBe('In cell 0,0, 1 sprite pixel has white in the mask, so the background would show through the sprite. Make the mask black under it.');
  });

  it('explains see-through pixels and colours the Spectrum lacks', () => {
    const clear = drawn(8, 8, []);
    clear.set(3, 3, [0, 0, 0, 0]);
    clear.set(4, 3, [0, 0, 0, 0]);
    expect(finding([], clear)).toBe("Cell 0,0 has 2 see-through pixels. The Spectrum can't show see-through pixels: give each one a colour, or make it paper.");
    const orange = drawn(8, 8, []);
    orange.set(0, 0, [255, 128, 0, 255]);
    expect(finding([], orange)).toBe("Cell 0,0 has 1 pixel in #ff8000, which isn't a Spectrum colour. The nearest is 6, yellow.");
  });
});

describe('runArtStage', () => {
  it('fails a stage that needs a mask when there is none', () => {
    expect(runArtStage(stage(true), drawn(8, 8, []))).toEqual(fail("This stage needs a mask, and there isn't one."));
  });

  it('returns the check’s verdict, and turns a CheckProblem into a failure', () => {
    expect(runArtStage(stage(), drawn(8, 8, [])).passed).toBe(true);
    const troubled = artCheck({ art: { width: 8, height: 8 }, test() { throw new CheckProblem('No sprite yet.'); } });
    expect(runArtStage(troubled, drawn(8, 8, []))).toEqual(fail('No sprite yet.'));
  });
});

it('names colours as BRIGHT does', () => {
  expect(colourName(2)).toBe('red');
  expect(colourName(10)).toBe('bright red');
});
