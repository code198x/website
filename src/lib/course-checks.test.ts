/**
 * Every course check, against its fixtures, on the real assembler and emulator.
 *
 * Beside each check.ts under src/courses/: start.asm, the program the editor
 * opens with, must not pass already; reference.asm and alternative.asm must
 * pass, and each wrong-*.asm must fail with a message containing the words on
 * its first line (`; expect: <words>`). A check with no wrong fixture, or no
 * check found at all, fails here: a check that is never seen to fail proves
 * nothing.
 */
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import initAssembler, * as assembler from '@asm198x/z80';
import initSpectrum, { Spectrum } from '@emu198x/zx-spectrum';
import type { Check } from './course-check';
import { runAssemblyStage, type StageTools } from './course-run';

const COURSES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../courses');
const checks = import.meta.glob<{ default: Check }>('../courses/**/check.ts', { eager: true });

let tools: StageTools;
beforeAll(async () => {
  const require = createRequire(import.meta.url);
  await initAssembler({ module_or_path: await readFile(require.resolve('@asm198x/z80/asm198x_web_bg.wasm')) });
  await initSpectrum({ module_or_path: await readFile(require.resolve('@emu198x/zx-spectrum/emu198x_spectrum_web_bg.wasm')) });
  tools = { assembler, createSpectrum: () => Spectrum.createHeadlessBundled() };
});

it('finds the course checks', () => {
  expect(Object.keys(checks).length).toBeGreaterThan(0);
});

for (const [module, { default: stage }] of Object.entries(checks)) {
  const folder = path.resolve(COURSES, path.dirname(path.relative('../courses', module)));
  describe(path.relative(COURSES, folder), () => {
    const run = async (file: string) => runAssemblyStage(tools, await readFile(path.join(folder, file), 'utf8'), stage);

    it('does not pass the starting program', async () => {
      const result = await run('start.asm');
      expect(result.passed, `start.asm passed: ${result.message}`).toBe(false);
    });

    it('passes the reference solution', async () => {
      const result = await run('reference.asm');
      expect(result.passed, result.message).toBe(true);
    });

    it('passes a different correct solution', async () => {
      const result = await run('alternative.asm');
      expect(result.passed, result.message).toBe(true);
    });

    it('fails every wrong solution with its intended message', async () => {
      const wrong = (await readdir(folder)).filter((file) => /^wrong-.+\.asm$/.test(file));
      expect(wrong.length, 'a check needs at least one wrong solution').toBeGreaterThan(0);
      for (const file of wrong) {
        const source = await readFile(path.join(folder, file), 'utf8');
        const expected = /^;\s*expect:\s*(.+)$/m.exec(source.split('\n')[0])?.[1]?.trim();
        expect(expected, `${file} needs "; expect: <words>" on its first line`).toBeTruthy();
        const result = await run(file);
        expect(result.passed, `${file} passed: ${result.message}`).toBe(false);
        expect(result.message, file).toContain(expected);
      }
    });
  });
}
