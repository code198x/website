/** Meet BBC BASIC: the course's page data. The brief is in the docs repository. */
import type { CourseData } from '../../../lib/course-data';

export const course: CourseData = {
  id: 'basic/meet-bbc-basic',
  folder: 'acorn-bbc-micro/meet-bbc-basic',
  slug: 'meet-bbc-basic',
  system: 'BBC Micro',
  track: 'BASIC',
  title: 'Meet BBC BASIC',
  summary: 'Teach a BBC Micro words of your own, and build programs out of them.',
  outcomes: [
    'Give the BBC Micro a command at the prompt, and tell it from a stored line.',
    'Read an error message, and find the line it means.',
    'Make a procedure, and use it from a program and at the prompt.',
    'Save a program to tape and load it back.',
    'Draw with coloured blocks, anywhere on the screen.',
    'Repeat a job with a loop, and tell it where to work.',
    'Ask a question, and make the program choose.',
  ],
  facts: 'Every stage is checked in your browser by a real BBC Micro Model B. There is nothing to install, but you need three ROM files of your own.',
  assumes: 'Nothing. You can start here if you have never programmed before.',
  feeds: 'Fairway, a golf game.',
  pictures: false,
  arcs: [
    { id: 'a-word-of-your-own', title: 'A word of your own', summary: 'From one command to a word the BBC Micro didn’t know, kept on tape.' },
    { id: 'night-train', title: 'Night train', summary: 'An engine, as many carriages as you ask for, and windows that light by chance.' },
  ],
  stages: [
    { id: 'say-something', arc: 'a-word-of-your-own', title: 'Say something', summary: 'Type a command, press RETURN, and it happens at once.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'stored-lines', arc: 'a-word-of-your-own', title: 'Stored lines', summary: 'Put a number in front of a command, and it is kept for later.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'name-a-job', arc: 'a-word-of-your-own', title: 'Name a job', summary: 'Teach the machine a word it didn’t know.', challenge: 'code', minutes: 7, level: 1 },
    { id: 'keep-it', arc: 'a-word-of-your-own', title: 'Keep it', summary: 'Save your program to tape, switch off, and get it back.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'a-place-on-the-screen', arc: 'night-train', title: 'A place on the screen', summary: 'Print anywhere you like, and build an engine out of blocks.', challenge: 'code', minutes: 6, level: 1 },
    { id: 'over-and-over', arc: 'night-train', title: 'Over and over', summary: 'Lay forty rails with one line, done forty times.', challenge: 'code', minutes: 6, level: 1 },
    { id: 'a-word-with-numbers', arc: 'night-train', title: 'A word with numbers', summary: 'Tell a job where to work, and draw two carriages with it.', challenge: 'code', minutes: 8, level: 2 },
    { id: 'how-many', arc: 'night-train', title: 'How many?', summary: 'Ask for a number, and draw that many carriages.', challenge: 'code', minutes: 8, level: 2 },
    { id: 'keep-it-to-yourself', arc: 'night-train', title: 'Keep it to yourself', summary: 'Ask for three carriages and get one. Find out why.', challenge: 'code', minutes: 7, level: 3 },
    { id: 'lit-or-dark', arc: 'night-train', title: 'Lit or dark', summary: 'Let the machine decide which windows are lit.', challenge: 'code', minutes: 7, level: 2 },
    { id: 'a-picture-of-your-own', arc: 'night-train', practice: true, title: 'A picture of your own', summary: 'One word of your own, used again and again to make a scene.', challenge: 'code', minutes: 12, level: 3 },
  ],
};
