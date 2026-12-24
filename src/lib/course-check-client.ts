/**
 * The page's side of course-check-worker.ts: send a source to a stage's check
 * and get its result back. One worker serves every stage on the page; if it
 * dies, traps or takes too long it is replaced, and the waiting checks are told so.
 */
import type { BbcRoms } from './bbc-run';
import type { BbcSnapshot } from './bbc-session';
import type { Result } from './course-check';
import type { ArtOutcome } from './course-art';
import type { Pixels } from './sprite-tools';
import CheckWorker from './course-check-worker.ts?worker';

/** A learner's program for a code stage, or their art for an art stage that runs on the Spectrum. */
type CheckJob = { check: string; source: string; dialect: string; roms?: BbcRoms; snapshot?: BbcSnapshot } | { check: string; art: Pixels; mask?: Pixels };
export type CheckRequest = CheckJob & { id: number };
export type CheckReply = { id: number; result: ArtOutcome } | { id: number; error: string; fatal?: boolean };

/** Longer than any check's run, including loading the worker's WebAssembly the first time. */
const TIMEOUT_MS = 60_000;

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, { resolve: (result: ArtOutcome) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();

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
    if ('error' in data) {
      // A trap may have damaged the worker's instance: replace it before the next check.
      if (data.fatal) restart('the checker stopped unexpectedly. Try again.');
      entry.reject(new Error(data.error));
    } else entry.resolve(data.result);
  };
  worker.onerror = () => restart('the checker stopped unexpectedly. Try again.');
  return worker;
}

function send(request: CheckJob): Promise<ArtOutcome> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => restart('the check took too long. Try again.'), TIMEOUT_MS);
    waiting.set(id, { resolve, reject, timer });
    const message: CheckRequest = { id, ...request };
    start().postMessage(message);
  });
}

/** Runs `source` against the check in src/courses/<check>/check.ts. A BBC Micro's check needs the learner's ROMs. */
export function checkInWorker(check: string, source: string, dialect: string, roms?: BbcRoms): Promise<Result> {
  return send({ check, source, dialect, roms });
}

/** Checks the BBC Micro the learner has been typing into, as it stands. */
export function checkSnapshotInWorker(check: string, snapshot: BbcSnapshot, roms: BbcRoms): Promise<Result> {
  return send({ check, source: '', dialect: '', roms, snapshot });
}

/** Runs an art stage that shows the art on the Spectrum; the outcome carries the screen. */
export function checkArtInWorker(check: string, art: Pixels, mask?: Pixels): Promise<ArtOutcome> {
  return send({ check, art, mask });
}
