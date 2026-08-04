import { describe, it, expect, vi } from 'vitest';
import { createStealthApi } from './stealth';
import type { Transport } from '../transport/transport';

function makeMockTransport(): Transport & {
  writeShort: ReturnType<typeof vi.fn>;
  read: ReturnType<typeof vi.fn>;
} {
  return {
    writeShort: vi.fn(async () => {}),
    read: vi.fn(async () => 1),
  } as unknown as Transport & {
    writeShort: ReturnType<typeof vi.fn>;
    read: ReturnType<typeof vi.fn>;
  };
}

describe('capabilities/stealth', () => {
  it('enable writes 1 to /u/app/ui/stlm', async () => {
    const t = makeMockTransport();
    await createStealthApi(() => t).enable();
    expect(t.writeShort).toHaveBeenCalledWith('/u/app/ui/stlm', 0, 0, Uint8Array.of(1));
  });

  it('disable writes 0 to /u/app/ui/stlm', async () => {
    const t = makeMockTransport();
    await createStealthApi(() => t).disable();
    expect(t.writeShort).toHaveBeenCalledWith('/u/app/ui/stlm', 0, 0, Uint8Array.of(0));
  });

  it('isEnabled returns true when read returns 1', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(1);
    expect(await createStealthApi(() => t).isEnabled()).toBe(true);
  });

  it('isEnabled returns false when read returns 0', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(0);
    expect(await createStealthApi(() => t).isEnabled()).toBe(false);
  });

  it('isEnabled reads /u/app/ui/stlm as uint8', async () => {
    const t = makeMockTransport();
    t.read.mockResolvedValueOnce(0);
    await createStealthApi(() => t).isEnabled();
    expect(t.read).toHaveBeenCalledWith('/u/app/ui/stlm', { type: 'uint8' });
  });
});