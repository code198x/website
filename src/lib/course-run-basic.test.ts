/** BASIC stages on the real 48K ROM: answers typed at INPUT, variables and reports read back. */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { beforeAll, expect, it, vi } from 'vitest';
import initSpectrum, { Spectrum } from '@emu198x/zx-spectrum';
import { check, pass, type Check, type StageMachine } from './course-check';
import { runBasicStage } from './course-run';

// Each run boots a 48K, a second or two of wall time, more under a full
// parallel run, and a test may make several runs.
vi.setConfig({ testTimeout: 60_000 });

const tools = { createSpectrum: () => Spectrum.createHeadlessBundled() };
beforeAll(async () => {
  const require = createRequire(import.meta.url);
  await initSpectrum({ module_or_path: await readFile(require.resolve('@emu198x/zx-spectrum/emu198x_spectrum_web_bg.wasm')) });
});

/** Runs a listing and hands back what a check saw. The machine is freed after the check, so read it during. */
function seen(source: string, run: Check['run'], read: (machine: StageMachine) => unknown = () => undefined) {
  let tested = false;
  let report: ReturnType<StageMachine['report']>;
  let reading: unknown;
  const result = runBasicStage(tools, source, check({
    language: 'basic',
    run,
    test(machine) {
      tested = true;
      report = machine.report();
      reading = read(machine);
      return pass('read');
    },
  }));
  return { result, tested, reading, report: () => report };
}

it('types each answer at its own INPUT, even with a pause between them', () => {
  const { result, reading } = seen(
    '10 INPUT "Name? ";n$\n20 PAUSE 50\n30 INPUT "Age? ";a\n40 PRINT n$;" is ";a',
    { frames: 100, answers: ['Jo Smith', '42'] },
    (machine) => [machine.variable('n$'), machine.variable('a'), machine.screenText()[0]],
  );
  expect(result.passed, result.message).toBe(true);
  const [name, age, line] = reading as [string, number, string];
  expect(name).toBe('Jo Smith');
  expect(age).toBe(42);
  expect(line).toContain('Jo Smith is 42');
});

it('runs for as many frames as the check asks', () => {
  // Entering and starting the listing runs some frames first: under 50, boot included.
  const after = (frames: number) => seen('10 PAUSE 100\n20 LET done=1', { frames }, (machine) => machine.variable('done')).reading;
  expect(after(20)).toBeUndefined();
  expect(after(110)).toBe(1);
});

it('types capitals, digits and the punctuation on the keys', () => {
  const answer = 'Hi, it\'s 9.5! (a+b)*c/d-e=f; g:h? <i> "j" @#$%&_^£';
  const { result, reading } = seen('10 INPUT LINE t$', { frames: 50, answers: [answer] }, (machine) => machine.variable('t$'));
  expect(result.passed, result.message).toBe(true);
  // The ROM keeps £ as character 96.
  expect(reading).toBe(answer.replace('£', '`'));
});

it('reads the report a finished program stopped with', () => {
  expect(seen('10 PRINT "hi"', { frames: 50 }).report()).toEqual({ code: '0', message: 'OK', line: 10, statement: 1 });
  expect(seen('10 PRINT "hi"\n20 STOP', { frames: 50 }).report()).toEqual({ code: '9', message: 'STOP statement', line: 20, statement: 1 });
  expect(seen('10 LET a=1: PRINT x', { frames: 50 }).report()).toEqual({ code: '2', message: 'Variable not found', line: 10, statement: 2 });
});

it('has no report while the program is still running or waiting at INPUT', () => {
  expect(seen('10 GO TO 10', { frames: 50 }).report()).toBeUndefined();
  // A program that prints a report-like line where reports go is not taken to have stopped.
  expect(seen('10 PRINT #1;"2 Variable not found, 10:1"\n20 GO TO 20', { frames: 50 }).report()).toBeUndefined();
  expect(seen('10 INPUT n', { frames: 50 }).report()).toBeUndefined();
});

it('says so when the program never asks for an answer', () => {
  const { result } = seen('10 PRINT "Hello"', { frames: 50, answers: ['Jo'] });
  expect(result.passed).toBe(false);
  expect(result.message).toContain("your program didn't ask");
  expect(result.message).toContain('0 OK, 10:1');
});

it('says so when the program asks fewer times than there are answers', () => {
  const { result } = seen('10 INPUT n$\n20 PRINT n$', { frames: 50, answers: ['Jo', 'Al'] });
  expect(result.passed).toBe(false);
  expect(result.message).toContain('only once');
});

it('says so when the program stops with an error before asking', () => {
  const { result } = seen('10 PRINT x\n20 INPUT n$', { frames: 50, answers: ['Jo'] });
  expect(result.passed).toBe(false);
  expect(result.message).toContain('2 Variable not found, 10:1');
});

it('fails a listing the Spectrum would not take, before running it', () => {
  const { result, tested } = seen('10 PRINT "unclosed', { frames: 50 });
  expect(result.passed).toBe(false);
  expect(result.message).toContain("wouldn't take your listing");
  expect(tested).toBe(false);
});

