// puffcoble-ts — Bluefy resilience tests.
//
// Verifies the simplified-filter builder, the retry wrapper's
// passthrough-on-non-Bluefy behavior, the retry-with-increasing-delays
// on transient GATT error 2, the non-retry of non-transient errors,
// and the Bluefy-specific hint on exhausted retries.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  isBluefyBrowser,
  buildSimplifiedFilters,
  retryGattOp,
  GATT_RETRY_DELAYS_MS,
} from './bluefy';
import { LORAX_SERVICE } from './lorax/constants';

function setNavigator(userAgent: string): void {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { userAgent },
  });
}

describe('isBluefyBrowser', () => {
  afterEach(() => setNavigator(''));

  it('returns true when userAgent contains "Bluefy"', () => {
    setNavigator('Mozilla/5.0 (iPhone) Bluefy/1.0');
    expect(isBluefyBrowser()).toBe(true);
  });

  it('returns false for a non-Bluefy userAgent', () => {
    setNavigator('Mozilla/5.0 Chrome/120');
    expect(isBluefyBrowser()).toBe(false);
  });

  it('returns false when navigator is undefined', () => {
    const orig = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: undefined });
    expect(isBluefyBrowser()).toBe(false);
    if (orig) Object.defineProperty(globalThis, 'navigator', orig);
  });
});

describe('buildSimplifiedFilters', () => {
  it('returns a single filter with just the LORAX service', () => {
    const filters = buildSimplifiedFilters();
    expect(filters).toEqual([{ services: [LORAX_SERVICE] }]);
  });
});

describe('retryGattOp', () => {
  beforeEach(() => setNavigator('Mozilla/5.0 (iPhone) Bluefy/1.0'));
  afterEach(() => setNavigator(''));

  it('passes through on non-Bluefy browsers (no retry, no delay)', async () => {
    setNavigator('Mozilla/5.0 Chrome/120');
    const fn = vi.fn(async () => 'ok');
    const result = await retryGattOp(fn, 'test');
    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledOnce();
  });

  it('returns the result on first success (no retry)', async () => {
    const fn = vi.fn(async () => 'ok');
    const result = await retryGattOp(fn, 'test');
    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledOnce();
  });

  it('retries on GATT error 2 with increasing delays', async () => {
    const delays: number[] = [];
    const realSetTimeout = setTimeout;
    vi.spyOn(globalThis, 'setTimeout').mockImplementation((cb: () => void, ms?: number) => {
      delays.push(ms ?? 0);
      return realSetTimeout(cb, 0) as unknown as ReturnType<typeof setTimeout>;
    });
    let calls = 0;
    const fn = async (): Promise<string> => {
      calls++;
      if (calls < 3) throw new Error('GATT error 2');
      return 'ok';
    };
    const result = await retryGattOp(fn, 'test');
    expect(result).toBe('ok');
    expect(calls).toBe(3);
    expect(delays).toEqual(GATT_RETRY_DELAYS_MS.slice(0, 2));
    vi.restoreAllMocks();
  });

  it('retries on NetworkError DOMException name', async () => {
    let calls = 0;
    const fn = async (): Promise<string> => {
      calls++;
      if (calls < 2) {
        const err = new Error('network');
        err.name = 'NetworkError';
        throw err;
      }
      return 'ok';
    };
    const result = await retryGattOp(fn, 'test');
    expect(result).toBe('ok');
    expect(calls).toBe(2);
  });

  it('does NOT retry non-transient errors (NotFoundError)', async () => {
    const fn = vi.fn(async () => {
      const err = new Error('Not found');
      err.name = 'NotFoundError';
      throw err;
    });
    await expect(retryGattOp(fn, 'test')).rejects.toThrow('Not found');
    expect(fn).toHaveBeenCalledOnce();
  });

  it('does NOT retry user cancellation (AbortError)', async () => {
    const fn = vi.fn(async () => {
      const err = new Error('cancelled');
      err.name = 'AbortError';
      throw err;
    });
    await expect(retryGattOp(fn, 'test')).rejects.toThrow('cancelled');
    expect(fn).toHaveBeenCalledOnce();
  });

  it('augments the error with a Bluefy hint when all retries are exhausted', async () => {
    const fn = vi.fn(async () => {
      throw new Error('GATT error 2');
    });
    await expect(retryGattOp(fn, 'test')).rejects.toThrow(/Bluefy/);
    expect(fn).toHaveBeenCalledTimes(GATT_RETRY_DELAYS_MS.length + 1);
  });
});