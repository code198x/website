/**
 * The hidden run, on the real assembler and emulator: what a check reads must
 * be the machine between instructions, whatever point the last frame ended at.
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { beforeAll, expect, it } from 'vitest';
import initAssembler, * as assembler from '@asm198x/z80';
import initSpectrum, { Spectrum } from '@emu198x/zx-spectrum';
import { check, fail, hex, pass } from './course-check';
import { runAssemblyStage, type StageTools } from './course-run';

let tools: StageTools;
beforeAll(async () => {
  const require = createRequire(import.meta.url);
  await initAssembler({ module_or_path: await readFile(require.resolve('@asm198x/z80/asm198x_web_bg.wasm')) });
  await initSpectrum({ module_or_path: await readFile(require.resolve('@emu198x/zx-spectrum/emu198x_spectrum_web_bg.wasm')) });
  tools = { assembler, createSpectrum: () => Spectrum.createHeadlessBundled() };
});

// A two-instruction hold loop: inc b (1 byte, 4 T-states) then jr hold
// (2 bytes, 12 T-states). The loop divides a 48K frame exactly, so more frames
// never move where a run stops in it; leading NOPs (4 T-states each) do.
const holding = (nops: number) =>
  ` org 32768\nstart:\n${' nop\n'.repeat(nops)} ld a,4\n out ($FE),a\nhold:\n inc b\n jr hold\n end start\n`;

it('reads the program counter at an instruction start, wherever the last frame ended', () => {
  const seen = new Set<number>();
  for (let nops = 0; nops < 4; nops++) {
    const result = runAssemblyStage(tools, holding(nops), check({
      run: { frames: 1 },
      test(machine) {
        const hold = machine.symbol('hold');
        const pc = machine.register('pc');
        seen.add(pc - hold);
        return pc === hold || pc === hold + 1 ? pass('inside the loop') : fail(`pc read as ${hex(pc, 4)}`);
      },
    }));
    expect(result.passed, `${nops} NOPs: ${result.message}`).toBe(true);
  }
  // Both instruction starts turn up, so the runs did stop at different points.
  expect([...seen].sort()).toEqual([0, 1]);
});
