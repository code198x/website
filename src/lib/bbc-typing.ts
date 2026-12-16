/**
 * The keys to hold together to type a character on a BBC Micro, by the names
 * the emulator takes. Letters are the key alone: whether one comes out as a
 * capital depends on Caps Lock, which the machine starts with on.
 */
const SHIFTED: Record<string, string> = {
  '!': '1', '"': '2', '#': '3', $: '4', '%': '5', '&': '6', "'": '7', '(': '8', ')': '9',
  '=': 'minus', '~': 'caret', '|': 'backslash', '£': 'underscore', '{': 'leftbracket', '}': 'rightbracket',
  '+': 'semicolon', '*': 'colon', '<': 'comma', '>': 'period', '?': 'slash',
};
const PLAIN: Record<string, string> = {
  ' ': 'space', '-': 'minus', '^': 'caret', '\\': 'backslash', _: 'underscore', '@': 'at', '[': 'leftbracket',
  ']': 'rightbracket', ';': 'semicolon', ':': 'colon', ',': 'comma', '.': 'period', '/': 'slash',
};

export interface BbcChord { key: string; shift: boolean }

/** The key for a character and whether SHIFT goes with it, or null if a BBC Micro can't type it. */
export function bbcKeyFor(character: string): BbcChord | null {
  if (/^[A-Za-z0-9]$/.test(character)) return { key: character.toLowerCase(), shift: false };
  if (PLAIN[character]) return { key: PLAIN[character], shift: false };
  if (SHIFTED[character]) return { key: SHIFTED[character], shift: true };
  return null;
}
