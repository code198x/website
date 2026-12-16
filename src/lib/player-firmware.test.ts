import { describe, expect, it } from 'vitest';
import { freeFirmwareFor, needsOwnFirmware, playerFirmwareNote } from './player-firmware';

describe('player build firmware notes', () => {
  const entry = (firmware: Array<{ optional?: boolean; bundled?: boolean }>, demo?: string) => ({ variants: [{ id: 'model', firmware }], demo });
  it('recognises included required firmware without requiring optional files', () => {
    expect(playerFirmwareNote(entry([{ bundled: true }, { optional: true }]), 'model')).toBe('ROM included · no files needed');
  });
  it('still requires missing firmware when only some files are bundled', () => {
    expect(playerFirmwareNote(entry([{ bundled: true }, { bundled: false }]), 'model')).toContain('Needs your own ROM');
  });
  it('distinguishes no-ROM and demo builds from bring-your-own firmware', () => {
    expect(playerFirmwareNote(entry([]), 'model')).toContain('Runs without ROM');
    expect(playerFirmwareNote(entry([{}], 'demo'), 'model')).toContain('Runs a built-in demo');
    expect(playerFirmwareNote(entry([{}]), 'model')).toContain('Needs your own ROM');
    expect(playerFirmwareNote(undefined, undefined)).toContain('Needs your own ROM');
  });
  it('names the free replacement on the Amiga and C64', () => {
    expect(playerFirmwareNote({ ...entry([{}]), family: 'commodore-amiga' }, 'model')).toContain('or AROS for assembly programs');
    expect(playerFirmwareNote({ ...entry([{}]), family: 'commodore-c64' }, 'model')).toContain('or Open ROMs for assembly programs');
  });
  it('offers a replacement only for the lessons it was tested on', () => {
    const amiga = { ...entry([{}]), family: 'commodore-amiga' };
    expect(freeFirmwareFor(amiga, 'assembly')).toBe('AROS');
    expect(freeFirmwareFor(amiga, 'amos')).toBeUndefined();
    expect(freeFirmwareFor({ ...amiga, family: 'commodore-c64' }, 'basic')).toBeUndefined();
    expect(freeFirmwareFor({ ...amiga, family: 'nintendo-nes' }, 'assembly')).toBeUndefined();
  });
  it('knows when the visitor has to supply a file', () => {
    expect(needsOwnFirmware(entry([{}]), 'model')).toBe(true);
    expect(needsOwnFirmware(entry([{ bundled: true }, { optional: true }]), 'model')).toBe(false);
    expect(needsOwnFirmware(entry([]), 'model')).toBe(false);
  });
});
