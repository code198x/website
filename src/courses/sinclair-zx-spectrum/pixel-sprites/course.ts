/** A sprite at any pixel: the course's page data. The brief is in the docs repository. */
export interface CourseStageEntry {
  /** Stable id, from the brief. */
  id: string;
  title: string;
  /** One line for the course's contents list. */
  summary: string;
  /** What the learner does to pass. */
  challenge: 'code' | 'question';
  minutes: number;
}

export const course = {
  /** The skill-tree production id progress is kept under. */
  id: 'assembly/pixel-sprites',
  /** The folder under src/courses/. */
  folder: 'sinclair-zx-spectrum/pixel-sprites',
  slug: 'pixel-sprites',
  system: 'ZX Spectrum',
  track: 'Assembly',
  title: 'A sprite at any pixel',
  summary: 'The Spectrum has no hardware sprites. Put a picture at any pixel on its screen, and move it without leaving a trail.',
  outcomes: [
    'Move a row of pixels right, carrying the ones that leave a byte into the next.',
    'Keep eight ready-shifted copies of a picture, so the machine never shifts while it draws.',
    'Work out the address of any byte on the screen, though its rows are not stored in order.',
    'Light any single pixel.',
    'Explain every step of a routine that draws a whole sprite at any column.',
    'Move a sprite by flipping its pixels, so whatever is behind it survives.',
  ],
  assumes: 'Meet Assembly: registers, writing bytes to the screen, reading keys and HALT.',
  feeds: 'Meteor Storm. The ship and the stars are the game’s own, so you finish with the first thing the game needs.',
  stages: [
    { id: 'carry-a-pixel', title: 'Carry a pixel into the next byte', summary: 'A picture that moves right leaves one byte and enters the next.', challenge: 'code', minutes: 5 },
    { id: 'eight-positions', title: 'Prepare eight positions', summary: 'Shift the picture ahead of time, once for each of the eight places it can sit.', challenge: 'question', minutes: 4 },
    { id: 'screen-address', title: 'Find a row in memory', summary: 'Work out the address of any byte on the screen, whose rows are not stored in order.', challenge: 'code', minutes: 6 },
    { id: 'find-a-pixel', title: 'Light a pixel', summary: 'Pick the right bit inside the byte, and light a field of stars.', challenge: 'code', minutes: 6 },
    { id: 'draw-the-ship', title: 'Draw the whole ship', summary: 'Sixteen rows, the right copy, at any column.', challenge: 'code', minutes: 7 },
    { id: 'flip-to-move', title: 'Flip pixels to move', summary: 'Fly the ship over the stars without rubbing them out.', challenge: 'code', minutes: 10 },
  ] satisfies CourseStageEntry[],
};
