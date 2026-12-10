/**
 * Stage 1: what the machine was. The questions ask what followed from its
 * price and its one custom chip, and supply any figure they need.
 */
import { question } from '../../../../lib/course-question';

export default [
  question({
    prompt: 'Which jobs did the Spectrum\'s one custom chip, the ULA, do?',
    choices: [
      { id: 'all', text: 'It drew the screen, read the keyboard and made the sound.', right: true,
        why: 'One chip did all three, which is much of why the machine was cheap.' },
      { id: 'sums', text: 'It ran the program\'s instructions.',
        why: 'That is the processor, the Z80. The ULA did the work around it: screen, keyboard and sound.' },
      { id: 'basic', text: 'It held BASIC.',
        why: 'BASIC is in the ROM. The ULA drew the screen, read the keyboard and made the sound.' },
      { id: 'screen', text: 'It drew the screen and nothing else.',
        why: 'It also read the keyboard and made the sound. One chip did all three.' },
    ],
  }),
  question({
    prompt: 'The Spectrum was not the best home computer of 1982. Why did so much software get written for it?',
    choices: [
      { id: 'power', text: 'It was the most powerful machine a family could buy.',
        why: 'Nobody claimed that. It was the one a family could afford, and that put it in a great many homes.' },
      { id: 'price', text: 'It was cheap enough to reach homes that had never had a computer, so there were a great many of them.', right: true,
        why: 'A machine that sells in those numbers gets written for, by teenagers in bedrooms as much as by studios.' },
      { id: 'shops', text: 'Every shop sold it from the day it was announced.',
        why: 'At first there was no shop at all: you ordered by post. It was the price that put it in so many homes.' },
      { id: 'sinclair', text: 'Sinclair wrote most of the software itself.',
        why: 'Most of it came from the people who bought one. There were so many because the machine was cheap.' },
    ],
  }),
  question({
    prompt: 'The first Spectrums reached buyers late. Which part was at fault?',
    choices: [
      { id: 'z80', text: 'The Z80 processor.',
        why: 'The fault was not in the processor. It was in the ULA, the custom chip.' },
      { id: 'keys', text: 'The rubber keys.',
        why: 'The keyboard misbehaved, but the cause was a logic error in the ULA, which reads it.' },
      { id: 'ula', text: 'The ULA, the custom chip that also made the machine cheap.', right: true,
        why: 'A logic error in it garbled input and output. The repair was a small extra chip on the board.' },
      { id: 'rom', text: 'The ROM that holds BASIC.',
        why: 'The fault was in the ULA: a logic error in how it shared the machine with the processor.' },
    ],
  }),
];
