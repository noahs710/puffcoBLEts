// puffcoble-ts — LED brightness control.
//
// Faithful port of PuffcoBLE's set_led_brightness. Writes 4 bytes
// (base, mid, glass, logo, each 0-255) to /u/app/ui/lbrt.

import type { Transport } from '../transport/transport';

export interface LedBrightness {
  base: number;
  mid: number;
  glass: number;
  logo: number;
}

export interface LedApi {
  setBrightness(b: LedBrightness): Promise<void>;
}

export function createLedApi(getTransport: () => Transport): LedApi {
  return {
    async setBrightness({ base, mid, glass, logo }) {
      await getTransport().writeShort(
        '/u/app/ui/lbrt',
        0,
        0,
        Uint8Array.of(base, mid, glass, logo),
      );
    },
  };
}