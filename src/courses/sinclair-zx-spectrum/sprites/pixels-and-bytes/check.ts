/**
 * Stage 1, pixels and bytes: draw the 8×8 shape that eight bytes describe.
 * The check encodes the drawing as `build198x image sprite` would and
 * compares the bitmap, row by row, so any ink colour passes.
 */
import { artCheck, explain, fail, pass } from '../../../../lib/course-check';

/** The flag the learner draws, one byte a row. */
export const BYTES = [0x30, 0x3c, 0x3f, 0x3c, 0x30, 0x20, 0x20, 0x70];

const binary = (byte: number) => byte.toString(2).padStart(8, '0');

export default artCheck({
  art: { width: 8, height: 8 },
  test(art) {
    if (art.findings.length) return fail(explain(art.findings[0]));
    const bitmap = art.bytes!.bitmap;
    const row = BYTES.findIndex((byte, index) => bitmap[index] !== byte);
    if (row < 0) return pass('Every row of your drawing is its byte: each ink pixel is a 1 and each paper pixel a 0, leftmost pixel first.');
    return fail(`Row ${row} is ${binary(bitmap[row])} but the byte says ${binary(BYTES[row])}. Each 1 is an ink pixel and each 0 paper, with the leftmost pixel first.`);
  },
});
