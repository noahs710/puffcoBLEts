## ADDED Requirements

### Requirement: Connect via Web Bluetooth chooser
The library SHALL expose a `connect({ namePrefix?, optionalServices?, timeoutMs? })` function that calls `navigator.bluetooth.requestDevice()` with Puffco-matching filters (Lorax/Pikachu/Pup/SilabsOta service UUIDs, manufacturer company 3075, Puffco name prefixes), connects GATT, resolves the Lorax service and its four characteristics (VERSION, COMMAND, REPLY, EVENT), and returns a `PuffcoDevice` handle. The chooser MUST open — there is no silent scan.

#### Scenario: Successful connect
- **WHEN** `connect({ namePrefix: '000B57' })` is called from a user gesture
- **THEN** the browser opens the Bluetooth chooser filtered to devices whose name starts with `000B57`
- **AND** after the user selects a device, GATT connects, the Lorax service and characteristics resolve, and a `PuffcoDevice` is returned

#### Scenario: Chooser cancelled
- **WHEN** the user dismisses the chooser without selecting a device
- **THEN** `connect()` rejects with `PuffcoDeviceNotFound`

#### Scenario: Unsupported browser
- **WHEN** `navigator.bluetooth` is undefined
- **THEN** `connect()` rejects with `PuffcoUnsupportedBrowser`

#### Scenario: Targeted name prefix
- **WHEN** `connect({ namePrefix: '000B57' })` is called
- **THEN** the filter set uses a single `namePrefix: '000B57'` filter plus the service-UUID and manufacturer-data filters, instead of the full name-prefix fan-out

#### Scenario: Default filter set
- **WHEN** `connect()` is called without `namePrefix`
- **THEN** the filter set includes every Puffco service UUID, the manufacturer-data filter (company 3075), and the full Puffco name-prefix fan-out

### Requirement: Per-command REPLY subscription cycle
The `runCommand(opcode, body, opts)` primitive SHALL subscribe to the REPLY characteristic, write the frame to COMMAND, await a reply matching the command's sequence number, and unsubscribe from REPLY before returning. Each command MUST complete its subscribe-write-await-unsubscribe cycle before the next command begins.

#### Scenario: Round-trip command
- **WHEN** `runCommand(OP.READ_SHORT, body)` is called
- **THEN** `startNotifications(REPLY)` is called, a frame is written to COMMAND, the reply notification with the matching sequence is awaited, `stopNotifications(REPLY)` is called, and the reply payload (header stripped) is returned

#### Scenario: Reply timeout
- **WHEN** no reply with the matching sequence arrives within `timeoutMs` (default 3000)
- **THEN** `runCommand` rejects with `PuffcoTimeoutError` and unsubscribes from REPLY

#### Scenario: Reply with error status
- **WHEN** the reply's status byte is non-zero
- **THEN** `runCommand` rejects with `PuffcoReplyError` carrying the status code and the opcode

### Requirement: Sequence counter
The transport SHALL maintain a monotonically increasing 16-bit sequence counter wrapping at 0xFFFF. Each frame's first two bytes MUST be the counter value, little-endian. The counter MUST increment per command, not per attempt.

#### Scenario: Sequence increments
- **WHEN** two commands are issued in sequence
- **THEN** the second frame's seq is one greater than the first's (mod 0xFFFF)

#### Scenario: Sequence wraps
- **WHEN** the counter reaches 0xFFFF
- **THEN** the next command uses seq 0x0000

### Requirement: Trigger bonding before auth
After GATT connects and before authentication, the transport SHALL read the VERSION characteristic to trigger BLE bonding, matching PuffcoBLE's `trigger_bonding`.

#### Scenario: Bonding triggered
- **WHEN** GATT connects
- **THEN** `readValue(VERSION_CHAR)` is called before any Lorax command

### Requirement: Optional connectLastKnown helper
The library SHALL export an optional `connectLastKnown()` helper that re-attaches to a previously-granted device via `navigator.bluetooth.getDevices()` without opening the chooser. It MUST no-op gracefully (reject with `PuffcoDeviceNotFound`) when `getDevices()` is unavailable or returns no matching device.

#### Scenario: Re-attach to granted device
- **WHEN** `connectLastKnown()` is called on a browser that supports `getDevices()` and a previous grant exists
- **THEN** the device is re-attached without a chooser and a `PuffcoDevice` is returned

#### Scenario: No grant available
- **WHEN** `connectLastKnown()` is called and `getDevices()` returns [] or is unavailable
- **THEN** it rejects with `PuffcoDeviceNotFound`

### Requirement: Disconnect
`device.disconnect()` SHALL stop any active subscription, disconnect GATT, and clear all session state. Subsequent method calls on the handle MUST reject with `PuffcoNotConnected`.

#### Scenario: Disconnect clears state
- **WHEN** `device.disconnect()` is called
- **THEN** GATT disconnects, the REPLY subscription is stopped, and the next `device.read(...)` rejects with `PuffcoNotConnected`

### Requirement: PuffcoDevice handle exposes raw primitives
The `PuffcoDevice` handle SHALL expose `read(path, opts)`, `write(path, value, opts)`, `readShort(path, offset, size)`, `writeShort(path, offset, flags, bytes)`, `readBytesAll(path, opts)`, and `runCommand(opcode, body, opts)` for callers who need direct Lorax access.

#### Scenario: Raw read
- **WHEN** `device.read('/p/sys/fw/ver', { size: 12 })` is called
- **THEN** a READ_SHORT command is issued and the raw reply bytes are returned