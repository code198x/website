/**
 * Runs an art stage's check on the learner's art.
 *
 * The lint and the encoder come from @build198x/web, so a stage passes or
 * fails on the same rules as `build198x image lint` and `build198x image
 * sprite`. The page and CI (src/lib/course-checks.test.ts) both call this.
 * Load the package first with `loadSpriteTools`.
 */
import { CheckProblem, fail, type ArtCheck, type Result, type StageArt } from './course-check';
import { encode, lintSprite, profileOf, type Pixels } from './sprite-tools';

const MACHINE = 'sinclair-zx-spectrum';

/** The learner's art and mask as the check sees them, with the lint's findings and the encoded bytes. */
export function stageArt(stage: ArtCheck, art: Pixels, mask?: Pixels): StageArt {
  const settings = { mask, paper: stage.art.paper, size: [stage.art.width, stage.art.height] as [number, number] };
  const findings = lintSprite(MACHINE, art, settings);
  const encoded = findings.length ? undefined : encode(MACHINE, art, settings);
  const profile = profileOf(MACHINE);
  // A colour's number is its first place in the palette, so black is 0, not 8.
  const numbers = new Map<string, number>();
  profile.palette.colours.forEach((hex, index) => { if (!numbers.has(hex)) numbers.set(hex, index); });
  const at = (pixels: Pixels, x: number, y: number) => {
    if (x < 0 || y < 0 || x >= pixels.width || y >= pixels.height) return undefined;
    const i = (y * pixels.width + x) * 4;
    if (pixels.rgba[i + 3] !== 255) return undefined;
    const hex = '#' + [0, 1, 2].map((c) => pixels.rgba[i + c].toString(16).padStart(2, '0')).join('');
    return numbers.get(hex);
  };
  return {
    width: art.width,
    height: art.height,
    colour: (x, y) => at(art, x, y),
    covers(x, y) {
      if (!mask) return undefined;
      const colour = at(mask, x, y);
      if (colour === undefined) return undefined;
      if (profile.mask.covers.includes(colour)) return true;
      if (profile.mask.shows.includes(colour)) return false;
      return undefined;
    },
    findings,
    bytes: encoded?.frames?.[0],
  };
}

/** The check's verdict on the art; a CheckProblem becomes a failed result with its message. */
export function runArtStage(stage: ArtCheck, art: Pixels, mask?: Pixels): Result {
  if (stage.art.mask && !mask) return fail("This stage needs a mask, and there isn't one.");
  try {
    return stage.test(stageArt(stage, art, mask));
  } catch (error) {
    if (error instanceof CheckProblem) return fail(error.message);
    throw error;
  }
}
