import { describe, it, expect } from 'vitest';
import { encodeValue, decodeValue } from './codec';

describe('lorax/codec', () => {
  describe('encodeValue / decodeValue round-trips', () => {
    const cases: Array<{ type: Parameters<typeof encodeValue>[0]; value: number | boolean }[]> = [
      { type: 'int8', value: -5 },
      { type: 'int8', value: 127 },
      { type: 'uint8', value: 200 },
      { type: 'int16', value: -300 },
      { type: 'uint16', value: 60000 },
      { type: 'int32', value: -100000 },
      { type: 'uint32', value: 4000000000 },
      { type: 'float32', value: 45.0 },
      { type: 'float32', value: 220.5 },
      { type: 'float64', value: 3.14159265358979 },
      { type: 'bool', value: true },
      { type: 'bool', value: false },
    ];
    for (const { type, value } of cases) {
      it(`round-trips ${type} ${value}`, () => {
        const encoded = encodeValue(type, value);
        const decoded = decodeValue(type, encoded);
        if (type === 'float32') {
          expect(decoded).toBeCloseTo(value as number, 4);
        } else if (type === 'float64') {
          expect(decoded).toBeCloseTo(value as number, 10);
        } else {
          expect(decoded).toBe(value);
        }
      });
    }
  });

  it('encodes uint32 2540 as 4 bytes LE', () => {
    const b = encodeValue('uint32', 2540);
    expect(Array.from(b)).toEqual([0xec, 0x09, 0x00, 0x00]);
  });

  it('decodes uint32 2540 from 4 bytes LE', () => {
    expect(decodeValue('uint32', Uint8Array.of(0xec, 0x09, 0x00, 0x00))).toBe(2540);
  });

  it('encodes bool true as [0x01]', () => {
    expect(Array.from(encodeValue('bool', true))).toEqual([0x01]);
  });

  it('encodes bool false as [0x00]', () => {
    expect(Array.from(encodeValue('bool', false))).toEqual([0x00]);
  });

  it('decodes bool true from [0x01]', () => {
    expect(decodeValue('bool', Uint8Array.of(0x01))).toBe(true);
  });

  it('decodes bool false from [0x00]', () => {
    expect(decodeValue('bool', Uint8Array.of(0x00))).toBe(false);
  });

  it('decodes count > 1 as an array', () => {
    const bytes = Uint8Array.of(0x01, 0x00, 0x02, 0x00, 0x03, 0x00);
    const result = decodeValue('uint16', bytes, { count: 3 });
    expect(result).toEqual([1, 2, 3]);
  });

  it('bytes type returns the input bytes unchanged', () => {
    const input = Uint8Array.of(0x10, 0x20, 0x30);
    expect(decodeValue('bytes', input)).toBe(input);
  });

  it('encodeValue bytes returns the input', () => {
    const input = Uint8Array.of(0xff, 0xee);
    expect(encodeValue('bytes', input)).toBe(input);
  });

  it('int64 round-trips a small value', () => {
    const b = encodeValue('int64', 123456789);
    expect(decodeValue('int64', b)).toBe(123456789);
  });

  it('uint64 round-trips a large value', () => {
    const b = encodeValue('uint64', 9007199254740992);
    expect(decodeValue('uint64', b)).toBe(9007199254740992);
  });

  it('throws when bytes too short for the requested count', () => {
    expect(() => decodeValue('uint32', Uint8Array.of(0x01, 0x02))).toThrow();
  });
});