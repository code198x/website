/**
 * Every course question as written: one right choice, at least two wrong
 * ones, and a reason on each. A stage's deciding question is question.ts,
 * and needs at least two versions, because it is passed only by the right
 * answer first time. A question that opens a coded stage is opening.ts.
 */
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { answer, decidingProblems, problems, versionsOf, type Question } from './course-question';

const deciding = import.meta.glob<{ default: Question | Question[] }>('../courses/**/question.ts', { eager: true });
const opening = import.meta.glob<{ default: Question }>('../courses/**/opening.ts', { eager: true });

it('finds the course questions', () => {
  expect(Object.keys(deciding).length + Object.keys(opening).length).toBeGreaterThan(0);
});

const answers = (asked: Question) => {
  for (const choice of asked.choices) expect(answer(asked, choice.id).passed, choice.id).toBe(choice.right === true);
};

for (const [module, { default: asked }] of Object.entries(deciding)) {
  describe(path.relative('../courses', module), () => {
    it('is well made, with a fresh version for a learner who gets one wrong', () => {
      expect(decidingProblems(asked)).toEqual([]);
    });
    it('passes each version\'s right choice and fails the others', () => {
      versionsOf(asked).forEach(answers);
    });
  });
}

for (const [module, { default: asked }] of Object.entries(opening)) {
  describe(path.relative('../courses', module), () => {
    it('is well made', () => {
      expect(problems(asked)).toEqual([]);
    });
    it('passes its right choice and fails the others', () => answers(asked));
  });
}
