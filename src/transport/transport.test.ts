import { describe, it, expect, vi } from 'vitest';
import { createTransport, requireConnected } from './transport';
import { PuffcoNotConnected } from '../errors';
import type { BTServer, BTService, BTCharacteristic, BTDevice } from './webBluetooth';
import { LORAX_CHARACTERISTIC } from '../lorax/constants';

function makeMockChar(uuid: string): BTCharacteristic & {
  _fire(value: DataView): void;
} {
  const listeners: Record<string, Array<(ev: Event) => void>> = {};
  return {
    uuid,
    readValue: vi.fn(async () => new DataView(new ArrayBuffer(0))),
    writeValue: vi.fn(async () => {}),
    startNotifications: vi.fn(async () => ({ stop: vi.fn(async () => {}) })),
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
  } as BTCharacteristic & { _fire(value: DataView): void };
}

function makeMockServer(chars: Record<string, BTCharacteristic>): BTServer {
  const service: BTService = {
    getCharacteristic: vi.fn(async (uuid: string) => {
      const c = chars[uuid];
      if (!c) throw new Error(`char ${uuid} not found`);
      return c;
    }),
  };
  return {
    connected: true,
    connect: vi.fn(async () => this),
    disconnect: vi.fn(),
    getPrimaryService: vi.fn(async () => service),
  } as unknown as BTServer;
}

