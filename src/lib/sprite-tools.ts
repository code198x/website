/**
 * The sprite rules, from @build198x/web.
 *
 * The editor and the sprite stages take every rule from this package: the
 * palette, the cell grid, the pixel shape, which colours a mask uses, the
 * lint and the encoder. The page only presents them, so it can't disagree
 * with `build198x image lint` or `build198x image sprite`, and Studio198x can
 * put its own editor over the same package (the family's lesson capabilities
 * decision).
 */
import init, { encodeSprite, lintImage, LintOptions, spriteProfile, SpriteOptions } from '@build198x/web';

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

/** One lint finding, as `build198x image lint --format json` gives it. */
export interface Finding {
  rule: string;
  cell: { column: number; row: number } | null;
  [data: string]: unknown;
}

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
}

let ready: Promise<unknown> | null = null;

/** Loads the package once; later calls share the first load. */
export const loadSpriteTools = () => (ready ??= init());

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

/** `#rrggbb` as RGBA bytes, fully opaque. */
export function rgbaOf(hex: string): [number, number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255];
}
