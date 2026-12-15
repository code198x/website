/**
 * PNG files to and from RGBA pixels in the browser, through a canvas. (src/lib/png.ts
 * is the Node encoder the build uses.)
 *
 * Colours are read and written as stored, with no colour-space conversion,
 * so a PNG round-trips to the same opaque pixels. A canvas keeps see-through
 * pixels premultiplied, so their colours may shift slightly on the way out.
 */
import type { Pixels } from './sprite-tools';

/**
 * The largest PNG decodePng will decode, per side. Sprites and tiles are tens
 * of pixels; this stops a small file that claims to be enormous from using up
 * the tab's memory.
 */
export const MAX_PNG_SIDE = 1024;

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/**
 * A PNG's width and height, read from its header without decoding it.
 * Rejects anything that is not a PNG.
 */
export async function pngSize(blob: Blob): Promise<{ width: number; height: number }> {
  const head = new Uint8Array(await blob.slice(0, 24).arrayBuffer());
  const view = new DataView(head.buffer);
  // The signature, then the IHDR chunk: length 13, type "IHDR", width, height.
  if (head.length < 24 || SIGNATURE.some((byte, index) => head[index] !== byte) ||
      view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) {
    throw new Error('not a PNG');
  }
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

/**
 * Decodes a PNG to RGBA without colour correction or premultiplying.
 * Refuses one larger than MAX_PNG_SIDE on either side before decoding it.
 */
export async function decodePng(blob: Blob): Promise<Pixels> {
  const size = await pngSize(blob);
  if (size.width > MAX_PNG_SIDE || size.height > MAX_PNG_SIDE) {
    throw new Error(`the PNG is ${size.width} × ${size.height} pixels, larger than ${MAX_PNG_SIDE} on a side`);
  }
  const bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext('2d', { colorSpace: 'srgb' })!;
  context.drawImage(bitmap, 0, 0);
  const data = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
  return { width: bitmap.width, height: bitmap.height, rgba: new Uint8Array(data) };
}

/** Encodes pixels as a PNG. */
export function encodePng(pixels: Pixels): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  const context = canvas.getContext('2d', { colorSpace: 'srgb' })!;
  context.putImageData(new ImageData(new Uint8ClampedArray(pixels.rgba), pixels.width, pixels.height), 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('the PNG could not be made'))), 'image/png'));
}
