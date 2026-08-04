import { describe, it, expect, vi } from 'vitest';
import { createLedApi } from './led';
import type { Transport } from '../transport/transport';

function makeMockTransport(): Transport & { writeShort: ReturnType<typeof vi.fn> } {
  return { writeShort: vi.fn(async () => {}) } as unknown as Transport & { writeShort: ReturnType<typeof vi.fn> };
}

describe('capabilities/led', () => {
  it('setBrightness writes 4 bytes to /u/app/ui/lbrt', async () => {
    const t = makeMockTransport();
    await createLedApi(() => t).setBrightness({ base: 80, mid: 80, glass: 80, logo: 80 });
    expect(t.writeShort).toHaveBeenCalledWith('/u/app/ui/lbrt', 0, 0, Uint8Array.of(80, 80, 80, 80));
  });

  it('setBrightness with different values', async () => {
    const t = makeMockTransport();
    await createLedApi(() => t).setBrightness({ base: 0, mid: 255, glass: 128, logo: 64 });
    expect(t.writeShort).toHaveBeenCalledWith('/u/app/ui/lbrt', 0, 0, Uint8Array.of(0, 255, 128, 64));
  });
});