import { describe, it, expect } from 'vitest';
import { encodeCbor, decodeCbor } from './codec';

describe('cbor/codec', () => {
  it('round-trips a simple object', () => {
    const obj = { name: 'solid', count: 3 };
    const bytes = encodeCbor(obj);
    const decoded = decodeCbor(bytes);
    expect(decoded).toEqual(obj);
  });

  it('round-trips nested objects and arrays', () => {
    const obj = { lamp: { name: 'solid', param: { color: [1, 2, 3] } }, tags: ['a', 'b'] };
    const bytes = encodeCbor(obj);
    const decoded = decodeCbor(bytes);
    expect(decoded).toEqual(obj);
  });

  it('round-trips Uint8Array values', () => {
    const obj = { color: Uint8Array.of(0xb7, 0x00, 0xff) };
    const bytes = encodeCbor(obj);
    const decoded = decodeCbor(bytes) as { color: Uint8Array };
    expect(Array.from(decoded.color)).toEqual([0xb7, 0x00, 0xff]);
  });

  it('sorts keys canonically (length-first then lexicographic)', () => {
    // Input with keys in non-canonical order.
    const obj = { zebra: 1, apple: 2, cat: 3 };
    const bytes = encodeCbor(obj);
    // Canonical order: cat (3), apple (5), zebra (5) — length first.
    // Map of 3: 0xa3 (indefinite) or 0xbf definite. With cbor-x
    // canonical, definite maps are encoded as 0xa3 for length 3.
    // We verify the decoded object preserves all values.
    const decoded = decodeCbor(bytes) as Record<string, number>;
    expect(decoded.zebra).toBe(1);
    expect(decoded.apple).toBe(2);
    expect(decoded.cat).toBe(3);
    // Verify the byte order: 'cat' (3 bytes) should come before
    // 'apple' and 'zebra' (5 bytes each). Inspect the raw bytes.
    const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join(' ');
    // Find where 'cat' appears (63 61 74) vs 'apple' (61 70 70 6c 65)
    const catIdx = hex.indexOf('63 61 74');
    const appleIdx = hex.indexOf('61 70 70 6c 65');
    expect(catIdx).toBeGreaterThan(-1);
    expect(appleIdx).toBeGreaterThan(-1);
    expect(catIdx).toBeLessThan(appleIdx);
  });

  it('sorts keys of same length lexicographically', () => {
    const obj = { bbb: 1, aaa: 2, ccc: 3 };
    const bytes = encodeCbor(obj);
    const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join(' ');
    const aaaIdx = hex.indexOf('61 61 61');
    const bbbIdx = hex.indexOf('62 62 62');
    expect(aaaIdx).toBeLessThan(bbbIdx);
  });

  it('recursively sorts nested objects', () => {
    const obj = { outer: { z: 1, a: 2 } };
    const bytes = encodeCbor(obj);
    const decoded = decodeCbor(bytes) as { outer: Record<string, number> };
    expect(decoded.outer.a).toBe(2);
    expect(decoded.outer.z).toBe(1);
    const innerHex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join(' ');
    const aIdx = innerHex.indexOf('61 ');
    const zIdx = innerHex.indexOf('7a ');
    expect(aIdx).toBeLessThan(zIdx);
  });
});