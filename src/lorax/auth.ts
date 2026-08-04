// puffcoble-ts — Lorax authentication handshake.
//
// Faithful port of PuffcoBLE's `auth_device` / `read_access_seed_key`
// / `unlock_access` / `_make_key` sequence. Three steps:
//
//   1. GET_ACCESS_SEED (opcode 0x00) — request the 16-byte challenge.
//   2. accessKey = SHA-256(LORAX_KEY || seed)[0..16] — derive the token.
//   3. UNLOCK_ACCESS (opcode 0x01) with the 16-byte token — unlock.
//
// The handshake uses the disclosed LORAX_KEY_B64 ('ZMZFYlbyb1scoSc3pd1x+w==')
// from puff-social/commons, identical to PuffcoBLE's UnlockKeys.LORAX_KEY.
//
// `authenticate(transport)` runs the full sequence against a transport
// that implements `runCommand`. Throws PuffcoAuthError on short seed or
// non-zero unlock status.

import { OP, LORAX_KEY_B64 } from './constants';
import { frame } from './frames';
import { PuffcoAuthError } from '../errors';

export { LORAX_KEY_B64 };

/** Base64-decode a string into a Uint8Array. */
function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Derive the access key: SHA-256(handshakeKey || seed)[0..16].
 *  Matches PuffcoBLE's `_make_key`. */
export async function deriveAccessKey(handshakeKey: Uint8Array, seed: Uint8Array): Promise<Uint8Array> {
  const combined = new Uint8Array(handshakeKey.length + seed.length);
  combined.set(handshakeKey, 0);
  combined.set(seed, handshakeKey.length);
  const subtle = (globalThis.crypto as Crypto | undefined)?.subtle;
  if (!subtle) throw new PuffcoAuthError('crypto.subtle unavailable; cannot authenticate');
  const digest = await subtle.digest('SHA-256', combined);
  return new Uint8Array(digest.slice(0, 16));
}

/** Run the full auth handshake against a transport that exposes
 *  `runCommand(opcode, body, opts)`. */
export async function authenticate(transport: {
  runCommand(opcode: number, body: Uint8Array, opts?: { exactReplyLen?: number; timeoutMs?: number }): Promise<Uint8Array>;
}): Promise<void> {
  // Step 1: GET_ACCESS_SEED — expect exactly 16 bytes.
  let seedBytes: Uint8Array;
  try {
    seedBytes = await transport.runCommand(OP.GET_ACCESS_SEED, new Uint8Array(), { exactReplyLen: 16, timeoutMs: 1500 });
  } catch (err) {
    throw new PuffcoAuthError('GET_ACCESS_SEED failed', err);
  }
  if (seedBytes.length < 16) {
    throw new PuffcoAuthError(`GET_ACCESS_SEED returned ${seedBytes.length} bytes (expected 16)`);
  }
  const seed = seedBytes.subarray(0, 16);

  // Step 2: derive the access token.
  const handshakeKey = base64ToBytes(LORAX_KEY_B64);
  const accessKey = await deriveAccessKey(handshakeKey, seed);

  // Step 3: UNLOCK_ACCESS — reply should be empty (status 0).
  try {
    await transport.runCommand(OP.UNLOCK_ACCESS, accessKey, { exactReplyLen: 0, timeoutMs: 3000 });
  } catch (err) {
    throw new PuffcoAuthError('UNLOCK_ACCESS failed', err);
  }
}

/** Build a GET_ACCESS_SEED frame (for callers that need to send it
 *  directly). Convenience wrapper around `frame`. */
export function getAccessSeedFrame(): Uint8Array {
  return frame(OP.GET_ACCESS_SEED);
}

/** Build an UNLOCK_ACCESS frame carrying the given access key. */
export function unlockAccessFrame(accessKey: Uint8Array): Uint8Array {
  return frame(OP.UNLOCK_ACCESS, accessKey);
}