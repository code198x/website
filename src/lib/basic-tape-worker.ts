/**
 * Turns a learner's BASIC listing into a tape, off the page's thread.
 *
 * On the page, the conversion shared a WebAssembly instance with the visible
 * Spectrum, so a trap while converting could take the running machine down
 * too (the same kind of damage as emu198x#2445). This worker has its own
 * instance, asks to be replaced after any trap, and is terminated by
 * worker-jobs.ts if a conversion runs away.
 */
import init, * as bindings from '@emu198x/zx-spectrum';
import type { BasicTapeReply, BasicTapeRequest } from './basic-tape-client';
import { isTrap } from './worker-jobs';

const api = bindings as unknown as { basicTape(source: string, name: string): Uint8Array };

/** Far more than a 48K Spectrum can hold as a listing. */
const MAX_SOURCE = 256 * 1024;

let ready: Promise<unknown> | null = null;

self.onmessage = async ({ data }: MessageEvent<BasicTapeRequest>) => {
  let reply: BasicTapeReply;
  try {
    if (typeof data.source !== 'string' || data.source.length > MAX_SOURCE) {
      throw new Error('Keep the listing below 256 KiB.');
    }
    await (ready ??= init());
    reply = { id: data.id, bytes: new Uint8Array(api.basicTape(data.source, data.name)) };
  } catch (error) {
    reply = { id: data.id, error: String(error).replace(/^Error:\s*/, ''), fatal: isTrap(error) };
  }
  if ('bytes' in reply) self.postMessage(reply, { transfer: [reply.bytes.buffer] });
  else self.postMessage(reply);
};
