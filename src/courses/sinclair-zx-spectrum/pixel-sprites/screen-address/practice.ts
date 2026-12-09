/**
 * Stage 3's practice: the address sum, done by hand before pixel_address does
 * it. One step, then another, then all four together. The answers are how far
 * a byte is from the start of the screen, in plain decimal, so nobody has to
 * add in hex in their head. Each right answer then shows the same sum in hex,
 * because the course works in hex from here on.
 */
import type { TypedQuestion } from '../../../../lib/course-typed';

export default [
  {
    prompt: 'Row 3 is three rows down inside the first character. How many bytes is its first byte from the start of the screen?',
    answer: 3 * 256,
    why: 'Each row inside a character is 256 bytes on, and 3 × 256 = 768. In hex that is 3 × $100 = $300, so the byte is at $4300.',
    mistakes: [
      { value: 3, why: 'That is three bytes along the top row. Going down a row inside a character adds 256, not 1.' },
      { value: 3 * 32, why: 'That is three lines of characters down, which is row 24. A row inside a character adds 256.' },
    ],
    otherwise: 'Add 256 for each row down. Row 3 is three rows down.',
  },
  {
    prompt: 'Row 16 is the top row of the third line of characters: two lines down. How many bytes is its first byte from the start of the screen?',
    answer: 2 * 32,
    why: 'Each line of characters is 32 bytes on, and 2 × 32 = 64. In hex that is 2 × $20 = $40, so the byte is at $4040.',
    mistakes: [
      { value: 16 * 256, why: 'That adds 256 for all sixteen rows. Only rows inside one character are 256 apart; a whole line of characters down adds 32.' },
      { value: 2 * 256, why: 'That is row 2: two rows down inside the first character. Row 16 is two lines of characters down, and a line adds 32.' },
      { value: 16, why: 'That is sixteen bytes along the top row. Row 16 is two lines of characters down, and a line adds 32.' },
    ],
    otherwise: 'Add 32 for each line of characters down. Row 16 is two lines down.',
  },
  {
    prompt: 'Row 70, column 16 is in the second third, on its first line, six rows down inside the character, two bytes along. How many bytes is it from the start of the screen?',
    answer: 2048 + 6 * 256 + 2,
    why: 'One third is 2048, six rows are 6 × 256 = 1536, and two bytes are 2. 2048 + 1536 + 2 = 3586. In hex that is $800 + $600 + 2 = $E02, so the byte is at $4E02.',
    mistakes: [
      { value: 6 * 256 + 2, why: 'That is right for the first third. Row 70 is in the second, so add 2048 for the third.' },
      { value: 2048 + 6 * 32 + 2, why: 'That adds 32 for each of the six rows. Rows inside a character are 256 apart; 32 is for a line of characters.' },
      { value: 2048 + 6 * 256 + 16, why: 'That adds the column, 16. A byte holds eight pixels, so column 16 is two bytes along.' },
      { value: 2048 + 6 * 256, why: 'That is the first byte of the row. Column 16 is two bytes along.' },
    ],
    otherwise: 'Add the four steps: 2048 for the third, nothing for the line, 256 for each of the six rows, and 1 for each of the two bytes.',
  },
] satisfies TypedQuestion[];
