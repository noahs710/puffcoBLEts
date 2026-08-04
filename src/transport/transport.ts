// puffcoble-ts — Transport: the protocol layer over Web Bluetooth.
//
// Owns the resolved Lorax characteristics, the sequence counter, and
// the read/write primitives. `createTransport(server, device)` resolves
// the LORAX service + four characteristics, triggers bonding by
// reading the VERSION characteristic, and returns the Transport.
//
// Faithful port of PuffcoBLE's `connect` / `trigger_bonding` / `read` /
// `read_short` / `write` / `write_short` / `read_bytes_all` /
// `write_cbor_full`. The per-command subscribe/await/unsubscribe cycle
// lives in `runCommand.ts`; this module builds the frames and decodes
// the typed values.
//
// The Transport is NOT the public PuffcoDevice handle — the device
// handle wraps a Transport and exposes the namespaced sub-APIs
// (heat, lantern, led, etc.). See `device.ts`.

import type { BTServer, BTDevice, BTCharacteristic, BTService } from './webBluetooth';
import {
  LORAX_SERVICE,
  LORAX_CHARACTERISTIC,
  OP,
} from '../lorax/constants';
import { frame, readShortCmd, writeShortCmd } from '../lorax/frames';
import { runCommand, type RunCommandOptions } from './runCommand';
import { encodeValue, decodeValue, type LoraxType } from '../lorax/codec';
import { PuffcoNotConnected } from '../errors';
import { retryGattOp } from '../bluefy';

export interface Transport {
  readonly device: BTDevice;
  readonly server: BTServer;
  /** Run a raw Lorax command and return the reply payload (header
   *  stripped). PuffcoBLE's `run_command`. */
  runCommand(opcode: number, body: Uint8Array, opts?: RunCommandOptions): Promise<Uint8Array>;
  /** Read `size` bytes at `offset` from `path`. PuffcoBLE's `read_short`. */
  readShort(path: string, offset?: number, size?: number): Promise<Uint8Array>;
  /** Write `bytes` to `path` at `offset` with `flags`. PuffcoBLE's
   *  `write_short`. Reply must be empty. */
  writeShort(path: string, offset: number, flags: number, bytes: Uint8Array): Promise<void>;
  /** Typed read. PuffcoBLE's `read`. */
  read(path: string, opts: { offset?: number; size?: number; type: LoraxType; count?: number }): Promise<number | boolean | Uint8Array | Array<number | boolean>>;
  /** Typed write. PuffcoBLE's `write`. */
  write(path: string, value: number | boolean | Uint8Array, opts: { offset?: number; flags?: number; type: LoraxType }): Promise<void>;
  /** Chunked read of an entire path. PuffcoBLE's `read_bytes_all`. */
  readBytesAll(path: string, opts?: { chunkSize?: number; maxLen?: number }): Promise<Uint8Array>;
  /** Chunked CBOR write. PuffcoBLE's `write_cbor_full`. */
  writeCborFull(path: string, cborBytes: Uint8Array, chunkSize?: number): Promise<void>;
  /** Disconnect the underlying GATT server. */
  disconnect(): void;
  /** True iff the GATT server is still connected. */
  isConnected(): boolean;
}

/** Resolve the Lorax service + characteristics, trigger bonding, and
 *  return a Transport. Faithful port of PuffcoBLE's `connect` +
 *  `trigger_bonding`. */
