/**
 * The pixels a pixel editor holds: RGBA, so imported art keeps colours and
 * see-through pixels the machine can't show until the learner fixes them,
 * and the lint can say where they are. Drawing sets whole pixels to a colour.
 * Undo works a stroke at a time.
 */
import type { Pixels } from './sprite-tools';

export type Colour = readonly [number, number, number, number];

export class PixelArt implements Pixels {
  readonly width: number;
  readonly height: number;
  rgba: Uint8Array;
  #undo: Uint8Array[] = [];

  constructor(width: number, height: number, fill: Colour = [0, 0, 0, 255]) {
    this.width = width;
    this.height = height;
    this.rgba = new Uint8Array(width * height * 4);
    for (let at = 0; at < this.rgba.length; at += 4) this.rgba.set(fill, at);
  }

  /** Art from RGBA bytes, copied. */
  static from(pixels: Pixels): PixelArt {
    const art = new PixelArt(pixels.width, pixels.height);
    art.rgba = new Uint8Array(pixels.rgba);
    return art;
  }

  pixel(x: number, y: number): Colour {
    const at = (y * this.width + x) * 4;
    return [this.rgba[at], this.rgba[at + 1], this.rgba[at + 2], this.rgba[at + 3]];
  }

  /** Sets one pixel; true if it changed. */
  set(x: number, y: number, colour: Colour): boolean {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return false;
    const at = (y * this.width + x) * 4;
    if (colour.every((value, i) => this.rgba[at + i] === value)) return false;
    this.rgba.set(colour, at);
    return true;
  }

  /** Marks the start of a stroke: undo returns here. */
  begin(): void {
    this.#undo.push(new Uint8Array(this.rgba));
    if (this.#undo.length > 100) this.#undo.shift();
  }

  /** Drops the last mark if the stroke changed nothing. */
  end(): void {
    const last = this.#undo.at(-1);
    if (last && last.every((value, i) => value === this.rgba[i])) this.#undo.pop();
  }

  get canUndo(): boolean {
    return this.#undo.length > 0;
  }

  /** Goes back to before the last stroke; true if there was one. */
  undo(): boolean {
    const last = this.#undo.pop();
    if (!last) return false;
    this.rgba = last;
    return true;
  }

  /** Replaces the pixels, as one undoable step. Sizes must match. */
  replace(pixels: Pixels): void {
    if (pixels.width !== this.width || pixels.height !== this.height) {
      throw new Error(`the art is ${pixels.width}×${pixels.height}; this one is ${this.width}×${this.height}`);
    }
    this.begin();
    this.rgba = new Uint8Array(pixels.rgba);
    this.end();
  }
}
