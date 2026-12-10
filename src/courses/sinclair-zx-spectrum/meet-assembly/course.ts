/** Meet Assembly: the course's page data. The brief is in the docs repository. */
import type { CourseData } from '../../../lib/course-data';

export const course: CourseData = {
  /** The skill-tree production id progress is kept under. */
  id: 'assembly/meet-assembly',
  /** The folder under src/courses/. */
  folder: 'sinclair-zx-spectrum/meet-assembly',
  slug: 'meet-assembly',
  system: 'ZX Spectrum',
  track: 'Assembly',
  title: 'Meet Assembly',
  summary: 'Write your first instructions for the Spectrum’s processor, draw a character of your own, and steer it across the screen.',
  outcomes: [
    'Write an instruction, assemble it and say which bytes it became.',
    'Tell a register from a byte of memory, and a pixel byte from a colour byte.',
    'Draw an eight-row character with a counted loop, and call the routine that draws it.',
    'Read two keys, move a character without leaving a trail and keep it on the screen.',
    'Pace movement by the frame with HALT.',
  ],
  facts: 'Every stage is checked in your browser by a real Spectrum. There is nothing to install.',
  assumes: 'Nothing. You need neither BASIC nor any programming before this.',
  feeds: 'Find the fault, A sprite at any pixel and Meteor Storm.',
  pictures: false,
  arcs: [
    { id: 'first-instructions', title: 'First instructions', summary: 'From one instruction to a cell of the screen in colours you chose.' },
  ],
  stages: [
    { id: 'change-the-border', arc: 'first-instructions', title: 'Change the border', summary: 'Put a number in the processor, and send it to the border.', challenge: 'code', minutes: 4, level: 1 },
    { id: 'source-becomes-bytes', arc: 'first-instructions', title: 'Source becomes bytes', summary: 'The processor never sees your words, only the bytes they became.', challenge: 'question', minutes: 5, level: 1 },
    { id: 'a-byte-becomes-pixels', arc: 'first-instructions', title: 'A byte becomes pixels', summary: 'One byte of screen memory is eight pixels, a bit for each.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'ink-and-paper', arc: 'first-instructions', title: 'Ink and paper', summary: 'A second byte, elsewhere in memory, colours the cell.', challenge: 'code', minutes: 6, level: 2 },
    { id: 'a-cell-of-your-own', arc: 'first-instructions', practice: true, title: 'A cell of your own', summary: 'From an empty editor: a border, a striped byte and its colours.', challenge: 'code', minutes: 8, level: 2 },
  ],
};
