import { describe, it, expect, vi } from 'vitest';
import { createTelemetryApi, DEFAULT_TELEMETRY_PATHS } from './stream';
import type { Transport } from '../transport/transport';

function makeMockTransport(values: Record<string, number> = {}): Transport & {
  read: ReturnType<typeof vi.fn>;
} {
  return {
    read: vi.fn(async (path: string) => values[path] ?? 0),
  } as unknown as Transport & { read: ReturnType<typeof vi.fn> };
}

describe('telemetry/stream', () => {
  it('yields a snapshot on the default path set', async () => {
    const t = makeMockTransport({
      '/p/app/stat/id': 8,
      '/p/app/htr/temp': 220.0,
      '/p/bat/cap': 85.0,
      '/p/bat/chg/stat': 2,
      '/p/htr/chmt': 1,
      '/p/app/hcs': 0,
    });
    const stream = createTelemetryApi(() => t).stream({ intervalMs: 10 });
    const reader = stream[Symbol.asyncIterator]();
    const first = await reader.next();
    expect(first.done).toBe(false);
    const snap = first.value;
    expect(snap.opState).toBe(8);
    expect(snap.heaterTempC).toBe(220);
    expect(snap.batteryLevel).toBe(85);
    expect(snap.ts).toBeGreaterThan(0);
    await reader.return?.();
  });

  it('stops when the caller breaks', async () => {
    const t = makeMockTransport();
    const stream = createTelemetryApi(() => t).stream({ intervalMs: 10 });
    let count = 0;
    for await (const _ of stream) {
      count++;
      if (count >= 2) break;
    }
    expect(count).toBe(2);
  });

  it('sets a failed field to null without aborting', async () => {
    const t = makeMockTransport();
    t.read.mockImplementation(async (path: string) => {
      if (path === '/p/bat/cap') throw new Error('read failed');
      return 0;
    });
    const stream = createTelemetryApi(() => t).stream({ intervalMs: 10 });
    const reader = stream[Symbol.asyncIterator]();
    const first = await reader.next();
    expect(first.value.batteryLevel).toBeNull();
    expect(first.value.opState).toBe(0);
    await reader.return?.();
  });

  it('custom paths override the default', async () => {
    const t = makeMockTransport({ '/custom/path': 42 });
    const stream = createTelemetryApi(() => t).stream({
      intervalMs: 10,
      paths: [{ key: 'custom', name: '/custom/path', type: 'uint8' }],
    });
    const reader = stream[Symbol.asyncIterator]();
    const first = await reader.next();
    expect(first.value.custom).toBe(42);
    expect(first.value.opState).toBeUndefined();
    await reader.return?.();
  });

  it('default path set includes the 6 PuffcoBLE telemetry paths', () => {
    expect(DEFAULT_TELEMETRY_PATHS.length).toBe(6);
    const keys = DEFAULT_TELEMETRY_PATHS.map((p) => p.key);
    expect(keys).toContain('opState');
    expect(keys).toContain('heaterTempC');
    expect(keys).toContain('batteryLevel');
    expect(keys).toContain('batteryChargeState');
    expect(keys).toContain('chamberType');
    expect(keys).toContain('activeProfile');
  });

  it('abort signal stops the stream', async () => {
    const t = makeMockTransport();
    const ac = new AbortController();
    const stream = createTelemetryApi(() => t).stream({ intervalMs: 10, signal: ac.signal });
    const reader = stream[Symbol.asyncIterator]();
    await reader.next();
    ac.abort();
    // The next iteration should terminate (done: true).
    const result = await reader.next();
    expect(result.done).toBe(true);
  });
});