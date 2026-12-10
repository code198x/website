/**
 * Stage 3: one ink and one paper for each eight-by-eight square. The
 * questions ask what that rule does to a picture.
 */
import { question } from '../../../../lib/course-question';

export default [
  question({
    prompt: 'A red figure walks in front of a blue wall and then a yellow door. What happens to the colours as it crosses from one square of the screen to the next?',
    choices: [
      { id: 'keeps', text: 'The figure stays red and the wall and door keep their colours.',
        why: 'That would need three colours in one square. A square has one ink and one paper.' },
      { id: 'square', text: 'Each part of the figure takes the colours of the square it is in.', right: true,
        why: 'Colour belongs to the square, not the pixel. This is attribute clash.' },
      { id: 'mix', text: 'The colours mix where they overlap.',
        why: 'Nothing mixes. Each square has one ink and one paper, and every pixel in it uses one or the other.' },
      { id: 'screen', text: 'The whole screen changes to the figure\'s colours.',
        why: 'Only the squares the figure touches change. Colour is kept for each square separately.' },
    ],
  }),
  question({
    prompt: 'How many different colours can one eight-by-eight square show at once?',
    choices: [
      { id: 'one', text: 'One.',
        why: 'Two: the ink for its lit pixels and the paper for the rest.' },
      { id: 'two', text: 'Two.', right: true,
        why: 'One ink and one paper. Every pixel in the square is one or the other.' },
      { id: 'eight', text: 'Eight.',
        why: 'There are eight colours to choose from, but a square holds only two of them: an ink and a paper.' },
      { id: 'fifteen', text: 'Fifteen.',
        why: 'Fifteen can be on the screen at once, but each square shows only two: an ink and a paper.' },
    ],
  }),
  question({
    prompt: 'A game wants the whole screen to flash a different colour for one frame. Why is that cheap on a Spectrum?',
    choices: [
      { id: 'chip', text: 'A special chip does the flashing.',
        why: 'There is no such chip. It is cheap because the colours are a small table of 768 bytes.' },
      { id: 'small', text: 'The colours are 768 bytes, against 6,144 bytes of pixels.', right: true,
        why: 'Rewriting every colour is an eighth of the work of rewriting every pixel.' },
      { id: 'pixels', text: 'Changing the pixels changes the colours too.',
        why: 'The two are stored apart. The colours alone are 768 bytes, an eighth of the pixels.' },
      { id: 'border', text: 'Only the border has to change.',
        why: 'The border is not the screen. The screen\'s colours are a table of 768 bytes, small enough to rewrite quickly.' },
    ],
  }),
];
