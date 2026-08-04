## ADDED Requirements

### Requirement: Heat cycle control
The `device.heat` namespace SHALL expose `start()`, `stop()`, and `boost()` methods that issue mode commands on `/p/app/mc` with `HEAT_CYCLE_START` (7), `HEAT_CYCLE_ABORT` (8), and `HEAT_CYCLE_BOOST` (9) respectively.

#### Scenario: Start heat cycle
- **WHEN** `device.heat.start()` is called
- **THEN** a WRITE_SHORT command is issued to `/p/app/mc` with body bytes `[0x07]`

#### Scenario: Stop heat cycle
- **WHEN** `device.heat.stop()` is called
- **THEN** a WRITE_SHORT command is issued to `/p/app/mc` with body bytes `[0x08]`

#### Scenario: Boost heat cycle
- **WHEN** `device.heat.boost()` is called
- **THEN** a WRITE_SHORT command is issued to `/p/app/mc` with body bytes `[0x09]`

### Requirement: Lantern control
The `device.lantern` namespace SHALL expose `start()` and `stop()` methods that write to `/p/app/ltrn/cmd` with byte `0x01` (start) and `0x00` (stop).

#### Scenario: Start lantern
- **WHEN** `device.lantern.start()` is called
- **THEN** a WRITE_SHORT is issued to `/p/app/ltrn/cmd` with body `[0x01]`

#### Scenario: Stop lantern
- **WHEN** `device.lantern.stop()` is called
- **THEN** a WRITE_SHORT is issued to `/p/app/ltrn/cmd` with body `[0x00]`

### Requirement: LED brightness control
The `device.led` namespace SHALL expose `setBrightness({ base, mid, glass, logo })` that writes 4 bytes (base, mid, glass, logo, each 0-255) to `/u/app/ui/lbrt`.

#### Scenario: Set brightness
- **WHEN** `device.led.setBrightness({ base: 80, mid: 80, glass: 80, logo: 80 })` is called
- **THEN** a WRITE_SHORT is issued to `/u/app/ui/lbrt` with body `[80, 80, 80, 80]`

### Requirement: Stealth mode control
The `device.stealth` namespace SHALL expose `enable()`, `disable()`, and `isEnabled()` methods. `enable`/`disable` write `0x01`/`0x00` to `/u/app/ui/stlm`; `isEnabled` reads `/u/app/ui/stlm` as uint8 and returns true iff the value is 1.

#### Scenario: Enable stealth
- **WHEN** `device.stealth.enable()` is called
- **THEN** a WRITE_SHORT is issued to `/u/app/ui/stlm` with body `[0x01]`

#### Scenario: Stealth enabled check
- **WHEN** `device.stealth.isEnabled()` is called and the device returns `1`
- **THEN** the result is `true`

### Requirement: Power and system commands
The `device.power` namespace SHALL expose `sleep()`, `off()`, `showBattery()`, `showVersion()`, and `factoryReset()`. `sleep`/`off`/`showBattery`/`showVersion` issue mode commands on `/p/app/mc` with `SLEEP` (1), `MASTER_OFF` (0), `SHOW_BATTERY_LEVEL` (5), `SHOW_VERSION` (6) respectively. `factoryReset` writes `[0x01]` to `/p/app/facr`.

#### Scenario: Sleep
- **WHEN** `device.power.sleep()` is called
- **THEN** a WRITE_SHORT is issued to `/p/app/mc` with body `[0x01]`

#### Scenario: Power off
- **WHEN** `device.power.off()` is called
- **THEN** a WRITE_SHORT is issued to `/p/app/mc` with body `[0x00]`

#### Scenario: Factory reset
- **WHEN** `device.power.factoryReset()` is called
- **THEN** a WRITE_SHORT is issued to `/p/app/facr` with body `[0x01]`

#### Scenario: Show battery level
- **WHEN** `device.power.showBattery()` is called
- **THEN** a WRITE_SHORT is issued to `/p/app/mc` with body `[0x05]`

### Requirement: Send mode command primitive
The library SHALL expose a `sendModeCommand(command: ModeCommand)` primitive that writes a single byte to `/p/app/mc`, used by heat/power namespaces.

#### Scenario: Primitive available
- **WHEN** `device.sendModeCommand(MODE_COMMAND.HEAT_CYCLE_START)` is called
- **THEN** a WRITE_SHORT is issued to `/p/app/mc` with body `[0x07]`