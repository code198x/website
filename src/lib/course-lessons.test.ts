import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Every stage is the same kind of page: its sections carry the same names in
 * the same order, whichever course it belongs to. A prediction comes first,
 * practice by hand has one name, and the stage ends on its task.
 */
const root = path.resolve('src/courses');
const lessons = fs.globSync('**/lesson.astro', { cwd: root });

describe('course lessons', () => {
  it('exist', () => expect(lessons.length).toBeGreaterThan(0));

  for (const lesson of lessons) {
    describe(lesson, () => {
      const text = fs.readFileSync(path.join(root, lesson), 'utf8');
      const headings = [...text.matchAll(/<h2>(.*?)<\/h2>/g)].map((match) => match[1]);
      const headingBefore = (marker: string) => [...text.slice(0, text.indexOf(marker)).matchAll(/<h2>(.*?)<\/h2>/g)].at(-1)?.[1];

      it('ends on "Your turn", inside the task bench', () => {
        expect(headings.at(-1)).toBe('Your turn');
        expect(headings.filter((heading) => heading === 'Your turn')).toHaveLength(1);
        expect(text).toContain('<section class="course-task">\n<h2>Your turn</h2>');
      });

      it('opens a prediction under "First, a guess", before anything else', () => {
        const opening = /<CourseQuestion [^>]*\bopening\b/.exec(text);
        if (!opening) return expect(headings).not.toContain('First, a guess');
        expect(headings[0]).toBe('First, a guess');
        expect(headingBefore(opening[0])).toBe('First, a guess');
      });

      it('puts practice sums under "Try it by hand"', () => {
        if (!text.includes('<CourseTyped ')) return expect(headings).not.toContain('Try it by hand');
        expect(headingBefore('<CourseTyped ')).toBe('Try it by hand');
      });

      it('starts by saying why the stage matters', () => {
        expect(text.split('---').at(-1)!.trimStart().startsWith('<p class="course-why">')).toBe(true);
      });
    });
  }
});
