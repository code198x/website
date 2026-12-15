/**
 * Send jobs to a worker that runs a learner's input through WebAssembly, and
 * get the replies back.
 *
 * One worker serves every caller on the page. It is replaced, and every job
 * still waiting is rejected with a plain message, when:
 *
 * - a job takes longer than `timeoutMs` (the input made the tool run away);
 * - the worker dies;
 * - the worker replies `fatal: true`, meaning the WebAssembly trapped and its
 *   instance can no longer be trusted with another job.
 *
 * The worker side replies `{ id, error, fatal }` on failure, or `{ id, ...result }`.
 */
export type JobReply = { id: number } & ({ error: string; fatal: boolean } | Record<string, unknown>);

export function workerJobs<Job extends object, Reply extends JobReply>(options: {
  create: () => Worker;
  timeoutMs: number;
  /** Shown when a job runs past `timeoutMs`. */
  tooLong: string;
  /** Shown when the worker dies or traps. */
  stopped: string;
}): (job: Job) => Promise<Reply> {
  let worker: Worker | null = null;
  let nextId = 0;
  const waiting = new Map<number, { resolve: (reply: Reply) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();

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
    worker = options.create();
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      const entry = waiting.get(data.id);
      if (!entry) return;
      waiting.delete(data.id);
      clearTimeout(entry.timer);
      if ('error' in data) {
        // Replace the worker before the next job reaches a damaged instance.
        if (data.fatal) restart(options.stopped);
        entry.reject(new Error(String(data.error)));
      } else entry.resolve(data);
    };
    worker.onerror = () => restart(options.stopped);
    return worker;
  }

  return (job: Job) => {
    const id = nextId++;
    return new Promise<Reply>((resolve, reject) => {
      const timer = setTimeout(() => restart(options.tooLong), options.timeoutMs);
      waiting.set(id, { resolve, reject, timer });
      start().postMessage({ id, ...job });
    });
  };
}

/** The worker side: whether a caught error means the instance is damaged. */
export const isTrap = (error: unknown) => error instanceof WebAssembly.RuntimeError;
