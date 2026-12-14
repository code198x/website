import { describe, expect, it } from 'vitest';
import { CourseProgress, QUESTIONS_KEY, STORAGE_KEY, forgetDrafts, lessonsDone } from './course-progress';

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

  const shelf = (start: Record<string, string>) => {
    const items = new Map(Object.entries(start));
    return {
      get length() { return items.size; },
      key: (place: number) => [...items.keys()][place] ?? null,
      removeItem: (key: string) => void items.delete(key),
      getItem: (key: string) => items.get(key) ?? null,
      keys: () => [...items.keys()],
    };
  };

  it('forgets one course\u2019s drafts, or every draft, and nothing else', () => {
    const start = {
      'code198x:assembly-draft:v1:/c/one:courses/sys/one/a/start.asm': '{}',
      'code198x:assembly-draft:v1:/c/one:courses/sys/one/b/start.asm': '{}',
      'code198x:assembly-draft:v1:/c/two:courses/sys/two/a/start.asm': '{}',
      'code198x:assembly-draft:v1:/lesson:unit.asm': '{}',
      'code198x-sound': 'on',
    };
    const one = shelf(start);
    forgetDrafts(one, 'sys/one');
    expect(one.keys()).toEqual(['code198x:assembly-draft:v1:/c/two:courses/sys/two/a/start.asm', 'code198x:assembly-draft:v1:/lesson:unit.asm', 'code198x-sound']);
    const all = shelf(start);
    forgetDrafts(all);
    expect(all.keys()).toEqual(['code198x-sound']);
  });

  it('lists the lessons marked done, and survives a damaged record', () => {
    expect(lessonsDone(shelf({ 'code198x-progress': '{"/a/":true,"/b/":false}' }))).toEqual(['/a/']);
    expect(lessonsDone(shelf({ 'code198x-progress': 'nonsense' }))).toEqual([]);
    expect(lessonsDone(shelf({}))).toEqual([]);
  });

  it('forgets one stage and leaves the rest', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value) };
    const progress = new CourseProgress(storage);
    progress.record('a/one', 'first', 'passed');
    progress.record('a/one', 'second', 'passed');
    store.set(QUESTIONS_KEY, JSON.stringify({ 'a/one/first': 2, 'a/one/second': 1 }));
    progress.forget('a/one', 'first');
    expect(progress.stage('a/one', 'first')).toBeUndefined();
    expect(progress.stage('a/one', 'second')).toBe('passed');
    expect(JSON.parse(store.get(QUESTIONS_KEY)!)).toEqual({ 'a/one/second': 1 });
    expect(new CourseProgress(storage).stage('a/one', 'first')).toBeUndefined();
  });
});
