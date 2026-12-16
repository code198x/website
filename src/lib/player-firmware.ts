interface Firmware { optional?: boolean; bundled?: boolean; }
interface PlayerEntry { family?: string; demo?: unknown; variants: Array<{ id: string; firmware: Firmware[] }>; }

/** Free replacements we have run every published assembly lesson on. The
 * results are on /setup/roms/. BASIC, AMOS and Blitz are not covered. */
const FREE_FIRMWARE: Record<string, string> = { 'commodore-amiga': 'AROS', 'commodore-c64': 'Open ROMs' };

/** Whether this model needs a ROM file that the site does not supply. */
export function needsOwnFirmware(entry: PlayerEntry | null | undefined, variantId: string | undefined): boolean {
  const variant = entry?.variants.find(variant => variant.id === variantId);
  return !!variant?.firmware.some(file => !file.optional && !file.bundled);
}

/** The free replacement that runs a lesson, when there is one. */
export function freeFirmwareFor(entry: PlayerEntry | null | undefined, language: string | undefined): string | undefined {
  return language === 'assembly' ? FREE_FIRMWARE[entry?.family ?? ''] : undefined;
}

/** Hardware needs and firmware included by this build are different facts. */
export function playerFirmwareNote(entry: PlayerEntry | undefined, variantId: string | undefined): string {
  const variant = entry?.variants.find(variant => variant.id === variantId);
  const required = variant?.firmware.filter(file => !file.optional);
  if (required?.length && required.every(file => file.bundled)) return 'ROM included · no files needed';
  if (entry?.demo) return 'Runs a built-in demo · add your ROMs for the full machine';
  if (!required || required.some(file => !file.bundled)) {
    const free = freeFirmwareFor(entry, 'assembly');
    return free
      ? `Needs your own ROM files, or ${free} for assembly programs · nothing is uploaded`
      : 'Needs your own ROM files · nothing is uploaded';
  }
  return 'Runs without ROM files · add yours for the original firmware';
}
