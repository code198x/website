/** A machine started from the boot snapshot must be the machine a fresh boot gives, byte for byte. */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import initSpectrum, { Spectrum } from '@emu198x/zx-spectrum';
import { bootedFrom } from './spectrum-boot-snapshot';

vi.setConfig({ testTimeout: 60_000 });

beforeAll(async () => {
  const require = createRequire(import.meta.url);
  await initSpectrum({ module_or_path: await readFile(require.resolve('@emu198x/zx-spectrum/emu198x_spectrum_web_bg.wasm')) });
});

const fresh = () => Spectrum.createHeadlessBundled();
type Machine = ReturnType<typeof fresh>;

const programs: [string, (machine: Machine) => void][] = [
  ['a BASIC listing', (machine) => machine.runBasic('10 FOR i=1 TO 5: PRINT i: NEXT i\n20 LET a=7: BORDER 2')],
  // LD A,2 / OUT ($FE),A / RET: a red border, then back to BASIC.
  ['machine code', (machine) => machine.runCode(new Uint8Array([0x3e, 0x02, 0xd3, 0xfe, 0xc9]), 32768, 32768)],
];

/** The whole machine's state after running a program, then 30 frames more. */
function after(create: () => Machine, run: (machine: Machine) => void) {
  const machine = create();
  try {
    run(machine);
    for (let frame = 0; frame < 30; frame++) machine.step();
    return machine.save_state();
  } finally {
    machine.free();
  }
}

const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((byte, i) => byte === b[i]);

describe.each(programs)('%s', (_, run) => {
  it('ends in the same state from the snapshot as from power-on', () => {
    expect(same(after(bootedFrom(fresh), run), after(fresh, run))).toBe(true);
  });

  it('starts each machine from the snapshot, not from the first one', () => {
    const create = bootedFrom(fresh);
    expect(same(after(create, run), after(create, run))).toBe(true);
  });

  // The comparison above can fail: a snapshot taken after the prompt has
  // appeared starts the program on a later frame.
  it('would differ if the snapshot were taken after the prompt', () => {
    expect(same(after(bootedFrom(fresh, 120), run), after(fresh, run))).toBe(false);
  });
});
