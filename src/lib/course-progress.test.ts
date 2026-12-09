import { describe, expect, it } from 'vitest';
import { CourseProgress, STORAGE_KEY } from './course-progress';

const memory = () => {
  const items = new Map<string, string>();
  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value) };
};

describe('course progress', () => {
  it('remembers each stage under its course and stage ids', () => {
    const store = memory();
    new CourseProgress(store).record('assembly/paging', 'bank-port', 'passed');
    const again = new CourseProgress(store);
    expect(again.stage('assembly/paging', 'bank-port')).toBe('passed');
    expect(again.stage('assembly/paging', 'banks')).toBeUndefined();
    expect(JSON.parse(store.getItem(STORAGE_KEY)!).version).toBe(1);
  });

  it('never turns a pass back into shown or skipped', () => {
    const progress = new CourseProgress(memory());
    progress.record('c', 's', 'passed');
    progress.record('c', 's', 'shown');
    progress.record('c', 's', 'skipped');
    expect(progress.stage('c', 's')).toBe('passed');
    progress.record('c', 't', 'skipped');
    progress.record('c', 't', 'shown');
    expect(progress.stage('c', 't')).toBe('shown');
  });

  it('exports a file another browser can import, keeping the better state', () => {
    const here = new CourseProgress(memory());
    here.record('c', 'a', 'passed');
    here.record('c', 'b', 'skipped');
    const there = new CourseProgress(memory());
    there.record('c', 'b', 'shown');
    there.import(here.export());
    expect(there.stage('c', 'a')).toBe('passed');
    expect(there.stage('c', 'b')).toBe('shown');
  });

  it('rejects a file that is not progress, in words a learner can act on', () => {
    const progress = new CourseProgress(memory());
    expect(() => progress.import('not json')).toThrow("isn't readable JSON");
    expect(() => progress.import('{"version":2,"courses":{}}')).toThrow('version 2');
    expect(() => progress.import('[]')).toThrow("isn't a Code198x progress file");
  });

  it('drops unknown states from an imported file', () => {
    const progress = new CourseProgress(memory());
    progress.import('{"version":1,"courses":{"c":{"a":"passed","b":"mastered"}}}');
    expect(progress.stage('c', 'a')).toBe('passed');
    expect(progress.stage('c', 'b')).toBeUndefined();
  });

  it('keeps working when storage is missing or throws', () => {
    const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    const blocked = new CourseProgress(throwing);
    blocked.record('c', 's', 'passed');
    expect(blocked.stage('c', 's')).toBe('passed');
    const none = new CourseProgress(null);
    none.record('c', 's', 'shown');
    expect(none.stage('c', 's')).toBe('shown');
  });

  it('starts afresh when saved progress is unreadable', () => {
    const store = memory();
    store.setItem(STORAGE_KEY, '{broken');
    expect(new CourseProgress(store).stage('c', 's')).toBeUndefined();
  });

  it('forgets one course when asked, and leaves the others', () => {
    const store = memory();
    const progress = new CourseProgress(store);
    progress.record('a/one', 's', 'passed');
    progress.record('a/two', 's', 'passed');
    store.setItem('code198x-course-questions', JSON.stringify({ 'a/one/s': 1, 'a/two/s': 2 }));
    progress.reset('a/one');
    expect(progress.stage('a/one', 's')).toBeUndefined();
    expect(progress.stage('a/two', 's')).toBe('passed');
    expect(progress.courses()).toEqual(['a/two']);
    expect(new CourseProgress(store).stage('a/one', 's')).toBeUndefined();
    expect(JSON.parse(store.getItem('code198x-course-questions')!)).toEqual({ 'a/two/s': 2 });
  });

  it('forgets everything when asked', () => {
    const store = memory();
    const progress = new CourseProgress(store);
    progress.record('a/one', 's', 'passed');
    store.setItem('code198x-course-questions', JSON.stringify({ 'a/one/s': 1 }));
    progress.reset();
    expect(progress.courses()).toEqual([]);
    expect(JSON.parse(store.getItem('code198x-course-questions')!)).toEqual({});
  });
});
