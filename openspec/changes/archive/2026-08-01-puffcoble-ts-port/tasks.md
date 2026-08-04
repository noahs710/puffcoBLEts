## 1. Project scaffolding

- [x] 1.1 Create `package.json` with name `puffcoble-ts`, type module, ESM exports, scripts (build, test, typecheck), deps (cbor-x), devDeps (typescript, vitest, @types/node)
- [x] 1.2 Create `tsconfig.json` strict mode, ESM target ES2022, moduleResolution Node
- [x] 1.3 Create `vitest.config.ts` minimal config
- [x] 1.4 Create `.gitignore` (node_modules, dist, coverage)
- [x] 1.5 Create `src/index.ts` placeholder exporting nothing yet
- [x] 1.6 Verify `npm install` and `npm run typecheck` pass with empty src

## 2. Errors module

- [x] 2.1 Create `src/errors.ts` with `PuffcoError` base class extending Error, carrying `cause`
- [x] 2.2 Add `PuffcoDeviceNotFound`, `PuffcoNotConnected`, `PuffcoAuthError`, `PuffcoTimeoutError`, `PuffcoReplyError`, `PuffcoWriteError`, `PuffcoUnsupportedBrowser` subclasses with the fields specified in error-types spec
- [x] 2.3 Write `src/errors.test.ts` verifying each subclass extends PuffcoError, names, and field carrying
- [x] 2.4 Verify `npm test` passes

## 3. Lorax constants and enums

- [x] 3.1 Create `src/lorax/constants.ts` exporting service UUIDs (LORAX_SERVICE, PUP_SERVICE, PIKACHU_SERVICE, SILABS_OTA_SERVICE), LORAX_CHARACTERISTIC (VERSION/COMMAND/REPLY/EVENT), OP (opcodes), MODE_COMMAND, OPERATING_STATE, BATTERY_CHARGE_SOURCE, BATTERY_CHARGE_STATE, CHAMBER_TYPE, ANIMATION_CODE — porting PuffcoBLE's `constants.py` and peaksense's `puffcoFilters.ts`
- [x] 3.2 Create `src/lorax/constants.test.ts` verifying a representative value per enum (HEAT_CYCLE_START=7, HEAT_CYCLE_ABORT=8, HEAT_CYCLE_BOOST=9, HEAT_CYCLE_ACTIVE=8, READ_SHORT=16, WRITE_SHORT=17, etc.)
- [x] 3.3 Verify tests pass

## 4. Lorax codec (pure)

- [x] 4.1 Create `src/lorax/codec.ts` exporting `encodeValue(type, value)` and `decodeValue(type, bytes, opts?)` for all LoraxType variants (int8/uint8/int16/uint16/int32/uint32/int64/uint64/float32/float64/bool/bytes), little-endian, with `count` support on decode
- [x] 4.2 Write `src/lorax/codec.test.ts` covering each type encode/decode round-trip, count decode, string UTF-8, bool true/false
- [x] 4.3 Verify tests pass

## 5. Lorax frames (pure)

- [x] 5.1 Create `src/lorax/frames.ts` exporting `nextSeq()`, `frame(op, payload?)` building `[seq:2 LE][op:1][payload]`, `readShortCmd(path, offset?, size?)` building `[offset:2 LE][size:2 LE][path UTF-8]`, `writeShortCmd(path, offset, flags, bytes)` building `[offset:2 LE][flags:1][path UTF-8][0x00][bytes]`
- [x] 5.2 Write `src/lorax/frames.test.ts` verifying frame layout, seq increment/wrap, readShortCmd bytes, writeShortCmd bytes
- [x] 5.3 Verify tests pass

## 6. CBOR codec wrapper

- [x] 6.1 Create `src/cbor/codec.ts` exporting `encodeCbor(obj)` using cbor-x canonical encoding, `decodeCbor(bytes)` using cbor-x decode. Wrap cbor-x so it's the only file importing the dep.
- [x] 6.2 Write `src/cbor/codec.test.ts` verifying a known CBOR blob round-trips (encode then decode equals original object, encode is canonical — keys sorted)
- [x] 6.3 Verify tests pass

## 7. CBOR hexify (pure)

