/**
 * A learner's own BBC Micro ROMs, for the course stages on the page.
 *
 * We have found no permission to supply these, so a learner chooses their own
 * files. The files stay on the device. If remembered, they go where the
 * site's player keeps the ones it remembers (@emu198x/player's storage.js), so
 * files added on the BBC Micro's own page work here, and the other way round.
 */
import type { BbcRoms } from './bbc-run';

export type BbcRomId = keyof BbcRoms;

/**
 * The images the stages can use, by SHA-1. The checks look inside the machine at
 * addresses that belong to this MOS and this BASIC (bbc-memory.ts), so a program
 * that worked could be marked wrong on any other.
 */
const KNOWN: Record<string, BbcRomId> = {
  '0d9bcaf6a393c9ce2359ed700ddb53c232c2c45d': 'acorn-bbc-mos',
  '4a7393f3a45ea309f744441c16723e2ef447a281': 'acorn-bbc-basic',
  '6c8daba70374e5aa3a6402f24cdc5f8677d58a0f': 'acorn-bbc-saa5050',
};
export const ROM_NAMES: Record<BbcRomId, string> = { 'acorn-bbc-mos': 'MOS 1.20', 'acorn-bbc-basic': 'BASIC II', 'acorn-bbc-saa5050': 'SAA5050 characters' };
const IDS = Object.keys(ROM_NAMES) as BbcRomId[];
const ROM_BYTES = 16 * 1024;
/** 96 characters of ten rows each. */
const CHARACTER_BYTES = 960;
const SIZES = [ROM_BYTES, CHARACTER_BYTES];

const DATABASE = 'emu198x-player-v1';
const STORE = 'firmware';
const KEY = 'acorn-bbc-micro/acorn-bbc-micro-b';
type Remembered = Record<string, { bytes: Uint8Array; name: string }>;

/** Which of the ROMs these bytes are, or undefined for anything else. */
export async function identifyBbcRom(bytes: Uint8Array): Promise<BbcRomId | undefined> {
  if (!SIZES.includes(bytes.length)) return undefined;
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', bytes as BufferSource));
  return KNOWN[[...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('')];
}

/** Why a file isn't one of them, for the person who chose it. */
export function describeUnknown(name: string, size: number, bytes: Uint8Array): string {
  if (size === CHARACTER_BYTES) return `${name} is the right size for the SAA5050's characters, but isn't the copy these lessons know.`;
  if (size !== ROM_BYTES) return `${name} isn't one of the three ROM files. MOS 1.20 and BASIC II are 16,384 bytes each and the SAA5050's characters are 960. This is ${size.toLocaleString('en-GB')}.`;
  const title = String.fromCharCode(...bytes.slice(9, 14));
  if (title === 'BASIC') return `${name} is a different version of BBC BASIC. These lessons need BASIC II, the one that answers REPORT with "(C)1982 Acorn".`;
  return `${name} isn't MOS 1.20 or BASIC II. Other versions keep things in different places, so these lessons can't check programs on them.`;
}

let chosen: Partial<BbcRoms> = {};
let loading: Promise<void> | null = null;
const changes = new EventTarget();

const complete = (roms: Partial<BbcRoms>): roms is BbcRoms => IDS.every((id) => roms[id]);

/** The learner's ROMs, from this visit or remembered from an earlier one; null until all are there. */
export async function bbcRoms(): Promise<BbcRoms | null> {
  await (loading ??= recall());
  return complete(chosen) ? chosen : null;
}

/** Which are still to be chosen. */
export async function missingBbcRoms(): Promise<BbcRomId[]> {
  await bbcRoms();
  return IDS.filter((id) => !chosen[id]);
}

/** Calls back whenever the ROMs change: every stage on a page shares them. */
export const onBbcRoms = (listener: () => void, signal: AbortSignal) => changes.addEventListener('change', listener, { signal });

async function recall() {
  const stored = await operation<Remembered | undefined>('readonly', (store) => store.get(KEY)).catch(() => undefined);
  for (const { bytes } of Object.values(stored ?? {})) {
    const id = bytes?.length ? await identifyBbcRom(new Uint8Array(bytes)) : undefined;
    if (id) chosen[id] ??= new Uint8Array(bytes);
  }
}

/** Takes chosen files in any order, and gives back a message for each that isn't wanted. */
export async function addBbcRoms(files: Iterable<File>, remember: boolean): Promise<{ problems: string[]; remembered: boolean }> {
  await bbcRoms();
  const problems: string[] = [];
  for (const file of files) {
    // Nothing near this size is a ROM; don't read a film into memory to say so.
    const bytes = new Uint8Array(await file.slice(0, ROM_BYTES + 1).arrayBuffer());
    const id = await identifyBbcRom(bytes);
    if (id) chosen[id] = bytes;
    else problems.push(describeUnknown(file.name, file.size, bytes));
  }
  let remembered = false;
  if (remember && complete(chosen)) {
    const roms = chosen;
    // Beside anything else the player keeps for this machine.
    remembered = await operation('readonly', (store) => store.get(KEY)).then((stored) =>
      operation('readwrite', (store) => store.put({ ...(stored as Remembered | undefined), ...Object.fromEntries(IDS.map((id) => [id, { bytes: roms[id], name: ROM_NAMES[id] }])) }, KEY)),
    ).then(() => true, () => false);
  }
  changes.dispatchEvent(new Event('change'));
  return { problems, remembered };
}

/** Forgets the ROMs, here and in the site's player. */
export async function forgetBbcRoms(): Promise<void> {
  await bbcRoms();
  chosen = {};
  await operation('readwrite', (store) => store.delete(KEY)).catch(() => undefined);
  changes.dispatchEvent(new Event('change'));
}

/** One step on the player's store, made as the player makes it if this page is the first to need it. */
function operation<T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('This browser has no device storage.'));
    // No version, so a later player can change its database without locking this page out.
    const request = indexedDB.open(DATABASE);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE);
      request.result.createObjectStore('saves');
    };
    request.onerror = request.onblocked = () => reject(new Error('Device storage is unavailable.'));
    request.onsuccess = () => {
      const database = request.result;
      const finish = (settle: () => void) => { database.close(); settle(); };
      try {
        const transaction = database.transaction(STORE, mode);
        const step = act(transaction.objectStore(STORE));
        transaction.oncomplete = () => finish(() => resolve(step.result as T));
        transaction.onabort = transaction.onerror = () => finish(() => reject(new Error('Device storage is unavailable.')));
      } catch (error) {
        finish(() => reject(error));
      }
    };
  });
}
