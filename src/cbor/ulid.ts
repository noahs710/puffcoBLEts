// puffcoble-ts — ULID helpers (Crockford base32 ↔ 16 bytes).
//
// Faithful port of PuffcoBLE's `utils/codec.py` `ulid26_to_16` and
// `utils/rgbtApi2.py` `_ulid16_to_str`. Pure functions, no I/O.

const C32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const C32_INDEX: Record<string, number> = Object.fromEntries(
  C32.split('').map((ch, i) => [ch, i]),
);
// Crockford base32 ambiguity: I/L → 1, O → 0.
for (const ch of 'IIL') (C32_INDEX as Record<string, number>)[ch] = 1;
C32_INDEX['O'] = 0;

/** Convert a 26-character Crockford base32 ULID string into a 16-byte
 *  big-endian Uint8Array. Port of PuffcoBLE's `ulid26_to_16`. */
export function ulid26To16(u: string): Uint8Array {
  let v = 0n;
  for (const ch of u) {
    const idx = (C32_INDEX as Record<string, number>)[ch];
    if (idx === undefined) throw new Error(`ulid26To16: invalid char '${ch}'`);
    v = (v << 5n) | BigInt(idx);
  }
  v &= (1n << 128n) - 1n;
  const out = new Uint8Array(16);
  for (let i = 15; i >= 0; i--) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return out;
}

/** Convert a 16-byte big-endian Uint8Array into a 26-character
 *  Crockford base32 ULID string. Port of PuffcoBLE's
 *  `_ulid16_to_str`. */
export function ulid16ToStr(b: Uint8Array): string {
  if (b.length !== 16) throw new Error(`ulid16ToStr: expected 16 bytes, got ${b.length}`);
  let n = 0n;
  for (let i = 0; i < 16; i++) {
    n = (n << 8n) | BigInt(b[i]!);
  }
  // 128 bits = 25.6 base32 chars, so we need 26 chars total. PuffcoBLE
  // pads with two zero bits at the front (`00` + bits.zfill(128)).
  let bits = n.toString(2).padStart(128, '0');
  bits = '00' + bits;
  let out = '';
  for (let i = 0; i < 130; i += 5) {
    const chunk = bits.slice(i, i + 5);
    out += C32[parseInt(chunk, 2)];
  }
  return out;
}