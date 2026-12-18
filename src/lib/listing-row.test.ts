import { describe, expect, it } from 'vitest';
import { nameTheLine } from './listing-row';

const greeting = '  10 PRINT "Welcome\n  15 PRINT "to you"\n  20 PRINT "from the Spectrum"';

describe('naming the line a listing stopped on', () => {
  it('names a numbered row by its BASIC line number', () => {
    expect(nameTheLine('line 1: missing closing quotation mark', greeting)).toBe('Line 10: missing closing quotation mark');
    expect(nameTheLine('line 3: missing closing quotation mark', greeting)).toBe('Line 20: missing closing quotation mark');
  });
  it('counts blank rows, as the parser does', () => {
    expect(nameTheLine('line 3: missing closing quotation mark', '10 PRINT "a"\n\n20 PRINT "b')).toBe('Line 20: missing closing quotation mark');
  });
  it('counts rows where a line has no usable number, or has another’s', () => {
    expect(nameTheLine('line 2: start with a line number from 1 to 9999', '10 PRINT "a"\nPRINT "b"')).toBe('Row 2 of your listing: start with a line number from 1 to 9999');
    expect(nameTheLine('line 2: line number must be 1 to 9999', '10 PRINT "a"\n10000 PRINT "b"')).toBe('Row 2 of your listing: line number must be 1 to 9999');
    expect(nameTheLine('line 2: line 10 appears twice; edit its existing line', '10 CLS\n10 PRINT "b"')).toBe('Row 2 of your listing: line 10 appears twice; edit its existing line');
  });
  it('leaves other messages alone', () => {
    expect(nameTheLine('Enter at least one numbered BASIC line', '')).toBe('Enter at least one numbered BASIC line');
    expect(nameTheLine('turning the listing into a tape took too long. Try again with a shorter listing.', greeting)).toMatch(/^turning/);
  });
});
