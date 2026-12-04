/**
 * Stage 4, bringing art in: fix a PNG from a modern editor so the Spectrum
 * can show it. The lint finds the colours it lacks, see-through pixels and,
 * once those are fixed, any cell with too many colours.
 */
import { artCheck, explain, fail, pass } from '../../../../lib/course-check';
import { parseGrid } from '../../../../lib/sprite-grid';
import start from './start.txt?raw';

/** Where the starting art is solid; its soft, see-through edge may become paper. */
const grid = parseGrid(start);
const solid = grid.art!.map((row) => [...row].map((char) => char !== '.' && !(grid.legend.get(char)?.length === 9)));
const total = solid.flat().filter(Boolean).length;

export default artCheck({
  art: { width: 16, height: 16 },
  test(art) {
    if (art.findings.length) return fail(explain(art.findings[0]));
    let kept = 0;
    solid.forEach((row, y) => row.forEach((shape, x) => { if (shape && art.colour(x, y)) kept++; }));
    if (kept < total * 4 / 5) {
      return fail(`Only ${kept} of the tomato's ${total} solid pixels are left. Recolour them rather than clearing them.`);
    }
    return pass('Every pixel is a Spectrum colour and solid, and every cell keeps to one ink and one paper.');
  },
});
