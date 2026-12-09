import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { typedAnswer, typedNumber, typedProblems, type TypedQuestion } from './course-typed';

const asked: TypedQuestion = {
  prompt: 'What is $4000 plus three rows of 256?',
  answer: 0x4300,
  why: 'Three rows of 256 is $300.',
  mistakes: [{ value: 0x4003, why: 'That adds 1 for each row.' }],
  otherwise: 'Each row adds 256.',
};

describe('typedNumber', () => {
  it('reads decimal, hex and binary', () => {
    expect(typedNumber('17152')).toBe(17152);
    expect(typedNumber(' $4300 ')).toBe(0x4300);
    expect(typedNumber('0x4300')).toBe(0x4300);
    expect(typedNumber('$4c87')).toBe(0x4c87);
    expect(typedNumber('%1010')).toBe(10);
    expect(typedNumber('17,152')).toBe(17152);
  });
  it('refuses what is not a number', () => {
    for (const text of ['', 'abc', '4C87', '$', '$4G00', '%102', '-5', '1.5']) expect(typedNumber(text), text).toBeUndefined();
  });
});

describe('typedAnswer', () => {
  it('passes the answer in any form, with its reason', () => {
    for (const text of ['$4300', '17152', '0x4300']) expect(typedAnswer(asked, text)).toEqual({ passed: true, message: 'Three rows of 256 is $300.' });
  });
  it('explains a mistake it expected', () => {
    expect(typedAnswer(asked, '$4003')).toEqual({ passed: false, message: 'That adds 1 for each row.' });
  });
  it('nudges on any other wrong number without giving the answer', () => {
    const result = typedAnswer(asked, '99');
    expect(result).toEqual({ passed: false, message: 'Each row adds 256.' });
    expect(result.message).not.toContain('4300');
  });
  it('spots hex typed without its sign', () => {
    expect(typedAnswer(asked, '4300').message).toContain('Write $4300');
    expect(typedAnswer(asked, '4C00').message).toContain('Write hex with a $');
  });
  it('asks for an answer, and for a number', () => {
    expect(typedAnswer(asked, ' ').message).toBe('Type your answer first.');
    expect(typedAnswer(asked, 'lots').message).toContain('not a number');
  });
});

describe('typedProblems', () => {
  it('finds none in a well-made question', () => {
    expect(typedProblems(asked)).toEqual([]);
  });
  it('wants reasons, and mistakes that are not the answer', () => {
    expect(typedProblems({ ...asked, why: '' })).toContain('the question does not say why its answer is right');
    expect(typedProblems({ ...asked, mistakes: [] }).join()).toContain('at least one mistake');
    expect(typedProblems({ ...asked, mistakes: [{ value: 0x4300, why: 'x' }] }).join()).toContain('it is the answer');
  });
});

// Every course's practice questions, as written.
const practice = import.meta.glob<{ default: TypedQuestion[] }>('../courses/**/practice.ts', { eager: true });
for (const [module, { default: questions }] of Object.entries(practice)) {
  describe(path.relative('../courses', module), () => {
    it('is well made', () => {
      expect(questions.length).toBeGreaterThan(0);
      questions.forEach((question, place) => expect(typedProblems(question), `question ${place + 1}`).toEqual([]));
    });
    it('passes each answer and fails each mistake', () => {
      for (const question of questions) {
        expect(typedAnswer(question, String(question.answer)).passed).toBe(true);
        for (const mistake of question.mistakes) expect(typedAnswer(question, String(mistake.value)).passed).toBe(false);
      }
    });
  });
}
