import { describe, expect, it } from 'vitest';
import { COLOURS, colourOf, decodeAttribute, fail, hex, pass } from './course-check';

describe('course check helpers', () => {
  it('writes hex the way the lessons do', () => {
    expect(hex(0x2a)).toBe('$2A');
    expect(hex(0x5800, 4)).toBe('$5800');
    expect(hex(7)).toBe('$07');
  });

  it('splits an attribute into ink, paper, bright and flash', () => {
    expect(decodeAttribute(0b1_1_010_100)).toEqual({ ink: 4, paper: 2, bright: true, flash: true, value: 0xd4 });
    expect(decodeAttribute(0x38)).toEqual({ ink: 0, paper: 7, bright: false, flash: false, value: 0x38 });
  });

  it('names each colour from a normal or bright pixel', () => {
    const normal = (n: number) => [n & 2 ? 0xd7 : 0, n & 4 ? 0xd7 : 0, n & 1 ? 0xd7 : 0] as const;
    const bright = (n: number) => [n & 2 ? 0xff : 0, n & 4 ? 0xff : 0, n & 1 ? 0xff : 0] as const;
    for (let n = 0; n < 8; n++) {
      expect(COLOURS[colourOf(...normal(n))]).toBe(COLOURS[n]);
      expect(colourOf(...bright(n))).toBe(n);
    }
  });

  it('marks results passed or failed', () => {
    expect(pass('yes')).toEqual({ passed: true, message: 'yes' });
    expect(fail('no')).toEqual({ passed: false, message: 'no' });
  });
});
