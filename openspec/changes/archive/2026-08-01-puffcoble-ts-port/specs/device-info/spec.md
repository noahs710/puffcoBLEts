## ADDED Requirements

### Requirement: Get product info
`device.info.get()` SHALL read `/p/sys/hw/mdcd` as uint32 and return the `ProductInfo` from the path-registry's `getProductInfo({ modelCode })` lookup.

#### Scenario: Get product info
- **WHEN** `device.info.get()` is called and the device returns model code 22
- **THEN** the result has `marketingName: 'Opal'` and `type: 'pikachu'`

### Requirement: Get serial number
`device.info.serialNumber()` SHALL read `/p/sys/hw/ser` via READ_SHORT (125 bytes) and return the UTF-8-decoded string with trailing null bytes stripped.

#### Scenario: Read serial
- **WHEN** `device.info.serialNumber()` is called
- **THEN** a READ_SHORT is issued to `/p/sys/hw/ser` (offset 0, size 125) and the decoded string is returned

### Requirement: Get device name
`device.info.name()` SHALL read `/u/sys/name` via READ_SHORT (125 bytes) and return the UTF-8-decoded string with trailing null bytes stripped.

#### Scenario: Read name
- **WHEN** `device.info.name()` is called
- **THEN** a READ_SHORT is issued to `/u/sys/name` (offset 0, size 125) and the decoded string is returned

### Requirement: Get software version
`device.info.softwareVersion()` SHALL read `/p/sys/fw/ver` via READ_SHORT (125 bytes), take the first byte, and return `revisionNumberToString(firstByte)`.

#### Scenario: Read software version
- **WHEN** `device.info.softwareVersion()` is called and the first reply byte is 5
- **THEN** the result is `'E'`

### Requirement: Get bootloader version
`device.info.bootloaderVersion()` SHALL read `/p/sys/fw/bver` as uint8 (12 bytes) and return `revisionNumberToString(firstByte)`.

#### Scenario: Read bootloader version
- **WHEN** `device.info.bootloaderVersion()` is called and the first byte is 3
- **THEN** the result is `'C'`

### Requirement: Get uptime
`device.info.uptime()` SHALL read `/p/sys/uptm` via READ_SHORT (125 bytes) and return an array of numbers (the raw bytes).

#### Scenario: Read uptime
- **WHEN** `device.info.uptime()` is called
- **THEN** a READ_SHORT is issued to `/p/sys/uptm` and the byte array is returned

### Requirement: Get chamber type
`device.info.chamberType()` SHALL read `/p/htr/chmt` via READ_SHORT (1 byte) and return the `ChamberType` enum value.

#### Scenario: Read chamber type
- **WHEN** `device.info.chamberType()` is called and the device returns `2`
- **THEN** the result is `CHAMBER_TYPE.XL`

### Requirement: Get battery charge state
`device.info.batteryChargeState()` SHALL read `/p/bat/chg/stat` via READ_SHORT (1 byte) and return the `BatteryChargeState` enum value.

#### Scenario: Read charge state
- **WHEN** `device.info.batteryChargeState()` is called and the device returns `2`
- **THEN** the result is `BATTERY_CHARGE_STATE.FULL`

### Requirement: Get battery level
`device.info.batteryLevel()` SHALL read `/p/bat/cap` as float32 and return the value.

#### Scenario: Read battery level
- **WHEN** `device.info.batteryLevel()` is called
- **THEN** a READ_SHORT is issued to `/p/bat/cap` (4 bytes) and the float32 value is returned

### Requirement: Get operating state
`device.info.operatingState()` SHALL read `/p/app/stat/id` via READ_SHORT (1 byte) and return the `OperatingState` enum value.

#### Scenario: Read operating state
- **WHEN** `device.info.operatingState()` is called and the device returns `8`
- **THEN** the result is `OPERATING_STATE.HEAT_CYCLE_ACTIVE`

### Requirement: Get approx dabs remaining
`device.info.dabsRemaining()` SHALL read `/p/app/info/drem` as float32 (12 bytes) and return the int-truncated value.

#### Scenario: Read dabs remaining
- **WHEN** `device.info.dabsRemaining()` is called
- **THEN** a READ_SHORT is issued to `/p/app/info/drem` and the integer value is returned

### Requirement: Get dabs per day
`device.info.dabsPerDay()` SHALL read `/p/app/info/dpd` as float32 (12 bytes) and return the int-truncated value.

#### Scenario: Read dabs per day
- **WHEN** `device.info.dabsPerDay()` is called
- **THEN** a READ_SHORT is issued to `/p/app/info/dpd` and the integer value is returned

### Requirement: Get total dabs
`device.info.totalDabs()` SHALL read `/p/app/info/dtot` as uint32 (4 bytes) and return the value.

#### Scenario: Read total dabs
- **WHEN** `device.info.totalDabs()` is called
- **THEN** a READ_SHORT is issued to `/p/app/info/dtot` and the uint32 value is returned