/**
 * A course stage's question: a prompt and a few choices, one of them right.
 *
 * Not every challenge is answered with code. Where understanding is the skill,
 * a question checks it faster than a program would. Each wrong choice is a
 * mistake a learner might plausibly make, and says why it is wrong, as a wrong
 * solution's message does for a coded check. The right choice says why it is
 * right, because a lucky guess should still teach.
 *
 * A deciding question is passed only by the right answer first time: with a
 * handful of choices, trying each in turn would otherwise always pass. So a
 * stage gives several versions of its question, and a learner who answers one
 * wrongly reads why, then gets a fresh one to pass on. See `versionsOf`.
 *
 * A stage's deciding question lives in src/courses/<stage>/question.ts, which
 * exports one question or a list of versions. A
 * question that opens a coded stage, asking the learner to predict what they
 * are about to see, lives in opening.ts and does not decide whether the stage
 * is passed. See the docs repository, specifications/course.md.
 */
import { fail, pass, type Result } from './course-check';

export interface Choice {
  /** Stable within the question; recorded with the learner's answer. */
  id: string;
  /** What the learner reads and picks. */
  text: string;
  /** Why this choice is right, or why it is wrong. */
  why: string;
  /** The text is binary digits: draw it as pixels too, with the digits beneath. */
  bits?: boolean;
  right?: true;
}

export interface Question {
  kind: 'question';
  prompt: string;
  choices: Choice[];
}

export const question = (definition: Omit<Question, 'kind'>): Question => ({ kind: 'question', ...definition });

/** The result of picking a choice, in the same shape a coded check returns. */
export function answer(asked: Question, id: string): Result {
  const picked = asked.choices.find((choice) => choice.id === id);
  if (!picked) return fail('Pick one of the answers first.');
  return picked.right ? pass(picked.why) : fail(picked.why);
}

/** What is wrong with a question as written; empty when it can be asked. */
export function problems(asked: Question): string[] {
  const found: string[] = [];
  const right = asked.choices.filter((choice) => choice.right);
  if (!asked.prompt.trim()) found.push('the question has no prompt');
  if (right.length !== 1) found.push(`a question has exactly one right choice; this has ${right.length}`);
  if (asked.choices.length - right.length < 2) found.push('a question needs at least two wrong choices, each a plausible mistake');
  const ids = asked.choices.map((choice) => choice.id);
  if (new Set(ids).size !== ids.length) found.push('two choices share an id');
  const texts = asked.choices.map((choice) => choice.text.trim());
  if (new Set(texts).size !== texts.length) found.push('two choices read the same');
  for (const choice of asked.choices) {
    if (!choice.text.trim()) found.push(`choice "${choice.id}" has no text`);
    if (!choice.why.trim()) found.push(`choice "${choice.id}" does not say why it is ${choice.right ? 'right' : 'wrong'}`);
  }
  return found;
}

/** A question file's versions, in the order learners meet them. */
export const versionsOf = (asked: Question | Question[]): Question[] => (Array.isArray(asked) ? asked : [asked]);

/**
 * What is wrong with a stage's deciding question; empty when it can be asked.
 * It needs a second version at least, so a wrong first answer leaves a way to pass.
 */
export function decidingProblems(asked: Question | Question[]): string[] {
  const versions = versionsOf(asked);
  const found = versions.flatMap((version, place) => problems(version).map((problem) => `version ${place + 1}: ${problem}`));
  if (versions.length < 2) found.push('a deciding question needs at least two versions: a pass needs the right answer first time, so a learner who gets one wrong needs a fresh one');
  const prompts = versions.map((version) => version.prompt.trim());
  if (new Set(prompts).size !== prompts.length) found.push('two versions ask the same thing');
  return found;
}
