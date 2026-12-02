/**
 * The page's side of course-check-worker.ts: send a source to a stage's check
 * and get its result back. One worker serves every stage on the page; if it
 * dies or takes too long it is replaced, and the waiting checks are told so.
 */
import type { Result } from './course-check';
import CheckWorker from './course-check-worker.ts?worker';

export interface CheckRequest { id: number; check: string; source: string; dialect: string }
export type CheckReply = { id: number; result: Result } | { id: number; error: string };

/** Longer than any check's run, including loading the worker's WebAssembly the first time. */
const TIMEOUT_MS = 30_000;

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, { resolve: (result: Result) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();

function restart(message: string) {
  worker?.terminate();
  worker = null;
  for (const [id, entry] of waiting) {
    clearTimeout(entry.timer);
    entry.reject(new Error(message));
    waiting.delete(id);
  }
}

function start(): Worker {
  if (worker) return worker;
  worker = new CheckWorker();
  worker.onmessage = ({ data }: MessageEvent<CheckReply>) => {
    const entry = waiting.get(data.id);
    if (!entry) return;
    waiting.delete(data.id);
    clearTimeout(entry.timer);
    if ('error' in data) entry.reject(new Error(data.error));
    else entry.resolve(data.result);
  };
  worker.onerror = () => restart('the checker stopped unexpectedly. Try again.');
  return worker;
}

/** Runs `source` against the check in src/courses/<check>/check.ts. */
export function checkInWorker(check: string, source: string, dialect: string): Promise<Result> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => restart('the check took too long. Try again.'), TIMEOUT_MS);
    waiting.set(id, { resolve, reject, timer });
    start().postMessage({ id, check, source, dialect } satisfies CheckRequest);
  });
}
