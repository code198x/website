import MeteorReplayWorker from './meteor-collision-replay.worker?worker';
import { expandAssemblyIncludes } from './assembly-includes';
import { workerJobs } from './worker-jobs';
import { assembleInWorker } from './z80-assembler-client';

type MachineImage = { origin: number; start: number; bytes: Uint8Array };
export type ReplayJob = {
  original: MachineImage;
  draft: MachineImage;
  addresses: { check: number; skip: number; contact: number; ship: number; hull: number };
};
export type ReplayResult = {
  shipX: number;
  meteorX: number;
  meteorY: number;
  distance: number;
  carry: boolean;
  hull: number;
};
export type ReplayReply =
  | { id: number; original: ReplayResult; draft: ReplayResult }
  | { id: number; error: string; fatal: boolean };

const replay = workerJobs<ReplayJob, ReplayReply>({
  create: () => new MeteorReplayWorker(),
  timeoutMs: 15_000,
  tooLong: 'The collision replay took too long. Try again.',
  stopped: 'The collision replay stopped unexpectedly. Try again.',
});

type Build = MachineImage & { symbols: Record<string, number> };
type Draft = { source: string; files: Record<string, string> };

export async function compareMeteorCollision(originalSource: Draft, draftSource: Draft) {
  async function assemble(draft: Draft): Promise<Build | null> {
    const json = await assembleInWorker('pasmonext', expandAssemblyIncludes(draft.source, draft.files));
    const result = json ? JSON.parse(json) : null;
    if (!result || Array.isArray(result) || result.origin == null || result.start == null) return null;
    return { ...result, bytes: new Uint8Array(result.bytes) };
  }

  const [original, draft] = await Promise.all([assemble(originalSource), assemble(draftSource)]);
  if (!original) throw Error('The original lesson could not be assembled.');
  if (!draft) throw Error('The draft could not be assembled. Use Check assembly to locate the error.');

  const { advance_meteors_absolute: check, advance_meteors_skip: skip, meteor_contact: contact,
    ship_x: ship, hull } = original.symbols;
  const offset = check - original.origin;
  if (original.origin !== draft.origin || original.start !== draft.start ||
      original.bytes.length !== draft.bytes.length || original.bytes[offset] !== 0xfe ||
      original.bytes[offset + 1] !== 16 || draft.bytes[offset + 1] !== 18 ||
      original.bytes.some((byte, index) => index !== offset + 1 && byte !== draft.bytes[index])) {
    throw Error('Change CP 16 under advance_meteors_absolute to CP 18 and keep the other program bytes the same.');
  }

  const reply = await replay({ original, draft, addresses: { check, skip, contact, ship, hull } });
  if ('error' in reply) throw Error(reply.error);
  return reply;
}
