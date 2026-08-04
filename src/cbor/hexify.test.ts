import { describe, it, expect } from 'vitest';
import { hexify } from './hexify';

describe('cbor/hexify', () => {
  it('converts a hex color string to 3 bytes', () => {
    const result = hexify('#b700ff');
    expect(result).toBeInstanceOf(Uint8Array);
    expect(Array.from(result as Uint8Array)).toEqual([0xb7, 0x00, 0xff]);
  });

  it('converts a hex color without the # prefix', () => {
    const result = hexify('b700ff');
    expect(Array.from(result as Uint8Array)).toEqual([0xb7, 0x00, 0xff]);
  });

  it('concatenates a list of colors under a "color" key', () => {
    const result = hexify({ color: ['#b700ff', '#ffffff'] }) as { color: Uint8Array };
    expect(result.color).toBeInstanceOf(Uint8Array);
    expect(Array.from(result.color)).toEqual([0xb7, 0x00, 0xff, 0xff, 0xff, 0xff]);
  });

  it('converts a list under "userColors" to an array of byte strings', () => {
    const result = hexify({ userColors: ['#b700ff', '#ffffff'] }) as { userColors: unknown[] };
    expect(Array.isArray(result.userColors)).toBe(true);
    expect(Array.from(result.userColors[0] as Uint8Array)).toEqual([0xb7, 0x00, 0xff]);
    expect(Array.from(result.userColors[1] as Uint8Array)).toEqual([0xff, 0xff, 0xff]);
  });

  it('converts a 26-char ULID string under a *Ulid key to 16 bytes', () => {
    const result = hexify({ profileUlid: '01ARZ3NDEKTSV4RRFFQ69G5FAV' }) as { profileUlid: Uint8Array };
    expect(result.profileUlid).toBeInstanceOf(Uint8Array);
    expect(result.profileUlid.length).toBe(16);
  });

  it('passes through non-color, non-ulid strings', () => {
    const result = hexify({ name: 'solid' }) as { name: string };
    expect(result.name).toBe('solid');
  });

  it('passes through numbers and booleans', () => {
    const result = hexify({ count: 3, on: true }) as { count: number; on: boolean };
    expect(result.count).toBe(3);
    expect(result.on).toBe(true);
  });

  it('recurses into nested objects', () => {
    const result = hexify({
      lamp: {
        name: 'solid',
        param: { color: ['#b700ff'] },
      },
    }) as { lamp: { name: string; param: { color: Uint8Array } } };
    expect(result.lamp.name).toBe('solid');
    expect(Array.from(result.lamp.param.color)).toEqual([0xb7, 0x00, 0xff]);
  });

  it('passes through an unrelated list of strings', () => {
    const result = hexify({ tags: ['a', 'b'] }) as { tags: string[] };
    expect(result.tags).toEqual(['a', 'b']);
  });
});