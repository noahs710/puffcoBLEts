import { describe, it, expect, vi } from 'vitest';
import { createPowerApi } from './power';
import type { Transport } from '../transport/transport';

function makeMockTransport(): Transport & { writeShort: ReturnType<typeof vi.fn> } {
  return { writeShort: vi.fn(async () => {}) } as unknown as Transport & { writeShort: ReturnType<typeof vi.fn> };
}

describe('capabilities/power', () => {
  it('sleep writes 1 (SLEEP) to /p/app/mc', async () => {
    const t = makeMockTransport();
    await createPowerApi(() => t).sleep();
    expect(t.writeShort).toHaveBeenCalledWith('/p/app/mc', 0, 0, Uint8Array.of(1));
  });

  it('off writes 0 (MASTER_OFF) to /p/app/mc', async () => {
    const t = makeMockTransport();
    await createPowerApi(() => t).off();
    expect(t.writeShort).toHaveBeenCalledWith('/p/app/mc', 0, 0, Uint8Array.of(0));
  });

  it('showBattery writes 5 to /p/app/mc', async () => {
    const t = makeMockTransport();
    await createPowerApi(() => t).showBattery();
    expect(t.writeShort).toHaveBeenCalledWith('/p/app/mc', 0, 0, Uint8Array.of(5));
  });

  it('showVersion writes 6 to /p/app/mc', async () => {
    const t = makeMockTransport();
    await createPowerApi(() => t).showVersion();
    expect(t.writeShort).toHaveBeenCalledWith('/p/app/mc', 0, 0, Uint8Array.of(6));
  });

  it('factoryReset writes 1 to /p/app/facr', async () => {
    const t = makeMockTransport();
    await createPowerApi(() => t).factoryReset();
    expect(t.writeShort).toHaveBeenCalledWith('/p/app/facr', 0, 0, Uint8Array.of(1));
  });
});