import type { BbcSnapshot } from './bbc-session';

/** Each prompt stage's BBC Micro on the page (bbc-stage.ts), for its stage to check. Null if it is switched off, or hasn't started. */
export const bbcSnapshots = new WeakMap<Element, () => Promise<BbcSnapshot | null>>();
