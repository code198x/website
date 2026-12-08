import { describe, expect, it } from 'vitest';
import { searchPanel, type PanelIndexEntry } from './systems-panel-search';

const entry = (n: string, q: string): PanelIndexEntry => ({ h: `/systems/${n}`, n, y: 1983, m: '', t: 'computer', l: 'Planned', a: false, q });
const index = [
  entry('first', 'sega sg-1000 sega 1983 console z80 japan'),
  entry('second', 'msx microsoft 1983 computer z80 japan'),
  entry('third', 'commodore 64 c64 commodore 1982 computer 6502 us'),
];

describe('searchPanel', () => {
  it('matches nothing when nothing is typed', () => {
    expect(searchPanel(index, '   ')).toEqual([]);
  });
  it('ignores case', () => {
    expect(searchPanel(index, 'SEGA').map((e) => e.n)).toEqual(['first']);
  });
  it('needs every typed word, in any order', () => {
    expect(searchPanel(index, '1983 z80').map((e) => e.n)).toEqual(['first', 'second']);
    expect(searchPanel(index, 'z80 console').map((e) => e.n)).toEqual(['first']);
    expect(searchPanel(index, 'z80 6502')).toEqual([]);
  });
  it('keeps the order the index came in', () => {
    expect(searchPanel(index, 'computer').map((e) => e.n)).toEqual(['second', 'third']);
  });
});