describe('transport/transport', () => {
  it('createTransport resolves the Lorax service + four characteristics and triggers bonding', async () => {
    const versionChar = makeMockChar(LORAX_CHARACTERISTIC.VERSION);
    const cmdChar = makeMockChar(LORAX_CHARACTERISTIC.COMMAND);
    const replyChar = makeMockChar(LORAX_CHARACTERISTIC.REPLY);
    const eventChar = makeMockChar(LORAX_CHARACTERISTIC.EVENT);
    const server = makeMockServer({
      [LORAX_CHARACTERISTIC.VERSION]: versionChar,
      [LORAX_CHARACTERISTIC.COMMAND]: cmdChar,
      [LORAX_CHARACTERISTIC.REPLY]: replyChar,
      [LORAX_CHARACTERISTIC.EVENT]: eventChar,
    });
    const device = { id: 'dev1', name: 'Test' } as BTDevice;

    const transport = await createTransport(server, device);
    expect(versionChar.readValue).toHaveBeenCalled(); // bonding trigger
    expect(transport.isConnected()).toBe(true);
    expect(transport.device).toBe(device);
  });

  it('createTransport tolerates missing EVENT characteristic', async () => {
    const versionChar = makeMockChar(LORAX_CHARACTERISTIC.VERSION);
    const cmdChar = makeMockChar(LORAX_CHARACTERISTIC.COMMAND);
    const replyChar = makeMockChar(LORAX_CHARACTERISTIC.REPLY);
    const service: BTService = {
      getCharacteristic: vi.fn(async (uuid: string) => {
        if (uuid === LORAX_CHARACTERISTIC.EVENT) throw new Error('not found');
        const map: Record<string, BTCharacteristic> = {
          [LORAX_CHARACTERISTIC.VERSION]: versionChar,
          [LORAX_CHARACTERISTIC.COMMAND]: cmdChar,
          [LORAX_CHARACTERISTIC.REPLY]: replyChar,
        };
        return map[uuid]!;
      }),
    };
    const server: BTServer = {
      connected: true,
      connect: vi.fn(async () => server),
      disconnect: vi.fn(),
      getPrimaryService: vi.fn(async () => service),
    } as unknown as BTServer;
    const device = { id: 'dev1' } as BTDevice;
    const transport = await createTransport(server, device);
    expect(transport.isConnected()).toBe(true);
  });

  it('readShort issues READ_SHORT with the path body and returns the payload', async () => {
    const versionChar = makeMockChar(LORAX_CHARACTERISTIC.VERSION);
    const cmdChar = makeMockChar(LORAX_CHARACTERISTIC.COMMAND);
    const replyChar = makeMockChar(LORAX_CHARACTERISTIC.REPLY);
    const server = makeMockServer({
      [LORAX_CHARACTERISTIC.VERSION]: versionChar,
      [LORAX_CHARACTERISTIC.COMMAND]: cmdChar,
      [LORAX_CHARACTERISTIC.REPLY]: replyChar,
      [LORAX_CHARACTERISTIC.EVENT]: makeMockChar(LORAX_CHARACTERISTIC.EVENT),
    });
    const transport = await createTransport(server, {} as BTDevice);

    // Wire writeValue to dispatch a matching reply after it's called.
    (cmdChar.writeValue as unknown as ReturnType<typeof vi.fn>).mockImplementation(async (req: Uint8Array) => {
      const seq = req[0]! | (req[1]! << 8);
      const dv = new DataView(new ArrayBuffer(7));
      dv.setUint16(0, seq, true);
      dv.setUint8(2, 0);
      dv.setUint32(3, 2540, true);
      queueMicrotask(() => (replyChar as unknown as { _fire: (v: DataView) => void })._fire(dv));
    });

    const result = await transport.readShort('/p/sys/fw/ver', 0, 4);
    expect(result.length).toBe(4);
    expect(Array.from(result)).toEqual([0xec, 0x09, 0x00, 0x00]);
  });

  it('writeShort throws when the reply is non-empty', async () => {
    const versionChar = makeMockChar(LORAX_CHARACTERISTIC.VERSION);
    const cmdChar = makeMockChar(LORAX_CHARACTERISTIC.COMMAND);
    const replyChar = makeMockChar(LORAX_CHARACTERISTIC.REPLY);
    const server = makeMockServer({
      [LORAX_CHARACTERISTIC.VERSION]: versionChar,
      [LORAX_CHARACTERISTIC.COMMAND]: cmdChar,
      [LORAX_CHARACTERISTIC.REPLY]: replyChar,
      [LORAX_CHARACTERISTIC.EVENT]: makeMockChar(LORAX_CHARACTERISTIC.EVENT),
    });
    const transport = await createTransport(server, {} as BTDevice);

    // Wire writeValue to dispatch a non-empty reply to trigger the throw.
    (cmdChar.writeValue as unknown as ReturnType<typeof vi.fn>).mockImplementation(async (req: Uint8Array) => {
      const seq = req[0]! | (req[1]! << 8);
      const bytes = new Uint8Array(4);
      const dv = new DataView(bytes.buffer);
      dv.setUint16(0, seq, true);
      dv.setUint8(2, 0);
      dv.setUint8(3, 0xff);
      queueMicrotask(() => (replyChar as unknown as { _fire?: (v: DataView) => void })._fire?.(dv));
    });

    await expect(transport.writeShort('/p/app/mc', 0, 0, Uint8Array.of(7))).rejects.toThrow();
  });

  it('read with type decodes the typed value', async () => {
    const versionChar = makeMockChar(LORAX_CHARACTERISTIC.VERSION);
    const cmdChar = makeMockChar(LORAX_CHARACTERISTIC.COMMAND);
    const replyChar = makeMockChar(LORAX_CHARACTERISTIC.REPLY);
    const server = makeMockServer({
      [LORAX_CHARACTERISTIC.VERSION]: versionChar,
      [LORAX_CHARACTERISTIC.COMMAND]: cmdChar,
      [LORAX_CHARACTERISTIC.REPLY]: replyChar,
      [LORAX_CHARACTERISTIC.EVENT]: makeMockChar(LORAX_CHARACTERISTIC.EVENT),
    });
    const transport = await createTransport(server, {} as BTDevice);

    (cmdChar.writeValue as unknown as ReturnType<typeof vi.fn>).mockImplementation(async (req: Uint8Array) => {
      const seq = req[0]! | (req[1]! << 8);
      const bytes = new Uint8Array(7);
      const dv = new DataView(bytes.buffer);
      dv.setUint16(0, seq, true);
      dv.setUint8(2, 0);
      dv.setFloat32(3, 220.0, true);
      queueMicrotask(() => (replyChar as unknown as { _fire?: (v: DataView) => void })._fire?.(dv));
    });

    const value = await transport.read('/p/app/htr/temp', { type: 'float32' });
    expect(value).toBe(220.0);
  });

  it('disconnect calls server.disconnect', async () => {
    const versionChar = makeMockChar(LORAX_CHARACTERISTIC.VERSION);
    const cmdChar = makeMockChar(LORAX_CHARACTERISTIC.COMMAND);
    const replyChar = makeMockChar(LORAX_CHARACTERISTIC.REPLY);
    const server = makeMockServer({
      [LORAX_CHARACTERISTIC.VERSION]: versionChar,
      [LORAX_CHARACTERISTIC.COMMAND]: cmdChar,
      [LORAX_CHARACTERISTIC.REPLY]: replyChar,
      [LORAX_CHARACTERISTIC.EVENT]: makeMockChar(LORAX_CHARACTERISTIC.EVENT),
    });
    const transport = await createTransport(server, {} as BTDevice);
    transport.disconnect();
    expect(server.disconnect).toHaveBeenCalled();
  });

  it('requireConnected throws when not connected', async () => {
    const versionChar = makeMockChar(LORAX_CHARACTERISTIC.VERSION);
    const cmdChar = makeMockChar(LORAX_CHARACTERISTIC.COMMAND);
    const replyChar = makeMockChar(LORAX_CHARACTERISTIC.REPLY);
    const server = makeMockServer({
      [LORAX_CHARACTERISTIC.VERSION]: versionChar,
      [LORAX_CHARACTERISTIC.COMMAND]: cmdChar,
      [LORAX_CHARACTERISTIC.REPLY]: replyChar,
      [LORAX_CHARACTERISTIC.EVENT]: makeMockChar(LORAX_CHARACTERISTIC.EVENT),
    });
    const transport = await createTransport(server, {} as BTDevice);
    // Force the disconnected state.
    (server as unknown as { connected: boolean }).connected = false;
    expect(() => requireConnected(transport)).toThrow(PuffcoNotConnected);
  });
});