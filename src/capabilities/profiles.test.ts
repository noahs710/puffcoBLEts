import { describe, it, expect, vi } from 'vitest';
import { createProfilesApi } from './profiles';
import type { Transport } from '../transport/transport';

function makeMockTransport(): Transport & {
  read: ReturnType<typeof vi.fn>;
  readShort: ReturnType<typeof vi.fn>;
  readBytesAll: ReturnType<typeof vi.fn>;
  writeShort: ReturnType<typeof vi.fn>;
  writeCborFull: ReturnType<typeof vi.fn>;
} {
  return {
    read: vi.fn(async () => 0),
    readShort: vi.fn(async () => new Uint8Array()),
    readBytesAll: vi.fn(async () => new Uint8Array()),
    writeShort: vi.fn(async () => {}),
    writeCborFull: vi.fn(async () => {}),
  } as unknown as Transport & {
    read: ReturnType<typeof vi.fn>;
    readShort: ReturnType<typeof vi.fn>;
    readBytesAll: ReturnType<typeof vi.fn>;
    writeShort: ReturnType<typeof vi.fn>;
    writeCborFull: ReturnType<typeof vi.fn>;
  };
}

describe('capabilities/profiles', () => {
  it('current reads /p/app/hcs as int8', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(2);
    const result = await createProfilesApi(() => t).current();
    expect(result).toBe(2);
    expect(t.read).toHaveBeenCalledWith('/p/app/hcs', { type: 'int8' });
  });

  it('setCurrent writes slot to /p/app/hcs', async () => {
    const t = makeMockTransport();
    await createProfilesApi(() => t).setCurrent(2);
    expect(t.writeShort).toHaveBeenCalledWith('/p/app/hcs', 0, 0, Uint8Array.of(2));
  });

  it('name() reads /p/app/thc/name', async () => {
    const t = makeMockTransport();
    t.readShort.mockResolvedValueOnce(new TextEncoder().encode('Pretty Peaky'));
    const result = await createProfilesApi(() => t).name();
    expect(result).toBe('Pretty Peaky');
    expect(t.readShort).toHaveBeenCalledWith('/p/app/thc/name', 0, 125);
  });

  it('name(1) reads /u/app/hc/1/name', async () => {
    const t = makeMockTransport();
    t.readShort.mockResolvedValueOnce(new TextEncoder().encode('Slot 1'));
    const result = await createProfilesApi(() => t).name(1);
    expect(result).toBe('Slot 1');
    expect(t.readShort).toHaveBeenCalledWith('/u/app/hc/1/name', 0, 125);
  });

  it('temp() converts Celsius to Fahrenheit', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(220.0); // 220°C
    const result = await createProfilesApi(() => t).temp();
    expect(result).toBe(428); // 220*1.8+32 = 428
  });

  it('temp(1) reads /u/app/hc/1/temp', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(200.0);
    await createProfilesApi(() => t).temp(1);
    expect(t.read).toHaveBeenCalledWith('/u/app/hc/1/temp', { type: 'float32' });
  });

  it('time() rounds to integer', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(40.0);
    const result = await createProfilesApi(() => t).time();
    expect(result).toBe(40);
  });

  it('color() reads chunks from /p/app/thc/colr', async () => {
    const t = makeMockTransport();
    // Return CBOR-encoded bytes that decode to a friendly object.
    const { encodeCbor } = await import('../cbor/codec');
    const { hexify } = await import('../cbor/hexify');
    const schema = { color: ['#b700ff'], colorLen: 1 };
    const cborBytes = encodeCbor(hexify(schema));
    t.readBytesAll.mockResolvedValueOnce(cborBytes);
    const result = (await createProfilesApi(() => t).color()) as { color: string[] };
    expect(result.color).toEqual(['#b700ff']);
    expect(t.readBytesAll).toHaveBeenCalledWith('/p/app/thc/colr');
  });

  it('color(2) reads /u/app/hc/2/colr', async () => {
    const t = makeMockTransport();
    const { encodeCbor } = await import('../cbor/codec');
    const cborBytes = encodeCbor({});
    t.readBytesAll.mockResolvedValueOnce(cborBytes);
    await createProfilesApi(() => t).color(2);
    expect(t.readBytesAll).toHaveBeenCalledWith('/u/app/hc/2/colr');
  });

  it('setColor(null, schema) reads current profile then writes CBOR chunks', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(3); // current profile = 3
    await createProfilesApi(() => t).setColor(null, { lamp: { name: 'solid', param: { color: ['#b700ff'] } } });
    expect(t.read).toHaveBeenCalledWith('/p/app/hcs', { type: 'int8' });
    expect(t.writeCborFull).toHaveBeenCalledWith('/u/app/hc/3/colr', expect.any(Uint8Array), 80);
  });

  it('setColor(1, schema) writes CBOR to /u/app/hc/1/colr without reading current', async () => {
    const t = makeMockTransport();
    await createProfilesApi(() => t).setColor(1, { lamp: { name: 'solid', param: { color: ['#b700ff'] } } });
    expect(t.read).not.toHaveBeenCalled();
    expect(t.writeCborFull).toHaveBeenCalledWith('/u/app/hc/1/colr', expect.any(Uint8Array), 80);
  });

  it('read() returns combined profile object', async () => {
    const t = makeMockTransport();
    t.readShort.mockResolvedValueOnce(new TextEncoder().encode('Test'));
    t.read.mockResolvedValueOnce(220.0).mockResolvedValueOnce(40.0);
    const { encodeCbor } = await import('../cbor/codec');
    const { hexify } = await import('../cbor/hexify');
    t.readBytesAll.mockResolvedValueOnce(encodeCbor(hexify({ color: ['#b700ff'], colorLen: 1 })));
    const result = await createProfilesApi(() => t).read();
    expect(result.name).toBe('Test');
    expect(result.tempF).toBe(428);
    expect(result.timeS).toBe(40);
  });
});