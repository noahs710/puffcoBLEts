## ADDED Requirements

### Requirement: Get and set current profile
`device.profiles.current()` SHALL read `/p/app/hcs` as int8 and return the active profile index (0-3). `device.profiles.setCurrent(slot)` SHALL write the slot index as a single byte to `/p/app/hcs`.

#### Scenario: Get current profile
- **WHEN** `device.profiles.current()` is called
- **THEN** a READ_SHORT is issued to `/p/app/hcs` and the int8 result is returned

#### Scenario: Set current profile
- **WHEN** `device.profiles.setCurrent(2)` is called
- **THEN** a WRITE_SHORT is issued to `/p/app/hcs` with body `[0x02]`

### Requirement: Read profile name
`device.profiles.name(slot?)` SHALL read the profile name. With no slot, it reads `/p/app/thc/name` (current profile). With a slot, it reads `/u/app/hc/{slot}/name`. The result SHALL be a UTF-8 string with trailing null bytes stripped.

#### Scenario: Read current profile name
- **WHEN** `device.profiles.name()` is called
- **THEN** a READ_SHORT is issued to `/p/app/thc/name` and the decoded string is returned

#### Scenario: Read slot profile name
- **WHEN** `device.profiles.name(1)` is called
- **THEN** a READ_SHORT is issued to `/u/app/hc/1/name` and the decoded string is returned

### Requirement: Read profile temperature
`device.profiles.temp(slot?)` SHALL read the profile temperature. With no slot, it reads `/p/app/thc/temp` as float32. With a slot, it reads `/u/app/hc/{slot}/temp` as float32. The result SHALL be converted from Celsius to Fahrenheit via `tempF = round(tempC * 1.8 + 32)`, matching PuffcoBLE.

#### Scenario: Read current profile temp
- **WHEN** `device.profiles.temp()` is called and the firmware returns 220.0 (Celsius)
- **THEN** the result is `428` (Fahrenheit)

#### Scenario: Read slot profile temp
- **WHEN** `device.profiles.temp(1)` is called
- **THEN** a READ_SHORT is issued to `/u/app/hc/1/temp` and the Fahrenheit value is returned

### Requirement: Read profile time
`device.profiles.time(slot?)` SHALL read the profile time in seconds. With no slot, it reads `/p/app/thc/time` as float32. With a slot, it reads `/u/app/hc/{slot}/time` as float32. The result SHALL be rounded to an integer.

#### Scenario: Read current profile time
- **WHEN** `device.profiles.time()` is called and the firmware returns 40.0
- **THEN** the result is `40`

### Requirement: Read profile color via CBOR
`device.profiles.color(slot?)` SHALL read the profile color. With no slot, it reads `/p/app/thc/colr` via `readBytesAll`, CBOR-decodes the bytes, and returns the result of `decodePuffcoJson`. With a slot, it reads `/u/app/hc/{slot}/colr` the same way.

#### Scenario: Read current profile color
- **WHEN** `device.profiles.color()` is called
- **THEN** `/p/app/thc/colr` is read in chunks, the concatenated bytes are CBOR-decoded, and `decodePuffcoJson` is applied to the result

#### Scenario: Read slot profile color
- **WHEN** `device.profiles.color(2)` is called
- **THEN** `/u/app/hc/2/colr` is read in chunks and decoded the same way

### Requirement: Write profile color via CBOR
`device.profiles.setColor(slot?, schema)` SHALL write a color/animation schema to the profile. With no slot, it uses the current profile (read via `/p/app/hcs`). The schema SHALL be passed through `hexify`, then `encodeCbor` (canonical), then written in 80-byte chunks via WRITE_SHORT to `/u/app/hc/{slot}/colr`, matching PuffcoBLE's `write_cbor_full`.

#### Scenario: Write color schema to current profile
- **WHEN** `device.profiles.setColor(null, { lamp: { name: 'solid', param: { color: ['#b700ff'] } } })` is called
- **THEN** the current profile index is read from `/p/app/hcs`, the schema is `hexify`-ed, canonically CBOR-encoded, and written in 80-byte chunks to `/u/app/hc/{slot}/colr`

#### Scenario: Write color schema to specific slot
- **WHEN** `device.profiles.setColor(3, { lamp: { name: 'solid', param: { color: ['#b700ff'] } } })` is called
- **THEN** the schema is written to `/u/app/hc/3/colr` without reading `/p/app/hcs`

### Requirement: Read full profile
`device.profiles.read(slot?)` SHALL return an object `{ name, tempF, timeS, color }` for the profile. With no slot, it uses the current profile's paths (`/p/app/thc/*`). With a slot, it uses `/u/app/hc/{slot}/*`.

#### Scenario: Read current profile
- **WHEN** `device.profiles.read()` is called
- **THEN** the result is `{ name: string, tempF: number, timeS: number, color: decodedSchema }` from the current profile paths

### Requirement: write_cbor_full chunked write primitive
The library SHALL expose `device.writeCborFull(path, obj, chunkSize?)` that CBOR-encodes the `hexify`-ed object and writes it in `chunkSize`-byte pieces (default 80) via WRITE_SHORT, incrementing the offset by the piece length each iteration.

#### Scenario: Chunked write
- **WHEN** `device.writeCborFull('/u/app/hc/0/colr', schema)` is called on a 200-byte CBOR blob
- **THEN** three WRITE_SHORT commands are issued at offsets 0, 80, 160 with the respective 80/80/40-byte pieces