- [x] 7.1 Create `src/cbor/hexify.ts` exporting `hexify(obj, key?)` recursively transforming hex color strings → Uint8Array(3), `color` list → concatenated bytes, `userColors` → byte array, `*Ulid` length-26 strings → ULID16 bytes, other strings pass through — porting PuffcoBLE's `codec.py hexify`
- [x] 7.2 Create `src/cbor/ulid.ts` exporting `ulid26To16(s)` (Crockford base32 26-char → 16 bytes big-endian) and `ulid16ToStr(b)` (16 bytes → 26-char Crockford) — porting PuffcoBLE's `ulid26_to_16` and `_ulid16_to_str`
- [x] 7.3 Write `src/cbor/hexify.test.ts` covering color string, color list concatenation, userColors array, Ulid conversion, pass-through string
- [x] 7.4 Write `src/cbor/ulid.test.ts` verifying round-trip ulid26To16 → ulid16ToStr and known vector
- [x] 7.5 Verify tests pass

## 8. CBOR decode (pure)

- [x] 8.1 Create `src/cbor/decode.ts` exporting `decodePuffcoJson(payload)` recursively transforming CBOR-decoded bytes → friendly JSON: 3-byte Uint8Array → '#RRGGBB', `color` key bytes → array of '#RRGGBB' (using colorLen), `*Ulid` 16-byte → ULID string, Python `b"..."` string literal detection → eval → re-decode — porting PuffcoBLE's `rgbtApi2.py decode_puffco_json`
- [x] 8.2 Write `src/cbor/decode.test.ts` covering bytes→color, color array with colorLen, ULID bytes→string, b"..." string literal, pass-through string/number
- [x] 8.3 Verify tests pass

## 9. Path registry and product info (pure)

- [x] 9.1 Create `src/paths/registry.ts` exporting `PATH_REGISTRY`, `LoraxPathInfo` type, `getPathInfo(name)` — porting the PuffcoBLE path set (device info, heater, battery, state, usage, command, UI, profile paths with `/u/app/hc/{slot}/*`, factory reset)
- [x] 9.2 Create `src/paths/productInfo.ts` exporting `ProductInfo` type, `getProductInfo({ productCode?, modelCode? })`, and the `_PRODUCT_INFOS` table (Pikachu OG/Opal/Indiglow/Guardian, Raichu OG, Peach Onyx/Pearl/Desert/Flourish/Storm/Onyx/Pearl/Daybreak) — porting PuffcoBLE's `product_info.py`
- [x] 9.3 Create `src/paths/revision.ts` exporting `revisionNumberToString(value)` using alphabet `ABCDEFGHJKMNPRTUVWXYZ` — porting PuffcoBLE's `PuffcoUtils.revision_number_to_string`
- [x] 9.4 Create `src/paths/filters.ts` exporting `PUFFCO_SERVICES`, `PUFFCO_COMPANY_ID`, `PUFFCO_NAME_PREFIXES`, `buildPuffcoFilters({ namePrefix? })` — porting peaksense's `puffcoFilters.ts`
- [x] 9.5 Write `src/paths/productInfo.test.ts` verifying lookup by productCode and modelCode for known entries, undefined for unknown
- [x] 9.6 Write `src/paths/revision.test.ts` verifying revisionNumberToString(1)='A', (0)='X*', a multi-letter revision
- [x] 9.7 Write `src/paths/filters.test.ts` verifying default filter count (4 service + 1 manufacturer + 94 namePrefix) and targeted namePrefix produces 1 namePrefix filter
- [x] 9.8 Verify tests pass

## 10. Web Bluetooth transport types

- [x] 10.1 Create `src/transport/webBluetooth.ts` with minimal BT types (BTCharacteristic, BTService, BTServer, BTDevice, BT) matching peaksense's interface set — these are the only Web Bluetooth API surface the library uses
- [x] 10.2 Export a `getBluetooth()` helper returning `navigator.bluetooth` or throwing `PuffcoUnsupportedBrowser`

## 11. Auth module

