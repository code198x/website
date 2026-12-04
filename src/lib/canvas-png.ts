/**
 * PNG files to and from RGBA pixels in the browser, through a canvas. (src/lib/png.ts
 * is the Node encoder the build uses.)
 *
 * Colours are read and written as stored, with no colour-space conversion,
 * so a PNG round-trips to the same opaque pixels. A canvas keeps see-through
 * pixels premultiplied, so their colours may shift slightly on the way out.
 */
import type { Pixels } from './sprite-tools';

/** Decodes a PNG to RGBA without colour correction or premultiplying. */
export async function decodePng(blob: Blob): Promise<Pixels> {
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
