/**
 * Meet BASIC: the course's page data. The brief is in the docs repository. The
 * brief has four arcs; the summary and outcomes cover the two that are here.
 */
import type { CourseData } from '../../../lib/course-data';

export const course: CourseData = {
  /** The skill-tree production id progress is kept under. Not the published Meet BASIC's, whose ticks are not passes. */
  id: 'basic/meet-basic-rewritten',
  /** The folder under src/courses/. */
  folder: 'sinclair-zx-spectrum/meet-basic',
  slug: 'meet-basic',
  system: 'ZX Spectrum',
  track: 'BASIC',
  title: 'Meet BASIC',
  summary: 'Change the Spectrum’s colours with one line, then draw a harbour at night and send it as a postcard.',
  outcomes: [
    'Write, run and mend a program made of numbered lines.',
    'Put text, colour and block shapes anywhere on the screen.',
    'Keep a number under a name, and move a picture by changing it.',
    'Repeat a job with a loop.',
    'Put the parts of a picture in one program, in the right order.',
  ],
  facts: 'Every stage is checked in your browser by a real Spectrum. There is nothing to install.',
  assumes: 'Nothing. You can start here if you have never programmed before.',
  feeds: 'Jam Jar, your first game.',
  pictures: false,
  arcs: [
    { id: 'hello-spectrum', title: 'Hello, Spectrum', summary: 'From one line that changes every colour to a title card with your name on it.' },
    { id: 'postcard', title: 'Postcard', summary: 'Draw a harbour at night one part at a time, then put it together and sign it.' },
  ],
  stages: [
    { id: 'colours-everywhere', arc: 'hello-spectrum', title: 'Border, paper and ink', summary: 'Three words set the Spectrum’s colours, each with a number.', challenge: 'code', minutes: 4, level: 1 },
    { id: 'stored-lines', arc: 'hello-spectrum', title: 'Lines, RUN and LIST', summary: 'A number in front of a command keeps it for later.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'title-card', arc: 'hello-spectrum', title: 'A title card', summary: 'Text can bring its own colours with it.', challenge: 'code', minutes: 4, level: 1 },
    { id: 'print-at', arc: 'postcard', title: 'A place on the screen', summary: 'A row and a column put text exactly where you want it.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'variables', arc: 'postcard', title: 'A number with a name', summary: 'Change one number, and the whole sea moves.', challenge: 'code', minutes: 6, level: 1 },
    { id: 'waves', arc: 'postcard', title: 'A loop', summary: 'Draw 32 waves without writing 32 lines.', challenge: 'code', minutes: 6, level: 1 },
    { id: 'block-graphics', arc: 'postcard', title: 'Building pictures from blocks', summary: 'Sixteen solid shapes, each with a number you can work out.', challenge: 'code', minutes: 7, level: 2 },
    { id: 'light-and-flash', arc: 'postcard', title: 'One ink and one paper per cell', summary: 'Two colours to a square, and a light that flashes.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'whole-postcard', arc: 'postcard', title: 'The whole postcard', summary: 'Every part in one program, drawn in the right order.', challenge: 'code', minutes: 8, level: 2 },
  ],
};
