// puffcoble-ts — heat cycle control.
//
// Faithful port of PuffcoBLE's start_heat_cycle / stop_heat_cycle /
// boost_heat_cycle. Issues mode commands on /p/app/mc.

import type { Transport } from '../transport/transport';
import { MODE_COMMAND } from '../lorax/constants';

export interface HeatApi {
  start(): Promise<void>;
  stop(): Promise<void>;
  boost(): Promise<void>;
}

export function createHeatApi(getTransport: () => Transport): HeatApi {
  return {
    async start() {
      await getTransport().writeShort('/p/app/mc', 0, 0, Uint8Array.of(MODE_COMMAND.HEAT_CYCLE_START));
    },
    async stop() {
      await getTransport().writeShort('/p/app/mc', 0, 0, Uint8Array.of(MODE_COMMAND.HEAT_CYCLE_ABORT));
    },
    async boost() {
      await getTransport().writeShort('/p/app/mc', 0, 0, Uint8Array.of(MODE_COMMAND.HEAT_CYCLE_BOOST));
    },
  };
}