/**
 * Meet BASIC, Keep Moving, stage 21: a comparison is a number.
 * A lamp is bright while the walker is at either edge, and not in between. It
 * is found by its brightness, so it can be anywhere but on the walker's row.
 */
import { check, decodeAttribute, fail, pass, type Look } from '../../../../lib/course-check';
import { burst, moved, settled, stopped } from '../walking';

const bright = (look: Look, cell: number) => decodeAttribute(look.byte(22528 + cell)).bright;

export default check({
  language: 'basic',
  run: {
    frames: 830,
    keys: [{ key: 'p', at: 100, frames: 330 }, { key: 'o', at: 450, frames: 40 }, { key: 'o', at: 520, frames: 300 }],
    looks: [90, 420, 500, 810].flatMap(burst),
  },
  test(machine) {
    const ended = stopped(machine, 'the walker stands still');
    if (ended) return ended;
    const looks = settled(machine);
    const [away, right, , left] = looks;
    const there = moved(away, right);
    const back = moved(right, left);
    if (there?.to !== 31 || back?.to !== 0) return fail('The walker has to reach both edges, columns 0 and 31, for the lamp to be checked. Keep the lines that move it.');
    const cells = Array.from({ length: 22 * 32 }, (_, cell) => cell).filter((cell) => !there.rows.includes(cell >> 5));
    const lamp = cells.map((cell) => looks.map((look) => bright(look, cell))).find((seen) => new Set(seen).size > 1);
    if (!lamp) {
      return cells.some((cell) => bright(away, cell))
        ? fail('The lamp is bright the whole time, wherever the walker is. The number after BRIGHT has to be 1 at the edges and 0 everywhere else.')
        : fail('The lamp is never bright, even with the walker at an edge. The number after BRIGHT has to be 1 there.');
    }
    const [first, atRight, between, atLeft] = lamp;
    if (first && between && !atRight && !atLeft) return fail('The lamp works the wrong way round: it goes dim at the edges and bright in between.');
    if (!atRight) return fail("The lamp doesn't light at the right-hand edge, column 31.");
    if (between) return fail('The lamp lights at an edge, but it never goes out when the walker leaves.');
    if (!atLeft) return fail("The lamp lights at the right-hand edge, but not at the left-hand edge, column 0.");
    if (first) return fail('The lamp was bright at the start, before the walker had reached an edge.');
    return pass('The lamp lit with the walker in column 31 and in column 0, and went out in between.');
  },
});
