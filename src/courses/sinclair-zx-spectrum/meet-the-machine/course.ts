/** Meet the Machine: the course's page data. The brief is in the docs repository. */
import type { CourseData } from '../../../lib/course-data';

export const course: CourseData = {
  /** The skill-tree production id progress is kept under. */
  id: 'machine/meet-the-machine',
  /** The folder under src/courses/. */
  folder: 'sinclair-zx-spectrum/meet-the-machine',
  slug: 'meet-the-machine',
  system: 'ZX Spectrum',
  track: 'The machine',
  title: 'Meet the Machine',
  summary: 'What the Spectrum was, what it could not do, and why those limits shaped everything written for it.',
  facts: 'There is no code to write. Each stage is a short read that ends in one question.',
  outcomes: [
    'Say what the machine was, and what its one custom chip did.',
    'Say how much work fits between two frames, and why some memory is slower than the rest.',
    'Explain why any eight-by-eight square shows only two colours, and what follows from that.',
    'Explain why sound stops everything else.',
    'Say where the 48K goes, and where a machine-code program can safely live.',
  ],
  assumes: 'Nothing. You do not need BASIC, assembly or any programming.',
  feeds: 'Both Spectrum tracks, Sinclair BASIC and Z80 assembly. Neither requires it.',
  pictures: false,
  replaces: '/systems/sinclair-zx-spectrum/machine/meet-the-machine/',
  stages: [
    { id: 'a-machine-from-1982', title: 'A machine from 1982', summary: 'What the Spectrum was, what it cost, and why there were so many of them.', challenge: 'question', minutes: 4, level: 1 },
    { id: 'between-two-frames', title: 'Between two frames', summary: 'What an 8-bit processor at 3.5 MHz can and cannot get done between two frames.', challenge: 'question', minutes: 5, level: 1 },
    { id: 'two-colours-per-square', title: 'Two colours per square', summary: 'Colour is stored apart from the pixels, and far more coarsely.', challenge: 'question', minutes: 4, level: 1 },
    { id: 'one-bit-of-sound', title: 'One bit of sound', summary: 'The speaker has two positions. Every note is made by moving between them at the right moments.', challenge: 'question', minutes: 4, level: 1 },
    { id: 'where-48k-goes', title: '48K, and where it goes', summary: 'A useful amount of the memory is spoken for before your program starts.', challenge: 'question', minutes: 5, level: 1 },
  ],
};
