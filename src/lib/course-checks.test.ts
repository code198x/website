/**
 * Every course check, against its fixtures, on the real assembler and emulator.
 *
 * Beside each check.ts under src/courses/: start, the program the editor
 * opens with, must not pass already; reference and alternative must pass, and
 * each wrong-* must fail with a message containing the words on its first
 * line. Assembly fixtures end .asm and name the words as `; expect: <words>`;
 * BASIC fixtures end .bas and name them as `1 REM expect: <words>`, without
 * the number where the fixture is lines for a machine's prompt. Art
 * stages' fixtures are text grids ending .txt (src/lib/sprite-grid.ts), naming
 * them as `# expect: <words>`. A check with no wrong fixture, or no check found
 * at all, fails here: a check that is never seen to fail proves nothing.
 *
 * A BBC Micro check needs the machine's own ROMs, which CI can't have. Its
 * fixtures are run wherever they are (bbc-roms.node.ts) and skipped elsewhere,
 * so run them locally before a BBC lesson is published.
 */
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import initAssembler, * as assembler from '@asm198x/z80';
import { buildBasic } from '@build198x/web';
import initFleet, { Fleet } from '@emu198x/player/modules/acorn-bbc-micro/emu198x_fleet_web.js';
import initSpectrum, { Spectrum } from '@emu198x/zx-spectrum';
import { bbcRoms } from './bbc-roms.node';
import { bbcFactory, runBbcStage, type BbcTools } from './bbc-run';
import type { ArtCheck, BbcCheck, Check, Result } from './course-check';
import { runArtStage } from './course-art';
import { runAssemblyStage, runBasicStage, type StageTools } from './course-run';
import { bootedFrom } from './spectrum-boot-snapshot';
import { gridPixels, parseGrid } from './sprite-grid';
import { loadSpriteTools, profileOf } from './sprite-tools';

const COURSES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../courses');
const checks = import.meta.glob<{ default: Check | ArtCheck | BbcCheck }>('../courses/**/check.ts', { eager: true });

let tools: StageTools;
let bbcTools: BbcTools;
beforeAll(async () => {
  const require = createRequire(import.meta.url);
  await initAssembler({ module_or_path: await readFile(require.resolve('@asm198x/z80/asm198x_web_bg.wasm')) });
  await initSpectrum({ module_or_path: await readFile(require.resolve('@emu198x/zx-spectrum/emu198x_spectrum_web_bg.wasm')) });
  // The same machines the page's worker makes.
  tools = { assembler, createSpectrum: bootedFrom(() => Spectrum.createHeadlessBundled()) };
  await loadSpriteTools(await readFile(require.resolve('@build198x/web/build198x_web_bg.wasm')));
  if (!bbcRoms) return;
  const module = '@emu198x/player/modules/acorn-bbc-micro/emu198x_fleet_web_bg.wasm';
  await initFleet({ module_or_path: await readFile(require.resolve(module)) });
  bbcTools = { buildBasic, createBbc: bbcFactory(() => new Fleet('acorn-bbc-micro', 'acorn-bbc-micro-b'), bbcRoms) };
});

/** Runs an art stage on one fixture grid; a grid without art uses the start's. */
async function runArt(stage: ArtCheck, folder: string, source: string): Promise<Result> {
  const profile = profileOf('sinclair-zx-spectrum');
  const mask = { cover: profile.mask.covers[0], show: profile.mask.shows[0] };
  const grid = parseGrid(source);
  const start = parseGrid(await readFile(path.join(folder, 'start.txt'), 'utf8'));
  const art = grid.art ? grid : start;
  const pixels = (rows: string[], legend: Map<string, string>, layer: 'art' | 'mask') =>
    gridPixels(rows, legend, profile.palette.colours, layer, mask);
  return runArtStage(
    stage,
    pixels(art.art!, art.legend, 'art'),
    grid.mask ? pixels(grid.mask, grid.legend, 'mask') : start.mask ? pixels(start.mask, start.legend, 'mask') : undefined,
    tools,
  );
}

it('finds the course checks', () => {
  expect(Object.keys(checks).length).toBeGreaterThan(0);
});

for (const [module, { default: stage }] of Object.entries(checks)) {
  const folder = path.resolve(COURSES, path.dirname(path.relative('../courses', module)));
  // Each run boots a 48K, a second or two of wall time, more under a full
  // parallel run, and a test may run several fixtures. A BBC Micro is slower,
  // and a prompt stage saves and loads a tape each time, at a tape's speed.
  const bbc = 'kind' in stage && stage.kind === 'bbc-basic';
  describe.skipIf(bbc && !bbcRoms)(path.relative(COURSES, folder), { timeout: 'run' in stage && 'prompt' in stage.run ? 180_000 : bbc ? 120_000 : 60_000 }, () => {
    const art = 'kind' in stage && stage.kind === 'art';
    const basic = bbc || (!art && (stage as Check).language === 'basic');
    const extension = art ? '.txt' : basic ? '.bas' : '.asm';
    const expectation = art ? /^#\s*expect:\s*(.+)$/ : basic ? /^\s*(?:\d+\s+)?REM\s+expect:\s*(.+)$/ : /^;\s*expect:\s*(.+)$/;
    const run = async (file: string) => {
      const source = await readFile(path.join(folder, file), 'utf8');
      if (art) return runArt(stage as ArtCheck, folder, source);
      // A check that adds lines of its own takes the low numbers, and the comment is on one. At the prompt it would be typed.
      if (bbc) return runBbcStage(bbcTools, (stage as BbcCheck).run.before || (stage as BbcCheck).run.prompt ? source.replace(/^\s*(?:1 )?REM expect:.*\n/, '') : source, stage);
      const code = stage as Check;
      // The Spectrum would type the comment too, a key at a time.
      if (code.run.prompt) return runBasicStage(tools, source.replace(/^REM expect:.*\n/, ''), code);
      return basic ? runBasicStage(tools, source, code) : runAssemblyStage(tools, source, code);
    };

    it('does not pass the starting program', async () => {
      const result = await run(`start${extension}`);
      expect(result.passed, `start${extension} passed: ${result.message}`).toBe(false);
    });

    it('passes the reference solution', async () => {
      const result = await run(`reference${extension}`);
      expect(result.passed, result.message).toBe(true);
    });

    it('passes a different correct solution', async () => {
      const result = await run(`alternative${extension}`);
      expect(result.passed, result.message).toBe(true);
    });

    it('fails every wrong solution with its intended message', async () => {
      const wrong = (await readdir(folder)).filter((file) => file.startsWith('wrong-') && file.endsWith(extension));
      expect(wrong.length, 'a check needs at least one wrong solution').toBeGreaterThan(0);
      for (const file of wrong) {
        const source = await readFile(path.join(folder, file), 'utf8');
        const expected = expectation.exec(source.split('\n')[0])?.[1]?.trim();
        expect(expected, `${file} needs ${art ? '"# expect: <words>"' : basic ? '"1 REM expect: <words>"' : '"; expect: <words>"'} on its first line`).toBeTruthy();
        const result = await run(file);
        expect(result.passed, `${file} passed: ${result.message}`).toBe(false);
        expect(result.message, file).toContain(expected);
      }
    });
  });
}
