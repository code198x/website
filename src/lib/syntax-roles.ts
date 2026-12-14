/**
 * The kit's four syntax roles as a shiki theme, shared by the build-time
 * listings (kit-highlight.ts) and the in-page editors (assembly-editor.ts),
 * so a listing and the editor holding the same program colour it the same.
 *
 * Each role gets a sentinel colour that is never rendered, only read back
 * and turned into an `hl-*` class (styles/lesson.css), whose colour is the
 * kit's token for the theme on screen. A TextMate theme already resolves
 * "most specific scope wins", so `keyword.operator` stays plain ink while
 * `keyword.mnemonic` is a keyword.
 */
import type { ThemeRegistration } from 'shiki/core';

export type Role = 'kw' | 'str' | 'num' | 'c' | 'ln';

export const ROLE_THEME = 'house-roles';

const SENTINEL: Record<string, Role | undefined> = {
  '#000001': 'c',
  '#000002': 'str',
  '#000003': 'num',
  '#000004': 'kw',
  '#000005': 'ln',
};

export const roleOf = (colour?: string): Role | undefined => SENTINEL[(colour ?? '').toLowerCase()];

export const houseTheme: ThemeRegistration = {
  name: ROLE_THEME,
  type: 'dark',
  fg: '#000000',
  bg: '#ffffff',
  settings: [
    { settings: { foreground: '#000000', background: '#ffffff' } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#000001' } },
    { scope: ['string', 'punctuation.definition.string', 'constant.character.escape', 'constant.character'], settings: { foreground: '#000002' } },
    { scope: ['constant.numeric', 'constant.language'], settings: { foreground: '#000003' } },
    // A BASIC line number is part of the program, drawn muted as the kit's
    // `numbers="source"` draws it.
    { scope: ['constant.numeric.line-number'], settings: { foreground: '#000005' } },
    { scope: ['keyword', 'storage', 'support.function'], settings: { foreground: '#000004' } },
    // Operators are punctuation to a reader: plain ink.
    { scope: ['keyword.operator', 'constant.numeric.operator', 'constant.language.operator'], settings: { foreground: '#000000' } },
  ],
};
