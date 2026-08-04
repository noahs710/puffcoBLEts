## Context

PuffcoBLE (github.com/Fr0st3h/PuffcoBLE) is a Python library built on `bleak` that communicates with Puffco Peak Pro / Proxy devices over BLE using the Lorax protocol. It is hardware-verified: every feature, encoding, and command path has been tested against real firmware. The library covers connection, authentication, typed reads/writes, chunked reads, CBOR color/animation writes, device info, heat cycle control, lantern, LED, stealth, sleep/power, factory reset, and profile management.

peaksense is a Vue 3 PWA that implements ~90% of the same protocol in TypeScript (`src/ble/`), but coupled to a polling loop, Vue stores, and extensive mobile-BLE resilience code (Bluefy retries, wake locks, visibility guards, two-queue GATT serialization). Its color path uses a packed `uint32` RGB write instead of PuffcoBLE's CBOR schema; it omits product_info, factory reset, sleep/power, chunked reads, and most enums.

This change ports PuffcoBLE to a standalone TypeScript library `puffcoble-ts`, decoupled from any PWA. PuffcoBLE is the source of truth for both transport and features. peaksense's `src/ble/` is documented reference for fallback strategies if future Web Bluetooth edge cases surface, but not the default code path. peaksense will consume this library via a separate follow-up change.

The single platform constraint: Web Bluetooth (the browser API) replaces bleak. The browser owns device selection — `requestDevice()` opens a chooser the user must click. PuffcoBLE's `search_for_device()` by name/MAC has no direct browser equivalent.

## Goals / Non-Goals

**Goals:**
- A standalone, framework-agnostic, ESM TypeScript npm package that faithfully ports PuffcoBLE's transport and feature set to Web Bluetooth.
- Idiomatic TS API (namespaced capabilities, camelCase, typed errors, async iterable telemetry) — neither a Python-method-name mirror nor a peaksense-`LoraxClient` mirror.
- Pure-function codec/frames/CBOR modules independently unit-testable without a BLE stack.
- Per-command REPLY subscription cycle, sequence-counter framing, throws-on-timeout behavior matching PuffcoBLE's `run_command`.
- CBOR color/animation codec ported faithfully (hexify, decode_puffco_json, ULID26↔16) — this is the canonical, hardware-verified color path.
- All PuffcoBLE device commands, profiles, and info accessors ported.
- Clean capability boundary: protocol layer only. No poll-loop policy, no mobile quirks, no app-store coupling.

