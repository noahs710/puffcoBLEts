import { describe, it, expect } from 'vitest';
import { decodePuffcoJson } from './decode';
import { ulid26To16 } from './ulid';

describe('cbor/decode', () => {
  it('converts 3 bytes to a #RRGGBB string', () => {
    const result = decodePuffcoJson({ someColor: Uint8Array.of(0xb7, 0x00, 0xff) }) as { someColor: string };
    expect(result.someColor).toBe('#b700ff');
  });

  it('converts bytes under a color key to an array of #RRGGBB strings using colorLen', () => {
    const payload = {
      color: Uint8Array.of(0xb7, 0x00, 0xff, 0xff, 0xff, 0xff),
      colorLen: 2,
    };
    const result = decodePuffcoJson(payload) as { color: string[] };
    expect(result.color).toEqual(['#b700ff', '#ffffff']);
  });

  it('defaults color array length to bytes/3 when colorLen is absent', () => {
    const payload = { color: Uint8Array.of(0xb7, 0x00, 0xff, 0xff, 0xff, 0xff) };
    const result = decodePuffcoJson(payload) as { color: string[] };
    expect(result.color).toEqual(['#b700ff', '#ffffff']);
  });

  it('converts 16 bytes under a *Ulid key to a 26-char ULID string', () => {
    // Build a 16-byte value by encoding a known ULID via ulid26To16.
    const ulid = '01ARZ3NDEKTSV4RRFFQ69G5FAV';
    const bytes = ulid26To16(ulid);
    const result = decodePuffcoJson({ profileUlid: bytes }) as { profileUlid: string };
    expect(result.profileUlid).toBe(ulid);
  });

  it('passes through a non-color 16-byte Uint8Array that is not under a *Ulid key', () => {
    const bytes = new Uint8Array(16).fill(0xaa);
    const result = decodePuffcoJson({ data: bytes }) as { data: Uint8Array };
    expect(result.data).toBeInstanceOf(Uint8Array);
    expect(result.data.length).toBe(16);
  });

  it('passes through numbers and booleans', () => {
    const result = decodePuffcoJson({ count: 3, on: true }) as { count: number; on: boolean };
    expect(result.count).toBe(3);
    expect(result.on).toBe(true);
  });

  it('passes through plain strings', () => {
    const result = decodePuffcoJson({ name: 'solid' }) as { name: string };
    expect(result.name).toBe('solid');
  });

  it('recurses into nested objects', () => {
    const result = decodePuffcoJson({
      lamp: { name: 'solid', param: { color: Uint8Array.of(0xb7, 0x00, 0xff), colorLen: 1 } },
    }) as { lamp: { name: string; param: { color: string[] } } };
    expect(result.lamp.name).toBe('solid');
    expect(result.lamp.param.color).toEqual(['#b700ff']);
  });

  it('converts userColors array entries to #RRGGBB strings', () => {
    const result = decodePuffcoJson({
      userColors: [Uint8Array.of(0xb7, 0x00, 0xff), Uint8Array.of(0xff, 0xff, 0xff)],
    }) as { userColors: string[] };
    expect(result.userColors).toEqual(['#b700ff', '#ffffff']);
  });
});