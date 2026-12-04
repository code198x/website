/**
 * Stage 5, making a mask: draw the mask for a supplied sprite. It must cover
 * every pixel of the shape and let the background show somewhere around it.
 */
import { artCheck, explain, fail, pass } from '../../../../lib/course-check';

export default artCheck({
  art: { width: 16, height: 16, mask: true },
  test(art) {
    if (art.findings.length) return fail(explain(art.findings[0]));
    for (let y = 0; y < art.height; y++) {
      for (let x = 0; x < art.width; x++) {
        if (art.covers(x, y) === false) {
          return pass('The mask is black under every pixel of the mushroom, and white where the background should show.');
        }
      }
    }
    return fail('The mask is black everywhere, so it would cover a box around the mushroom. Make it white wherever the background should show.');
  },
});
