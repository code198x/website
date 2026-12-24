/** What a course's pages are drawn from. Each course's brief is in the docs repository. */
export interface CourseStageEntry {
  /** Stable id, from the brief. */
  id: string;
  title: string;
  /** One line for the course's contents list. */
  summary: string;
  /** What the learner does to pass. */
  challenge: 'code' | 'prompt' | 'question';
  minutes: number;
  /**
   * How hard the stage is, from 1 (the easiest) to 5. An estimate, set in the
   * course's brief and corrected once readers have tried the stage.
   */
  level: 1 | 2 | 3 | 4 | 5;
  /** The arc the stage belongs to, in a course that has arcs. Its address carries the arc. */
  arc?: string;
  /**
   * A practice challenge: optional work at the end of an arc. It has a lamp of
   * its own kind, no number, and the course is passed without it.
   */
  practice?: true;
  /** The picture beside the stage in the contents list, if it is not at /images/courses/<slug>/<id>.png. */
  shot?: string;
}

/** A run of stages that ends on something the learner can see. */
export interface CourseArc {
  /** Stable id, from the brief. It is part of each of its stages' addresses. */
  id: string;
  title: string;
  /** Where the arc ends, in a line for the contents page. */
  summary: string;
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
  /** The address of a page about getting the machine ready, if the course needs one. */
  setup?: string;
  outcomes: string[];
  assumes: string;
  feeds: string;
  /** False for a course whose contents list has no picture beside each stage. */
  pictures?: false;
  /** The address of the hand-ticked lessons this course took the place of, if any. Their ticks are not passes. */
  replaces?: string;
  /** The course's arcs, in order, if it has any. Every stage then names one. */
  arcs?: CourseArc[];
  /** The stages in order, with each arc's practice challenge after its last stage. */
  stages: CourseStageEntry[];
}

/** A stage's address under its course's: its id, after its arc's if it has one. */
export function stagePath(stage: Pick<CourseStageEntry, 'id' | 'arc'>): string {
  return stage.arc ? `${stage.arc}/${stage.id}/` : `${stage.id}/`;
}

/** The stages a learner must pass to pass the course: all but the practice challenges. */
export function countedStages(course: Pick<CourseData, 'stages'>): CourseStageEntry[] {
  return course.stages.filter((stage) => !stage.practice);
}

export interface PlacedStage {
  entry: CourseStageEntry;
  /** Its place among the counted stages, from 1; nothing for a practice challenge. */
  number?: number;
  /** True for the first stage of every arc after the first, where a gap goes. */
  opensArc: boolean;
}

/** Every stage with its number, in one group for each arc; one group in all for a course with no arcs. */
export function stageGroups(course: Pick<CourseData, 'stages' | 'arcs'>): { arc?: CourseArc; stages: PlacedStage[] }[] {
  let number = 0;
  const placed = course.stages.map((entry, place) => ({
    entry,
    number: entry.practice ? undefined : ++number,
    opensArc: place > 0 && entry.arc !== course.stages[place - 1].arc,
  }));
  if (!course.arcs) return [{ stages: placed }];
  return course.arcs.map((arc) => ({ arc, stages: placed.filter((stage) => stage.entry.arc === arc.id) }));
}
