import { describe, expect, it } from 'vitest';
import { countedStages, stageGroups, stagePath, type CourseStageEntry } from './course-data';
import { courses } from '../courses';
import { drafts } from '../courses/drafts';

const stage = (id: string, more: Partial<CourseStageEntry> = {}): CourseStageEntry =>
  ({ id, title: id, summary: '', challenge: 'code', minutes: 5, level: 1, ...more });

describe('a course with arcs', () => {
  const course = {
    arcs: [{ id: 'one', title: 'One', summary: '' }, { id: 'two', title: 'Two', summary: '' }],
    stages: [stage('a', { arc: 'one' }), stage('b', { arc: 'one' }), stage('extra', { arc: 'one', practice: true }), stage('c', { arc: 'two' })],
  };

  it('puts the arc in a stage\'s address', () => {
    expect(stagePath(course.stages[0])).toBe('one/a/');
    expect(stagePath(stage('a'))).toBe('a/');
  });

  it('numbers the stages across arcs and gives a practice challenge no number', () => {
    const groups = stageGroups(course);
    expect(groups.map((group) => group.arc?.id)).toEqual(['one', 'two']);
    expect(groups.flatMap((group) => group.stages.map((placed) => placed.number))).toEqual([1, 2, undefined, 3]);
    expect(groups.flatMap((group) => group.stages.map((placed) => placed.opensArc))).toEqual([false, false, false, true]);
  });

  it('counts every stage but the practice challenges', () => {
    expect(countedStages(course).map((entry) => entry.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('every course', () => {
  for (const course of [...Object.values(courses), ...Object.values(drafts)]) {
    it(`${course.id} gives each stage an arc the course has, or has no arcs`, () => {
      const arcs = course.arcs?.map((arc) => arc.id);
      for (const entry of course.stages) {
        if (arcs) expect(arcs, entry.id).toContain(entry.arc);
        else expect(entry.arc, entry.id).toBeUndefined();
      }
      expect(new Set(course.stages.map((entry) => entry.id)).size).toBe(course.stages.length);
    });
  }
});
