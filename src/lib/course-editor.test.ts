import { describe, expect, it } from 'vitest';
import { lineNumbers, markedLine } from './course-editor';

describe('the course editor', () => {
  const source = ' org 32768\nstart:\n ld b,1   ; how many pixels to move\n ret';
  it('finds the line a phrase is on, from 0', () => {
    expect(markedLine(source, 'how many pixels to move')).toBe(2);
    expect(markedLine(` nop\n${source}`, 'how many pixels to move')).toBe(3);
  });
  it('finds nothing without a phrase, or once the phrase is gone', () => {
    expect(markedLine(source, undefined)).toBe(-1);
    expect(markedLine(source, 'not here')).toBe(-1);
  });
  it('numbers every line, the empty last one included', () => {
    expect(lineNumbers('a\nb\n')).toBe('1\n2\n3');
    expect(lineNumbers('')).toBe('1');
  });
});
