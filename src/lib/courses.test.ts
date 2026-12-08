/** Where courses and their stages live, and what fails a course's build. */
import { expect, it } from 'vitest';
import { courseHref, placeOf, problemsWith, servedSlug, stageHref, type CourseData } from './courses';

const place = placeOf('sinclair-zx-spectrum/basic/meet-basic/course');
const course = (stages: CourseData['stages'], draft = false): CourseData => ({
  title: 'Meet BASIC', strap: '', tree: 'basic/meet-basic-rewritten', draft, arcs: [], stages,
});

it('reads a course file\'s place from its id, and refuses one in the wrong place', () => {
  expect(place).toEqual({ system: 'sinclair-zx-spectrum', track: 'basic', course: 'meet-basic' });
  expect(() => placeOf('sinclair-zx-spectrum/meet-basic/course')).toThrow(/belongs at/);
});

it('serves a draft at -draft, and addresses stages by arc and id', () => {
  const draft = course([], true);
  expect(servedSlug(place, draft)).toBe('meet-basic-draft');
  expect(courseHref(place, course([]))).toBe('/systems/sinclair-zx-spectrum/basic/meet-basic/');
  expect(stageHref(place, draft, { id: 'print-at', arc: 'postcard' })).toBe('/systems/sinclair-zx-spectrum/basic/meet-basic-draft/postcard/print-at/');
  expect(stageHref(place, course([]), { id: 'print-at' })).toBe('/systems/sinclair-zx-spectrum/basic/meet-basic/print-at/');
});

it('finds nothing wrong with a stage that has its check, start program and page', () => {
  const stages = [{ id: 'print-at', title: 'A place on the screen', skill: 'Rows and columns', branch: 'drawing' as const, planned: false, check: 'sinclair-zx-spectrum/meet-basic/print-at' }];
  expect(problemsWith(place, course(stages), new Set(['sinclair-zx-spectrum/basic/meet-basic/print-at']))).toEqual([]);
});

it('names a missing check folder and a missing page', () => {
  const stages = [{ id: 'nowhere', title: 'Nowhere', skill: 'Nowhere', branch: 'rules' as const, planned: false, check: 'sinclair-zx-spectrum/meet-basic/nowhere' }];
  const problems = problemsWith(place, course(stages), new Set());
  expect(problems).toEqual(expect.arrayContaining([
    expect.stringMatching(/no check\.ts in src\/courses\/sinclair-zx-spectrum\/meet-basic\/nowhere/),
    expect.stringMatching(/no start\.bas or start\.asm/),
    expect.stringMatching(/no page at src\/content\/courses\/sinclair-zx-spectrum\/basic\/meet-basic\/nowhere\.mdx/),
  ]));
});

it('skips a planned stage, which has no check or page yet', () => {
  const stages = [{ id: 'rattle', title: 'A sound', skill: 'BEEP', branch: 'sound' as const, planned: true }];
  expect(problemsWith(place, course(stages), new Set())).toEqual([]);
});
