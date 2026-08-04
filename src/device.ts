// puffcoble-ts — PuffcoDevice handle.
//
// Wraps a Transport and exposes the namespaced sub-APIs:
//
//   device.heat.start() / .stop() / .boost()
//   device.lantern.start() / .stop()
//   device.led.setBrightness({ base, mid, glass, logo })
//   device.stealth.enable() / .disable() / .isEnabled()
//   device.power.sleep() / .off() / .showBattery() / .showVersion() / .factoryReset()
//   device.profiles.current() / .setCurrent(slot) / .name(slot?) / .temp(slot?) / .time(slot?) / .color(slot?) / .setColor(slot?, schema) / .read(slot?)
//   device.info.get() / .serialNumber() / .name() / .softwareVersion() / ...
//   device.telemetry.stream(opts)
//   device.read(path, opts) / .write(...) / .readShort(...) / .writeShort(...) / .readBytesAll(...) / .runCommand(...)
//   device.disconnect()
//
// Each sub-API is implemented in its own file under src/capabilities/
// or src/telemetry/ and accepts the Transport as its first argument.
// The handle just wires them together.

import type { Transport } from './transport/transport';
import type { RunCommandOptions } from './transport/runCommand';
import type { LoraxType } from './lorax/codec';
import { requireConnected } from './transport/transport';
import { MODE_COMMAND, type ModeCommand } from './lorax/constants';
import { createHeatApi } from './capabilities/heat';
import { createLanternApi } from './capabilities/lantern';
import { createLedApi } from './capabilities/led';
import { createStealthApi } from './capabilities/stealth';
import { createPowerApi } from './capabilities/power';
import { createProfilesApi } from './capabilities/profiles';
import { createInfoApi } from './capabilities/info';
import { createTelemetryApi } from './telemetry/stream';

export class PuffcoDevice {
  private transport: Transport;
  private _connected: boolean = true;

  constructor(transport: Transport) {
    this.transport = transport;
  }

  isConnected(): boolean {
    return this._connected && this.transport.isConnected();
  }

  disconnect(): void {
    this._connected = false;
    this.transport.disconnect();
  }

  private guard(): Transport {
    if (!this.isConnected()) {
      throw new (require('./errors').PuffcoNotConnected)();
    }
    return this.transport;
  }

  // ─── Raw primitives ─────────────────────────────────────────
  async read(path: string, opts: { offset?: number; size?: number; type: LoraxType; count?: number }) {
    return this.guard().read(path, opts);
  }
  async write(path: string, value: number | boolean | Uint8Array, opts: { offset?: number; flags?: number; type: LoraxType }) {
    return this.guard().write(path, value, opts);
  }
  async readShort(path: string, offset?: number, size?: number) {
    return this.guard().readShort(path, offset, size);
  }
  async writeShort(path: string, offset: number, flags: number, bytes: Uint8Array) {
    return this.guard().writeShort(path, offset, flags, bytes);
  }
  async readBytesAll(path: string, opts?: { chunkSize?: number; maxLen?: number }) {
    return this.guard().readBytesAll(path, opts);
  }
  async runCommand(opcode: number, body: Uint8Array, opts?: RunCommandOptions) {
    return this.guard().runCommand(opcode, body, opts);
  }
  async writeCborFull(path: string, cborBytes: Uint8Array, chunkSize?: number) {
    return this.guard().writeCborFull(path, cborBytes, chunkSize);
  }

  /** Send a mode command (single uint8 to /p/app/mc). Used by the
   *  heat and power sub-APIs. */
  async sendModeCommand(command: ModeCommand): Promise<void> {
    const t = this.guard();
    await t.writeShort('/p/app/mc', 0, 0, Uint8Array.of(command));
  }

  // ─── Namespaced sub-APIs ───────────────────────────────────
  get heat() { return createHeatApi(this.guard.bind(this)); }
  get lantern() { return createLanternApi(this.guard.bind(this)); }
  get led() { return createLedApi(this.guard.bind(this)); }
  get stealth() { return createStealthApi(this.guard.bind(this)); }
  get power() { return createPowerApi(this.guard.bind(this)); }
  get profiles() { return createProfilesApi(this.guard.bind(this)); }
  get info() { return createInfoApi(this.guard.bind(this)); }
  get telemetry() { return createTelemetryApi(this.guard.bind(this)); }
}