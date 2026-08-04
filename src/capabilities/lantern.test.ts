import { describe, it, expect, vi } from 'vitest';
import { createLanternApi } from './lantern';
import type { Transport } from '../transport/transport';

function makeMockTransport(): Transport & { writeShort: ReturnType<typeof vi.fn> } {
  return { writeShort: vi.fn(async () => {}) } as unknown as Transport & { writeShort: ReturnType<typeof vi.fn> };
}

describe('capabilities/lantern', () => {
  it('start writes 1 to /p/app/ltrn/cmd', async () => {
    const t = makeMockTransport();
    await createLanternApi(() => t).start();
    expect(t.writeShort).toHaveBeenCalledWith('/p/app/ltrn/cmd', 0, 0, Uint8Array.of(1));
  });

  it('stop writes 0 to /p/app/ltrn/cmd', async () => {
    const t = makeMockTransport();
    await createLanternApi(() => t).stop();
    expect(t.writeShort).toHaveBeenCalledWith('/p/app/ltrn/cmd', 0, 0, Uint8Array.of(0));
  });
});