/**
 * The 48K keys to hold together to type a character into the ROM's line
 * editor in its usual L mode, as host key codes the emulator takes
 * (ShiftLeft is CAPS SHIFT, AltLeft is SYMBOL SHIFT).
 */

/** Symbol shift with a key, from the legends on a 48K's keys. */
const SYMBOLS: Record<string, string> = {
  '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', $: 'Digit4', '%': 'Digit5', '&': 'Digit6', "'": 'Digit7',
  '(': 'Digit8', ')': 'Digit9', _: 'Digit0', '<': 'KeyR', '>': 'KeyT', ';': 'KeyO', '"': 'KeyP',
  '^': 'KeyH', '-': 'KeyJ', '+': 'KeyK', '=': 'KeyL', ':': 'KeyZ', '£': 'KeyX', '?': 'KeyC',
  '/': 'KeyV', '*': 'KeyB', ',': 'KeyN', '.': 'KeyM',
};

/** The keys for one character, or null if a Spectrum can't type it this way. */
export function keysFor(character: string): string[] | null {
  if (/^[a-z]$/.test(character)) return [`Key${character.toUpperCase()}`];
  if (/^[A-Z]$/.test(character)) return ['ShiftLeft', `Key${character}`];
  if (/^[0-9]$/.test(character)) return [`Digit${character}`];
  if (character === ' ') return ['Space'];
  if (SYMBOLS[character]) return ['AltLeft', SYMBOLS[character]];
  return null;
}
