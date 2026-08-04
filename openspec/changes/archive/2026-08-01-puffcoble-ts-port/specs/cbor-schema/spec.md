## ADDED Requirements

### Requirement: Canonical CBOR encoding for writes
The codec SHALL encode a friendly JSON object into canonical CBOR bytes suitable for `write_cbor_full`. Canonical means map keys sorted by length-first then lexicographically, matching Python `cbor2.dumps(canonical=True)`.

#### Scenario: Encode a lamp color schema
- **WHEN** `encodeCbor({ lamp: { name: 'solid', param: { color: ['#b700ff'] } } })` is called
- **THEN** the result is canonical CBOR bytes that the Puffco firmware accepts on `/u/app/hc/{slot}/colr`

### Requirement: hexify transforms friendly JSON to CBOR-encodable
The `hexify` function SHALL recursively transform a friendly JSON object into a CBOR-encodable form: hex color strings (`'#RRGGBB'` or `'RRGGBB'`) become 3-byte `Uint8Array`; lists under a `color` key concatenate their color elements into a single byte string; lists under `userColors` become an array of byte strings; strings ending in `Ulid` with length 26 are converted to 16-byte `Uint8Array` via `ulid26To16`; other strings pass through.

#### Scenario: Color string to bytes
- **WHEN** `hexify('#b700ff')` is called
- **THEN** the result is `Uint8Array.of(0xb7, 0x00, 0xff)`

#### Scenario: Color list under 'color' key concatenated
- **WHEN** `hexify({ color: ['#b700ff', '#ffffff'] })` is called
- **THEN** the `color` value becomes a single 6-byte `Uint8Array` (the two colors concatenated)

#### Scenario: Ulid string to 16 bytes
- **WHEN** `hexify({ profileUlid: '01ARZ3NDEKTSV4RRFFQ69G5FAV' })` is called
- **THEN** the `profileUlid` value becomes a 16-byte `Uint8Array`

#### Scenario: Non-color, non-ulid string passes through
- **WHEN** `hexify({ name: 'solid' })` is called
- **THEN** the `name` value remains the string `'solid'`

### Requirement: decodePuffcoJson transforms CBOR-decoded bytes to friendly JSON
The `decodePuffcoJson` function SHALL recursively transform a CBOR-decoded object into friendly JSON: 3-byte byte strings become `'#RRGGBB'` strings; byte strings under a `color` key become an array of `'#RRGGBB'` strings (using `colorLen` to determine count); 16-byte byte strings under a key ending in `Ulid` become a 26-character ULID string; byte strings that look like Python literal `b"..."` are evaluated and re-decoded.

#### Scenario: Bytes to color string
- **WHEN** `decodePuffcoJson({ someColor: Uint8Array.of(0xb7, 0x00, 0xff) })` is called
- **THEN** the `someColor` value becomes the string `'#b700ff'`

#### Scenario: Color byte string to array
- **WHEN** `decodePuffcoJson({ color: Uint8Array.of(0xb7, 0x00, 0xff, 0xff, 0xff, 0xff), colorLen: 2 })` is called
- **THEN** the `color` value becomes `['#b700ff', '#ffffff']`

#### Scenario: ULID bytes to string
- **WHEN** `decodePuffcoJson({ profileUlid: Uint8Array.of(...16 bytes) })` is called
- **THEN** the `profileUlid` value becomes a 26-character ULID string

### Requirement: ULID26 to 16-byte conversion
The `ulid26To16` function SHALL convert a 26-character ULID string (Crockford base32) into a 16-byte `Uint8Array` (big-endian), matching PuffcoBLE's `ulid26_to_16`.

#### Scenario: ULID round-trips
- **WHEN** a 26-char ULID is converted to 16 bytes and back
- **THEN** the result matches the original string (case-normalized)

### Requirement: ULID16 to 26-char string conversion
The `ulid16ToStr` function SHALL convert a 16-byte `Uint8Array` into a 26-character Crockford base32 string, matching PuffcoBLE's `_ulid16_to_str`.

#### Scenario: Bytes to string
- **WHEN** `ulid16ToStr(Uint8Array.of(...16 bytes))` is called
- **THEN** the result is a 26-character string over the Crockford alphabet `0123456789ABCDEFGHJKMNPQRSTVWXYZ`

### Requirement: CBOR dependency wrapped behind codec module
The CBOR library (cbor-x) SHALL be imported only by `cbor/codec.ts`. The `hexify`, `decodePuffcoJson`, and ULID modules MUST NOT import the CBOR library directly — they operate on plain JS objects and `Uint8Array`.

#### Scenario: CBOR isolated
- **WHEN** `hexify` or `decodePuffcoJson` is imported
- **THEN** no CBOR library is transitively imported