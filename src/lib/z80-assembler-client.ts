/**
 * The page's side of z80-assembler-worker.ts, for every AssembleAndRun editor
 * on the page. See worker-jobs.ts for when the worker is replaced.
 */
import AssemblerWorker from './z80-assembler-worker.ts?worker';
import { workerJobs } from './worker-jobs';

type Job =
  | { kind: 'assemble'; dialect: string; source: string; debugFile?: string }
  | { kind: 'tape'; dialect: string; source: string; name: string; format: string };
export type AssemblerRequest = Job & { id: number };
export type AssemblerReply =
  | { id: number; json: string | null }
  | { id: number; bytes: Uint8Array | null }
  | { id: number; error: string; fatal: boolean };

const send = workerJobs<Job, AssemblerReply>({
  create: () => new AssemblerWorker(),
  // Longer than any lesson's assembly, including loading the WebAssembly the first time.
  timeoutMs: 15_000,
  tooLong: 'assembling took too long. Look for a repeat or macro that expands far more than you meant.',
  stopped: 'the assembler stopped unexpectedly. Try again.',
});

/** The assembler's JSON result for `source`, as `assemble` returns it. */
export async function assembleInWorker(dialect: string, source: string, debugFile?: string): Promise<string | null> {
  const reply = await send({ kind: 'assemble', dialect, source, debugFile });
  return 'json' in reply ? reply.json : null;
}

/** A tape image of `source`, or null if it did not assemble. */
export async function tapeInWorker(dialect: string, source: string, name: string, format = 'tap'): Promise<Uint8Array | null> {
  const reply = await send({ kind: 'tape', dialect, source, name, format });
  return 'bytes' in reply ? reply.bytes : null;
}
