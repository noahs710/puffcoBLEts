// puffcoble-ts — minimal Web Bluetooth types.
//
// The only Web Bluetooth API surface the library uses. Mirrors the
// interface set peaksense's client.ts declares, trimmed to what the
// transport actually calls.

import { PuffcoUnsupportedBrowser } from '../errors';

export interface BTCharacteristic {
  readonly uuid: string;
  readValue(): Promise<DataView>;
  writeValue(value: BufferSource): Promise<void>;
  writeValueWithoutResponse?(value: BufferSource): Promise<void>;
  writeValueWithResponse?(value: BufferSource): Promise<void>;
  startNotifications(): Promise<{ stop(): Promise<void> }>;
  addEventListener(type: string, listener: (ev: Event) => void): void;
  removeEventListener(type: string, listener: (ev: Event) => void): void;
}

export interface BTService {
  getCharacteristic(uuid: string): Promise<BTCharacteristic>;
  getCharacteristics?(): Promise<BTCharacteristic[]>;
}

export interface BTServer {
  readonly connected: boolean;
  connect(): Promise<BTServer>;
  disconnect(): void;
  getPrimaryService(uuid: string): Promise<BTService>;
}

export interface BTDevice {
  readonly id?: string;
  readonly name?: string;
  readonly gatt?: BTServer;
  watchAdvertisements?(): Promise<void>;
  addEventListener?(type: string, listener: (ev: Event) => void): void;
  removeEventListener?(type: string, listener: (ev: Event) => void): void;
}

export interface BT {
  requestDevice(opts: {
    filters?: Array<{ namePrefix?: string; services?: string[] } & Record<string, unknown>>;
    optionalServices?: string[];
    acceptAllDevices?: boolean;
  }): Promise<BTDevice>;
  getAvailability?(): Promise<boolean>;
  getDevices?(): Promise<BTDevice[]>;
}

/** Return navigator.bluetooth, or throw PuffcoUnsupportedBrowser if
 *  it's missing. The single place the library checks for Web
 *  Bluetooth availability. */
export function getBluetooth(): BT {
  const g = globalThis as { navigator?: { bluetooth?: BT } };
  const bt = g.navigator?.bluetooth;
  if (!bt) throw new PuffcoUnsupportedBrowser();
  return bt;
}