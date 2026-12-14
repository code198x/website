/**
 * Stage 5: what sits where in memory. The questions ask where a program can
 * live, given the map.
 */
import { question } from '../../../../lib/course-question';

export default [
  question({
    prompt: 'You want a machine-code routine to survive while a BASIC program runs. Where does it go?',
    choices: [
      { id: 'screen', text: 'Straight after the screen, at $5B00.',
        why: 'That is the printer buffer and then the system variables, which BASIC uses. It goes above RAMTOP.' },
      { id: 'ramtop', text: 'Above RAMTOP, after CLEAR has moved RAMTOP down.', right: true,
        why: 'BASIC promises not to touch memory above RAMTOP, so that is where machine code is safe.' },
      { id: 'rom', text: 'In the ROM.',
        why: 'The ROM cannot be written to. The routine goes above RAMTOP, which CLEAR moves down to make room.' },
      { id: 'any', text: 'Anywhere. BASIC keeps out of the way of machine code.',
        why: 'BASIC uses whatever lies below RAMTOP. Only the memory above it is promised to be left alone.' },
    ],
  }),
  question({
    prompt: 'On a 48K Spectrum, what sits at the very start of the RAM, at $4000?',
    choices: [
      { id: 'basic', text: 'The BASIC program.',
        why: 'BASIC comes later, after the system variables. The screen\'s pixels come first, at $4000.' },
      { id: 'free', text: 'Free memory for your program.',
        why: 'Your memory begins after the screen and the system\'s own notes. $4000 is the screen\'s pixels.' },
      { id: 'screen', text: 'The screen\'s pixels.', right: true,
        why: 'The ULA reads the picture from the bottom of the RAM, so 6,912 bytes of screen come before anything else.' },
      { id: 'sysvars', text: 'The system variables.',
        why: 'Those start at $5C00. The first thing in RAM is the screen.' },
    ],
  }),
  question({
    prompt: 'The Z80 can address 65,536 bytes. Why is the machine called a 48K Spectrum and not a 64K one?',
    choices: [
      { id: 'broken', text: 'A quarter of the memory does not work.',
        why: 'It all works. The first 16K of the address space is the ROM, so 48K is left for RAM.' },
      { id: 'rom', text: 'The first 16K of addresses is the ROM, which leaves 48K of RAM.', right: true,
        why: 'The name counts the RAM. A quarter of the address space is spent before any of it.' },
      { id: 'screen', text: 'The screen takes 16K.',
        why: 'The screen takes 6,912 bytes, and they are part of the 48K. The missing 16K is the ROM.' },
      { id: 'z80', text: 'The Z80 keeps 16K for itself.',
        why: 'The processor keeps none. The first 16K of addresses is the ROM.' },
    ],
  }),
];
