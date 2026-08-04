## Why

PuffcoBLE (github.com/Fr0st3h/PuffcoBLE) is a hardware-verified Python library that talks the Puffco Lorax BLE protocol — CBOR color/animation schema, product-info table, factory reset, sleep/power, chunked reads, full enum coverage. It's the source of truth for the protocol surface. peaksense (a Vue PWA) needs these features in TypeScript, and a standalone TS library benefits both peaksense and any other Web Bluetooth consumer. PuffcoBLE is the source of truth for both transport and feature set; peaksense's `src/ble/` is documented reference for fallback strategies if future Web Bluetooth edge cases surface, but not the default code path.

## What Changes

- New standalone TypeScript library `puffcoble-ts` in this repo, published as an npm package, decoupled from any PWA or framework.
- Faithful port of PuffcoBLE's transport: per-command REPLY subscription (start_notify → write → await → stop_notify), no long-lived subscription, no priority queue, no retry, no mobile detection, no best-effort wrapper, throws on reply timeout.
- Faithful port of PuffcoBLE's feature set: Lorax constants/enums, frame builders, typed read/write, raw bytes, chunked `readBytesAll`, CBOR color/animation codec (hexify + decode_puffco_json + ULID helpers), product_info table, all device commands (heat/boost/stop, lantern, LED brightness, stealth, sleep, power off, factory reset, show battery, show version), profile read/write via CBOR, device info accessors.
- New idiomatic TypeScript API: namespaced capabilities on a device handle (`device.heat.start()`, `device.profiles.read(0)`, `device.info.get()`), camelCase, typed errors, async iterable telemetry stream. Does NOT mirror PuffcoBLE's `PuffcoBLE` class or `get_*` method names, does NOT mirror peaksense's `LoraxClient` either.
- One unavoidable Web Bluetooth adaptation: `requestDevice()` chooser replaces PuffcoBLE's `search_for_device()` MAC/name scan (browsers own device selection). Optional `connectLastKnown()` helper kept for grant persistence — not part of core transport.
- Telemetry as an async iterable snapshot stream — caller drives cadence. Poll-only; the EVENT characteristic is NOT ported (PuffcoBLE doesn't use it either).
- Excludes: peaksense's mobile quirks (Bluefy retry, wake lock, visibility guard), audit vault, device-flavor disambiguation, boost clamping, RSSI watch. These remain peaksense concerns; the library is a protocol layer, not an app shell.
- **BREAKING** (for peaksense, later): peaksense's `src/ble/` will be replaced by this library in a *separate* follow-up change. Not part of this change.

## Capabilities

### New Capabilities

- `lorax-transport`: Web Bluetooth GATT connection to the Puffco Lorax service — requestDevice wrapper, establish, per-command REPLY subscribe/await/unsubscribe cycle, sequence counter, command/reply frame round-trip, throws on timeout. The lowest layer everything else builds on.
- `lorax-codec`: Wire-value encode/decode for Lorax types (int8/uint8/int16/uint16/int32/uint32/int64/uint64/float32/float64/bool/bytes), path-string UTF-8 encoding, little-endian struct packing. Pure functions, no I/O.
- `lorax-auth`: Lorax authentication handshake — GET_ACCESS_SEED → SHA-256(handshake_key || seed) → UNLOCK_ACCESS. Uses the disclosed LORAX_KEY. Hardware-verified by PuffcoBLE.
- `cbor-schema`: CBOR color/animation codec — port of PuffcoBLE's `hexify` (Python dict/list/str/bytes → CBOR-encodable with ULID26→16 and hex color → bytes), `decode_puffco_json` (CBOR-decoded dict → friendly JSON with bytes→#RRGGBB and ULID16→str), and the ULID helpers. Canonical CBOR encoding for writes; standard CBOR decoding for reads.
- `path-registry`: Lorax path table + product_info lookup — port of PuffcoBLE's `constants.py` paths and `product_info.py` marketing-name table. Static data only.
- `device-commands`: High-level Puffco device commands — heat cycle (start/stop/boost), lantern (start/stop), LED brightness (base/mid/glass/logo), stealth mode, show battery, show version, sleep, power off, factory reset. Mode command path `/p/app/mc` with single uint8 value.
- `profiles`: Profile read/write — current profile get/set, per-profile name/temp/time/color read, color write via CBOR `write_cbor_full`, chunked CBOR write across 80-byte pieces. CBOR is the canonical color path (hardware-verified).
- `device-info`: Device info accessors — product info via hardware model code, serial number, device name, software version (revision-number-to-string), bootloader version, uptime, chamber type, battery charge state, battery level, operating state, approx dabs remaining, dabs per day, total dabs.
- `telemetry-stream`: Async iterable snapshot stream — caller-subscribed poll loop that reads a configurable path set and yields typed snapshots. Caller owns cadence and cancellation. No internal scheduling, no mobile detection.
- `error-types`: Typed error classes — `PuffcoAuthError`, `PuffcoGattError`, `PuffcoTimeoutError`, `PuffcoDeviceNotFound`, etc. Distinct from raw `Error` so callers can catch by type.

### Modified Capabilities

(None — this is a greenfield library. No existing specs in `openspec/specs/`.)

## Impact

- **New code**: Entire `src/` tree of the library (transport, codec, auth, CBOR, paths, capabilities, telemetry, errors) plus `package.json`, `tsconfig.json`, `vitest` config, `README.md`.
- **Dependencies**: A CBOR library for TS (PuffcoBLE uses `cbor2`). Need to pick one or hand-roll a canonical encoder. No BLE dependency — Web Bluetooth is a browser API.
- **Tests**: Vitest per pure module (codec, frames, CBOR hexify/decode, ULID, product_info, auth derivation). Transport tests mock Web Bluetooth types.
- **peaksense**: Unaffected by this change. A follow-up change in the peaksense repo will replace `src/ble/` with `npm i puffcoble-ts`.
- **Build**: Library targets `tsc` ESM output. No bundler — consumers bundle it. PWA-compatible (no Node-only APIs).
- **Risks**:
  - Web Bluetooth `requestDevice()` requires a user gesture and a chooser; PuffcoBLE's silent scan-by-MAC is impossible in a browser. Documented in the README; the `connectLastKnown()` optional helper softens this for repeat sessions.
  - Per-command REPLY re-subscription is chattier than a long-lived subscription but matches PuffcoBLE's hardware-verified behavior. If a future firmware revision dislikes it, peaksense's long-lived-subscription approach is documented as a fallback.
  - EVENT characteristic not ported — telemetry is poll-only. Live push notifications are out of scope.