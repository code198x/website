/**
 * Stage 3, drawing within the limit: rework a clashing picture until the
 * Spectrum can show it, keeping the picture rather than erasing it.
 */
import { artCheck, explain, fail, pass } from '../../../../lib/course-check';
import { parseGrid } from '../../../../lib/sprite-grid';
import start from './start.txt?raw';

/** Where the starting picture has shape: anything that isn't paper. */
const original = parseGrid(start).art!.map((row) => [...row].map((char) => char !== '.'));
const total = original.flat().filter(Boolean).length;
/** The share of the picture that has to stay picture. */
const KEEP = 4 / 5;

export default artCheck({
  art: { width: 16, height: 16 },
  test(art) {
    if (art.findings.length) return fail(explain(art.findings[0]));
    let kept = 0;
    original.forEach((row, y) => row.forEach((shape, x) => { if (shape && art.colour(x, y)) kept++; }));
    if (kept < total * KEEP) {
      return fail(`Only ${kept} of the picture's ${total} pixels are left. Rework the clashing cells rather than clearing them: move where one colour ends to the cell's edge, or give a cell one ink.`);
    }
    return pass(`Every cell shows one ink and one paper, and ${kept} of the picture's ${total} pixels are still there.`);
  },
});
