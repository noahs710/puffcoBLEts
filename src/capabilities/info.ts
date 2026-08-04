// puffcoble-ts — device info accessors.
//
// Faithful port of PuffcoBLE's get_device_info / get_serial_number /
// get_device_name / get_software_version / get_bootloader_version /
// get_uptime / get_chamber_type / get_battery_charge_state /
// get_battery_level / get_operating_state / get_approx_dabs_remaining /
// get_dabs_per_day / get_total_dabs.

import type { Transport } from '../transport/transport';
import { getProductInfo, type ProductInfo } from '../paths/productInfo';
import { revisionNumberToString } from '../paths/revision';
import { CHAMBER_TYPE, BATTERY_CHARGE_STATE, OPERATING_STATE } from '../lorax/constants';

export interface InfoApi {
  get(): Promise<ProductInfo | undefined>;
  serialNumber(): Promise<string>;
  name(): Promise<string>;
  softwareVersion(): Promise<string>;
  bootloaderVersion(): Promise<string>;
  uptime(): Promise<number[]>;
  chamberType(): Promise<number>;
  batteryChargeState(): Promise<number>;
  batteryLevel(): Promise<number>;
  operatingState(): Promise<number>;
  dabsRemaining(): Promise<number>;
  dabsPerDay(): Promise<number>;
  totalDabs(): Promise<number>;
}

function stripNulls(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes).replace(/\0/g, '');
}

export function createInfoApi(getTransport: () => Transport): InfoApi {
  return {
    async get() {
      const value = await getTransport().read('/p/sys/hw/mdcd', { type: 'uint32' });
      return getProductInfo({ modelCode: Number(value) });
    },
    async serialNumber() {
      const bytes = await getTransport().readShort('/p/sys/hw/ser', 0, 125);
      return stripNulls(bytes);
    },
    async name() {
      const bytes = await getTransport().readShort('/u/sys/name', 0, 125);
      return stripNulls(bytes);
    },
    async softwareVersion() {
      const bytes = await getTransport().readShort('/p/sys/fw/ver', 0, 125);
      return revisionNumberToString(bytes[0] ?? 0);
    },
    async bootloaderVersion() {
      const bytes = await getTransport().read('/p/sys/fw/bver', { type: 'uint8', count: 12 }) as number | number[];
      const first = Array.isArray(bytes) ? bytes[0]! : bytes;
      return revisionNumberToString(first);
    },
    async uptime() {
      const bytes = await getTransport().readShort('/p/sys/uptm', 0, 125);
      return Array.from(bytes);
    },
    async chamberType() {
      const bytes = await getTransport().readShort('/p/htr/chmt', 0, 1);
      return Number(bytes[0] ?? CHAMBER_TYPE.NONE);
    },
    async batteryChargeState() {
      const bytes = await getTransport().readShort('/p/bat/chg/stat', 0, 1);
      return Number(bytes[0] ?? BATTERY_CHARGE_STATE.BULK);
    },
    async batteryLevel() {
      const value = await getTransport().read('/p/bat/cap', { type: 'float32' });
      return Number(value);
    },
    async operatingState() {
      const bytes = await getTransport().readShort('/p/app/stat/id', 0, 1);
      return Number(bytes[0] ?? OPERATING_STATE.IDLE);
    },
    async dabsRemaining() {
      const value = await getTransport().read('/p/app/info/drem', { type: 'float32' });
      return Math.round(Number(value));
    },
    async dabsPerDay() {
      const value = await getTransport().read('/p/app/info/dpd', { type: 'float32' });
      return Math.round(Number(value));
    },
    async totalDabs() {
      const value = await getTransport().read('/p/app/info/dtot', { type: 'uint32' });
      return Number(value);
    },
  };
}