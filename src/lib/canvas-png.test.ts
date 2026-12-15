import { test } from 'vitest';
import assert from 'node:assert';
import { decodePng, MAX_PNG_SIDE, pngSize } from './canvas-png.ts';

/** The first 24 bytes of a PNG claiming the given size; enough for its header. */
function pngHeader(width: number, height: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(33));
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13);
  view.setUint32(12, 0x49484452); // "IHDR"
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

test('the size comes from the header', async () => {
  assert.deepStrictEqual(await pngSize(new Blob([pngHeader(16, 8)])), { width: 16, height: 8 });
});

test('a file that is not a PNG is refused', async () => {
  await assert.rejects(pngSize(new Blob([new TextEncoder().encode('GIF89a and more bytes here')])), /not a PNG/);
  await assert.rejects(pngSize(new Blob([new Uint8Array([0x89, 0x50])])), /not a PNG/);
});

test('a PNG claiming to be enormous is refused before it is decoded', async () => {
  // createImageBitmap does not exist here, so reaching the decode would throw a
  // different error: this proves the refusal comes first.
  await assert.rejects(decodePng(new Blob([pngHeader(100_000, 100_000)])), /larger than 1024/);
  await assert.rejects(decodePng(new Blob([pngHeader(16, MAX_PNG_SIDE + 1)])), /larger than/);
});