export async function createTransport(server: BTServer, device: BTDevice): Promise<Transport> {
  // Wrap each GATT discovery op in retryGattOp — on Bluefy (iOS),
  // getPrimaryService / getCharacteristic can transiently throw
  // "GATT error 2" (discovery not complete after bonding). The wrapper
  // is a passthrough on non-Bluefy browsers.
  const service: BTService = await retryGattOp(
    () => server.getPrimaryService(LORAX_SERVICE),
    'getPrimaryService(LORAX_SERVICE)',
  );

  // Resolve the four Lorax characteristics by their canonical UUIDs.
  const cmdChar = await retryGattOp(
    () => service.getCharacteristic(LORAX_CHARACTERISTIC.COMMAND),
    'getCharacteristic(COMMAND)',
  );
  const replyChar = await retryGattOp(
    () => service.getCharacteristic(LORAX_CHARACTERISTIC.REPLY),
    'getCharacteristic(REPLY)',
  );
  let eventChar: BTCharacteristic | null = null;
  try {
    eventChar = await retryGattOp(
      () => service.getCharacteristic(LORAX_CHARACTERISTIC.EVENT),
      'getCharacteristic(EVENT)',
    );
  } catch {
    eventChar = null; // EVENT is optional for poll-only telemetry.
  }

  // Trigger bonding by reading the VERSION characteristic, exactly as
  // PuffcoBLE's `trigger_bonding` does.
  const versionChar = await retryGattOp(
    () => service.getCharacteristic(LORAX_CHARACTERISTIC.VERSION),
    'getCharacteristic(VERSION)',
  );
  await retryGattOp(() => versionChar.readValue(), 'readValue(VERSION)');

  // Build the transport.
  const transport: Transport = {
    device,
    server,
    runCommand(opcode, body, opts) {
      return runCommand(cmdChar, replyChar, frame(opcode, body), opts);
    },
    async readShort(path, offset = 0, size = 64) {
      const body = readShortCmd(path, offset, size);
      return runCommand(cmdChar, replyChar, frame(OP.READ_SHORT, body));
    },
    async writeShort(path, offset, flags, bytes) {
      const body = writeShortCmd(path, offset, flags, bytes);
      const reply = await runCommand(cmdChar, replyChar, frame(OP.WRITE_SHORT, body));
      if (reply.length > 0) {
        throw new Error(`Unexpected write response: ${Array.from(reply).map((b) => b.toString(16).padStart(2, '0')).join('')}`);
      }
    },
    async read(path, opts) {
      const { type, offset = 0, count = 1 } = opts;
      let size = opts.size;
      if (type === 'bytes') {
        if (size === undefined) throw new Error("read: size is required when type='bytes'");
      } else {
        const enc = encodeValue(type, 0); // probe width
        const elemSize = enc.length;
        const required = elemSize * Math.max(1, count);
        size = size === undefined ? required : size;
        if (size < required) {
          throw new Error(`read: size ${size} too small for ${count} ${type} (need ${required})`);
        }
      }
      const body = readShortCmd(path, offset, size);
      const result = await runCommand(cmdChar, replyChar, frame(OP.READ_SHORT, body));
      if (type === 'bytes') return result;
      return decodeValue(type, result, { count });
    },
    async write(path, value, opts) {
      const { type, offset = 0, flags = 0 } = opts;
      const valueBytes = encodeValue(type, value);
      const body = writeShortCmd(path, offset, flags, valueBytes);
      const reply = await runCommand(cmdChar, replyChar, frame(OP.WRITE_SHORT, body));
      if (reply.length > 0) {
        throw new Error(`Unexpected write response: ${Array.from(reply).map((b) => b.toString(16).padStart(2, '0')).join('')}`);
      }
    },
    async readBytesAll(path, opts = {}) {
      const chunkSize = opts.chunkSize ?? 125;
      const maxLen = opts.maxLen;
      const out: number[] = [];
      let idx = 0;
      const cap = 1_048_576; // 1 MB safety cap, matches PuffcoBLE.
      while (true) {
        let req = chunkSize;
        if (maxLen !== undefined) req = Math.min(chunkSize, maxLen - out.length);
        if (req <= 0) break;
        const chunk = await runCommand(
          cmdChar,
          replyChar,
          frame(OP.READ_SHORT, readShortCmd(path, idx, req)),
        );
        if (chunk.length === 0) break;
        for (let i = 0; i < chunk.length; i++) out.push(chunk[i]!);
        idx += chunk.length;
        if (chunk.length < req) break;
        if (maxLen !== undefined && out.length >= maxLen) break;
        if (out.length >= cap) throw new Error(`readBytesAll exceeded cap of ${cap} bytes`);
      }
      return new Uint8Array(out);
    },
    async writeCborFull(path, cborBytes, chunkSize = 80) {
      let offset = 0;
      while (offset < cborBytes.length) {
        const piece = cborBytes.subarray(offset, offset + chunkSize);
        const body = writeShortCmd(path, offset, 0, piece);
        const reply = await runCommand(cmdChar, replyChar, frame(OP.WRITE_SHORT, body));
        if (reply.length > 0) {
          throw new Error(`Unexpected write response during writeCborFull at offset ${offset}`);
        }
        offset += piece.length;
      }
    },
    disconnect() {
      try { server.disconnect(); } catch { /* ignore */ }
    },
    isConnected() {
      return server.connected;
    },
  };

  // Stash eventChar for callers who want to subscribe themselves
  // (the library's telemetry is poll-only; see design.md D10).
  (transport as unknown as { eventChar?: BTCharacteristic | null }).eventChar = eventChar;

  return transport;
}

/** Resolve the Lorax service from a BTServer (used by tests that
 *  want to bypass the full createTransport path). */
export async function getLoraxService(server: BTServer): Promise<BTService> {
  return server.getPrimaryService(LORAX_SERVICE);
}

/** Throw PuffcoNotConnected if the transport is not connected. Used
 *  by every capability method to guard against use after disconnect. */
export function requireConnected(transport: Transport): void {
  if (!transport.isConnected()) throw new PuffcoNotConnected();
}