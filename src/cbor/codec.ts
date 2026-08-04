// puffcoble-ts — CBOR codec wrapper.
//
// The ONLY file in the library that imports cbor-x. Wraps it so the
// dependency can be swapped without touching `hexify`, `decode`, or
// any caller. Two responsibilities:
//
//   1. `encodeCbor(obj)` — canonical CBOR encoding matching Python's
//      `cbor2.dumps(obj, canonical=True)`. Canonical means map keys
//      sorted by length-first then lexicographically (RFC 7049 §3.9).
//      cbor-x's `canonical` flag only controls definite vs indefinite
//      length, NOT key ordering, so we sort keys recursively first.
//
//   2. `decodeCbor(bytes)` — standard CBOR decode (cbor-x default).
//
// No I/O, no globals beyond the cbor-x import.

import { Encoder, decode as cborXDecode } from 'cbor-x';

// cbor-x's `canonical` flag is passed via the Encoder constructor
// options. The type defs don't expose it directly, so we cast.
const canonicalEncoder = new (Encoder as unknown as new (opts: Record<string, unknown>) => Encoder)({
  canonical: true,
  useRecords: false,
  mapsAsObjects: true,
});

/** Sort an object's keys canonically (length-first then UTF-8 bytes)
 *  and return a new object with that key order. Recurses into nested
 *  objects and arrays. */
function canonicalize(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Uint8Array) return value;
  if (Array.isArray(value)) return value.map(canonicalize);
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj);
  keys.sort((a, b) => {
    const ab = new TextEncoder().encode(a);
    const bb = new TextEncoder().encode(b);
    if (ab.length !== bb.length) return ab.length - bb.length;
    for (let i = 0; i < ab.length; i++) {
      if (ab[i]! !== bb[i]!) return ab[i]! - bb[i]!;
    }
    return 0;
  });
  const out: Record<string, unknown> = {};
  for (const k of keys) out[k] = canonicalize(obj[k]!);
  return out;
}

/** Encode a friendly JSON object into canonical CBOR bytes. */
export function encodeCbor(obj: unknown): Uint8Array {
  const sorted = canonicalize(obj);
  return canonicalEncoder.encode(sorted) as Uint8Array;
}

/** Decode CBOR bytes into a JS object. */
export function decodeCbor(bytes: Uint8Array): unknown {
  return cborXDecode(bytes as Uint8Array<ArrayBuffer>);
}