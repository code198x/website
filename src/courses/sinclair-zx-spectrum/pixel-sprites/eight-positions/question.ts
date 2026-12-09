/**
 * Stage 2: which pair of bytes is the wing moved right five pixels? The wrong
 * choices are the mistakes a hand-built table invites.
 */
import { question } from '../../../../lib/course-question';
import { WING, binary } from '../screen';

const moved = (pixels: number) => {
  const value = (WING << 8) >> pixels;
  return `${binary((value >> 8) & 255)} ${binary(value & 255)}`;
};

export default question({
  prompt: `The wing is ${moved(0)}. Copy 4 in the table is ${moved(4)}. Which pair of bytes is copy 5, the wing moved right five pixels?`,
  choices: [
    { id: 'four-again', text: moved(4),
      why: 'That is copy 4 again. Each copy moves the wing one pixel further than the one before it.' },
    { id: 'lost', text: `${binary(((WING << 8) >> 5) >> 8)} 00000000`,
      why: 'The first byte is right, but the pixels that fell off it are missing. They belong at the start of the second byte, as stage 1 showed.' },
    { id: 'five', text: moved(5), right: true,
      why: 'Every pixel is one place further right than in copy 4, and the pixel that left the first byte is now at the start of the second.' },
    { id: 'six', text: moved(6),
      why: 'That is two places on from copy 4, which is copy 6. Copy 5 is one place on.' },
  ],
});
