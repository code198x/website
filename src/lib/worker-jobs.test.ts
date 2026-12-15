import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert';
import { isTrap, workerJobs, type JobReply } from './worker-jobs.ts';

/** A stand-in Worker: records what it was sent and whether it was terminated. */
class FakeWorker {
  sent: Array<{ id: number }> = [];
  terminated = false;
  onmessage: ((event: { data: JobReply }) => void) | null = null;
  onerror: (() => void) | null = null;
  postMessage(message: { id: number }) { this.sent.push(message); }
  terminate() { this.terminated = true; }
  reply(data: JobReply) { this.onmessage?.({ data }); }
}

let made: FakeWorker[];
const client = () => workerJobs<{ source: string }, JobReply>({
  create: () => { const worker = new FakeWorker(); made.push(worker); return worker as unknown as Worker; },
  timeoutMs: 1000,
  tooLong: 'too long',
  stopped: 'stopped',
});

beforeEach(() => { made = []; vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

test('a reply resolves its job, and the worker is kept', async () => {
  const send = client();
  const job = send({ source: 'a' });
  made[0].reply({ id: made[0].sent[0].id, json: 'ok' });
  assert.deepStrictEqual(await job, { id: 0, json: 'ok' });
  void send({ source: 'b' });
  assert.strictEqual(made.length, 1);
  assert.strictEqual(made[0].terminated, false);
});

test('a job that runs too long terminates the worker and rejects every waiting job', async () => {
  const send = client();
  const first = send({ source: 'runaway' });
  const second = send({ source: 'queued' });
  vi.advanceTimersByTime(1000);
  await assert.rejects(first, /too long/);
  await assert.rejects(second, /too long/);
  assert.strictEqual(made[0].terminated, true);
  void send({ source: 'next' });
  assert.strictEqual(made.length, 2, 'the next job gets a fresh worker');
});

test('a trap is reported, and the next job gets a fresh worker', async () => {
  const send = client();
  const job = send({ source: 'traps' });
  made[0].reply({ id: 0, error: 'RuntimeError: unreachable', fatal: true });
  await assert.rejects(job, /unreachable/);
  assert.strictEqual(made[0].terminated, true);
  void send({ source: 'next' });
  assert.strictEqual(made.length, 2);
});

test('an ordinary error keeps the worker', async () => {
  const send = client();
  const job = send({ source: 'bad' });
  made[0].reply({ id: 0, error: 'line 1: unknown instruction', fatal: false });
  await assert.rejects(job, /unknown instruction/);
  assert.strictEqual(made[0].terminated, false);
});

test('a dead worker rejects waiting jobs and is replaced', async () => {
  const send = client();
  const job = send({ source: 'a' });
  made[0].onerror?.();
  await assert.rejects(job, /stopped/);
  void send({ source: 'b' });
  assert.strictEqual(made.length, 2);
});

test('only a WebAssembly trap counts as fatal', () => {
  assert.strictEqual(isTrap(new WebAssembly.RuntimeError('unreachable')), true);
  assert.strictEqual(isTrap(new Error('line 1: unknown instruction')), false);
  assert.strictEqual(isTrap('a string'), false);
});
