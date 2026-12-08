/**
 * Courses: where each one and its stages live, in order.
 *
 * A course's file is src/content/courses/<system>/<track>/<course>/course.yaml,
 * with one MDX page per stage beside it, named by the stage's id. Its pages
 * are /systems/<system>/<track>/<course>/[<arc>/]<stage>/, and the course's
 * index is /systems/<system>/<track>/<course>/. A draft course builds only in
 * development, at <course>-draft, so it can sit beside the published module
 * it will replace. See docs/plans/2026-12-08-course-pages.md.
 */
import fs from 'node:fs';
import path from 'node:path';

export interface CourseData {
  title: string;
  strap: string;
  tree: string;
  draft: boolean;
  arcs: { id: string; name: string; strap: string; picture?: string }[];
  stages: Stage[];
  leadsTo?: { title: string; strap: string; picture?: string; href?: string };
}

export interface Stage {
  id: string;
  title: string;
  arc?: string;
  skill: string;
  branch: Branch;
  planned: boolean;
  check?: string;
}

/** The family-wide skill branches, in the order a course's skill tree shows them, with a Spectrum colour each. */
export const BRANCHES = {
  drawing: { name: 'Drawing the screen', colour: 'cyan' },
  words: { name: 'Words and text', colour: 'magenta' },
  data: { name: 'Where the data lives', colour: 'green' },
  numbers: { name: 'Numbers', colour: 'red' },
  rules: { name: 'Rules and their order', colour: 'yellow' },
  input: { name: 'Input', colour: 'blue' },
  moving: { name: 'Moving in real time', colour: 'green' },
  sound: { name: 'Sound', colour: 'magenta' },
  time: { name: 'Time and coordination', colour: 'yellow' },
  world: { name: 'Reading a world', colour: 'green' },
  minds: { name: 'Minds', colour: 'red' },
  interfaces: { name: 'Interfaces', colour: 'cyan' },
  system: { name: 'The system underneath', colour: 'blue' },
  beyond: { name: 'Beyond the machine', colour: 'white' },
} as const;
export type Branch = keyof typeof BRANCHES;

export interface Place {
  system: string;
  track: string;
  /** The course's folder name, which is its slug once published. */
  course: string;
}

/** A course.yaml's collection id, such as `sinclair-zx-spectrum/basic/meet-basic/course`, as a place. */
export function placeOf(id: string): Place {
  const parts = id.replace(/\/course$/, '').split('/');
  if (parts.length !== 3) throw new Error(`a course file belongs at <system>/<track>/<course>/course.yaml, not ${id}`);
  const [system, track, course] = parts;
  return { system, track, course };
}

/** The slug the course is served under: its folder name, with -draft while it is a draft. */
export const servedSlug = (place: Place, data: Pick<CourseData, 'draft'>) => (data.draft ? `${place.course}-draft` : place.course);

/** The course's index address. */
export const courseHref = (place: Place, data: Pick<CourseData, 'draft'>) =>
  `/systems/${place.system}/${place.track}/${servedSlug(place, data)}/`;

/** A stage's address, with its arc's id when the course has arcs. */
export const stageHref = (place: Place, data: Pick<CourseData, 'draft'>, stage: { id: string; arc?: string }) =>
  `${courseHref(place, data)}${stage.arc ? `${stage.arc}/` : ''}${stage.id}/`;

/** A stage page's collection id. */
export const stagePageId = (place: Place, stage: string) => `${place.system}/${place.track}/${place.course}/${stage}`;

/**
 * Problems that would leave a stage without its challenge: a missing check
 * folder, check.ts, start program or stage page. Empty when all is well. The
 * route fails the build on any of them, and courses.test.ts checks them too.
 */
export function problemsWith(place: Place, data: CourseData, pageIds: Set<string>, root = process.cwd()): string[] {
  const problems: string[] = [];
  for (const stage of data.stages) {
    if (stage.planned || !stage.check) continue;
    const folder = path.resolve(root, 'src/courses', stage.check);
    const named = `${place.course} stage ${stage.id}`;
    if (!fs.existsSync(path.join(folder, 'check.ts'))) problems.push(`${named}: no check.ts in src/courses/${stage.check}`);
    if (!['start.bas', 'start.asm'].some((file) => fs.existsSync(path.join(folder, file)))) {
      problems.push(`${named}: no start.bas or start.asm in src/courses/${stage.check}`);
    }
    if (!pageIds.has(stagePageId(place, stage.id))) {
      problems.push(`${named}: no page at src/content/courses/${stagePageId(place, stage.id)}.mdx`);
    }
  }
  return problems;
}
