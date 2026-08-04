// puffcoble-ts — stealth mode control.
//
// Faithful port of PuffcoBLE's is_stealth_mode / set_stealth_mode.

import type { Transport } from '../transport/transport';

export interface StealthApi {
  enable(): Promise<void>;
  disable(): Promise<void>;
  isEnabled(): Promise<boolean>;
}

export function createStealthApi(getTransport: () => Transport): StealthApi {
  return {
    async enable() {
      await getTransport().writeShort('/u/app/ui/stlm', 0, 0, Uint8Array.of(1));
    },
    async disable() {
      await getTransport().writeShort('/u/app/ui/stlm', 0, 0, Uint8Array.of(0));
    },
    async isEnabled() {
      const value = await getTransport().read('/u/app/ui/stlm', { type: 'uint8' });
      return Number(value) === 1;
    },
  };
}