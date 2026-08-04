// puffcoble-ts — connect() and connectLastKnown().
//
// The public entry points. `connect()` opens the Web Bluetooth chooser
// (the browser owns device selection — there is no silent scan in Web
// Bluetooth). `connectLastKnown()` re-attaches to a previously-granted
// device via navigator.bluetooth.getDevices() without a chooser.

import { getBluetooth, type BTDevice, type BTServer } from './transport/webBluetooth';
import { createTransport, type Transport } from './transport/transport';
import { authenticate } from './lorax/auth';
import { buildPuffcoFilters, PUFFCO_SERVICES } from './paths/filters';
import { PuffcoDeviceNotFound } from './errors';
import { PuffcoDevice } from './device';

export interface ConnectOptions {
  /** Restrict the chooser to devices whose name starts with this
   *  prefix. Used for the targeted reconnect path. */
  namePrefix?: string;
  /** Additional service UUIDs to request GATT access to (beyond the
   *  Puffco defaults). */
  optionalServices?: string[];
}

/** Connect to a Puffco device via the Web Bluetooth chooser. The
 *  chooser MUST open — there is no silent scan in Web Bluetooth.
 *  Returns an authenticated PuffcoDevice handle. */
export async function connect(opts: ConnectOptions = {}): Promise<PuffcoDevice> {
  const bt = getBluetooth();
  const filters = buildPuffcoFilters(opts.namePrefix ? { namePrefix: opts.namePrefix } : {});
  const services = Array.from(new Set([...PUFFCO_SERVICES, ...(opts.optionalServices ?? [])]));
  let device: BTDevice;
  try {
    device = await bt.requestDevice({ filters, optionalServices: services });
  } catch (err) {
    const name = (err as { name?: string })?.name ?? '';
    if (name === 'AbortError' || name === 'NotFoundError') {
      throw new PuffcoDeviceNotFound('No device selected or chooser cancelled', err);
    }
    throw err;
  }
  if (!device.gatt) throw new PuffcoDeviceNotFound('Selected device exposes no GATT server');
  const server: BTServer = await device.gatt.connect();
  const transport = await createTransport(server, device);
  await authenticate(transport);
  return new PuffcoDevice(transport);
}

/** Re-attach to a previously-granted device WITHOUT opening the
 *  chooser. Web Bluetooth grants persist per-origin, so once a user
 *  has picked their device once we can re-bind across soft refreshes.
 *  Rejects with PuffcoDeviceNotFound when no granted device is
 *  available (getDevices unsupported or empty). */
export async function connectLastKnown(opts: ConnectOptions = {}): Promise<PuffcoDevice> {
  const bt = getBluetooth();
  if (typeof bt.getDevices !== 'function') {
    throw new PuffcoDeviceNotFound('This browser does not expose previously-granted devices');
  }
  let granted: BTDevice[];
  try {
    granted = await bt.getDevices();
  } catch (err) {
    throw new PuffcoDeviceNotFound('getDevices() failed', err);
  }
  if (granted.length === 0) {
    throw new PuffcoDeviceNotFound('No previously-paired device available');
  }
  // Pick the first granted device (caller can extend this to match
  // by name/id). For now, the simple path.
  const device = granted[0]!;
  if (!device.gatt) throw new PuffcoDeviceNotFound('Granted device exposes no GATT server');
  const server: BTServer = await device.gatt.connect();
  const transport = await createTransport(server, device);
  await authenticate(transport);
  return new PuffcoDevice(transport);
}