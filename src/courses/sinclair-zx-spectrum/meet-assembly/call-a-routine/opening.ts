/** Opens stage 8: what CALL leaves on the stack. */
import { question } from '../../../../lib/course-question';

export default question({
  prompt: 'While the routine at draw is running, which address is waiting on the stack?',
  choices: [
    { id: 'draw', text: 'The address of draw.',
      why: 'That is where the processor went. The stack keeps where to come back to: after, the instruction following the CALL.' },
    { id: 'after', text: 'The address of after, the instruction following the CALL.', right: true,
      why: 'CALL puts the address of the next instruction on the stack, then jumps. RET takes it off again and carries on from there.' },
    { id: 'start', text: 'The address of start.',
      why: 'Going back to start would run the whole program again. CALL keeps the address of the instruction that follows it.' },
    { id: 'character', text: 'The address of character.',
      why: 'HL holds that. The stack keeps where to come back to: after, the instruction following the CALL.' },
  ],
});
