// puffcoble-ts — telemetry stream.
//
// Async iterable snapshot stream. Each iteration reads the configured
// path set, constructs a TelemetrySnapshot, yields it, and waits
// intervalMs before the next iteration. The caller drives cadence and
// cancellation (break the loop or abort the signal).
//
// Pure poll-based; no EVENT characteristic subscription (per design D10).
// Partial-failure tolerant: a single path read failure sets the field
// to null and doesn't abort the iteration.

import type { Transport } from '../transport/transport';
import type { LoraxType } from '../lorax/codec';

export interface TelemetryPath {
  key: string;
  name: string;
  type: LoraxType;
}

export interface TelemetrySnapshot {
  ts: number;
  [key: string]: number | string | null | undefined;
}

export interface StreamOptions {
  /** Poll interval in ms. Default 1000. */
  intervalMs?: number;
  /** Custom path set. Defaults to the standard PuffcoBLE telemetry paths. */
  paths?: TelemetryPath[];
  /** AbortSignal to stop the stream externally. */
  signal?: AbortSignal;
}

export const DEFAULT_TELEMETRY_PATHS: TelemetryPath[] = [
  { key: 'opState', name: '/p/app/stat/id', type: 'uint8' },
  { key: 'heaterTempC', name: '/p/app/htr/temp', type: 'float32' },
  { key: 'batteryLevel', name: '/p/bat/cap', type: 'float32' },
  { key: 'batteryChargeState', name: '/p/bat/chg/stat', type: 'uint8' },
  { key: 'chamberType', name: '/p/htr/chmt', type: 'uint8' },
  { key: 'activeProfile', name: '/p/app/hcs', type: 'int8' },
];

export interface TelemetryApi {
  stream(opts?: StreamOptions): AsyncIterable<TelemetrySnapshot>;
}

export function createTelemetryApi(getTransport: () => Transport): TelemetryApi {
  return {
    stream(opts: StreamOptions = {}) {
      const intervalMs = opts.intervalMs ?? 1000;
      const paths = opts.paths ?? DEFAULT_TELEMETRY_PATHS;
      const signal = opts.signal;
      const self: AsyncIterable<TelemetrySnapshot> = {
        async *[Symbol.asyncIterator]() {
          while (true) {
            if (signal?.aborted) return;
            const snapshot: TelemetrySnapshot = { ts: Date.now() };
            for (const { key, name, type } of paths) {
              try {
                const value = await getTransport().read(name, { type });
                snapshot[key] = Number(value);
              } catch {
                snapshot[key] = null;
              }
            }
            yield snapshot;
            if (signal?.aborted) return;
            await new Promise((resolve) => setTimeout(resolve, intervalMs));
          }
        },
      };
      return self;
    },
  };
}