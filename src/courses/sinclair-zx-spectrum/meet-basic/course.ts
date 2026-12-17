/**
 * Meet BASIC: the course's page data. The brief is in the docs repository.
 */
import type { CourseData } from '../../../lib/course-data';

export const course: CourseData = {
  /** The skill-tree production id progress is kept under. */
  id: 'basic/meet-basic',
  /** The folder under src/courses/. */
  folder: 'sinclair-zx-spectrum/meet-basic',
  slug: 'meet-basic',
  system: 'ZX Spectrum',
  track: 'BASIC',
  title: 'Meet BASIC',
  summary: 'Change the Spectrum’s colours with one line, then draw a harbour at night, make a dice game for two, and set someone walking.',
  outcomes: [
    'Write, run and mend a program made of numbered lines.',
    'Save a program, and load it back.',
    'Put text, colour and block shapes anywhere on the screen.',
    'Keep a number under a name, and move a picture by changing it.',
    'Repeat a job with a loop.',
    'Ask a question, and decide what happens next from the answer.',
    'Build a whole game for two players, with scores, a die and sound.',
    'Move something with the keys, in a program that never stops to wait.',
  ],
  facts: 'Every stage is checked on an emulated Spectrum in your browser. There is nothing to install.',
  assumes: 'Nothing. You can start here if you have never programmed before.',
  feeds: 'Bright Spark, your first game.',
  pictures: false,
  /** The fifteen lessons that were ticked by hand. */
  replaces: '/systems/sinclair-zx-spectrum/basic/meet-basic/',
  arcs: [
    { id: 'hello-spectrum', title: 'Hello, Spectrum', summary: 'From one line that changes every colour to a title card with your name on it, saved on tape.' },
    { id: 'postcard', title: 'Postcard', summary: 'Draw a harbour at night one part at a time, then put it together and sign it.' },
    { id: 'bust', title: 'Bust', summary: 'Roll as often as you dare, but a 1 loses the lot. Make a dice game for two, one idea at a time.' },
    { id: 'keep-moving', title: 'Keep Moving', summary: 'Hold a key and someone walks. Let go and they stop, but the program never does.' },
  ],
  stages: [
    { id: 'colours-everywhere', arc: 'hello-spectrum', title: 'Border, paper and ink', summary: 'Three words set the Spectrum’s colours, each with a number.', challenge: 'code', minutes: 4, level: 1 },
    { id: 'stored-lines', arc: 'hello-spectrum', title: 'Lines, RUN and LIST', summary: 'A number in front of a command keeps it for later.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'title-card', arc: 'hello-spectrum', title: 'A title card', summary: 'Text can bring its own colours with it.', challenge: 'code', minutes: 4, level: 1 },
    { id: 'keep-it', arc: 'hello-spectrum', title: 'Saving your program', summary: 'Put a program on tape, switch off, and get it back.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'print-at', arc: 'postcard', title: 'A place on the screen', summary: 'A row and a column put text exactly where you want it.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'variables', arc: 'postcard', title: 'A number with a name', summary: 'Change one number, and the whole sea moves.', challenge: 'code', minutes: 6, level: 1 },
    { id: 'waves', arc: 'postcard', title: 'A loop', summary: 'Draw 32 waves without writing 32 lines.', challenge: 'code', minutes: 6, level: 1 },
    { id: 'block-graphics', arc: 'postcard', title: 'Building pictures from blocks', summary: 'Sixteen solid shapes, each with a number you can work out.', challenge: 'code', minutes: 7, level: 2 },
    { id: 'light-and-flash', arc: 'postcard', title: 'One ink and one paper per cell', summary: 'Two colours to a square, and a light that flashes.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'whole-postcard', arc: 'postcard', title: 'The whole postcard', summary: 'Every part in one program, drawn in the right order.', challenge: 'code', minutes: 8, level: 2 },
    { id: 'names', arc: 'bust', title: 'Asking a question', summary: 'The program stops, and waits for someone to type.', challenge: 'code', minutes: 4, level: 1 },
    { id: 'rolling', arc: 'bust', title: 'Rolling a die', summary: 'Numbers that nobody can guess, made to run from 1 to 6.', challenge: 'code', minutes: 6, level: 2 },
    { id: 'bust-or-bank', arc: 'bust', title: 'Making a decision', summary: 'Do one thing for a 1, and another for every other roll.', challenge: 'code', minutes: 6, level: 2 },
    { id: 'roll-again', arc: 'bust', title: 'Going back for more', summary: 'A turn that lasts as long as the player dares.', challenge: 'code', minutes: 6, level: 2 },
    { id: 'turns', arc: 'bust', title: 'Two players and a winner', summary: 'Swap turns, keep two scores, and stop at 50.', challenge: 'code', minutes: 8, level: 2 },
    { id: 'draw-the-die', arc: 'bust', title: 'A job written once', summary: 'One set of lines draws all six faces of a die.', challenge: 'code', minutes: 8, level: 2 },
    { id: 'rattle', arc: 'bust', title: 'A rattle and a low note', summary: 'Give the finished game its sound.', challenge: 'code', minutes: 6, level: 1 },
    { id: 'polling', arc: 'keep-moving', title: 'Looking without waiting', summary: 'Find out which key is down, and carry straight on.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'walker', arc: 'keep-moving', title: 'Making it walk', summary: 'Rub it out, draw it one place along, and do it again.', challenge: 'code', minutes: 7, level: 2 },
    { id: 'edges', arc: 'keep-moving', title: 'Staying on the screen', summary: 'Stop at the edge, however long the key is held.', challenge: 'code', minutes: 6, level: 2 },
    { id: 'true-is-one', arc: 'keep-moving', title: 'True is 1', summary: 'A question has a number for an answer, and you can use it.', challenge: 'code', minutes: 7, level: 2 },
    { id: 'ready-steady', arc: 'keep-moving', title: 'Press a key to start', summary: 'Wait for a new press, not one left over from before.', challenge: 'code', minutes: 6, level: 2 },
  ],
};
