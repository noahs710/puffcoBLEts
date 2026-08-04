// puffcoble-ts — decodePuffcoJson (CBOR-decoded bytes → friendly JSON).
//
// Faithful port of PuffcoBLE's `utils/rgbtApi2.py decode_puffco_json`.
// Recursively transforms a CBOR-decoded object into friendly JSON:
//
//   - 3-byte Uint8Array → '#RRGGBB' string
//   - bytes under a 'color' key → array of '#RRGGBB' strings
//     (using colorLen to determine count)
//   - 16-byte Uint8Array under a '*Ulid' key → 26-char ULID string
//   - Python `b"..."` string literals → evaluated then re-decoded
//   - other strings/numbers → pass through
//
// Pure functions. No I/O, no CBOR dep.

import { ulid16ToStr } from './ulid';

const C32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function bytesToHex(b: Uint8Array): string {
  return `#${b[0]!.toString(16).padStart(2, '0')}${b[1]!.toString(16).padStart(2, '0')}${b[2]!.toString(16).padStart(2, '0')}`;
}

/** Parse a Python literal `b"..."` string into the bytes it represents.
 *  Returns null if the string isn't a Python byte literal. */
function parsePyBytes(s: string): Uint8Array | null {
  if (typeof s !== 'string') return null;
  // Normalize b"" and b'' variants to b""
  let normalized = s;
  if (normalized.startsWith('b""')) normalized = 'b"' + normalized.slice(3);
  if (!normalized.startsWith('b"') || !normalized.endsWith('"')) return null;
  const inner = normalized.slice(2, -1);
  try {
    // Use JSON.parse to interpret escape sequences; fall back to raw.
    let decoded: string;
    try {
      decoded = JSON.parse('"' + inner + '"');
    } catch {
      decoded = inner;
    }
    return new TextEncoder().encode(decoded);
  } catch {
    return null;
  }
}

/** Recursively transform a CBOR-decoded object into friendly JSON.
 *  `parent` is the enclosing dict (used for `colorLen` lookup when
 *  decoding `color` bytes). `key` is the current key (used to detect
 *  `color`, `userColors`, and `*Ulid` contexts). */
function decodeNode(o: unknown, parent?: Record<string, unknown>, key?: string): unknown {
  if (o === null) return null;
  if (Array.isArray(o)) {
    if (key === 'userColors') {
      return o.map((x) =>
        x instanceof Uint8Array && x.length >= 3 ? bytesToHex(x.subarray(0, 3)) : decodeNode(x, parent, undefined),
      );
    }
    return o.map((x) => decodeNode(x, parent, undefined));
  }
  if (typeof o === 'object') {
    if (o instanceof Uint8Array) {
      return decodeBytes(o, parent, key);
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
      out[k] = decodeNode(v, o as Record<string, unknown>, k);
    }
    return out;
  }
  if (typeof o === 'string') {
    const b = parsePyBytes(o);
    return b !== null ? decodeNode(b, parent, key) : o;
  }
  return o;
}

function decodeBytes(b: Uint8Array, parent: Record<string, unknown> | undefined, key?: string): unknown {
  // color: split into #RRGGBB strings using colorLen, default length/3.
  if (key === 'color') {
    let n: number | undefined;
    if (parent) {
      const cl = parent['colorLen'];
      if (typeof cl === 'number' && cl > 0) n = cl;
    }
    if (n === undefined) n = Math.floor(b.length / 3);
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      const slice = b.subarray(i * 3, i * 3 + 3);
      if (slice.length === 3) out.push(bytesToHex(slice));
    }
    return out;
  }
  // *Ulid: 16 bytes → 26-char string.
  if (key && key.endsWith('Ulid') && b.length === 16) {
    return ulid16ToStr(b);
  }
  // 3 bytes → single color.
  if (b.length === 3) return bytesToHex(b);
  return b;
}

/** Transform a CBOR-decoded object into friendly JSON. Port of
 *  PuffcoBLE's `decode_puffco_json`. */
export function decodePuffcoJson(payload: unknown): unknown {
  return decodeNode(payload);
}