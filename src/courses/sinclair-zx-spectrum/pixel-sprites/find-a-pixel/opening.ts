/** Opens stage 3: the screen's rows are not stored in order. */
import { question } from '../../../../lib/course-question';

export default question({
  prompt: 'The top row of pixels starts at $4000, and each row is 32 bytes long. Rows 1 to 7 each start 256 bytes after the row above, so row 7 starts at $4700. Where does row 8 start?',
  choices: [
    { id: 'another-256', text: '$4800, another 256 bytes on',
      why: 'That pattern holds only inside one line of characters. $4800 is row 64, the top of the screen\'s middle third.' },
    { id: 'next-32', text: '$4720, 32 bytes after row 7',
      why: '$4720 is row 15, the bottom row of the second line of characters. Rows that follow each other on screen rarely follow each other in memory.' },
    { id: 'near-start', text: '$4020, 32 bytes after row 0', right: true,
      why: 'Row 8 is the top row of the second line of characters, so it sits straight after row 0. The screen is stored a character line at a time, which is why finding a pixel needs a routine.' },
    { id: 'next-byte', text: '$4701, the next byte',
      why: '$4701 is the second byte of row 7: the next eight pixels along the same row.' },
  ],
});
