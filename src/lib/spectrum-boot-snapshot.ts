/**
 * Headless 48Ks that skip the start of their power-on boot.
 *
 * `runBasic` and `runCode` boot the machine themselves, frame by frame, until
 * the editor prompt appears, and that boot is most of a course check's wait.
 * The boot is deterministic, so the first time it is needed one machine runs
 * BOOT_SNAPSHOT_FRAMES frames and its state is kept. Each later machine starts
 * from that state, and `runBasic` or `runCode` carries on the boot from there.
 *
 * The result is the same machine, byte for byte, as booting from power-on;
 * spectrum-boot-snapshot.test.ts checks that against the installed emulator.
 * A snapshot taken once the prompt has appeared would not be: the program
 * would start on a later frame.
 */

/** The parts of a headless Spectrum that snapshotting needs. */
export interface Snapshottable {
  step(): void;
  save_state(): Uint8Array;
  restore_state(bytes: Uint8Array): void;
  free(): void;
}

/**
 * Frames of boot the snapshot holds. The 48K ROM reaches its prompt in frame
 * 88 under @emu198x/zx-spectrum 0.7.0; this leaves a margin below that.
 */
export const BOOT_SNAPSHOT_FRAMES = 80;

/** Wraps a factory of fresh machines so each one starts BOOT_SNAPSHOT_FRAMES into its boot. */
export function bootedFrom<M extends Snapshottable>(create: () => M, frames = BOOT_SNAPSHOT_FRAMES): () => M {
  let snapshot: Uint8Array | null = null;
  return () => {
    if (!snapshot) {
      const booting = create();
      try {
        for (let frame = 0; frame < frames; frame++) booting.step();
        snapshot = booting.save_state();
      } finally {
        booting.free();
      }
    }
    const machine = create();
    machine.restore_state(snapshot);
    return machine;
  };
}
