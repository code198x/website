/**
 * Stage 3: one ink and one paper for each eight-by-eight square. The
 * questions ask what that rule does to a picture. The first is also what the
 * Learn page opens on, beside a picture of it, so it has to make sense alone.
 */
import { question } from '../../../../lib/course-question';

export default [
  question({
    prompt: 'A white ghost steps in front of a red brick wall on a black screen. Where they share a square, either the bricks turn white or the ghost turns red. Why can\'t both keep their colours?',
    choices: [
      { id: 'three', text: 'It would take three colours in one square: white, red and black.', right: true,
        why: 'A square holds two, and black is already one of them. The ghost and the bricks have to share the other. This is attribute clash.' },
      { id: 'bright', text: 'White is brighter than red, so it covers it.',
        why: 'Then the ghost would never turn red. Brightness does not decide it. A square holds two colours, and this one would need three.' },
      { id: 'screen', text: 'The Spectrum can\'t show white and red on the same screen.',
        why: 'It can, as long as they are in different squares. The limit is two colours in each square, not on the screen.' },
      { id: 'last', text: 'Whatever is drawn last rubs out what was there.',
        why: 'The bricks are not rubbed out. They are still drawn, in the wrong colour, because the square has no third colour to give them.' },
    ],
  }),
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
