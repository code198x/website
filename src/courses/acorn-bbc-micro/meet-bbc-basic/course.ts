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
  ],
  facts: 'Every stage is checked in your browser by a real BBC Micro Model B. There is nothing to install, but you need three ROM files of your own.',
  assumes: 'Nothing. You can start here if you have never programmed before.',
  feeds: 'Fairway, a golf game.',
  pictures: false,
  arcs: [
    { id: 'a-word-of-your-own', title: 'A word of your own', summary: 'From one command to a word the BBC Micro didn’t know, kept on tape.' },
  ],
  stages: [
    { id: 'say-something', arc: 'a-word-of-your-own', title: 'Say something', summary: 'Type a command, press RETURN, and it happens at once.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'stored-lines', arc: 'a-word-of-your-own', title: 'Stored lines', summary: 'Put a number in front of a command, and it is kept for later.', challenge: 'code', minutes: 5, level: 1 },
    { id: 'name-a-job', arc: 'a-word-of-your-own', title: 'Name a job', summary: 'Teach the machine a word it didn’t know.', challenge: 'code', minutes: 7, level: 1 },
    { id: 'keep-it', arc: 'a-word-of-your-own', title: 'Keep it', summary: 'Save your program to tape, switch off, and get it back.', challenge: 'code', minutes: 5, level: 1 },
  ],
};
