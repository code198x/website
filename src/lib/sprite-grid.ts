/**
 * Sprite art written as text, for art stages' start art and fixtures.
 *
 * A grid is readable in a diff and in review, where a PNG isn't. The stage
 * page turns it into pixels for the editor, and the stage tests read it the
 * same way, so both see the same art.
 *
 *   # expect: uses 3 colours
 *   # x = #ff8000
 *   # t = #ff800080
 *   art
 *   ..2222..
 *   .2xxxx2.
 *   mask
 *   ..####..
 *   .######.
 *
 * In art, `.` is the background (palette 0, black) and a hex digit is a
 * palette number, 0–f. In a mask, `#` covers the background (black) and `.`
 * lets it show (white). A `# c = #rrggbb` or `#rrggbbaa` line names any other
 * colour, see-through ones included, in either grid. `# expect:` gives the
 * words a wrong fixture's failure must contain. A fixture with no art uses
 * the stage's start art.
 */
import type { Pixels } from './sprite-tools';

export interface Grid {
  /** The words a wrong fixture's failure contains. */
  expect?: string;
  art?: string[];
  mask?: string[];
  legend: Map<string, string>;
}

export function parseGrid(text: string): Grid {
  const grid: Grid = { legend: new Map() };
  let section: 'art' | 'mask' | undefined;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    const expect = /^#\s*expect:\s*(.+)$/.exec(line);
    const legend = /^#\s*(\S)\s*=\s*(#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?)$/.exec(line);
    if (expect) grid.expect = expect[1].trim();
    else if (legend) grid.legend.set(legend[1], legend[2].toLowerCase());
    else if (line.startsWith('#') && section === undefined) continue;
    else if (line === 'art' || line === 'mask') section = line;
    else if (line === '') continue;
    else if (section) (grid[section] ??= []).push(line);
    else throw new Error(`a grid line before "art" or "mask": ${line}`);
  }
  for (const name of ['art', 'mask'] as const) {
    const rows = grid[name];
    if (rows && rows.some((row) => row.length !== rows[0].length)) throw new Error(`the ${name} rows are not all the same length`);
  }
  return grid;
}

function rgba(hex: string): [number, number, number, number] {
  const value = Number.parseInt(hex.slice(1, 7), 16);
  const alpha = hex.length === 9 ? Number.parseInt(hex.slice(7), 16) : 255;
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, alpha];
}

/**
 * One grid as pixels, given the machine's palette as `#rrggbb` strings.
 * `cover` and `show` are the palette numbers a mask's `#` and `.` stand for.
 */
export function gridPixels(
  rows: string[],
  legend: Map<string, string>,
  palette: string[],
  layer: 'art' | 'mask',
  mask: { cover: number; show: number } = { cover: 0, show: 7 },
): Pixels {
  const width = rows[0]?.length ?? 0;
  const pixels = new Uint8Array(width * rows.length * 4);
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      let hex = legend.get(char);
      if (!hex && layer === 'art') hex = char === '.' ? palette[0] : /^[0-9a-f]$/.test(char) ? palette[Number.parseInt(char, 16)] : undefined;
      if (!hex && layer === 'mask') hex = char === '#' ? palette[mask.cover] : char === '.' ? palette[mask.show] : undefined;
      if (!hex) throw new Error(`"${char}" at column ${x}, row ${y} of the ${layer} isn't a colour`);
      pixels.set(rgba(hex), (y * width + x) * 4);
    });
  });
  return { width, height: rows.length, rgba: pixels };
}

/** Raw RGBA as base64, to hand pixels from the build to the page. */
export const pixelsToBase64 = (pixels: Pixels) => Buffer.from(pixels.rgba).toString('base64');
