# puffcoble-ts

TypeScript Web Bluetooth library for Puffco Peak Pro and Proxy over the Lorax protocol. A faithful port of [github.com/Fr0st3h/PuffcoBLE](https://github.com/Fr0st3h/PuffcoBLE) (Python/bleak) to Web Bluetooth.

## What this is

A standalone, framework-agnostic npm package that talks the Puffco Lorax BLE protocol in TypeScript. PuffcoBLE is the source of truth — both the transport (per-command REPLY subscribe/write/await/unsubscribe) and the feature set (CBOR color/animation schema, product-info table, factory reset, sleep/power, chunked reads, full enum coverage). Everything here is ported faithfully from the hardware-verified Python library.

## Install

```bash
npm i puffcoble-ts
```

## Basic usage

```ts
import { connect } from 'puffcoble-ts';

// The browser owns device selection — connect() opens the chooser.
const device = await connect({ namePrefix: '000B57' });

// Heat cycle control.
await device.heat.start();
await device.heat.boost();
await device.heat.stop();

// Profiles (CBOR color schema is the canonical path).
const profile = await device.profiles.read(0);
console.log(profile.name, profile.tempF, profile.timeS, profile.color);

await device.profiles.setColor(0, {
  lamp: { name: 'solid', param: { color: ['#b700ff'] } },
});

// Device info.
const info = await device.info.get();
console.log(info?.marketingName); // 'Opal', 'Guardian', 'Daybreak', ...
const serial = await device.info.serialNumber();
const fw = await device.info.softwareVersion(); // 'A', 'B', 'X*', ...

// Telemetry as an async iterable — caller drives cadence.
for await (const snap of device.telemetry.stream({ intervalMs: 250 })) {
  console.log(snap.heaterTempC, snap.batteryLevel, snap.opState);
  if (done) break; // stops the poll loop
}

// Lantern, LED, stealth, power.
await device.lantern.start();
await device.led.setBrightness({ base: 80, mid: 80, glass: 80, logo: 80 });
await device.stealth.enable();
await device.power.sleep();

await device.disconnect();
```

## Web Bluetooth chooser constraint

Web Bluetooth (the browser API) replaces Python `bleak`. The browser owns device selection — `requestDevice()` opens a system chooser requiring a user gesture. There is no silent scan and no MAC-address selection in a browser. Pass `namePrefix` to pre-filter the chooser to devices whose name starts with that prefix.

For repeat sessions, use the optional `connectLastKnown()` helper which re-attaches to a previously-granted device via `navigator.bluetooth.getDevices()` without re-opening the chooser:

```ts
import { connectLastKnown, PuffcoDeviceNotFound } from 'puffcoble-ts';

try {
  const device = await connectLastKnown();
  // Already authenticated and ready.
} catch (err) {
  if (err instanceof PuffcoDeviceNotFound) {
    // Fall back to the full chooser:
    const device = await connect();
  }
}
```

## CBOR color schema

Profile colors use PuffcoBLE's hardware-verified CBOR schema. The library handles `hexify` (friendly JSON → CBOR-encodable with hex colors → bytes and ULID26 → 16 bytes), canonical CBOR encoding, chunked writes via `write_cbor_full`, and `decodePuffcoJson` (CBOR-decoded bytes → friendly JSON with bytes → `#RRGGBB` and ULID16 → 26-char string).

```ts
await device.profiles.setColor(2, {
  lamp: { name: 'solid', param: { color: ['#b700ff', '#ffffff'] } },
});
const color = await device.profiles.color(2);
// → { lamp: { name: 'solid', param: { color: ['#b700ff', '#ffffff'], colorLen: 2 } } }
```

## Telemetry is poll-only

The library does NOT subscribe to the EVENT characteristic. Telemetry is poll-based via the async iterable stream — the caller controls cadence via `intervalMs` and cancellation via `break` or `AbortSignal`. The EVENT characteristic UUID is exported (`LORAX_CHARACTERISTIC.EVENT`) for callers who want to subscribe themselves.

## Mobile resilience is out of scope

This library is a protocol layer, not an app shell. Peaksense's mobile resilience code (Bluefy GATT retry, wake lock, visibility guard, two-queue GATT serializer, write-mode fallback) is NOT ported. App shells that consume this library own mobile BLE resilience. PuffcoBLE is the source of truth for transport behavior; peaksense's methods are documented reference for fallback strategies if future Web Bluetooth edge cases surface.

## Raw primitives

For callers who need direct Lorax access:

```ts
// Typed read.
const temp = await device.read('/p/app/htr/temp', { type: 'float32' });

// Raw bytes.
const data = await device.readShort('/p/sys/fw/ver', 0, 12);

// Chunked read of an entire path.
const blob = await device.readBytesAll('/p/app/thc/colr');

// Typed write.
await device.write('/p/app/thc/time', 45.0, { type: 'float32' });

// Raw command.
const reply = await device.runCommand(0x10, body);
```

## Errors

All library errors extend `PuffcoError`. Catch by type:

```ts
import {
  PuffcoDeviceNotFound,
  PuffcoAuthError,
  PuffcoTimeoutError,
  PuffcoReplyError,
  PuffcoNotConnected,
  PuffcoUnsupportedBrowser,
} from 'puffcoble-ts';

try {
  const device = await connect();
} catch (err) {
  if (err instanceof PuffcoUnsupportedBrowser) { /* show "use Chrome" */ }
  if (err instanceof PuffcoDeviceNotFound)    { /* user cancelled chooser */ }
  if (err instanceof PuffcoAuthError)         { /* handshake failed */ }
}
```

## Not affiliated with Puffco

This project is not affiliated with Puffco. Firmware updates may break compatibility. Use at your own risk.

## Source of truth

[PuffcoBLE](https://github.com/Fr0st3h/PuffcoBLE) — the hardware-verified Python library this is ported from.