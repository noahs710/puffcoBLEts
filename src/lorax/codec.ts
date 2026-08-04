// puffcoble-ts — Lorax wire-value codec.
//
// Pure functions that encode/decode JS values to the little-endian
// byte representation PuffcoBLE defines for each LoraxType. No I/O,
// no globals except DataView/TextEncoder/TextDecoder.
//
// Mirrors PuffcoBLE's `_STRUCT_FORMATS` table and the typed read/write
// paths in `puffcoble.py`. Types map to fixed byte widths:
//
//   int8/uint8   : 1 byte
//   int16/uint16 : 2 bytes, little-endian
//   int32/uint32 : 4 bytes, little-endian
//   int64/uint64 : 8 bytes, little-endian
//   float32      : 4 bytes, IEEE 754, little-endian
//   float64      : 8 bytes, IEEE 754, little-endian
//   bool         : 1 byte, 0x00 = false, 0x01 = true
//   bytes        : raw, no transformation

export type LoraxType =
  | 'int8' | 'uint8' | 'int16' | 'uint16'
  | 'int32' | 'uint32' | 'int64' | 'uint64'
  | 'float32' | 'float64' | 'bool' | 'bytes';

const BYTE_WIDTH: Record<LoraxType, number> = {
  int8: 1, uint8: 1,
  int16: 2, uint16: 2,
  int32: 4, uint32: 4,
  int64: 8, uint64: 8,
  float32: 4, float64: 8,
  bool: 1, bytes: 0,
};

function view(b: Uint8Array): DataView {
  return new DataView(b.buffer, b.byteOffset, b.byteLength);
}

export function encodeValue(type: LoraxType, value: number | boolean | Uint8Array): Uint8Array {
  switch (type) {
    case 'int8': {
      const n = ((value as number) << 24) >> 24;
      return new Uint8Array([n & 0xff]);
    }
    case 'uint8':
      return new Uint8Array([(value as number) & 0xff]);
    case 'int16': {
      const n = (value as number) | 0;
      const b = new Uint8Array(2);
      view(b).setInt16(0, n, true);
      return b;
    }
    case 'uint16': {
      const n = (value as number) & 0xffff;
      const b = new Uint8Array(2);
      view(b).setUint16(0, n, true);
      return b;
    }
    case 'int32': {
      const n = (value as number) | 0;
      const b = new Uint8Array(4);
      view(b).setInt32(0, n, true);
      return b;
    }
    case 'uint32': {
      const n = (value as number) >>> 0;
      const b = new Uint8Array(4);
      view(b).setUint32(0, n, true);
      return b;
    }
    case 'int64': {
      // JS bitwise ops are 32-bit; use BigInt for 64-bit.
      const n = BigInt(value as number);
      const b = new Uint8Array(8);
      view(b).setBigInt64(0, n, true);
      return b;
    }
    case 'uint64': {
      const n = BigInt(value as number);
      const b = new Uint8Array(8);
      view(b).setBigUint64(0, n, true);
      return b;
    }
    case 'float32': {
      const b = new Uint8Array(4);
      view(b).setFloat32(0, value as number, true);
      return b;
    }
    case 'float64': {
      const b = new Uint8Array(8);
      view(b).setFloat64(0, value as number, true);
      return b;
    }
    case 'bool':
      return new Uint8Array([value ? 1 : 0]);
    case 'bytes':
      return value as Uint8Array;
  }
}

export interface DecodeOptions {
  /** Number of elements to decode. Default 1. When >1, returns an
   *  array. Only meaningful for numeric/bool types. */
  count?: number;
}

export function decodeValue(
  type: LoraxType,
  bytes: Uint8Array,
  opts: DecodeOptions = {},
): number | boolean | Uint8Array | Array<number | boolean> {
  if (type === 'bytes') return bytes;
  const count = opts.count ?? 1;
  const elemSize = BYTE_WIDTH[type];
  if (elemSize === 0) return bytes;
  const need = elemSize * Math.max(1, count);
  if (bytes.length < need) {
    throw new Error(`decodeValue: need ${need} bytes for ${count} ${type}, got ${bytes.length}`);
  }
  const decodeOne = (offset: number): number | boolean => {
    const dv = view(bytes);
    switch (type) {
      case 'int8': return dv.getInt8(offset);
      case 'uint8': return dv.getUint8(offset);
      case 'int16': return dv.getInt16(offset, true);
      case 'uint16': return dv.getUint16(offset, true);
      case 'int32': return dv.getInt32(offset, true);
      case 'uint32': return dv.getUint32(offset, true);
      case 'int64': return Number(dv.getBigInt64(offset, true));
      case 'uint64': return Number(dv.getBigUint64(offset, true));
      case 'float32': return dv.getFloat32(offset, true);
      case 'float64': return dv.getFloat64(offset, true);
      case 'bool': return dv.getUint8(offset) !== 0;
    }
  };
  if (count === 1) return decodeOne(0);
  const out: Array<number | boolean> = [];
  for (let i = 0; i < count; i++) out.push(decodeOne(i * elemSize));
  return out;
}