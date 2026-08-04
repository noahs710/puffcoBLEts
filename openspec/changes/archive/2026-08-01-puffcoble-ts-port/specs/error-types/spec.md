## ADDED Requirements

### Requirement: PuffcoError base class
All library-thrown errors SHALL extend a `PuffcoError` base class which extends `Error`. The base SHALL carry an optional `cause` field and a `name` set to the subclass's name.

#### Scenario: Subclass is a PuffcoError
- **WHEN** any library error is thrown
- **THEN** `err instanceof PuffcoError` is true and `err instanceof Error` is true

### Requirement: PuffcoDeviceNotFound
`PuffcoDeviceNotFound` SHALL be thrown when `requestDevice()` returns no device, the chooser is cancelled, or `connectLastKnown()` finds no granted device.

#### Scenario: Chooser cancelled
- **WHEN** the user dismisses the Bluetooth chooser
- **THEN** `connect()` rejects with a `PuffcoDeviceNotFound`

### Requirement: PuffcoNotConnected
`PuffcoNotConnected` SHALL be thrown when any device method is called before `connect()` resolves or after `disconnect()` is called.

#### Scenario: Method after disconnect
- **WHEN** `device.heat.start()` is called after `device.disconnect()`
- **THEN** it rejects with `PuffcoNotConnected`

### Requirement: PuffcoAuthError
`PuffcoAuthError` SHALL be thrown when the auth handshake fails: short seed, UNLOCK_ACCESS returns non-zero status, or SHA-256 derivation is unavailable (no `crypto.subtle`).

#### Scenario: Short seed
- **WHEN** GET_ACCESS_SEED returns fewer than 16 bytes
- **THEN** `connect()` rejects with `PuffcoAuthError`

#### Scenario: No crypto.subtle
- **WHEN** `globalThis.crypto.subtle` is undefined
- **THEN** `connect()` rejects with `PuffcoAuthError`

### Requirement: PuffcoTimeoutError
`PuffcoTimeoutError` SHALL be thrown when a command's reply does not arrive within `timeoutMs`. The error SHALL carry the `opcode` and `seq` of the unanswered command.

#### Scenario: Reply timeout
- **WHEN** no reply arrives within 3000ms
- **THEN** `runCommand` rejects with `PuffcoTimeoutError` carrying the opcode and seq

### Requirement: PuffcoReplyError
`PuffcoReplyError` SHALL be thrown when a reply arrives with a non-zero status byte. The error SHALL carry the `status`, `opcode`, and `seq`.

#### Scenario: Error status
- **WHEN** a reply has status byte `0x02`
- **THEN** `runCommand` rejects with `PuffcoReplyError` carrying `status: 2`

### Requirement: PuffcoWriteError
`PuffcoWriteError` SHALL be thrown when `writeValue` on the COMMAND characteristic fails for a reason other than timeout (e.g. GATT error, network error).

#### Scenario: GATT write fails
- **WHEN** `writeValue(COMMAND, frame)` throws a NetworkError
- **THEN** `runCommand` rejects with `PuffcoWriteError` wrapping the original error as `cause`

### Requirement: PuffcoUnsupportedBrowser
`PuffcoUnsupportedBrowser` SHALL be thrown when `navigator.bluetooth` is undefined at connect time.

#### Scenario: No Web Bluetooth
- **WHEN** `navigator.bluetooth` is undefined
- **THEN** `connect()` rejects with `PuffcoUnsupportedBrowser`

### Requirement: Errors exported from package root
Every error class SHALL be exported from the package root (`import { PuffcoTimeoutError, ... } from 'puffcoble-ts'`) so callers can catch by type.

#### Scenario: Importable
- **WHEN** a caller imports from the package root
- **THEN** `PuffcoError`, `PuffcoDeviceNotFound`, `PuffcoNotConnected`, `PuffcoAuthError`, `PuffcoTimeoutError`, `PuffcoReplyError`, `PuffcoWriteError`, `PuffcoUnsupportedBrowser` are all available