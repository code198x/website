/** What a course's pages are drawn from. Each course's brief is in the docs repository. */
export interface CourseStageEntry {
  /** Stable id, from the brief. */
  id: string;
  title: string;
  /** One line for the course's contents list. */
  summary: string;
  /** What the learner does to pass. */
  challenge: 'code' | 'question';
  minutes: number;
  /**
   * How hard the stage is, from 1 (the easiest) to 5. An estimate, set in the
   * course's brief and corrected once readers have tried the stage.
   */
  level: 1 | 2 | 3 | 4 | 5;
  /** The picture beside the stage in the contents list, if it is not at /images/courses/<slug>/<id>.png. */
  shot?: string;
}

export interface CourseData {
  /** The skill-tree production id progress is kept under. */
  id: string;
  /** The folder under src/courses/. */
  folder: string;
  slug: string;
  system: string;
  track: string;
  title: string;
  summary: string;
  /** How the course is checked, in a sentence for its contents page. */
  facts: string;
  outcomes: string[];
  assumes: string;
  feeds: string;
  /** False for a course whose contents list has no picture beside each stage. */
  pictures?: false;
  /** The address of the hand-ticked lessons this course took the place of, if any. Their ticks are not passes. */
  replaces?: string;
  stages: CourseStageEntry[];
}
