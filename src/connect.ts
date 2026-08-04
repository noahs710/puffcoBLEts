// puffcoble-ts — connect() and connectLastKnown().
//
// The public entry points. `connect()` opens the Web Bluetooth chooser
// (the browser owns device selection — there is no silent scan in Web
// Bluetooth). `connectLastKnown()` re-attaches to a previously-granted
// device via navigator.bluetooth.getDevices() without a chooser.
//
// On Bluefy (iOS Web Bluetooth shim), `connect()` uses simplified
// filters (just the LORAX service) because the full Puffco filter
// fan-out renders a blank chooser, and wraps the GATT boot path in
// `retryGattOp` to recover transient GATT error 2 failures.

import { getBluetooth, type BTDevice, type BTServer } from './transport/webBluetooth';
import { createTransport, type Transport } from './transport/transport';
import { authenticate } from './lorax/auth';
import { buildPuffcoFilters, PUFFCO_SERVICES } from './paths/filters';
import { PuffcoDeviceNotFound } from './errors';
import { PuffcoDevice } from './device';
import { isBluefyBrowser, buildSimplifiedFilters, retryGattOp } from './bluefy';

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
 *  Returns an authenticated PuffcoDevice handle.
 *
 *  On Bluefy, uses simplified filters (just LORAX_SERVICE) so the
 *  chooser isn't blank, and wraps the GATT boot path in retryGattOp
 *  to recover transient GATT error 2 failures. */
export async function connect(opts: ConnectOptions = {}): Promise<PuffcoDevice> {
  const bt = getBluetooth();
  const services = Array.from(new Set([...PUFFCO_SERVICES, ...(opts.optionalServices ?? [])]));
  // On Bluefy the full Puffco filter fan-out (101 filters) renders a
  // blank chooser. Use the simplified set (just LORAX_SERVICE) there;
  // fall back to the full set if the simplified set returns nothing.
  let filters: Array<Record<string, unknown>>;
  if (isBluefyBrowser()) {
    filters = buildSimplifiedFilters();
  } else {
    filters = buildPuffcoFilters(opts.namePrefix ? { namePrefix: opts.namePrefix } : {});
  }
  let device: BTDevice;
  try {
    device = await bt.requestDevice({ filters, optionalServices: services });
  } catch (err) {
    const name = (err as { name?: string })?.name ?? '';
    if (name === 'AbortError' || name === 'NotFoundError') {
      // On Bluefy, NotFoundError can mean "filter matched no devices"
      // rather than user cancellation. If the simplified filter found
      // nothing, fall back to the full set before giving up.
      if (isBluefyBrowser() && name === 'NotFoundError') {
        try {
          device = await bt.requestDevice({
            filters: buildPuffcoFilters(opts.namePrefix ? { namePrefix: opts.namePrefix } : {}),
            optionalServices: services,
          });
        } catch (err2) {
          const name2 = (err2 as { name?: string })?.name ?? '';
          if (name2 === 'AbortError' || name2 === 'NotFoundError') {
            throw new PuffcoDeviceNotFound('No device selected or chooser cancelled', err2);
          }
          throw err2;
        }
      } else {
        throw new PuffcoDeviceNotFound('No device selected or chooser cancelled', err);
      }
    } else {
      throw err;
    }
  }
  if (!device.gatt) throw new PuffcoDeviceNotFound('Selected device exposes no GATT server');
  // Wrap the GATT boot path in retryGattOp on Bluefy — each stage
  // (gatt.connect, createTransport, authenticate) can transiently
  // fail with GATT error 2 after bonding.
  const server: BTServer = await retryGattOp(() => device.gatt!.connect(), 'gatt.connect');
  const transport = await retryGattOp(() => createTransport(server, device), 'createTransport');
  await retryGattOp(() => authenticate(transport), 'authenticate');
  return new PuffcoDevice(transport);
}

/** Re-attach to a previously-granted device WITHOUT opening the
 *  chooser. Web Bluetooth grants persist per-origin, so once a user
 *  has picked their device once we can re-bind across soft refreshes.
 *  Rejects with PuffcoDeviceNotFound when no granted device is
 *  available (getDevices unsupported or empty).
 *
 *  On Bluefy, wraps the GATT boot path in retryGattOp (same as
 *  connect()). Note: Bluefy does NOT support getDevices(), so this
 *  typically throws PuffcoDeviceNotFound there — but the retry path
 *  is wired in for the case where Bluefy gains support later. */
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
  const server: BTServer = await retryGattOp(() => device.gatt!.connect(), 'gatt.connect');
  const transport = await retryGattOp(() => createTransport(server, device), 'createTransport');
  await retryGattOp(() => authenticate(transport), 'authenticate');
  return new PuffcoDevice(transport);
}