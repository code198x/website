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
import { buildBasic } from '@build198x/web';
import initFleet, { Fleet } from '@emu198x/player/modules/acorn-bbc-micro/emu198x_fleet_web.js';
import initSpectrum, { Spectrum } from '@emu198x/zx-spectrum';
import { bbcFactory, checkBbcSnapshot, runBbcStage, type BbcRoms, type BbcTools } from './bbc-run';
import type { ArtCheck, BbcCheck, Check } from './course-check';
import { runArtStage } from './course-art';
import { bootedFrom } from './spectrum-boot-snapshot';
import { runAssemblyStage, runBasicStage, type StageTools } from './course-run';
import type { CheckReply, CheckRequest } from './course-check-client';
import { loadSpriteTools } from './sprite-tools';
import { isTrap } from './worker-jobs';

const checks = import.meta.glob<{ default: Check | ArtCheck | BbcCheck }>('../courses/**/check.ts', { eager: true });

let tools: Promise<StageTools> | null = null;
const loadTools = () =>
  (tools ??= Promise.all([initAssembler(), initSpectrum()]).then(() => ({
    assembler,
    createSpectrum: bootedFrom(() => Spectrum.createHeadlessBundled()),
  })));

/** A BBC Micro's tools, for the ROMs the learner has chosen. Loaded only by a stage that has them. */
let bbc: { roms: string; tools: BbcTools } | null = null;
async function loadBbcTools(roms: BbcRoms): Promise<BbcTools> {
  await Promise.all([initFleet(), loadSpriteTools()]);
  // Each message brings its own copy; the same files must not mean another boot.
  const same = Object.values(roms).map((bytes: Uint8Array) => bytes.join()).join('/');
  if (bbc?.roms !== same) bbc = { roms: same, tools: { buildBasic, createBbc: bbcFactory(() => new Fleet('acorn-bbc-micro', 'acorn-bbc-micro-b'), roms) } };
  return bbc.tools;
}

self.onmessage = async ({ data }: MessageEvent<CheckRequest>) => {
  let reply: CheckReply;
  try {
    const stage = checks[`../courses/${data.check}/check.ts`];
    if (!stage) throw new Error(`there is no check called ${data.check}`);
    const check = stage.default;
    if ('kind' in check && check.kind === 'bbc-basic') {
      if ('art' in data) throw new Error(`${data.check} checks code, not art`);
      if (!data.roms) throw new Error('the BBC Micro needs your ROM files');
      const own = await loadBbcTools(data.roms);
      self.postMessage({ id: data.id, result: data.snapshot ? checkBbcSnapshot(own, data.snapshot, check) : runBbcStage(own, data.source, check) } satisfies CheckReply);
      return;
    }
    const tools = await loadTools();
    if ('art' in data) {
      if (!('kind' in check)) throw new Error(`${data.check} checks code, not art`);
      await loadSpriteTools();
      reply = { id: data.id, result: runArtStage(check, data.art, data.mask, tools) };
    } else {
      if ('kind' in check) throw new Error(`${data.check} checks art, not code`);
      const result = check.language === 'basic'
        ? runBasicStage(tools, data.source, check)
        : runAssemblyStage(tools, data.source, check, data.dialect);
      reply = { id: data.id, result };
    }
  } catch (error) {
    // After a trap the instance may be damaged, so the client replaces this worker.
    reply = { id: data.id, error: String(error).replace(/^Error:\s*/, ''), fatal: isTrap(error) };
  }
  self.postMessage(reply);
};
