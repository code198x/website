/**
 * Every course question as written: one right choice, at least two wrong
 * ones, and a reason on each. A stage's deciding question is question.ts; a
 * question that opens a coded stage is opening.ts.
 */
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { answer, problems, type Question } from './course-question';

const questions = import.meta.glob<{ default: Question }>(['../courses/**/question.ts', '../courses/**/opening.ts'], { eager: true });

it('finds the course questions', () => {
  expect(Object.keys(questions).length).toBeGreaterThan(0);
});

for (const [module, { default: asked }] of Object.entries(questions)) {
  describe(path.relative('../courses', module), () => {
    it('is well made', () => {
      expect(problems(asked)).toEqual([]);
    });
    it('passes its right choice and fails the others', () => {
      for (const choice of asked.choices) expect(answer(asked, choice.id).passed, choice.id).toBe(choice.right === true);
    });
  });
}
