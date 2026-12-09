/** Opens stage 5: flipping twice puts back what was there. */
import { question } from '../../../../lib/course-question';

export default question({
  prompt: 'A star is lit. The ship is flipped on over it, then flipped off again in the same place. What is left where the star was?',
  choices: [
    { id: 'gap', text: 'A gap: the star is gone',
      why: 'That is what happens when a sprite is removed by clearing its bytes. Flipping turns the star off the first time and back on the second.' },
    { id: 'star', text: 'The star', right: true,
      why: 'The first flip turns the star\'s pixel off, because it was on. The second flip turns it back on. Flipping twice always puts back what was there.' },
    { id: 'ship', text: 'Part of the ship',
      why: 'The second flip turns off every pixel the first flip turned on, so none of the ship is left.' },
  ],
});
