/**
 * The Z80 assembler runs here, off the page's thread, for every
 * AssembleAndRun editor on the page.
 *
 * A learner's source can make the assembler work for a long time (nested
 * repeats) or stop with a WebAssembly trap. On the page's thread the first
 * freezes the tab and the second can leave the assembler's instance unusable
 * until the page reloads. Here, worker-jobs.ts terminates a worker that takes
 * too long, and this worker asks to be replaced after any trap.
 */
import init, { assemble, assemble_project, tape } from '@asm198x/z80';
import type { AssemblerReply, AssemblerRequest } from './z80-assembler-client';
import { isTrap } from './worker-jobs';

/** Far more than any lesson needs; refuse more before the assembler sees it. */
const MAX_SOURCE = 256 * 1024;

let ready: Promise<unknown> | null = null;

self.onmessage = async ({ data }: MessageEvent<AssemblerRequest>) => {
  let reply: AssemblerReply;
  try {
    if (typeof data.source !== 'string' || data.source.length > MAX_SOURCE) {
      throw new Error('Keep the source below 256 KiB.');
    }
    await (ready ??= init());
    if (data.kind === 'assemble') {
      const json = data.debugFile
        ? assemble_project(JSON.stringify({
            dialect: data.dialect, target: 'z80', root: data.debugFile,
            files: { [data.debugFile]: data.source }, debug198x: true,
          }))
        : assemble(data.dialect, data.source);
      reply = { id: data.id, json: json ?? null };
    } else {
      const bytes = tape(data.dialect, data.source, data.name, data.format);
      reply = { id: data.id, bytes: bytes ? new Uint8Array(bytes) : null };
    }
  } catch (error) {
    // A trap may leave the instance's memory inconsistent, so this worker is
    // not trusted with another request.
    reply = { id: data.id, error: String(error).replace(/^Error:\s*/, ''), fatal: isTrap(error) };
  }
  if ('bytes' in reply && reply.bytes) self.postMessage(reply, { transfer: [reply.bytes.buffer] });
  else self.postMessage(reply);
};
