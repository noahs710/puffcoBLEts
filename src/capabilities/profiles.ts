// puffcoble-ts — profile read/write.
//
// Faithful port of PuffcoBLE's get_current_profile / set_current_profile
// / get_profile_name / get_profile_temp / get_profile_time /
// get_profile_colours / set_profile_colour / get_current_profile_colour.
//
// The color path uses CBOR via write_cbor_full + hexify + decode_puffco_json.
// Color is the canonical, hardware-verified path (per design decision D5).

import type { Transport } from '../transport/transport';
import { encodeCbor, decodeCbor } from '../cbor/codec';
import { hexify } from '../cbor/hexify';
import { decodePuffcoJson } from '../cbor/decode';

export type ProfileSlot = 0 | 1 | 2 | 3;

export interface ProfileRead {
  name?: string;
  tempF?: number;
  timeS?: number;
  color?: unknown;
}

export interface ProfilesApi {
  current(): Promise<number>;
  setCurrent(slot: ProfileSlot): Promise<void>;
  name(slot?: ProfileSlot): Promise<string>;
  temp(slot?: ProfileSlot): Promise<number>;
  time(slot?: ProfileSlot): Promise<number>;
  color(slot?: ProfileSlot): Promise<unknown>;
  setColor(slot: ProfileSlot | null, schema: unknown): Promise<void>;
  read(slot?: ProfileSlot): Promise<ProfileRead>;
}

function cToF(celsius: number): number {
  return Math.round(celsius * 1.8 + 32);
}

function stripNulls(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes).replace(/\0/g, '');
}

export function createProfilesApi(getTransport: () => Transport): ProfilesApi {
  const api: ProfilesApi = {
    async current() {
      const value = await getTransport().read('/p/app/hcs', { type: 'int8' });
      return Number(value);
    },
    async setCurrent(slot) {
      await getTransport().writeShort('/p/app/hcs', 0, 0, Uint8Array.of(slot));
    },
    async name(slot) {
      const path = slot === undefined ? '/p/app/thc/name' : `/u/app/hc/${slot}/name`;
      const bytes = await getTransport().readShort(path, 0, 125);
      return stripNulls(bytes);
    },
    async temp(slot) {
      const path = slot === undefined ? '/p/app/thc/temp' : `/u/app/hc/${slot}/temp`;
      const value = await getTransport().read(path, { type: 'float32' });
      return cToF(Number(value));
    },
    async time(slot) {
      const path = slot === undefined ? '/p/app/thc/time' : `/u/app/hc/${slot}/time`;
      const value = await getTransport().read(path, { type: 'float32' });
      return Math.round(Number(value));
    },
    async color(slot) {
      const path = slot === undefined ? '/p/app/thc/colr' : `/u/app/hc/${slot}/colr`;
      const bytes = await getTransport().readBytesAll(path);
      const decoded = decodeCbor(bytes);
      return decodePuffcoJson(decoded);
    },
    async setColor(slot, schema) {
      let target = slot;
      if (target === null) target = (await api.current()) as ProfileSlot;
      const hexified = hexify(schema);
      const cborBytes = encodeCbor(hexified);
      await getTransport().writeCborFull(`/u/app/hc/${target}/colr`, cborBytes, 80);
    },
    async read(slot) {
      const [name, tempF, timeS, color] = await Promise.all([
        api.name(slot).catch(() => undefined),
        api.temp(slot).catch(() => undefined),
        api.time(slot).catch(() => undefined),
        api.color(slot).catch(() => undefined),
      ]);
      return { name, tempF, timeS, color } as ProfileRead;
    },
  };
  return api;
}