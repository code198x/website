/**
 * Course progress, kept in the learner's browser.
 *
 * Keys are skill-tree ids: the course's production id (such as
 * `assembly/paging`) and the stage's own id, never a page address, so
 * progress survives a lesson moving. A stage is passed, shown (the learner
 * revealed the answer) or skipped. Passing stays passed: nothing later,
 * including an import, turns it back into shown or skipped.
 *
 * Storage can be missing or throw (private windows, blocked site data), so
 * every access is guarded and the page keeps working from memory instead.
 */

export type StageState = 'passed' | 'shown' | 'skipped';

export const STORAGE_KEY = 'code198x-courses';
export const VERSION = 1;

export interface ProgressFile {
  version: typeof VERSION;
  courses: Record<string, Record<string, StageState>>;
}

const RANK: Record<StageState, number> = { skipped: 0, shown: 1, passed: 2 };
const isState = (value: unknown): value is StageState => typeof value === 'string' && value in RANK;

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Where each question stage keeps which version of its question is due next. */
export const QUESTIONS_KEY = 'code198x-course-questions';

/** The browser's localStorage, or null where reading or writing it throws. */
export function browserStorage(): Store | null {
  try {
    const storage = globalThis.localStorage;
    storage.setItem(`${STORAGE_KEY}-probe`, '1');
    storage.removeItem(`${STORAGE_KEY}-probe`);
    return storage;
  } catch {
    return null;
  }
}

export class CourseProgress {
  #courses: ProgressFile['courses'] = {};
  #store: Store | null;

  constructor(store: Store | null = browserStorage()) {
    this.#store = store;
    try {
      const saved = store?.getItem(STORAGE_KEY);
      if (saved) this.#merge(parse(saved));
    } catch {
      // Unreadable saved progress starts afresh rather than breaking the page.
    }
  }

  stage(course: string, stage: string): StageState | undefined {
    return this.#courses[course]?.[stage];
  }

  record(course: string, stage: string, state: StageState) {
    this.#set(course, stage, state);
    this.#save();
  }

  /** The progress file a learner saves, to load elsewhere or show a teacher. */
  export(): string {
    const file: ProgressFile = { version: VERSION, courses: this.#courses };
    return JSON.stringify(file, null, 2);
  }

  /** Merges a saved progress file. Throws with a learner-readable message if the file isn't one. */
  import(text: string) {
    this.#merge(parse(text));
    this.#save();
  }

  /** The courses with anything recorded. */
  courses(): string[] {
    return Object.keys(this.#courses).filter((course) => Object.keys(this.#courses[course]).length > 0);
  }

  /**
   * Forgets one course, or everything. The learner asks for this; nothing else
   * calls it. A question stage's due version goes too, so the course starts as new.
   */
  reset(course?: string) {
    if (course === undefined) this.#courses = {};
    else delete this.#courses[course];
    this.#save();
    try {
      const due: Record<string, unknown> = JSON.parse(this.#store?.getItem(QUESTIONS_KEY) ?? '{}');
      const kept = Object.fromEntries(Object.entries(due).filter(([key]) => course !== undefined && !key.startsWith(`${course}/`)));
      this.#store?.setItem(QUESTIONS_KEY, JSON.stringify(kept));
    } catch {
      // Nothing readable to forget.
    }
  }

  /**
   * Forgets one stage, so the learner can do it again from nothing. Only the
   * learner asks for this. A question stage's due version goes with it.
   */
  forget(course: string, stage: string) {
    delete this.#courses[course]?.[stage];
    this.#save();
    try {
      const due: Record<string, unknown> = JSON.parse(this.#store?.getItem(QUESTIONS_KEY) ?? '{}');
      delete due[`${course}/${stage}`];
      this.#store?.setItem(QUESTIONS_KEY, JSON.stringify(due));
    } catch {
      // Nothing readable to forget.
    }
  }

  #merge(file: ProgressFile) {
    for (const [course, stages] of Object.entries(file.courses)) {
      for (const [stage, state] of Object.entries(stages)) this.#set(course, stage, state);
    }
  }

  #set(course: string, stage: string, state: StageState) {
    const stages = (this.#courses[course] ??= {});
    const current = stages[stage];
    if (!current || RANK[state] > RANK[current]) stages[stage] = state;
  }

  #save() {
    try {
      this.#store?.setItem(STORAGE_KEY, this.export());
    } catch {
      // A full or blocked store keeps progress for this visit only.
    }
  }
}

/** Where the older lessons keep their "mark as done" ticks, by page path. */
export const LESSONS_KEY = 'code198x-progress';

const DRAFT_PREFIX = 'code198x:assembly-draft:';

/**
 * Removes the editor drafts the browser has kept: one course's, given its
 * folder under src/courses/, or every draft on the site. A course started
 * again should open on its starting programs, not on old attempts.
 */
export function forgetDrafts(storage: Pick<Storage, 'length' | 'key' | 'removeItem'>, folder?: string) {
  const doomed: string[] = [];
  for (let place = 0; place < storage.length; place++) {
    const key = storage.key(place);
    if (key?.startsWith(DRAFT_PREFIX) && (folder === undefined || key.includes(`:courses/${folder}/`))) doomed.push(key);
  }
  doomed.forEach((key) => storage.removeItem(key));
}

/** The lessons marked done, as page paths. */
export function lessonsDone(storage: Pick<Storage, 'getItem'>): string[] {
  try {
    const saved: unknown = JSON.parse(storage.getItem(LESSONS_KEY) ?? '{}');
    return saved && typeof saved === 'object' ? Object.keys(saved).filter((path) => (saved as Record<string, unknown>)[path] === true) : [];
  } catch {
    return [];
  }
}

/** Fired on document when the page's progress changes, so every stage and control can redraw. */
export const PROGRESS_EVENT = 'code198x:course-progress';

let shared: CourseProgress | null = null;

/** One progress record per page, so stages and the save and load controls agree even with storage blocked. */
export function pageProgress(): CourseProgress {
  return (shared ??= new CourseProgress());
}

function parse(text: string): ProgressFile {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a Code198x progress file: it isn't readable JSON.");
  }
  const file = value as Partial<ProgressFile> | null;
  if (!file || typeof file !== 'object' || typeof file.courses !== 'object' || file.courses === null) {
    throw new Error("That file isn't a Code198x progress file.");
  }
  if (file.version !== VERSION) {
    throw new Error(`That progress file is version ${String(file.version)}; this page reads version ${VERSION}.`);
  }
  const courses: ProgressFile['courses'] = {};
  for (const [course, stages] of Object.entries(file.courses)) {
    if (!stages || typeof stages !== 'object') continue;
    for (const [stage, state] of Object.entries(stages)) {
      if (isState(state)) (courses[course] ??= {})[stage] = state;
    }
  }
  return { version: VERSION, courses };
}
