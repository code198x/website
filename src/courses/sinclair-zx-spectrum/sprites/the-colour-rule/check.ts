/**
 * Stage 2, one ink, one paper: colour a one-colour sprite with at least two
 * inks, keeping each 8×8 cell to one ink and one paper.
 */
import { artCheck, colourName, explain, fail, pass } from '../../../../lib/course-check';

export default artCheck({
  art: { width: 16, height: 16 },
  test(art) {
    if (art.findings.length) return fail(explain(art.findings[0]));
    const inks = new Set<number>();
    for (let y = 0; y < art.height; y++) {
      for (let x = 0; x < art.width; x++) {
        const colour = art.colour(x, y);
        if (colour) inks.add(colour);
      }
    }
    if (inks.size === 0) return fail('The sprite has no ink left. Colour the house with at least two inks.');
    if (inks.size === 1) {
      return fail(`The whole sprite is ${colourName([...inks][0])}. Give it at least two inks: each 8×8 cell can have its own.`);
    }
    return pass(`Every cell keeps to one ink and one paper, and the sprite uses ${inks.size} inks between them.`);
  },
});
