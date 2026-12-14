/**
 * Stage 2: which pair of bytes is a picture moved right so many pixels? The
 * wrong choices are the mistakes a hand-built table invites. The first
 * version asks for the copy the page's table hides; the others use pictures
 * the page does not show, so a learner who got one wrong works a fresh one out.
 */
import { question, type Choice } from '../../../../lib/course-question';
import { WING, binary } from '../screen';

const pair = (picture: number, pixels: number) => {
  const value = (picture << 8) >> pixels;
  return `${binary((value >> 8) & 255)} ${binary(value & 255)}`;
};

/** The four choices for a picture moved right, in a set order. */
function choices(picture: number, pixels: number, order: string[]): Choice[] {
  const all: Choice[] = [
    { id: 'right', bits: true, text: pair(picture, pixels), right: true,
      why: `Every pixel is ${pixels} places further right, and the ${pixels} that left the first byte are at the start of the second.` },
    { id: 'one-short', bits: true, text: pair(picture, pixels - 1),
      why: `That is the picture moved ${pixels - 1} places. It needs one more.` },
    { id: 'one-over', bits: true, text: pair(picture, pixels + 1),
      why: `That is the picture moved ${pixels + 1} places, one too many.` },
    { id: 'lost', bits: true, text: `${binary(picture >> pixels)} 00000000`,
      why: 'The first byte is right, but the pixels that fell off it are missing. They belong at the start of the second byte, as stage 1 showed.' },
  ];
  return order.map((id) => all.find((choice) => choice.id === id)!);
}

export default [
  question({
    prompt: `The wing is ${pair(WING, 0)}. Copy 4 in the table is ${pair(WING, 4)}. Which pair of bytes is copy 5, the wing moved right five pixels?`,
    choices: choices(WING, 5, ['one-short', 'lost', 'right', 'one-over']),
  }),
  question({
    prompt: `A different picture is ${pair(0b10110011, 0)}. Which pair of bytes is it moved right three pixels?`,
    choices: choices(0b10110011, 3, ['right', 'one-over', 'lost', 'one-short']),
  }),
  question({
    prompt: `A different picture is ${pair(0b11000111, 0)}. Which pair of bytes is it moved right six pixels?`,
    choices: choices(0b11000111, 6, ['lost', 'one-short', 'one-over', 'right']),
  }),
];
