// puffcoble-ts — power and system commands.
//
// Faithful port of PuffcoBLE's enter_sleep_mode / power_off /
// show_battery_level / show_version / factory_reset. Sleep/off/
// showBattery/showVersion issue mode commands on /p/app/mc;
// factoryReset writes 1 to /p/app/facr.

import type { Transport } from '../transport/transport';
import { MODE_COMMAND } from '../lorax/constants';

export interface PowerApi {
  sleep(): Promise<void>;
  off(): Promise<void>;
  showBattery(): Promise<void>;
  showVersion(): Promise<void>;
  factoryReset(): Promise<void>;
}

export function createPowerApi(getTransport: () => Transport): PowerApi {
  return {
    async sleep() {
      await getTransport().writeShort('/p/app/mc', 0, 0, Uint8Array.of(MODE_COMMAND.SLEEP));
    },
    async off() {
      await getTransport().writeShort('/p/app/mc', 0, 0, Uint8Array.of(MODE_COMMAND.MASTER_OFF));
    },
    async showBattery() {
      await getTransport().writeShort('/p/app/mc', 0, 0, Uint8Array.of(MODE_COMMAND.SHOW_BATTERY_LEVEL));
    },
    async showVersion() {
      await getTransport().writeShort('/p/app/mc', 0, 0, Uint8Array.of(MODE_COMMAND.SHOW_VERSION));
    },
    async factoryReset() {
      await getTransport().writeShort('/p/app/facr', 0, 0, Uint8Array.of(1));
    },
  };
}