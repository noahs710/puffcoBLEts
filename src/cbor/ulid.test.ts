import { describe, it, expect } from 'vitest';
import { ulid26To16, ulid16ToStr } from './ulid';

describe('cbor/ulid', () => {
  it('converts a 26-char ULID to 16 bytes', () => {
    const ulid = '01ARZ3NDEKTSV4RRFFQ69G5FAV';
    const bytes = ulid26To16(ulid);
    expect(bytes.length).toBe(16);
    expect(bytes).toBeInstanceOf(Uint8Array);
  });

  it('round-trips ulid26To16 → ulid16ToStr', () => {
    const ulid = '01ARZ3NDEKTSV4RRFFQ69G5FAV';
    const bytes = ulid26To16(ulid);
    const back = ulid16ToStr(bytes);
    expect(back).toBe(ulid);
  });

  it('round-trips a different ULID', () => {
    const ulid = '7ZZZZZZZZZZZZZZZZZZZZZZZZZ';
    const bytes = ulid26To16(ulid);
    const back = ulid16ToStr(bytes);
    expect(back).toBe(ulid);
  });

  it('handles I/L as 1 and O as 0 (Crockford base32)', () => {
    // 'I' and 'L' should decode to 1, 'O' to 0. The resulting bytes
    // should match the equivalent ULID with '1's and '0's.
    const a = ulid26To16('IILLOO'.padEnd(26, '0'));
    const b = ulid26To16('111100'.padEnd(26, '0'));
    expect(Array.from(a)).toEqual(Array.from(b));
  });

  it('throws on invalid char', () => {
    expect(() => ulid26To16('!' + '0'.repeat(25))).toThrow();
  });

  it('ulid16ToStr throws on wrong length', () => {
    expect(() => ulid16ToStr(new Uint8Array(8))).toThrow();
  });
});