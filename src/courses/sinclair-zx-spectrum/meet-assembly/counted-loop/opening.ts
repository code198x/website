/** Opens stage 7: what one turn of the loop changes. */
import { question } from '../../../../lib/course-question';

export default question({
  prompt: 'Before the loop, HL points at the first byte of the picture, DE at $4000 and B holds 8. After one turn, what do they hold?',
  choices: [
    { id: 'right', text: 'HL points at the second byte, DE at $4100, and B holds 7.', right: true,
      why: 'INC HL moves to the next byte of the picture. INC D adds 1 to the high half of DE, which is 256: the row below. DJNZ takes one off B.' },
    { id: 'one', text: 'HL points at the second byte, DE at $4001, and B holds 7.',
      why: '$4001 is the cell to the right. INC D adds 1 to the high half of DE, which adds 256: $4100, the row below.' },
    { id: 'count-up', text: 'HL points at the second byte, DE at $4100, and B holds 9.',
      why: 'DJNZ counts down. It takes one off B each turn and stops going round when B reaches zero.' },
    { id: 'still', text: 'They hold what they held before. Only A changed.',
      why: 'A carried the byte across, but INC HL and INC D both moved their registers on, and DJNZ took one off B.' },
  ],
});
