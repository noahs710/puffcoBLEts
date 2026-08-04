## ADDED Requirements

### Requirement: Lorax service and characteristic UUIDs exported
The library SHALL export the Lorax service UUID, the Pikachu/Pup/SilabsOta service UUIDs, and the four Lorax characteristic UUIDs (VERSION, COMMAND, REPLY, EVENT) as string constants, matching PuffcoBLE's `constants.py`.

#### Scenario: UUIDs available
- **WHEN** a caller imports the constants module
- **THEN** `LORAX_SERVICE`, `LORAX_CHARACTERISTIC.VERSION/COMMAND/REPLY/EVENT`, `PUP_SERVICE`, `PIKACHU_SERVICE`, `SILABS_OTA_SERVICE` are available

### Requirement: Lorax opcodes exported
The library SHALL export every Lorax opcode as a numeric constant: GET_ACCESS_SEED (0), UNLOCK_ACCESS (1), GET_LIMITS (2), ACK_EVENTS (3), READ_SHORT (0x10), WRITE_SHORT (0x11), STAT_SHORT (0x12), UNLINK (0x13), FILE_OPEN (0x20), FILE_READ (0x21), FILE_WRITE (0x22), FILE_WATCH (0x23), FILE_UNWATCH (0x24), FILE_STAT (0x25), FILE_CLOSE (0x26), PRUNE_FILE_HANDLES (0x27).

#### Scenario: Opcodes available
- **WHEN** a caller imports the constants module
- **THEN** `OP.READ_SHORT === 16` and `OP.WRITE_SHORT === 17`

### Requirement: Puffco enums exported
The library SHALL export the following enums as TS `const` objects with numeric values: `ModeCommands` (MASTER_OFF=0, SLEEP=1, IDLE=2, TEMP_SELECTION_BEGIN=3, TEMP_SELECTION_END=4, SHOW_BATTERY_LEVEL=5, SHOW_VERSION=6, HEAT_CYCLE_START=7, HEAT_CYCLE_ABORT=8, HEAT_CYCLE_BOOST=9, FACTORY_TEST=10, BONDING=11), `OperatingState` (0..13), `BatteryChargeSource` (USB=0, GENERIC_QI=1, POWER_DOCK=2, NONE=3), `BatteryChargeState` (BULK=0, TOPUP=1, FULL=2, TEMP_STOP=3, DONE_DISCONNECTED=4), `ChamberType` (NONE=0, CLASSIC=1, XL=2, THREE_D=3), `AnimationCode` (PRESERVE=0 through USER5=248).

#### Scenario: ModeCommands available
- **WHEN** a caller imports the constants module
- **THEN** `MODE_COMMAND.HEAT_CYCLE_START === 7` and `MODE_COMMAND.HEAT_CYCLE_ABORT === 8`

#### Scenario: OperatingState available
- **WHEN** a caller imports the constants module
- **THEN** `OPERATING_STATE.HEAT_CYCLE_ACTIVE === 8`

### Requirement: Path registry
The library SHALL export a `PATH_REGISTRY` array of `LoraxPathInfo` objects covering every path PuffcoBLE uses: device info paths (`/p/sys/hw/mdcd`, `/p/sys/hw/ser`, `/u/sys/name`, `/p/sys/fw/ver`, `/p/sys/fw/bver`, `/p/sys/uptm`), heater paths (`/p/htr/chmt`, `/p/app/htr/temp`), battery paths (`/p/bat/cap`, `/p/bat/chg/stat`), state paths (`/p/app/stat/id`), usage paths (`/p/app/info/drem`, `/p/app/info/dpd`, `/p/app/info/dtot`), command paths (`/p/app/mc`, `/p/app/ltrn/cmd`), UI paths (`/u/app/ui/lbrt`, `/u/app/ui/stlm`), profile paths (`/p/app/hcs`, `/p/app/thc/name`, `/p/app/thc/temp`, `/p/app/thc/time`, `/p/app/thc/colr`, `/u/app/hc/{slot}/name`, `/u/app/hc/{slot}/temp`, `/u/app/hc/{slot}/time`, `/u/app/hc/{slot}/colr`), and factory reset (`/p/app/facr`).

#### Scenario: Path lookup
- **WHEN** `getPathInfo('/p/app/htr/temp')` is called
- **THEN** the result is the `LoraxPathInfo` for the heater temperature path

### Requirement: ProductInfo lookup table
The library SHALL export a `getProductInfo({ productCode?, modelCode? })` function that returns a `ProductInfo` object (`{ type, productCode, modelCodes, marketingName }`) for every entry in PuffcoBLE's `_PRODUCT_INFOS` table: Pikachu OG (21), Opal (22), Indiglow (25), Guardian (26), Raichu OG (51), Peach Onyx (71), Pearl (72), Desert (74), Flourish (75), Storm (78), Onyx (79), Pearl (80), Daybreak (81).

#### Scenario: Lookup by product code
- **WHEN** `getProductInfo({ productCode: 22 })` is called
- **THEN** the result has `marketingName: 'Opal'` and `type: 'pikachu'`

#### Scenario: Lookup by model code
- **WHEN** `getProductInfo({ modelCode: 4 })` is called
- **THEN** the result has `marketingName: 'Guardian'`

#### Scenario: Unknown code
- **WHEN** `getProductInfo({ modelCode: 999 })` is called
- **THEN** the result is `undefined`

### Requirement: Revision number to string
The library SHALL export `revisionNumberToString(value)` that converts a Puffco firmware revision integer into its letter-string form (e.g. 1 → 'A', 2 → 'B', 0 → 'X*'), using the Crockford-like alphabet `ABCDEFGHJKMNPRTUVWXYZ`, matching PuffcoBLE's `PuffcoUtils.revision_number_to_string`.

#### Scenario: Revision 1
- **WHEN** `revisionNumberToString(1)` is called
- **THEN** the result is `'A'`

#### Scenario: Revision 0
- **WHEN** `revisionNumberToString(0)` is called
- **THEN** the result is `'X*'`

### Requirement: Puffco device filters exported
The library SHALL export `PUFFCO_SERVICES` (array of 4 service UUID strings), `PUFFCO_COMPANY_ID` (3075), `PUFFCO_NAME_PREFIXES` (array of 93 hex-string prefixes), and `buildPuffcoFilters({ namePrefix? })` returning the Web Bluetooth filter array, matching the constants peaksense extracted from puffco.app.

#### Scenario: Default filter set
- **WHEN** `buildPuffcoFilters()` is called
- **THEN** the result includes 4 service filters, 1 manufacturer-data filter, and 93 namePrefix filters

#### Scenario: Targeted namePrefix
- **WHEN** `buildPuffcoFilters({ namePrefix: '000B57' })` is called
- **THEN** the result includes 4 service filters, 1 manufacturer-data filter, and exactly 1 namePrefix filter for '000B57'