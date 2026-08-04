## ADDED Requirements

### Requirement: Encode Lorax typed values
The codec SHALL encode a JS number/boolean/string into the little-endian byte representation PuffcoBLE defines for each `LoraxType`: int8/uint8 (1 byte), int16/uint16 (2 bytes), int32/uint32 (4 bytes), int64/uint64 (8 bytes), float32 (4 bytes IEEE 754), float64 (8 bytes IEEE 754), bool (1 byte, 0x00/0x01). Strings SHALL be UTF-8 encoded.

#### Scenario: Encode uint32
- **WHEN** `encodeValue('uint32', 2540)` is called
- **THEN** the result is 4 bytes little-endian: `[0xEC, 0x09, 0x00, 0x00]`

#### Scenario: Encode float32
- **WHEN** `encodeValue('float32', 45.0)` is called
- **THEN** the result is 4 bytes IEEE 754 little-endian

#### Scenario: Encode bool
- **WHEN** `encodeValue('bool', true)` is called
- **THEN** the result is `[0x01]`

### Requirement: Decode Lorax typed values
The codec SHALL decode raw little-endian bytes into a JS number/boolean/string for each `LoraxType`. Decoding MUST respect the type's byte width. `count` parameter decodes a multi-element array.

#### Scenario: Decode uint32
- **WHEN** `decodeValue('uint32', Uint8Array.of(0xEC, 0x09, 0x00, 0x00))` is called
- **THEN** the result is `2540`

#### Scenario: Decode with count
- **WHEN** `decodeValue('uint16', bytes, { count: 3 })` is called on a 6-byte payload
- **THEN** the result is a 3-element array of decoded uint16 values

#### Scenario: Decode bool
- **WHEN** `decodeValue('bool', Uint8Array.of(0x01))` is called
- **THEN** the result is `true`

### Requirement: Path-string UTF-8 encoding
Path strings (e.g. `/p/app/htr/temp`) SHALL be UTF-8 encoded for inclusion in command frames. No length prefix.

#### Scenario: Path encoded
- **WHEN** a path string is UTF-8 encoded
- **THEN** the bytes match the ASCII bytes for that path

### Requirement: Pure functions, no I/O
The codec module SHALL be pure functions only. It MUST NOT touch the BLE API, globals other than `TextEncoder`/`TextDecoder`/`DataView`, or any module-level mutable state.

#### Scenario: Pure
- **WHEN** `encodeValue` and `decodeValue` are called
- **THEN** no network, no BLE, no DOM, no side effects occur