it('holds keys on the frames a check gives, and lets them go', () => {
  // Counts the frames P is down, and stops counting once it has been let go.
  const listing = '10 LET p=0: LET u=0\n20 IF INKEY$="p" THEN LET p=p+1: LET u=0: GO TO 20\n30 IF p>0 THEN LET u=u+1\n40 GO TO 20';
  const held = seen(listing, { frames: 200, keys: [{ key: 'p', at: 20, frames: 60 }] }, (machine) => [machine.variable('p'), machine.variable('u')]);
  expect(held.result.passed, held.result.message).toBe(true);
  const [pressed, after] = held.reading as [number, number];
  expect(pressed).toBeGreaterThan(0);
  expect(after).toBeGreaterThan(0);
  const untouched = seen(listing, { frames: 200 }, (machine) => machine.variable('p'));
  expect(untouched.reading).toBe(0);
});

it('looks at the screen on the frames a check gives, as it was then', () => {
  const listing = '10 BORDER 0: CLS\n20 PRINT AT 0,0; BRIGHT (INKEY$="p");INKEY$;" "\n30 GO TO 20';
  const { result, reading } = seen(listing, { frames: 120, keys: [{ key: 'p', at: 40, frames: 40 }], looks: [30, 70, 110] }, (machine) =>
    machine.looks().map((look) => [look.screenText()[0].trim(), look.byte(22528) & 0x40]));
  expect(result.passed, result.message).toBe(true);
  expect(reading).toEqual([['', 0], ['p', 0x40], ['', 0]]);
  expect(seen(listing, { frames: 20 }, (machine) => machine.looks()).reading).toEqual([]);
});

it('lets go of a key still held when the run ends', () => {
  const { result } = seen('10 GO TO 10', { frames: 30, keys: [{ key: 'p', at: 0, frames: 1000 }] });
  expect(result.passed, result.message).toBe(true);
});

it('refuses to hold a key the Spectrum has no single key for', () => {
  expect(() => seen('10 GO TO 10', { frames: 10, keys: [{ key: 'pq', at: 0, frames: 5 }] })).toThrow(/can't hold/);
});

it('hears each BEEP as a note with its pitch and length', () => {
  const { result, reading } = seen(
    '10 PAUSE 10\n20 BEEP .2,0\n30 PAUSE 10\n40 BEEP .4,12',
    { frames: 100, listen: true },
    (machine) => machine.sound(),
  );
  expect(result.passed, result.message).toBe(true);
  const notes = reading as { start: number; frames: number; hz: number }[];
  expect(notes).toHaveLength(2);
  expect(notes[0].hz).toBeGreaterThan(255);
  expect(notes[0].hz).toBeLessThan(270);
  expect(notes[0].frames).toBeGreaterThanOrEqual(9);
  expect(notes[0].frames).toBeLessThanOrEqual(11);
  expect(notes[1].hz).toBeGreaterThan(510);
  expect(notes[1].hz).toBeLessThan(540);
  expect(notes[1].frames).toBeGreaterThanOrEqual(19);
  expect(notes[1].frames).toBeLessThanOrEqual(21);
  expect(notes[1].start).toBeGreaterThan(notes[0].start + notes[0].frames);
});

it('hears nothing from a silent program', () => {
  const { reading } = seen('10 PAUSE 50', { frames: 60, listen: true }, (machine) => machine.sound());
  expect(reading).toEqual([]);
});

it('fails a check that asks for sound without listening, blaming the check', () => {
  const result = runBasicStage(tools, '10 BEEP .1,0', check({
    language: 'basic',
    run: { frames: 20 },
    test: (machine) => (machine.sound().length ? pass('heard') : pass('quiet')),
  }));
  expect(result.passed).toBe(false);
  expect(result.message).toMatch(/fault in the check/);
});

it('answers for as long as the program asks, and keeps each question', () => {
  const { result, reading } = seen(
    '10 LET t=0\n20 INPUT "How many? ";n\n30 LET t=t+n: PRINT AT 0,0;t\n40 IF t<10 THEN GO TO 20\n50 PRINT "done"',
    { frames: 60, reply: (_, before) => String(before.length + 1) },
    (machine) => [machine.asked().map(({ answer }) => answer), machine.asked().map(({ screenText }) => screenText()[0].trim()), machine.screenText()[1].trim()],
  );
  expect(result.passed, result.message).toBe(true);
  expect(reading).toEqual([['1', '2', '3', '4'], ['', '1', '3', '6'], 'done']);
});

it('leaves a question that gets no reply, and a program that never asks has none', () => {
  const waiting = seen('10 INPUT n$\n20 GO TO 10', { frames: 60, reply: (_, before) => (before.length < 2 ? 'a' : undefined) }, (machine) => machine.asked().map(({ answer }) => answer));
  expect(waiting.reading).toEqual(['a', 'a', undefined]);
  expect(waiting.report()).toBeUndefined();
  expect(seen('10 PRINT "hi"', { frames: 60, reply: () => '' }, (machine) => machine.asked().length).reading).toBe(0);
});

it('hears what played between one question and the next', () => {
  const { result, reading } = seen(
    '10 INPUT n$\n20 BEEP .1,0\n30 INPUT n$\n40 INPUT n$\n50 BEEP .4,12\n60 INPUT n$',
    { frames: 60, listen: true, reply: (_, before) => (before.length < 3 ? 'abc' : undefined) },
    (machine) => machine.asked().map((question) => question.sound().map(({ frames, hz }) => [Math.round(frames / 5), Math.round(hz / 10)])),
  );
  expect(result.passed, result.message).toBe(true);
  expect(reading).toEqual([[], [[1, 26]], [], [[4, 52]]]);
});
