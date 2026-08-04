// puffcoble-ts — per-command REPLY subscribe/write/await/unsubscribe.
//
// Faithful port of PuffcoBLE's `run_command`. Each command:
//   1. Subscribe to the REPLY characteristic (startNotifications).
//   2. Add an event listener for `characteristicvaluechanged`.
//   3. Write the frame to the COMMAND characteristic.
//   4. Await the first reply notification whose seq matches the
//      frame's seq (or timeout).
//   5. Stop notifications on REPLY.
//   6. Return the reply payload with the [seq:2][status:1] header
//      stripped.
//
// Throws:
//   - PuffcoTimeoutError when no matching reply arrives in time.
//   - PuffcoReplyError when the reply's status byte is non-zero.
//   - PuffcoWriteError when writeValue on COMMAND fails.
//
// The sequence counter is owned by the transport (see transport.ts)
// and is incremented by `frame()` in `frames.ts`. The transport passes
// the constructed frame to `runCommand` along with the opcode for
// error reporting.

import type { BTCharacteristic } from './webBluetooth';
import { PuffcoTimeoutError, PuffcoReplyError, PuffcoWriteError } from '../errors';

export interface RunCommandOptions {
  /** Expected exact reply payload length (header excluded). When set,
   *  a reply of a different length rejects. PuffcoBLE's
   *  `exact_reply_len` parameter. */
  exactReplyLen?: number;
  /** Max time to wait for a matching reply, in ms. Default 3000
   *  (matches PuffcoBLE's default timeout). */
  timeoutMs?: number;
}

/** A transport's runCommand primitive. Callers pass the resolved
 *  COMMAND and REPLY characteristics plus the constructed frame. The
 *  frame's [seq:2][op:1] header is read for matching and error
 *  reporting. */
export async function runCommand(
  cmdChar: BTCharacteristic,
  replyChar: BTCharacteristic,
  req: Uint8Array,
  opts: RunCommandOptions = {},
): Promise<Uint8Array> {
  const seq = req[0]! | (req[1]! << 8);
  const opcode = req[2] ?? 0;
  const timeoutMs = opts.timeoutMs ?? 3000;
  const exactReplyLen = opts.exactReplyLen;

  let listener: ((ev: Event) => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const state: { handle: { stop(): Promise<void> } | null } = { handle: null };

  try {
    const reply = await new Promise<Uint8Array>((resolve, reject) => {
      listener = (ev: Event) => {
        const target = ev.target as unknown as { value?: DataView };
        const dv = target.value;
        if (!dv || dv.byteLength < 3) return;
        const replySeq = dv.getUint16(0, true);
        if (replySeq !== seq) return; // not our reply
        const status = dv.getUint8(2);
        if (status !== 0) {
          reject(new PuffcoReplyError(`Lorax error ${status} for op=${opcode}`, status, opcode, seq));
          return;
        }
        const payload = new Uint8Array(dv.buffer, dv.byteOffset + 3, dv.byteLength - 3);
        if (exactReplyLen !== undefined && payload.length !== exactReplyLen) {
          reject(new PuffcoReplyError(
            `Reply length ${payload.length} != expected ${exactReplyLen} for op=${opcode}`,
            status, opcode, seq,
          ));
          return;
        }
        resolve(payload);
      };
      replyChar.addEventListener('characteristicvaluechanged', listener);
      // Timeout: no matching reply arrived.
      timer = setTimeout(() => {
        reject(new PuffcoTimeoutError(`Lorax reply timeout for op=${opcode}`, opcode, seq));
      }, timeoutMs);
      // Subscribe to REPLY notifications, then write COMMAND.
      void replyChar.startNotifications().then((handle) => {
        state.handle = handle;
        return cmdChar.writeValue(req as BufferSource);
      }).catch((err: unknown) => {
        reject(new PuffcoWriteError(
          `startNotifications(REPLY) or writeValue(COMMAND) failed for op=${opcode}: ${(err as Error)?.message ?? String(err)}`,
          err,
        ));
      });
    });
    return reply;
  } finally {
    if (timer) clearTimeout(timer);
    if (listener) replyChar.removeEventListener('characteristicvaluechanged', listener);
    // Best-effort unsubscribe. PuffcoBLE calls stop_notify on every
    // command; we do the same via the handle returned by
    // startNotifications.
    const handle = state.handle;
    if (handle) {
      try { await handle.stop(); } catch { /* ignore */ }
    }
  }
}