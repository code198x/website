/**
 * A typed-value question: the learner works a number out and types it.
 *
 * Unlike a multiple-choice question, the answer has to be produced, not
 * recognised. Each mistake worth anticipating is a wrong number with its own
 * explanation, as a wrong choice has; any other wrong number gets `otherwise`.
 *
 * These are practice: a few sit in a lesson before its challenge, so a sum is
 * done by hand before the code does it. They record no progress and can be
 * tried as often as the learner likes. They live in a stage's practice.ts,
 * which exports a list. See the docs repository, specifications/course.md.
 */
import { hex, type Result, fail, pass } from './course-check';

export interface TypedQuestion {
  prompt: string;
  answer: number;
  /** Why the answer is what it is; shown when the learner gets it right. */
  why: string;
  /** Wrong numbers a learner might plausibly reach, each with what went wrong. */
  mistakes: { value: number; why: string }[];
  /** What to say about any other wrong number: a nudge, not the answer. */
  otherwise: string;
}

/**
 * The number a learner typed: decimal, hex as `$4C87` or `0x4C87`, or binary
 * as `%1010`. Undefined if it is not a number in one of those forms.
 */
export function typedNumber(text: string): number | undefined {
  const tidy = text.trim().replace(/[\s_,]/g, '');
  const read = (digits: string, pattern: RegExp, radix: number) => (pattern.test(digits) ? parseInt(digits, radix) : undefined);
  if (/^(\$|0x)/i.test(tidy)) return read(tidy.replace(/^(\$|0x)/i, ''), /^[0-9a-f]+$/i, 16);
  if (tidy.startsWith('%')) return read(tidy.slice(1), /^[01]+$/, 2);
  return read(tidy, /^[0-9]+$/, 10);
}

/** What a typed answer earns, in the shape every check returns. */
export function typedAnswer(asked: TypedQuestion, text: string): Result {
  if (!text.trim()) return fail('Type your answer first.');
  const value = typedNumber(text);
  if (value === undefined) {
    // Hex typed without its sign, such as 4C87, is the likeliest slip.
    return fail(/^[0-9a-f]+$/i.test(text.trim())
      ? `Write hex with a $ in front, such as ${hex(asked.answer > 255 ? 0x4000 : 0x2a, asked.answer > 255 ? 4 : 2)}.`
      : 'That is not a number. Type it in decimal, or in hex with a $ in front.');
  }
  if (value === asked.answer) return pass(asked.why);
  // Digits that would be right in hex, typed without the sign.
  if (/^[0-9]+$/.test(text.trim()) && parseInt(text.trim(), 16) === asked.answer) {
    return fail(`Those are the right digits for hex, but without a $ they read as decimal. Write $${text.trim()}.`);
  }
  return fail(asked.mistakes.find((mistake) => mistake.value === value)?.why ?? asked.otherwise);
}

/** What is wrong with a typed question as written; empty when it can be asked. */
export function typedProblems(asked: TypedQuestion): string[] {
  const found: string[] = [];
  if (!asked.prompt.trim()) found.push('the question has no prompt');
  if (!Number.isInteger(asked.answer) || asked.answer < 0) found.push('the answer must be a whole number, zero or more');
  if (!asked.why.trim()) found.push('the question does not say why its answer is right');
  if (!asked.otherwise.trim()) found.push('the question has nothing to say about an unexpected wrong answer');
  if (asked.mistakes.length === 0) found.push('a typed question needs at least one mistake it expects, with what went wrong');
  const values = asked.mistakes.map((mistake) => mistake.value);
  if (new Set(values).size !== values.length) found.push('two mistakes are the same number');
  for (const mistake of asked.mistakes) {
    if (mistake.value === asked.answer) found.push(`${mistake.value} is listed as a mistake, but it is the answer`);
    if (!mistake.why.trim()) found.push(`the mistake ${mistake.value} does not say what went wrong`);
  }
  return found;
}
