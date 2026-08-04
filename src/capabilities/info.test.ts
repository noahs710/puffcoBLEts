import { describe, it, expect, vi } from 'vitest';
import { createInfoApi } from './info';
import type { Transport } from '../transport/transport';

function makeMockTransport(): Transport & {
  read: ReturnType<typeof vi.fn>;
  readShort: ReturnType<typeof vi.fn>;
} {
  return {
    read: vi.fn(async () => 0),
    readShort: vi.fn(async () => new Uint8Array()),
  } as unknown as Transport & {
    read: ReturnType<typeof vi.fn>;
    readShort: ReturnType<typeof vi.fn>;
  };
}

describe('capabilities/info', () => {
  it('get() reads /p/sys/hw/mdcd uint32 and returns ProductInfo', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(22);
    const result = await createInfoApi(() => t).get();
    expect(result?.marketingName).toBe('Opal');
    expect(t.read).toHaveBeenCalledWith('/p/sys/hw/mdcd', { type: 'uint32' });
  });

  it('serialNumber reads /p/sys/hw/ser', async () => {
    const t = makeMockTransport();
    t.readShort.mockResolvedValueOnce(new TextEncoder().encode('ABC123\0'));
    const result = await createInfoApi(() => t).serialNumber();
    expect(result).toBe('ABC123');
    expect(t.readShort).toHaveBeenCalledWith('/p/sys/hw/ser', 0, 125);
  });

  it('name reads /u/sys/name', async () => {
    const t = makeMockTransport();
    t.readShort.mockResolvedValueOnce(new TextEncoder().encode('My Peak Pro\0'));
    const result = await createInfoApi(() => t).name();
    expect(result).toBe('My Peak Pro');
    expect(t.readShort).toHaveBeenCalledWith('/u/sys/name', 0, 125);
  });

  it('softwareVersion reads /p/sys/fw/ver and applies revisionNumberToString to first byte', async () => {
    const t = makeMockTransport();
    t.readShort.mockResolvedValueOnce(Uint8Array.of(5));
    const result = await createInfoApi(() => t).softwareVersion();
    expect(result).toBe('E');
    expect(t.readShort).toHaveBeenCalledWith('/p/sys/fw/ver', 0, 125);
  });

  it('bootloaderVersion reads /p/sys/fw/bver uint8 and applies revisionNumberToString', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(3);
    const result = await createInfoApi(() => t).bootloaderVersion();
    expect(result).toBe('C');
    expect(t.read).toHaveBeenCalledWith('/p/sys/fw/bver', { type: 'uint8', count: 12 });
  });

  it('uptime reads /p/sys/uptm and returns byte array', async () => {
    const t = makeMockTransport();
    t.readShort.mockResolvedValueOnce(Uint8Array.of(1, 2, 3));
    const result = await createInfoApi(() => t).uptime();
    expect(result).toEqual([1, 2, 3]);
    expect(t.readShort).toHaveBeenCalledWith('/p/sys/uptm', 0, 125);
  });

  it('chamberType reads /p/htr/chmt 1 byte', async () => {
    const t = makeMockTransport();
    t.readShort.mockResolvedValueOnce(Uint8Array.of(2));
    const result = await createInfoApi(() => t).chamberType();
    expect(result).toBe(2);
  });

  it('batteryChargeState reads /p/bat/chg/stat 1 byte', async () => {
    const t = makeMockTransport();
    t.readShort.mockResolvedValueOnce(Uint8Array.of(2));
    const result = await createInfoApi(() => t).batteryChargeState();
    expect(result).toBe(2);
  });

  it('batteryLevel reads /p/bat/cap float32', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(85.5);
    const result = await createInfoApi(() => t).batteryLevel();
    expect(result).toBe(85.5);
    expect(t.read).toHaveBeenCalledWith('/p/bat/cap', { type: 'float32' });
  });

  it('operatingState reads /p/app/stat/id 1 byte', async () => {
    const t = makeMockTransport();
    t.readShort.mockResolvedValueOnce(Uint8Array.of(8));
    const result = await createInfoApi(() => t).operatingState();
    expect(result).toBe(8);
  });

  it('dabsRemaining reads /p/app/info/drem float32 and rounds', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(12.7);
    const result = await createInfoApi(() => t).dabsRemaining();
    expect(result).toBe(13);
  });

  it('dabsPerDay reads /p/app/info/dpd float32 and rounds', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(5.4);
    const result = await createInfoApi(() => t).dabsPerDay();
    expect(result).toBe(5);
  });

  it('totalDabs reads /p/app/info/dtot uint32', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(12345);
    const result = await createInfoApi(() => t).totalDabs();
    expect(result).toBe(12345);
    expect(t.read).toHaveBeenCalledWith('/p/app/info/dtot', { type: 'uint32' });
  });
});