import { describe, it, expect } from 'vitest';
import { deriveAccessKey } from './auth';

describe('lorax/auth', () => {
  it('derives a 16-byte access key from handshake + seed', async () => {
    const handshakeKey = new Uint8Array(16).fill(0xaa);
    const seed = new Uint8Array(16).fill(0xbb);
    const key = await deriveAccessKey(handshakeKey, seed);
    expect(key).toBeInstanceOf(Uint8Array);
    expect(key.length).toBe(16);
  });

  it('derives a deterministic key for the same inputs', async () => {
    const handshakeKey = new Uint8Array(16).fill(0xaa);
    const seed = new Uint8Array(16).fill(0xbb);
    const a = await deriveAccessKey(handshakeKey, seed);
    const b = await deriveAccessKey(handshakeKey, seed);
    expect(Array.from(a)).toEqual(Array.from(b));
  });

  it('derives a different key for different seeds', async () => {
    const handshakeKey = new Uint8Array(16).fill(0xaa);
    const seed1 = new Uint8Array(16).fill(0xbb);
    const seed2 = new Uint8Array(16).fill(0xcc);
    const a = await deriveAccessKey(handshakeKey, seed1);
    const b = await deriveAccessKey(handshakeKey, seed2);
    expect(Array.from(a)).not.toEqual(Array.from(b));
  });

  it('derives a different key for different handshake keys', async () => {
    const handshakeKey1 = new Uint8Array(16).fill(0xaa);
    const handshakeKey2 = new Uint8Array(16).fill(0xdd);
    const seed = new Uint8Array(16).fill(0xbb);
    const a = await deriveAccessKey(handshakeKey1, seed);
    const b = await deriveAccessKey(handshakeKey2, seed);
    expect(Array.from(a)).not.toEqual(Array.from(b));
  });

  it('matches the SHA-256(handshake||seed)[0..16] reference', async () => {
    // Compute the expected value directly via crypto.subtle.
    const handshakeKey = new Uint8Array(16).fill(0x01);
    const seed = new Uint8Array(16).fill(0x02);
    const combined = new Uint8Array(32);
    combined.set(handshakeKey, 0);
    combined.set(seed, 16);
    const expected = new Uint8Array(
      (await crypto.subtle.digest('SHA-256', combined)).slice(0, 16),
    );
    const actual = await deriveAccessKey(handshakeKey, seed);
    expect(Array.from(actual)).toEqual(Array.from(expected));
  });
});