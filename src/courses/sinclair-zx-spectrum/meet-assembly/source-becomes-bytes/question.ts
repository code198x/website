/**
 * Stage 2: the assembler turns each instruction into bytes, and the processor
 * sees only the bytes. The versions ask for the bytes of an instruction the
 * page has not paired, or what runs when a BASIC program does.
 */
import { question } from '../../../../lib/course-question';

export default [
  question({
    prompt: 'Which bytes does ld a,4 become?',
    choices: [
      { id: 'swap', text: '04 3E',
        why: 'The byte that says what to do comes first, and the number it uses follows it.' },
      { id: 'right', text: '3E 04', right: true,
        why: '3E says "load A with the next byte", and the next byte is the 4.' },
      { id: 'out', text: 'D3 04',
        why: 'D3 begins the OUT instruction. Loading A begins with 3E.' },
      { id: 'text', text: '6C 64 20 61 2C 34',
        why: 'Those are the letters of the source line. The processor never sees them; the assembler turns the line into two bytes.' },
    ],
  }),
  question({
    prompt: 'Which bytes does ld a,7 become?',
    choices: [
      { id: 'right', text: '3E 07', right: true,
        why: '3E says "load A with the next byte", and the next byte is the 7.' },
      { id: 'one', text: '07',
        why: 'The number alone says nothing about what to do with it. 3E comes first, to say "load A with the next byte".' },
      { id: 'swap', text: '07 3E',
        why: 'The byte that says what to do comes first, and the number it uses follows it.' },
      { id: 'jump', text: '18 07',
        why: '18 begins the JR instruction, a jump. Loading A begins with 3E.' },
    ],
  }),
  question({
    prompt: 'A program sends A to port $FD instead of $FE. Which bytes does out ($FD),a become?',
    choices: [
      { id: 'load', text: '3E FD',
        why: '3E loads A with the next byte. Sending A to a port begins with D3.' },
      { id: 'same', text: 'D3 FE',
        why: 'Those are the bytes for port $FE. The second byte is the port\'s number, so it changes with the port.' },
      { id: 'right', text: 'D3 FD', right: true,
        why: 'D3 says "send A to the port named by the next byte", and the next byte is the port, FD.' },
      { id: 'swap', text: 'FD D3',
        why: 'The byte that says what to do comes first, and the port\'s number follows it.' },
    ],
  }),
  question({
    prompt: 'When you RUN a BASIC program, what does the processor execute?',
    choices: [
      { id: 'lines', text: 'The BASIC lines, one at a time.',
        why: 'The processor cannot execute BASIC. A program in the ROM, the interpreter, reads each line and does what it says.' },
      { id: 'right', text: 'The machine code of the interpreter in the ROM, which reads the BASIC lines.', right: true,
        why: 'The processor only ever executes machine code. The interpreter is machine code, and your BASIC program is what it reads.' },
      { id: 'translated', text: 'Machine code that RUN translated the whole program into first.',
        why: 'That is what a compiler does, ahead of time. Spectrum BASIC is read line by line as it runs, by the interpreter in the ROM.' },
      { id: 'assembler', text: 'Assembly instructions made from the BASIC lines.',
        why: 'Assembly is source text for people, and nothing executes it. The processor executes the interpreter\'s machine code.' },
    ],
  }),
];
