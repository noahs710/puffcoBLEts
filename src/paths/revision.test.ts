import { describe, it, expect } from 'vitest';
import { revisionNumberToString } from './revision';

describe('paths/revision', () => {
  it('revisionNumberToString(1) = A', () => {
    expect(revisionNumberToString(1)).toBe('A');
  });

  it('revisionNumberToString(2) = B', () => {
    expect(revisionNumberToString(2)).toBe('B');
  });

  it('revisionNumberToString(0) = X*', () => {
    expect(revisionNumberToString(0)).toBe('X*');
  });

  it('revisionNumberToString(5) = E', () => {
    expect(revisionNumberToString(5)).toBe('E');
  });

  it('multi-letter revision past Z', () => {
    // REV_LETTERS = 'ABCDEFGHJKMNPRTUVWXYZ' (21 chars, skipping I,L,O,Q,S).
    // value=23: shift=22, letter[22 % 21]=letter[1]='B', shift=22//21-1=0;
    // next iter: letter[0]='A', shift=-1. Result = 'AB'.
    expect(revisionNumberToString(23)).toBe('AB');
  });

  it('handles negative numbers by returning the string form', () => {
    expect(revisionNumberToString(-1)).toBe('-1');
  });

  it('handles non-numeric input by returning the string form', () => {
    expect(revisionNumberToString(NaN)).toBe('NaN');
  });
});