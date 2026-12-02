/**
 * Course checks run here, in a worker with its own assembler and emulator.
 *
 * Not on the page: a check machine created and freed in the same WebAssembly
 * instance as the page's visible Spectrum can corrupt the visible one, which
 * then stops with "recursive use of an object" (emu198x#2445). A worker has its
 * own instance, and keeps the half-second of emulation off the page's thread.
 *
 * Checks are bundled eagerly: the site's workers build without code splitting.
 */
import initAssembler, * as assembler from '@asm198x/z80';
import initSpectrum, { Spectrum } from '@emu198x/zx-spectrum';
import type { Check } from './course-check';
import { bootedFrom } from './spectrum-boot-snapshot';
import { runAssemblyStage, runBasicStage, type StageTools } from './course-run';
import type { CheckReply, CheckRequest } from './course-check-client';

const checks = import.meta.glob<{ default: Check }>('../courses/**/check.ts', { eager: true });

let tools: Promise<StageTools> | null = null;
const loadTools = () =>
  (tools ??= Promise.all([initAssembler(), initSpectrum()]).then(() => ({
    assembler,
    createSpectrum: bootedFrom(() => Spectrum.createHeadlessBundled()),
  })));

self.onmessage = async ({ data }: MessageEvent<CheckRequest>) => {
  let reply: CheckReply;
  try {
    const stage = checks[`../courses/${data.check}/check.ts`];
    if (!stage) throw new Error(`there is no check called ${data.check}`);
    const tools = await loadTools();
    const result = stage.default.language === 'basic'
      ? runBasicStage(tools, data.source, stage.default)
      : runAssemblyStage(tools, data.source, stage.default, data.dialect);
    reply = { id: data.id, result };
  } catch (error) {
    reply = { id: data.id, error: String(error).replace(/^Error:\s*/, '') };
  }
  self.postMessage(reply);
};
