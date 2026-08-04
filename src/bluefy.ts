// puffcoble-ts — Bluefy (iOS Web Bluetooth) resilience.
//
// The Bluefy browser (iOS Safari Web Bluetooth shim) has two quirks
// that break the standard connect path:
//
//   1. `requestDevice()` renders a BLANK chooser when given the full
//      Puffco filter fan-out (4 service filters + 1 manufacturerData +
//      96 namePrefixes = 101 filters). The simplified set — just
//      `{ services: [LORAX_SERVICE] }` — works.
//
//   2. Every GATT operation can transiently throw "GATT error 2"
//      (NetworkError / discovery-not-complete) after bonding. iOS
//      Bluetooth discovery often needs progressively longer to
//      complete; retrying with increasing delays (500/1000/1500ms)
//      recovers the link.
//
// Both behaviors are Bluefy-specific. On non-Bluefy browsers the
// retry wrapper is a passthrough (no delay, no retry) and the
// simplified filters are not used.

import { LORAX_SERVICE } from './lorax/constants';

/** True iff the current browser is Bluefy (iOS Web Bluetooth shim). */
export function isBluefyBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /bluefy/i.test(navigator.userAgent || '');
}

/** Build the simplified filter set for Bluefy: just the LORAX service.
 *  Bluefy renders a blank chooser when given the full Puffco filter
 *  fan-out (101 filters); a single service filter works. */
export function buildSimplifiedFilters(): Array<Record<string, unknown>> {
  return [{ services: [LORAX_SERVICE] }];
}

/** Delays (ms) between GATT retries on Bluefy. Increasing delays give
 *  iOS Bluetooth progressively more time to complete discovery. */
export const GATT_RETRY_DELAYS_MS = [500, 1000, 1500];

/** True iff an error looks like a transient GATT discovery failure
 *  that's worth retrying on Bluefy. Catches "GATT error 2",
 *  NetworkError, and similar discovery-not-complete signals. */
function isTransientGattError(err: unknown): boolean {
  if (!err) return false;
  const name = (err as { name?: string })?.name ?? '';
  const msg = err instanceof Error ? err.message : String(err);
  // GATT error 2 is the classic Bluefy discovery-not-complete. Also
  // retry NetworkError (the DOMException name Bluefy uses for the
  // same underlying state).
  if (name === 'NetworkError') return true;
  return /gatt error 2|networkerror|discovery/i.test(msg);
}

/** Retry a GATT operation on Bluefy. On non-Bluefy browsers this is a
 *  passthrough (no retry, no delay). On Bluefy, catches transient
 *  GATT error 2 / NetworkError and retries up to 3 times with
 *  increasing delays (500/1000/1500ms). Non-transient errors
 *  (NotFoundError, user cancellation) are rethrown immediately.
 *
 *  When all retries are exhausted, the error message is augmented with
 *  a Bluefy-specific hint to forget the device in iOS Settings. */
export async function retryGattOp<T>(fn: () => Promise<T>, label: string): Promise<T> {
  if (!isBluefyBrowser()) return fn();

  let lastErr: unknown;
  for (let attempt = 0; attempt <= GATT_RETRY_DELAYS_MS.length; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isTransientGattError(err)) throw err;
      if (attempt === GATT_RETRY_DELAYS_MS.length) break;
      const delay = GATT_RETRY_DELAYS_MS[attempt]!;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  // All retries exhausted — augment the error with a Bluefy hint.
  const orig = lastErr instanceof Error ? lastErr : new Error(String(lastErr));
  const hint = '(Bluefy: if this persists, try iOS Settings → Bluetooth → forget the device, then re-pair.)';
  const augmented = new Error(`${label} failed after ${GATT_RETRY_DELAYS_MS.length} retries: ${orig.message} ${hint}`);
  augmented.name = orig.name;
  throw augmented;
}