**Non-Goals:**
- Replacing peaksense's `src/ble/` — that's a separate change in a separate repo.
- Porting peaksense's resilience code (Bluefy retries, wake lock, visibility guard, two-queue GATT serializer, write-mode fallback, best-effort wrapper). Documented as fallback reference only.
- EVENT characteristic subscription (PuffcoBLE doesn't use it; telemetry is poll-only).
- Audit vault reading (peaksense-specific).
- Device-flavor disambiguation / Proxy decode heuristics (peaksense-specific).
- Boost offset clamping, firmware-limits tables (peaksense-specific).
- Node.js / native BLE transport. Web Bluetooth only.
- MAC-address scanning (impossible in Web Bluetooth).

## Decisions

### D1: Per-command REPLY re-subscription (faithful port)
PuffcoBLE's `run_command` calls `start_notify(REPLY)` → `write_gatt_char(COMMAND)` → `await reply future` → `stop_notify(REPLY)` on every command. Peaksense instead subscribes once and routes by sequence number.

**Choice:** Port PuffcoBLE's per-command cycle faithfully.

**Rationale:** PuffcoBLE is the declared source of truth and is hardware-verified. Peaksense's long-lived subscription is more efficient but its resilience value is unproven (the Bluefy GATT-2 issue remains unsolved despite it). Simpler is better; if re-subscription proves chatty on a specific firmware revision, peaksense's approach is documented as a fallback.

**Alternative considered:** Long-lived subscription with seq routing (peaksense). Rejected because the user explicitly chose PuffcoBLE as the transport source of truth and noted peaksense's complexity isn't paying off.

### D2: No priority queue — commands serialize via subscribe/write/await/unsubscribe
PuffcoBLE has no priority lane; each `run_command` awaits its reply before returning. Peaksense built a two-queue serializer so control commands (Heat/Stop) preempt telemetry reads.

**Choice:** No priority queue. Sequential await per command.

**Rationale:** Matches PuffcoBLE. The two-queue complexity was peaksense's answer to overlapping GATT ops on aggressive poll cadences — but the library doesn't own the poll cadence (the caller does via the async iterable). If a caller issues a control command mid-poll, the await naturally stalls the next poll tick. No preemptive machinery needed.

**Alternative considered:** Two-queue serializer (peaksense). Rejected as app-level policy that doesn't belong in the protocol layer.

### D3: `requestDevice()` chooser replaces `search_for_device()`
PuffcoBLE scans via `BleakScanner.discover()` and matches by name or MAC. Web Bluetooth's `navigator.bluetooth.requestDevice()` opens a system chooser requiring a user gesture; there's no silent scan.

**Choice:** `connect()` calls `requestDevice()` with Puffco-matching filters (service UUIDs, manufacturer data, name prefixes — ported from peaksense's `puffcoFilters.ts` which is the single source for those constants). Drop the `device_mac` parameter entirely. Keep `device_name` as an optional `namePrefix` filter that pre-filters the chooser.

**Rationale:** Platform constraint, not a choice. Document the limitation in the README.

**Alternative considered:** Node native BLE transport to preserve MAC scan. Rejected — Web Bluetooth only per scope.

### D4: Optional `connectLastKnown()` helper
PuffcoBLE has no reconnect helper (caller calls `connect()` each session). Peaksense built `connectLastKnown()` to re-attach to a previously-granted device via `navigator.bluetooth.getDevices()` without re-opening the chooser.

**Choice:** Keep `connectLastKnown()` as an *optional* helper exported from the package, not part of the core `connect()` path. No-ops gracefully when `getDevices()` is unavailable (Safari, older browsers).

**Rationale:** Web Bluetooth grants persist per-origin; the helper is pure browser-API code with no PuffcoBLE analog but is genuinely useful for repeat sessions. Optional because it's browser-specific convenience, not protocol.

**Alternative considered:** Omit entirely. Rejected — it's cheap, useful, and pure Web Bluetooth.

### D5: CBOR library choice — `cbor2` equivalent
PuffcoBLE uses Python `cbor2` with `canonical=True` for writes and standard decode for reads. The TS ecosystem has `cbor-x`, `cbor`, and `borc`.

**Choice:** Use `cbor-x` (fastest, well-maintained, supports canonical encoding mode and decoding). Wrap it behind `cbor/codec.ts` so the dep is swappable.

**Rationale:** Hand-rolling canonical CBOR is error-prone; `cbor-x` is the most performance- and maintenance-conscious choice. The wrapper means the dep can be swapped without touching `hexify`/`decode_puffco_json` callers.

**Alternative considered:** Hand-roll a minimal canonical encoder for the subset PuffcoBLE uses (dict, list, str, bytes, int). Rejected as over-clever — the subset is small but canonical CBOR's sort-order and type-tagging rules are easy to get subtly wrong. `cbor-x` is ~30KB and worth it.

**Alternative considered:** `borc` (older). Rejected — last published 2018.

### D6: Telemetry as async iterable, caller drives cadence
PuffcoBLE has no telemetry concept — the caller reads paths on demand. Peaksense has an internal poll loop with mobile/desktop cadence constants, wake-lock hooks, and visibility guards.

**Choice:** `device.telemetry.stream({ intervalMs, paths? })` returns an `AsyncIterable<TelemetrySnapshot>`. The library reads the configured path set, yields a snapshot, waits `intervalMs`, repeats. Caller breaks the loop to stop. No internal scheduler, no mobile detection, no wake lock.

**Rationale:** Telemetry cadence is app policy. The library provides the primitive (read a path set → snapshot); the caller owns the loop. This keeps the library free of peaksense's PWA-coupled timing code.

**Alternative considered:** Callback-based `onTelemetry(cb)` with internal `setInterval`. Rejected — caller can't cleanly cancel or back off, and the internal scheduler becomes testable only with fake timers.

### D7: Namespaced capability API on a device handle
PuffcoBLE exposes a flat `PuffcoBLE` class with `get_*` / `set_*` methods. Peaksense exposes a flat `LoraxClient` class with camelCase methods.

**Choice:** `connect()` returns a `PuffcoDevice` handle with namespaced sub-APIs:
```
device.heat.start() / .stop() / .boost()
device.lantern.start() / .stop()
device.led.setBrightness({ base, mid, glass, logo })
device.stealth.enable() / .disable() / .isEnabled()
device.power.sleep() / .off() / .showBattery() / .showVersion() / .factoryReset()
device.profiles.read(slot?) / .write(slot, patch) / .setColor(slot, schema) / .current() / .setCurrent(slot)
device.info.get() / .serialNumber() / .name() / .softwareVersion() / .bootloaderVersion() / .uptime() / .chamberType() / .batteryLevel() / .batteryChargeState() / .operatingState() / .dabsRemaining() / .dabsPerDay() / .totalDabs()
device.telemetry.stream(opts)
device.read(path, opts) / .write(path, opts) / .readBytesAll(path, opts) / .runCommand(opcode, body, opts)   // raw primitives
device.disconnect()
```

**Rationale:** New idiomatic TS. Namespaces group related commands, make the public surface discoverable via autocomplete, and keep the device handle from becoming a 40-method flat class. Matches the user's "New idiomatic TS API" choice.

**Alternative considered:** Mirror PuffcoBLE's `PuffcoBLE` class. Rejected per user choice.
**Alternative considered:** Mirror peaksense's `LoraxClient`. Rejected per user choice.

### D8: Typed errors
PuffcoBLE throws generic Python exceptions. Peaksense throws generic `Error` with message-string matching.

**Choice:** Typed error hierarchy:
```
PuffcoError (base)
├── PuffcoDeviceNotFound      — requestDevice returned nothing / chooser cancelled
├── PuffcoNotConnected         — method called before connect() or after disconnect()
├── PuffcoAuthError            — seed/derive/unlock failure
├── PuffcoTimeoutError         — reply did not arrive within timeoutMs
├── PuffcoReplyError           — reply arrived with non-zero status byte
├── PuffcoWriteError           — write_gatt_char failed
└── PuffcoUnsupportedBrowser   — navigator.bluetooth missing
```
Each carries structured fields where useful (opcode, seq, status, path).

**Rationale:** Callers catch by type, not by regex on `.message`. Pure DX improvement; no behavior change.

### D9: Pure-module codec/frames/CBOR — no I/O, no globals except a module-level seq counter
PuffcoBLE's `run_command` owns the sequence counter and the GATT I/O. Peaksense split frame builders into `frames.ts` (pure) and kept I/O in `client.ts`.

**Choice:** Split identically. `frames.ts` (frame builders + `nextSeq()`), `protocol.ts` (value encode/decode), `cbor/hexify.ts`, `cbor/decode.ts`, `cbor/ulid.ts`, `paths/registry.ts`, `paths/productInfo.ts` are all pure functions. Only `transport/webBluetooth.ts` and `connect.ts` touch the BLE API.

**Rationale:** Pure modules are unit-testable without a BLE stack. Matches peaksense's split (which works well) and keeps the dep-free core reusable.

### D10: No EVENT characteristic subscription
PuffcoBLE does not subscribe to the EVENT characteristic; it polls. Peaksense subscribes for live push notifications.

**Choice:** Don't port EVENT subscription. Telemetry is poll-only via the async iterable.

**Rationale:** PuffcoBLE is source of truth and doesn't use EVENT. Adding it would be a peaksense feature, not a PuffcoBLE feature. Documented as out of scope; the characteristic UUID is still exported in `lorax/constants.ts` for callers who want to subscribe themselves.

## Risks / Trade-offs

- **[Risk] Per-command re-subscription is chattier than a long-lived subscription** → Mitigation: matches hardware-verified PuffcoBLE behavior; if a firmware revision dislikes it, peaksense's long-lived-subscription approach is documented in design.md as a fallback. Add an integration-test hook so the subscription mode can be swapped without rewriting `runCommand`.

- **[Risk] `requestDevice()` requires a user gesture** → Mitigation: document in README; the optional `connectLastKnown()` helper softens repeat sessions. The chooser is a Web Bluetooth constraint, not a library choice.

- **[Risk] `cbor-x` adds a runtime dependency** → Mitigation: wrap behind `cbor/codec.ts`; if the dep ever breaks, only one file changes. Pin a major version.

- **[Risk] No mobile resilience code — library may behave poorly on Android Chrome / Bluefy** → Mitigation: accepted by the user explicitly ("mobile is still janky so there isn't much to lose"). The library is a protocol layer; app shells (peaksense) own mobile resilience. Document the boundary in the README.

- **[Risk] Poll-only telemetry has higher latency than EVENT-driven** → Mitigation: caller controls cadence via `intervalMs`; a 100ms poll is feasible. EVENT char UUID is exported for callers who want to subscribe themselves.

- **[Trade-off] Sequential await per command (no preemption)** → Control commands issued mid-poll stall behind the in-flight read. In practice the round-trip is ~50ms so Stop latency is bounded; the caller can also cancel the telemetry iterable before issuing control. Acceptable per scope.

- **[Trade-off] `device_mac` parameter dropped** → No browser equivalent. Documented; `namePrefix` covers the targeted-chooser use case.

## Migration Plan

This is a greenfield library — no migration from existing code. The library is consumed in a *separate* follow-up change in the peaksense repo:

1. `npm i puffcoble-ts` in peaksense.
2. Replace `src/ble/client.ts` consumers with `import { connect } from 'puffcoble-ts'`.
3. Port peaksense's poll loop, mobile detection, audit vault, and device-flavor disambiguation onto the library's primitives.
4. Delete peaksense's `src/ble/` (or keep as documented fallback reference).

Rollback: `npm uninstall puffcoble-ts` and revert the `src/ble/` swap.

## Open Questions

- **CBOR dep**: `cbor-x` is the leading choice; confirm it supports canonical encoding mode (it does, via `encodeCanonical` option). Final pin at implementation time.
- **Filter constants**: `puffcoFilters.ts` (service UUIDs, company 3075, name prefixes) are ported from peaksense — these are Puffco-app-extracted constants, not PuffcoBLE-extracted. Confirm they're the right set (PuffcoBLE doesn't ship filters — it scans by name/MAC).
- **`read_bytes_all` chunk size**: PuffcoBLE defaults 125 bytes. Web Bluetooth ATT MTU is typically 23–517 bytes; 125 is a safe default. Confirm during integration test.