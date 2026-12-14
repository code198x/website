import { describe, expect, it } from 'vitest';
import { answer, decidingProblems, problems, question, versionsOf, type Question } from './course-question';

const asked = question({
  prompt: 'Which colour is the border after LD A,4 and OUT ($FE),A?',
  choices: [
    { id: 'green', text: 'Green', why: 'Colour 4 is green.', right: true },
    { id: 'red', text: 'Red', why: 'Red is colour 2.' },
    { id: 'blue', text: 'Blue', why: 'Blue is colour 1.' },
  ],
});

describe('answer', () => {
  it('passes the right choice with its reason', () => {
    expect(answer(asked, 'green')).toEqual({ passed: true, message: 'Colour 4 is green.' });
  });
  it('fails a wrong choice with its own reason', () => {
    expect(answer(asked, 'red')).toEqual({ passed: false, message: 'Red is colour 2.' });
  });
  it('asks for a choice when none was picked', () => {
    expect(answer(asked, '')).toEqual({ passed: false, message: 'Pick one of the answers first.' });
  });
});

describe('problems', () => {
  const change = (edit: (copy: Question) => void) => {
    const copy: Question = { ...asked, choices: asked.choices.map((choice) => ({ ...choice })) };
    edit(copy);
    return problems(copy);
  };
  it('finds none in a well-made question', () => {
    expect(problems(asked)).toEqual([]);
  });
  it('wants exactly one right choice', () => {
    expect(change((copy) => { copy.choices[1].right = true; })).toContain('a question has exactly one right choice; this has 2');
    expect(change((copy) => { delete copy.choices[0].right; })).toContain('a question has exactly one right choice; this has 0');
  });
  it('wants two wrong choices', () => {
    expect(change((copy) => { copy.choices.pop(); })).toContain('a question needs at least two wrong choices, each a plausible mistake');
  });
  it('wants every choice to say why', () => {
    expect(change((copy) => { copy.choices[2].why = ' '; })).toContain('choice "blue" does not say why it is wrong');
    expect(change((copy) => { copy.choices[0].why = ''; })).toContain('choice "green" does not say why it is right');
  });
  it('wants choices a learner can tell apart', () => {
    expect(change((copy) => { copy.choices[2].id = 'red'; })).toContain('two choices share an id');
    expect(change((copy) => { copy.choices[2].text = 'Red'; })).toContain('two choices read the same');
  });
});

describe('a deciding question', () => {
  const other = question({ ...asked, prompt: 'Which colour is the border after LD A,2 and OUT ($FE),A?' });
  it('treats one question as a single version', () => {
    expect(versionsOf(asked)).toEqual([asked]);
    expect(versionsOf([asked, other])).toEqual([asked, other]);
  });
  it('needs a second version, so a wrong first answer leaves a way to pass', () => {
    expect(decidingProblems([asked, other])).toEqual([]);
    expect(decidingProblems(asked).join()).toContain('at least two versions');
  });
  it('wants versions that differ, and reports a fault by version', () => {
    expect(decidingProblems([asked, asked])).toContain('two versions ask the same thing');
    expect(decidingProblems([asked, { ...other, prompt: ' ' }])).toContain('version 2: the question has no prompt');
  });
});
