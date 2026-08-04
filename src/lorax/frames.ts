// puffcoble-ts — Lorax frame builders.
//
// Pure functions that build the wire payloads the COMMAND
// characteristic expects. No I/O, no globals except a module-level
// sequence counter (`_seqCounter`) which is the same shape as
// PuffcoBLE's `run_command` and peaksense's `frames.ts`.
//
// Frame layout on COMMAND:
//   [seq:2 LE][op:1][...op-specific payload]
// Replies on REPLY:
//   [seq:2 LE][status:1][...payload]
// The reply header is stripped in `runCommand` so the frame builders
// here only deal with the COMMAND side.

let _seqCounter = 0;
export function nextSeq(): number {
  return (_seqCounter = (_seqCounter + 1) & 0xffff);
}

/** Build a COMMAND frame: [seq:2 LE][op:1][payload?]. */
export function frame(op: number, payload?: Uint8Array): Uint8Array {
  const out = new Uint8Array(3 + (payload?.length ?? 0));
  const dv = new DataView(out.buffer);
  dv.setUint16(0, nextSeq(), true);
  out[2] = op & 0xff;
  if (payload && payload.length) out.set(payload, 3);
  return out;
}

/** READ_SHORT payload: [offset:2 LE][size:2 LE][path UTF-8].
 *  Matches PuffcoBLE's `read`/`read_short` body layout. */
export function readShortCmd(path: string, offset = 0, size = 64): Uint8Array {
  const p = new TextEncoder().encode(path);
  const out = new Uint8Array(4 + p.length);
  const dv = new DataView(out.buffer);
  dv.setUint16(0, offset, true);
  dv.setUint16(2, size, true);
  out.set(p, 4);
  return out;
}

/** WRITE_SHORT payload: [offset:2 LE][flags:1][path UTF-8][0x00][bytes].
 *  Matches PuffcoBLE's `write_short` body layout — a null byte
 *  separates the path from the value bytes. */
export function writeShortCmd(path: string, offset: number, flags: number, bytes: Uint8Array): Uint8Array {
  const p = new TextEncoder().encode(path);
  const out = new Uint8Array(4 + p.length + 1 + bytes.length);
  const dv = new DataView(out.buffer);
  dv.setUint16(0, offset, true);
  out[2] = flags & 0xff;
  out.set(p, 3);
  // PuffcoBLE writes path.encode("utf-8") + b"\x00" + bytes(value_bytes)
  // — the null terminator separates the path from the value.
  out[3 + p.length] = 0x00;
  out.set(bytes, 4 + p.length);
  return out;
}