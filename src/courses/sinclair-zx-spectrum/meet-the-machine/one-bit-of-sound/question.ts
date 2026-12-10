/**
 * Stage 4: a speaker with two positions, moved by the processor. The
 * questions ask what that costs.
 */
import { question } from '../../../../lib/course-question';

export default [
  question({
    prompt: 'Why does a BASIC program stop while BEEP plays a note?',
    choices: [
      { id: 'slow', text: 'BASIC is too slow to do two things.',
        why: 'It is not about BASIC\'s speed. Any program has to move the speaker itself, every time it moves.' },
      { id: 'cpu', text: 'The processor has to move the speaker itself, at exactly the right moments.', right: true,
        why: 'There is no sound chip to hand the note to, so the processor counts out every movement.' },
      { id: 'chip', text: 'The sound chip is busy until the note ends.',
        why: 'A 48K Spectrum has no sound chip. The processor makes every movement of the speaker itself.' },
      { id: 'ula', text: 'The ULA stops the processor while sound plays.',
        why: 'The ULA does not stop it. The processor is busy, timing each movement of the speaker.' },
    ],
  }),
  question({
    prompt: 'The speaker has only two positions. How does a program play a higher note?',
    choices: [
      { id: 'far', text: 'It moves the speaker further.',
        why: 'There are only two positions, so there is no further. It moves between them more often.' },
      { id: 'fast', text: 'It moves the speaker back and forth more often.', right: true,
        why: 'The rate is the note. A higher note is the same two positions, changed faster.' },
      { id: 'loud', text: 'It sends a bigger number to the speaker.',
        why: 'The speaker takes one bit: on or off. Pitch comes from how often it changes.' },
      { id: 'chan', text: 'It uses a second channel.',
        why: 'There are no channels. One bit moves the speaker, and how often it moves sets the pitch.' },
    ],
  }),
  question({
    prompt: 'The ROM\'s BEEP routine switches interrupts off before it starts a note. Why?',
    choices: [
      { id: 'save', text: 'To save memory.',
        why: 'It is about timing, not memory. An interrupt would delay a movement of the speaker.' },
      { id: 'bend', text: 'An interrupt in the middle of a note would delay a movement of the speaker and bend the pitch.', right: true,
        why: 'The note is nothing but timing, so nothing is allowed to interrupt it.' },
      { id: 'keys', text: 'So the keyboard cannot stop the note.',
        why: 'The reason is pitch. Any interrupt would make one movement of the speaker late.' },
      { id: 'loud', text: 'Interrupts make the speaker quieter.',
        why: 'They do not change the volume. They would make a movement late, and the pitch would waver.' },
    ],
  }),
];
