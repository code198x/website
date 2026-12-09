/** Opens stage 5: moving down a row uses what stage 3 taught about addresses. */
import { question } from '../../../../lib/course-question';

export default question({
  prompt: 'A routine has just drawn row 15 of the screen, starting at $4720. It moves down one row. Where does row 16 start?',
  choices: [
    { id: 'plus-256', text: '$4820, 256 bytes on',
      why: 'Adding 256 moves down a row only inside a character. Row 15 is the last row of its character, and $4820 is row 72, in the middle third.' },
    { id: 'next-line', text: '$4040, the top row of the next line of characters', right: true,
      why: 'Row 15 is the bottom row of the second line of characters. Row 16 is the top row of the third line: its row-in-character goes back to 0, and its line goes up by one, which is 32 bytes.' },
    { id: 'plus-32', text: '$4740, 32 bytes on',
      why: 'Adding 32 moves to the next line of characters but keeps the row inside the character at 7. $4740 is row 23.' },
    { id: 'next-byte', text: '$4721, the next byte',
      why: '$4721 is the next eight pixels along row 15.' },
  ],
});