- [x] 11.1 Create `src/lorax/auth.ts` exporting `deriveAccessKey(handshakeKey, seed)` using `crypto.subtle.digest('SHA-256', combined).slice(0, 16)`, `authenticate(transport)` running GET_ACCESS_SEED → deriveAccessKey → UNLOCK_ACCESS, throwing PuffcoAuthError on short seed or non-zero unlock status, `LORAX_KEY_B64` constant
- [x] 11.2 Write `src/lorax/auth.test.ts` verifying deriveAccessKey produces the expected 16 bytes for a known (handshakeKey, seed) vector (compare against PuffcoBLE's _make_key output for the same input)
- [x] 11.3 Verify tests pass

## 12. Transport core

- [x] 12.1 Create `src/transport/runCommand.ts` exporting `runCommand(transport, opcode, body, opts)` implementing the per-command REPLY subscribe-write-await-unsubscribe cycle: `startNotifications(REPLY)` → addEventListener → `writeValue(COMMAND, frame)` → await reply matching seq (with timeout) → `stopNotifications(REPLY)` → return payload (header stripped). Throw PuffcoTimeoutError on timeout, PuffcoReplyError on non-zero status, PuffcoWriteError on writeValue failure.
- [x] 12.2 Maintain the sequence counter in the transport object (monotonic, wraps at 0xFFFF)
- [x] 12.3 Create `src/transport/transport.ts` defining the `Transport` interface (cmdChar, replyChar, eventChar?, seq counter, runCommand, readShort, writeShort, read, write, readBytesAll) and a `createTransport(server, device)` factory that resolves the Lorax service + characteristics, triggers bonding (read VERSION char), and returns the Transport
- [x] 12.4 Implement `readShort(path, offset, size)`, `writeShort(path, offset, flags, bytes)`, `read(path, { offset, size, type, count })` (typed decode), `write(path, value, { offset, flags, type })` (typed encode), `readBytesAll(path, { chunkSize?, maxLen? })` (chunked read loop with 1MB cap)
- [x] 12.5 Write `src/transport/runCommand.test.ts` with a mock BTCharacteristic verifying: startNotifications called, writeValue called with correct frame, reply with matching seq resolves with stripped payload, reply timeout throws PuffcoTimeoutError, non-zero status throws PuffcoReplyError, stopNotifications always called
- [x] 12.6 Write `src/transport/transport.test.ts` with a mock server/service verifying service + characteristic resolution, bonding read of VERSION char, readShort/writeShort/readBytesAll round-trip via a mocked runCommand
- [x] 12.7 Verify tests pass

## 13. Connect and device handle

- [x] 13.1 Create `src/connect.ts` exporting `connect({ namePrefix?, optionalServices?, timeoutMs? })` that calls `getBluetooth().requestDevice()` with `buildPuffcoFilters`, connects GATT, calls `createTransport`, calls `authenticate`, returns a `PuffcoDevice`. Map chooser-cancel to `PuffcoDeviceNotFound`.
- [x] 13.2 Export `connectLastKnown({ timeoutMs? })` that uses `navigator.bluetooth.getDevices()` to re-attach to a previously-granted device without a chooser, falling back to `PuffcoDeviceNotFound` when unavailable
- [x] 13.3 Create `src/device.ts` defining `PuffcoDevice` class wrapping a `Transport` and exposing `disconnect()`, `isConnected()`, raw primitives (`read`, `write`, `readShort`, `writeShort`, `readBytesAll`, `runCommand`), `sendModeCommand`, and the namespaced sub-APIs (heat, lantern, led, stealth, power, profiles, info, telemetry) — each sub-API implemented in its own file under `src/capabilities/` and `src/telemetry/`
- [x] 13.4 Verify `npm run typecheck` passes for connect.ts and device.ts

## 14. Capabilities: heat, lantern, led, stealth, power

- [x] 14.1 Create `src/capabilities/heat.ts` exposing `start()`, `stop()`, `boost()` issuing `sendModeCommand` with HEAT_CYCLE_START/ABORT/BOOST
- [x] 14.2 Create `src/capabilities/lantern.ts` exposing `start()`, `stop()` writing to `/p/app/ltrn/cmd`
- [x] 14.3 Create `src/capabilities/led.ts` exposing `setBrightness({ base, mid, glass, logo })` writing 4 bytes to `/u/app/ui/lbrt`
- [x] 14.4 Create `src/capabilities/stealth.ts` exposing `enable()`, `disable()`, `isEnabled()` on `/u/app/ui/stlm`
- [x] 14.5 Create `src/capabilities/power.ts` exposing `sleep()`, `off()`, `showBattery()`, `showVersion()`, `factoryReset()` issuing mode commands on `/p/app/mc` (sleep/off/showBattery/showVersion) and writing `/p/app/facr` (factoryReset)
- [x] 14.6 Write `src/capabilities/heat.test.ts` verifying each method issues a writeShort to `/p/app/mc` with the expected byte
- [x] 14.7 Write `src/capabilities/lantern.test.ts`, `led.test.ts`, `stealth.test.ts`, `power.test.ts` similarly
- [x] 14.8 Verify tests pass

## 15. Capabilities: profiles

- [x] 15.1 Create `src/capabilities/profiles.ts` exposing `current()`, `setCurrent(slot)`, `name(slot?)`, `temp(slot?)`, `time(slot?)`, `color(slot?)`, `setColor(slot?, schema)`, `read(slot?)`, `writeCborFull(path, obj, chunkSize?)`
- [x] 15.2 Implement `current`/`setCurrent` on `/p/app/hcs`, `name`/`temp`/`time`/`color` with slot-or-current path selection (current: `/p/app/thc/*`, slot: `/u/app/hc/{slot}/*`), temp with C→F conversion, time rounded
- [x] 15.3 Implement `color` using `readBytesAll` + `decodeCbor` + `decodePuffcoJson`
- [x] 15.4 Implement `setColor` using `hexify` + `encodeCbor` + chunked `writeShort` at 80-byte pieces; when slot is null, read current profile from `/p/app/hcs` first
- [x] 15.5 Implement `read(slot?)` returning `{ name, tempF, timeS, color }` from the relevant paths
- [x] 15.6 Write `src/capabilities/profiles.test.ts` with a mock transport verifying: current()/setCurrent() hit `/p/app/hcs`; name(1) hits `/u/app/hc/1/name`; temp() converts C→F; color() reads chunks + decodes CBOR; setColor(null, schema) reads `/p/app/hcs` then writes CBOR chunks; read() returns the combined object
- [x] 15.7 Verify tests pass

## 16. Capabilities: device info

- [x] 16.1 Create `src/capabilities/info.ts` exposing `get()`, `serialNumber()`, `name()`, `softwareVersion()`, `bootloaderVersion()`, `uptime()`, `chamberType()`, `batteryChargeState()`, `batteryLevel()`, `operatingState()`, `dabsRemaining()`, `dabsPerDay()`, `totalDabs()` per the device-info spec
- [x] 16.2 Wire `get()` to read `/p/sys/hw/mdcd` uint32 and return `getProductInfo({ modelCode })`
- [x] 16.3 Wire `softwareVersion`/`bootloaderVersion` to read the relevant path and apply `revisionNumberToString` to the first byte
- [x] 16.4 Write `src/capabilities/info.test.ts` with a mock transport verifying each accessor hits the right path with the right type and returns the expected shape (e.g. `get()` returns ProductInfo, `softwareVersion()` returns 'E' for first byte 5)
- [x] 16.5 Verify tests pass

## 17. Telemetry stream

- [x] 17.1 Create `src/telemetry/stream.ts` exporting `stream(device, { intervalMs?, paths?, signal? })` returning an async iterable. Default path set = opState/heaterTemp/batteryLevel/chargeState/chamberType/activeProfile. Default intervalMs = 1000. Each iteration reads paths sequentially, builds a snapshot with `ts`, yields, waits intervalMs. Failed reads → null field, don't abort. Caller break or signal abort stops the loop.
- [x] 17.2 Write `src/telemetry/stream.test.ts` with a mock device verifying: yields snapshots on the default path set, stops on break, one path failing yields null for that field, custom paths override default, abort signal stops the loop
- [x] 17.3 Verify tests pass

## 18. Package index and exports

- [x] 18.1 Fill `src/index.ts` exporting: `connect`, `connectLastKnown`, `PuffcoDevice` type, all error classes, all constants/enums (OP, MODE_COMMAND, OPERATING_STATE, CHAMBER_TYPE, etc.), `LORAX_KEY_B64`, `PATH_REGISTRY`, `getPathInfo`, `getProductInfo`, `revisionNumberToString`, `buildPuffcoFilters`, `encodeValue`, `decodeValue`, `hexify`, `decodePuffcoJson`, `encodeCbor`, `decodeCbor`, `ulid26To16`, `ulid16ToStr`, `TelemetrySnapshot` type, `LoraxType` type
- [x] 18.2 Verify `npm run typecheck` passes
- [x] 18.3 Verify `npm test` passes all tests
- [x] 18.4 Verify `npm run build` produces dist/ with ESM output

## 19. README

- [x] 19.1 Create `README.md` with: what the library is, install, basic usage (connect, heat, profiles, info, telemetry stream, disconnect), the Web Bluetooth chooser constraint, the optional connectLastKnown helper, the CBOR color schema example, link to PuffcoBLE as the source of truth, the "not affiliated with Puffco" note
- [x] 19.2 Note the EVENT characteristic is not subscribed (poll-only telemetry); the UUID is exported for callers who want to subscribe themselves
- [x] 19.3 Note peaksense's resilience code (Bluefy retry, wake lock, etc.) is not ported; the library is a protocol layer and app shells own mobile resilience

## 20. Final validation

- [x] 20.1 Run `npm run typecheck` — must pass
- [x] 20.2 Run `npm test` — all tests pass
- [x] 20.3 Run `npm run build` — dist/ produced
- [x] 20.4 Confirm `openspec validate puffcoble-ts-port` passes