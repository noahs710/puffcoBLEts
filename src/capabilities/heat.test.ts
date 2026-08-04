import { describe, it, expect, vi } from 'vitest';
import { createHeatApi } from './heat';
import type { Transport } from '../transport/transport';

function makeMockTransport(): Transport & {
  writeShort: ReturnType<typeof vi.fn>;
} {
  return {
    writeShort: vi.fn(async () => {}),
  } as unknown as Transport & { writeShort: ReturnType<typeof vi.fn> };
}

describe('capabilities/heat', () => {
  it('start issues writeShort to /p/app/mc with HEAT_CYCLE_START (7)', async () => {
    const t = makeMockTransport();
    const api = createHeatApi(() => t);
    await api.start();
    expect(t.writeShort).toHaveBeenCalledWith('/p/app/mc', 0, 0, Uint8Array.of(7));
  });

  it('stop issues writeShort to /p/app/mc with HEAT_CYCLE_ABORT (8)', async () => {
    const t = makeMockTransport();
    const api = createHeatApi(() => t);
    await api.stop();
    expect(t.writeShort).toHaveBeenCalledWith('/p/app/mc', 0, 0, Uint8Array.of(8));
  });

  it('boost issues writeShort to /p/app/mc with HEAT_CYCLE_BOOST (9)', async () => {
    const t = makeMockTransport();
    const api = createHeatApi(() => t);
    await api.boost();
    expect(t.writeShort).toHaveBeenCalledWith('/p/app/mc', 0, 0, Uint8Array.of(9));
  });
});