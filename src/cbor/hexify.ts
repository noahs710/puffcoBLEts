// puffcoble-ts — hexify (friendly JSON → CBOR-encodable).
//
// Faithful port of PuffcoBLE's `utils/codec.py hexify`. Recursively
// transforms a friendly JSON object into a CBOR-encodable form:
//
//   - hex color strings ('#RRGGBB' or 'RRGGBB') → Uint8Array(3)
//   - lists under a 'color' key → concatenated byte string
//   - lists under a 'userColors' key → array of byte strings
//   - '*Ulid' keys with a 26-char string value → 16-byte Uint8Array
//   - other strings → pass through
//   - dict / list → recurse
//
// Pure functions. No I/O, no CBOR dep.

import { ulid26To16 } from './ulid';

const HEX6 = /^#?([0-9a-fA-F]{6})$/;

function hexColorToBytes(hex: string): Uint8Array {
  const m = HEX6.exec(hex);
  if (!m) throw new Error(`hexify: invalid hex color '${hex}'`);
  const h = m[1]!;
  return Uint8Array.of(
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  );
}

/** Recursively transform a friendly JSON object into a CBOR-encodable
 *  form. `key` is the parent key (used to detect `color` and `userColors`
 *  list contexts, and `*Ulid` keys). */
export function hexify(o: unknown, key?: string): unknown {
  if (o === null) return null;
  if (Array.isArray(o)) {
    if (key === 'color') {
      // Concatenate all hex colors into a single byte string.
      const chunks: Uint8Array[] = [];
      for (const x of o) {
        if (typeof x === 'string') chunks.push(hexColorToBytes(x));
      }
      const total = chunks.reduce((n, c) => n + c.length, 0);
      const out = new Uint8Array(total);
      let i = 0;
      for (const c of chunks) { out.set(c, i); i += c.length; }
      return out;
    }
    if (key === 'userColors') {
      return o.map((x) => typeof x === 'string' ? hexColorToBytes(x) : hexify(x));
    }
    return o.map((x) => hexify(x));
  }
  if (typeof o === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
      out[k] = hexify(v, k);
    }
    return out;
  }
  if (typeof o === 'string') {
    if (key && key.endsWith('Ulid') && o.length === 26) {
      return ulid26To16(o);
    }
    const m = HEX6.exec(o);
    if (m) return hexColorToBytes(o);
    return o;
  }
  return o;
}