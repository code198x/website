import init, { Spectrum } from '@emu198x/zx-spectrum';
import type { ReplayJob, ReplayReply, ReplayResult } from './meteor-collision-replay';
import { isTrap } from './worker-jobs';

let ready: Promise<unknown> | undefined;

function runTo(machine: Spectrum, address: number) {
  for (let attempt = 0; attempt < 8; attempt++) {
    if (machine.debugRunTo(address)) return;
  }
  throw Error('The replay did not reach the expected collision instruction.');
}

function run(image: ReplayJob['original'], addresses: ReplayJob['addresses']): ReplayResult {
  const machine = Spectrum.createHeadlessBundled();
  try {
    const frames = (count: number) => {
      for (let index = 0; index < count; index++) machine.step();
    };
    const cpu = () => JSON.parse(machine.debugState()).cpu;
    const hex = (value: string) => Number.parseInt(value.slice(1), 16);

    machine.runCode(image.bytes, image.origin, image.start);
    // Wait for the title, launch, and steer right to put the first meteor
    // 17 pixels from the ship when it reaches the vertical collision band.
    frames(35);
    machine.keyDown('Space');
    frames(5);
    machine.keyUp('Space');
    machine.keyDown('KeyP');
    frames(84);
    machine.keyUp('KeyP');

    runTo(machine, addresses.check);
    const { a, ix } = cpu();
    const [meteorX, meteorY, kind] = machine.readMemory(hex(ix), 3);
    const [shipX] = machine.readMemory(addresses.ship, 1);
    const distance = hex(a);
    if (kind !== 1 || distance !== 17 || machine.readMemory(addresses.hull, 1)[0] !== 1) {
      throw Error('The replay did not reach the expected meteor and ship positions.');
    }

    machine.debugStep(); // CP
    const carry: boolean = cpu().flags.c;
    machine.debugStep(); // JP NC
    if (carry) {
      runTo(machine, addresses.contact);
      machine.debugStep(); // XOR A
      machine.debugStep(); // LD (hull), A
    } else if (hex(cpu().pc) !== addresses.skip) {
      throw Error('The replay did not reach the expected miss branch.');
    }
    return { shipX, meteorX, meteorY, distance, carry, hull: machine.readMemory(addresses.hull, 1)[0] };
  } finally {
    machine.free();
  }
}

self.onmessage = async ({ data }: MessageEvent<ReplayJob & { id: number }>) => {
  let reply: ReplayReply;
  try {
    await (ready ??= init());
    const original = run(data.original, data.addresses);
    const draft = run(data.draft, data.addresses);
    if (original.shipX !== draft.shipX || original.meteorX !== draft.meteorX ||
        original.meteorY !== draft.meteorY || original.carry || !draft.carry ||
        original.hull !== 1 || draft.hull !== 0) {
      throw Error('The replay did not produce a miss in the original and a hit in the draft.');
    }
    reply = { id: data.id, original, draft };
  } catch (error) {
    reply = { id: data.id, error: error instanceof Error ? error.message : String(error), fatal: isTrap(error) };
  }
  self.postMessage(reply);
};
