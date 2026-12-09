/**
 * Stage 3's practice: the address sum, done by hand before pixel_address does
 * it. One step, then another, then all four together.
 */
import type { TypedQuestion } from '../../../../lib/course-typed';

const START = 0x4000;

export default [
  {
    prompt: 'Row 3 is three rows down inside the first character. What is the address of its first byte?',
    answer: START + 3 * 256,
    why: 'Each row inside a character is 256 bytes on, so three rows is 768, or $300. $4000 + $300 = $4300.',
    mistakes: [
      { value: START + 3, why: 'That is three bytes along the top row. Going down a row inside a character adds 256, not 1.' },
      { value: START + 3 * 32, why: 'That is three lines of characters down, which is row 24. A row inside a character adds 256.' },
    ],
    otherwise: 'Start from $4000 and add 256 for each row down. Row 3 is three rows down.',
  },
  {
    prompt: 'Row 16 is the top row of the third line of characters: two lines down. What is the address of its first byte?',
    answer: START + 2 * 32,
    why: 'Each line of characters is 32 bytes on, so two lines is 64, or $40. $4000 + $40 = $4040.',
    mistakes: [
      { value: START + 16 * 256, why: 'That adds 256 for all sixteen rows. Only rows inside one character are 256 apart; a whole line of characters down adds 32.' },
      { value: START + 2 * 256, why: 'That is 512 on, which is row 2: two rows down inside the first character. Row 16 is two lines of characters down, and a line adds 32.' },
    ],
    otherwise: 'Start from $4000 and add 32 for each line of characters down. Row 16 is two lines down.',
  },
  {
    prompt: 'Row 70, column 16 is in the second third, on its first line, six rows down inside the character, two bytes along. What is its address?',
    answer: START + 2048 + 6 * 256 + 2,
    why: 'One third is 2048, or $800. Six rows are 1536, or $600. Two bytes are 2. $4000 + $800 + $600 + 2 = $4E02.',
    mistakes: [
      { value: START + 6 * 256 + 2, why: 'That is right for the first third. Row 70 is in the second, so add 2048 for the third.' },
      { value: START + 2048 + 6 * 32 + 2, why: 'That adds 32 for each of the six rows. Rows inside a character are 256 apart; 32 is for a line of characters.' },
      { value: START + 2048 + 6 * 256 + 16, why: 'That adds the column, 16. A byte holds eight pixels, so column 16 is two bytes along.' },
      { value: START + 2048 + 6 * 256, why: 'That is the first byte of the row. Column 16 is two bytes along.' },
    ],
    otherwise: 'Add the four steps: 2048 for the third, nothing for the line, 256 for each of the six rows, and 1 for each of the two bytes.',
  },
] satisfies TypedQuestion[];
