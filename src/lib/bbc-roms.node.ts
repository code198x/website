/**
 * The BBC Micro's ROMs, for tests. They can't be in this repository or in CI,
 * so a test that needs them skips without them and runs wherever they are:
 * `EMU198X_BBC_ROM_DIR`, or the folder Emu198x itself looks in.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import path from 'node:path';
import type { BbcRoms } from './bbc-run';

const folder = process.env.EMU198X_BBC_ROM_DIR ?? path.join(homedir(), '.emu198x/roms/acorn-bbc-micro');
const files = { 'acorn-bbc-mos': path.join(folder, 'os.rom'), 'acorn-bbc-basic': path.join(folder, 'basic.rom'), 'acorn-bbc-saa5050': path.join(folder, 'saa5050.rom') };

export const bbcRoms: BbcRoms | undefined = Object.values(files).every(existsSync)
  ? (Object.fromEntries(Object.entries(files).map(([id, file]) => [id, new Uint8Array(readFileSync(file))])) as unknown as BbcRoms)
  : undefined;

/** A package file's bytes, for starting its WebAssembly outside a browser. */
export const packageFile = (name: string) => readFileSync(createRequire(import.meta.url).resolve(name));
