// puffcoble-ts — lantern control.
//
// Faithful port of PuffcoBLE's start_lantern / stop_lantern.

import type { Transport } from '../transport/transport';

export interface LanternApi {
  start(): Promise<void>;
  stop(): Promise<void>;
}

export function createLanternApi(getTransport: () => Transport): LanternApi {
  return {
    async start() {
      await getTransport().writeShort('/p/app/ltrn/cmd', 0, 0, Uint8Array.of(1));
    },
    async stop() {
      await getTransport().writeShort('/p/app/ltrn/cmd', 0, 0, Uint8Array.of(0));
    },
  };
}