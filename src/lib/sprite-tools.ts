/**
 * The sprite rules, from @build198x/web.
 *
 * The editor and the sprite stages take every rule from this package: the
 * palette, the cell grid, the pixel shape, which colours a mask uses, the
 * lint, the encoder and the reduction of enlarged art. The page only presents them, so it can't disagree
 * with `build198x image lint` or `build198x image sprite`, and Studio198x can
 * put its own editor over the same package (the family's lesson capabilities
 * decision).
 */
import init, {
  descaleImage,
  DescaleOptions,
  encodeSprite,
  lintImage,
  LintOptions,
  spriteProfile,
  SpriteOptions,
} from '@build198x/web';

/** What `spriteProfile` describes, for one machine's sprite. */
export interface SpriteProfile {
  machine: string;
  name: string;
  mode: string;
  width_step: number;
  height_step: number;
  max_width: number | null;
  max_height: number | null;
  pixels: { encoding: string; bits_per_pixel: number };
  colour: string;
  show_through: string;
  layout: string;
  cell: { width: number; height: number } | null;
  /** Width : height of one pixel, relative to the machine's square pixel. */
  pixel_aspect: [number, number];
  palette: { name: string; fixed: boolean; colours: string[] };
  /** Whether a pixel may be see-through. */
  see_through: boolean;
  /** Palette indices a mask draws with. */
  mask: { covers: number[]; shows: number[] };
}

/** An 8×8 cell (or the machine's cell size), counted from 0 at the top left. */
export interface Cell {
  column: number;
  row: number;
}

/** One lint finding, as `build198x image lint --format json` gives it. */
export type Finding =
  | { rule: 'size'; cell: null; width: number; height: number; expected: [number, number] | null; cell_width: number; cell_height: number }
  | { rule: 'mask-size'; cell: null; width: number; height: number; mask_width: number; mask_height: number }
  | { rule: 'see-through'; cell: Cell; pixels: number }
  | { rule: 'off-palette'; cell: Cell; colour: string; pixels: number; nearest: number }
  /** `colours` are the palette numbers found, lowest first. */
  | { rule: 'cell-colours'; cell: Cell; colours: number[] }
  | { rule: 'mask-colours'; cell: Cell; pixels: number }
  | { rule: 'mask-gap'; cell: Cell; pixels: number };

/** RGBA pixels, four bytes a pixel, row by row. */
export interface Pixels {
  width: number;
  height: number;
  rgba: Uint8Array;
}

export interface SpriteFrame {
  bitmap: number[];
  mask: number[] | null;
  attributes: number[];
}

export type Encoded =
  | { findings: Finding[]; frames?: undefined }
  | { findings: []; frame_width: number; frame_height: number; frames: SpriteFrame[] };

export interface SpriteSettings {
  mask?: Pixels;
  paper?: number;
  frame?: [number, number];
  /** The width and height the art must have; the lint reports any other. */
  size?: [number, number];
}

let ready: Promise<unknown> | null = null;

/**
 * Loads the package once; later calls share the first load. The page lets
 * the package find its own WebAssembly; tests in Node pass its bytes.
 */
export const loadSpriteTools = (wasm?: BufferSource) => (ready ??= init(wasm ? { module_or_path: wasm } : undefined));

/** The machine's sprite profile. Call after `loadSpriteTools`. */
export function profileOf(machine: string): SpriteProfile {
  return JSON.parse(spriteProfile(machine)) as SpriteProfile;
}

/** Lints sprite art against the machine, as `build198x image lint` does. */
export function lintSprite(machine: string, art: Pixels, settings: SpriteSettings = {}): Finding[] {
  const options = new LintOptions();
  try {
    if (settings.mask) options.setMask(settings.mask.rgba, settings.mask.width, settings.mask.height);
    if (settings.paper !== undefined) options.setPaper(settings.paper);
    if (settings.size) options.setSize(settings.size[0], settings.size[1]);
    return JSON.parse(lintImage(machine, art.rgba, art.width, art.height, options)) as Finding[];
  } finally {
    options.free();
  }
}

/** Encodes sprite art as `build198x image sprite` does, or returns why not. */
export function encode(machine: string, art: Pixels, settings: SpriteSettings = {}): Encoded {
  const options = new SpriteOptions();
  try {
    if (settings.mask) options.setMask(settings.mask.rgba, settings.mask.width, settings.mask.height);
    if (settings.paper !== undefined) options.setPaper(settings.paper);
    if (settings.frame) options.setFrame(settings.frame[0], settings.frame[1]);
    return JSON.parse(encodeSprite(machine, art.rgba, art.width, art.height, options)) as Encoded;
  } finally {
    options.free();
  }
}

/**
 * What `descale` gives: the art reduced to one pixel per art pixel, or why
 * it couldn't be. `mixed` means some blocks hold more than one colour, so
 * the image was resampled rather than enlarged.
 */
export type Descaled =
  | { refused?: undefined; width: number; height: number; scale: [number, number]; mixed_blocks: number; rgba: number[] }
  | { refused: 'not-whole'; width: number; height: number; size: [number, number] }
  | { refused: 'not-enlarged'; width: number; height: number }
  | { refused: 'mixed'; first: Cell; colours: number; blocks: number };

/**
 * Reduces enlarged art, such as a 400% export, to `size`, as `build198x
 * image descale --size` does. Each block must hold one colour.
 */
export function descale(art: Pixels, size: [number, number]): Descaled {
  const options = new DescaleOptions();
  try {
    options.setSize(size[0], size[1]);
    return JSON.parse(descaleImage(art.rgba, art.width, art.height, options)) as Descaled;
  } finally {
    options.free();
  }
}

/** `#rrggbb` as RGBA bytes, fully opaque. */
export function rgbaOf(hex: string): [number, number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255];
}
