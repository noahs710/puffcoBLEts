import { describe, it, expect, vi } from 'vitest';
import { runCommand } from './runCommand';
import { PuffcoTimeoutError, PuffcoReplyError, PuffcoWriteError } from '../errors';
import type { BTCharacteristic } from './webBluetooth';

/** Build a mock BTCharacteristic that captures events and lets the
 *  test dispatch a `characteristicvaluechanged` event with a custom
 *  DataView payload. */
function makeMockChar(): BTCharacteristic & {
  _fire(value: DataView): void;
  startNotifications: ReturnType<typeof vi.fn>;
  writeValue: ReturnType<typeof vi.fn>;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
} {
  const listeners: Record<string, Array<(ev: Event) => void>> = {};
  return {
    uuid: 'mock',
    startNotifications: vi.fn(async () => ({ stop: vi.fn(async () => {}) })),
    writeValue: vi.fn(async () => {}),
    addEventListener: vi.fn((type: string, listener: (ev: Event) => void) => {
      (listeners[type] ??= []).push(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: (ev: Event) => void) => {
      listeners[type] = (listeners[type] ?? []).filter((l) => l !== listener);
    }),
    _fire(value: DataView) {
      const ev = { target: { value } } as unknown as Event;
      for (const l of listeners['characteristicvaluechanged'] ?? []) l(ev);
    },
  } as BTCharacteristic & {
    _fire(value: DataView): void;
    startNotifications: ReturnType<typeof vi.fn>;
    writeValue: ReturnType<typeof vi.fn>;
    addEventListener: ReturnType<typeof vi.fn>;
    removeEventListener: ReturnType<typeof vi.fn>;
  };
}

function makeReply(seq: number, status: number, payload: Uint8Array): DataView {
  const bytes = new Uint8Array(3 + payload.length);
  const dv = new DataView(bytes.buffer);
  dv.setUint16(0, seq, true);
  dv.setUint8(2, status);
  bytes.set(payload, 3);
  return dv;
}

describe('transport/runCommand', () => {
  it('subscribes to REPLY, writes COMMAND, awaits matching reply, unsubscribes', async () => {
    const cmd = makeMockChar();
    const reply = makeMockChar();
    // Frame: seq=0x1234, op=0x10 (READ_SHORT)
    const req = new Uint8Array([0x34, 0x12, 0x10, 0x01]);
    // Dispatch the reply asynchronously after startNotifications resolves.
    const startNotif = reply.startNotifications as unknown as ReturnType<typeof vi.fn>;
    startNotif.mockImplementation(async () => {
      queueMicrotask(() => (reply as unknown as { _fire: (v: DataView) => void })._fire(makeReply(0x1234, 0, Uint8Array.of(0xaa))));
      return { stop: vi.fn(async () => {}) };
    });

    const payload = await runCommand(cmd, reply, req);
    expect(Array.from(payload)).toEqual([0xaa]);
    expect(reply.addEventListener).toHaveBeenCalledWith('characteristicvaluechanged', expect.any(Function));
    expect(reply.startNotifications).toHaveBeenCalled();
    expect(cmd.writeValue).toHaveBeenCalledWith(req as BufferSource);
    expect(reply.removeEventListener).toHaveBeenCalled();
  });

  it('rejects with PuffcoTimeoutError when no reply arrives in time', async () => {
    const cmd = makeMockChar();
    const reply = makeMockChar();
    const req = new Uint8Array([0x00, 0x00, 0x10]);
    await expect(runCommand(cmd, reply, req, { timeoutMs: 20 })).rejects.toBeInstanceOf(PuffcoTimeoutError);
    // Still unsubscribes.
    expect(reply.removeEventListener).toHaveBeenCalled();
  });

  it('rejects with PuffcoReplyError when status is non-zero', async () => {
    const cmd = makeMockChar();
    const reply = makeMockChar();
    const req = new Uint8Array([0x00, 0x00, 0x10]);
    const startNotif = reply.startNotifications as unknown as ReturnType<typeof vi.fn>;
    startNotif.mockImplementation(async () => {
      queueMicrotask(() => (reply as unknown as { _fire: (v: DataView) => void })._fire(makeReply(0x0000, 0x02, new Uint8Array())));
      return { stop: vi.fn(async () => {}) };
    });
    await expect(runCommand(cmd, reply, req)).rejects.toBeInstanceOf(PuffcoReplyError);
  });

  it('ignores replies with non-matching seq', async () => {
    const cmd = makeMockChar();
    const reply = makeMockChar();
    const req = new Uint8Array([0xab, 0xcd, 0x10]);
    const startNotif = reply.startNotifications as unknown as ReturnType<typeof vi.fn>;
    let fired = 0;
    startNotif.mockImplementation(async () => {
      queueMicrotask(() => {
        (reply as unknown as { _fire: (v: DataView) => void })._fire(makeReply(0x0000, 0, Uint8Array.of(0x99)));
        // First fire wrong seq — should be ignored. Then fire the right one.
        queueMicrotask(() => {
          (reply as unknown as { _fire: (v: DataView) => void })._fire(makeReply(0xcdab, 0, Uint8Array.of(0x42)));
          fired++;
        });
      });
      return { stop: vi.fn(async () => {}) };
    });
    const payload = await runCommand(cmd, reply, req, { timeoutMs: 500 });
    expect(Array.from(payload)).toEqual([0x42]);
    expect(fired).toBe(1);
  });

  it('rejects with PuffcoWriteError when writeValue fails', async () => {
    const cmd = makeMockChar();
    const reply = makeMockChar();
    const req = new Uint8Array([0x00, 0x00, 0x10]);
    (cmd.writeValue as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('NetworkError'));
    await expect(runCommand(cmd, reply, req, { timeoutMs: 100 })).rejects.toBeInstanceOf(PuffcoWriteError);
  });

  it('rejects when exactReplyLen is set and the reply is a different length', async () => {
    const cmd = makeMockChar();
    const reply = makeMockChar();
    const req = new Uint8Array([0x00, 0x00, 0x10]);
    const startNotif = reply.startNotifications as unknown as ReturnType<typeof vi.fn>;
    startNotif.mockImplementation(async () => {
      queueMicrotask(() => (reply as unknown as { _fire: (v: DataView) => void })._fire(makeReply(0x0000, 0, Uint8Array.of(0x01, 0x02))));
      return { stop: vi.fn(async () => {}) };
    });
    await expect(runCommand(cmd, reply, req, { exactReplyLen: 16 })).rejects.toBeInstanceOf(PuffcoReplyError);
  });
});