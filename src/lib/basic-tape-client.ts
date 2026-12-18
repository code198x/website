/**
 * The page's side of basic-tape-worker.ts. See worker-jobs.ts for when the
 * worker is replaced.
 */
import BasicTapeWorker from './basic-tape-worker.ts?worker';
import { nameTheLine } from './listing-row';
import { workerJobs } from './worker-jobs';

type Job = { source: string; name: string };
export type BasicTapeRequest = Job & { id: number };
export type BasicTapeReply = { id: number; bytes: Uint8Array } | { id: number; error: string; fatal: boolean };

const send = workerJobs<Job, BasicTapeReply>({
  create: () => new BasicTapeWorker(),
  // Longer than any listing's conversion, including loading the WebAssembly the first time.
  timeoutMs: 15_000,
  tooLong: 'turning the listing into a tape took too long. Try again with a shorter listing.',
  stopped: 'the listing could not be turned into a tape. Try again.',
});

/** The tape `basicTape` makes from `source`. Rejects with the reason if it cannot. */
export async function basicTapeInWorker(source: string, name: string): Promise<Uint8Array> {
  let reply: BasicTapeReply;
  try {
    reply = await send({ source, name });
  } catch (problem) {
    throw new Error(nameTheLine(problem instanceof Error ? problem.message : String(problem), source));
  }
  if (!('bytes' in reply)) throw new Error('the listing could not be turned into a tape.');
  return reply.bytes;
}
