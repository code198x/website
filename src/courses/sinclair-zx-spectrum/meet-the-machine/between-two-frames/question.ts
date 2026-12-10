/**
 * Stage 2: the frame budget and the shared memory. Each version supplies the
 * figures it asks about; the learner works out what follows from them.
 */
import { question } from '../../../../lib/course-question';

export default [
  question({
    prompt: 'Clearing the screen\'s pixels takes about 161,000 T-states on a 48K Spectrum. A frame is 69,888. Can the clear be done between two frames?',
    choices: [
      { id: 'yes', text: 'Yes, with time to spare.',
        why: '161,000 is more than twice 69,888. The clear runs across more than two frames.' },
      { id: 'just', text: 'Yes, but only just.',
        why: 'One frame is 69,888 T-states. 161,000 is more than two of them.' },
      { id: 'no', text: 'No. It takes more than two frames.', right: true,
        why: '161,000 divided by 69,888 is about 2.3. Clearing the whole screen is too big a job for one frame.' },
      { id: 'never', text: 'No. The screen cannot be cleared while the machine is running.',
        why: 'It can, but not inside one frame: 161,000 T-states is about 2.3 frames.' },
    ],
  }),
  question({
    prompt: 'A routine has to run as fast as it can, every frame. Where should it sit in memory?',
    choices: [
      { id: 'low', text: 'Between $4000 and $7FFF, next to the screen.',
        why: 'That is the memory the ULA shares. The processor is made to wait there while the picture is drawn.' },
      { id: 'high', text: 'Above $7FFF.', right: true,
        why: 'The ULA never touches memory up there, so it always runs at full speed.' },
      { id: 'rom', text: 'In the ROM, below $4000.',
        why: 'A program cannot be put in the ROM. It belongs above $7FFF, where the ULA never makes the processor wait.' },
      { id: 'any', text: 'Anywhere. Memory is the same speed throughout.',
        why: 'It is not. Between $4000 and $7FFF the processor waits for the ULA while the picture is drawn.' },
    ],
  }),
  question({
    prompt: 'Copying one register into another costs 4 T-states. A frame is 69,888 T-states. About how many of those copies fit in one frame?',
    choices: [
      { id: 'few', text: 'About 1,700.',
        why: 'That is ten times too few. 69,888 divided by 4 is about 17,000.' },
      { id: 'right', text: 'About 17,000.', right: true,
        why: '69,888 divided by 4 is 17,472. It is a ceiling: real programs use dearer instructions too.' },
      { id: 'many', text: 'About 280,000.',
        why: 'That multiplies where it should divide. 69,888 divided by 4 is about 17,000.' },
      { id: 'all', text: 'As many as the program likes.',
        why: 'The frame is a fixed budget of 69,888 T-states. At 4 each, about 17,000 fit.' },
    ],
  }),
];
