// puffcoble-ts — Lorax protocol constants.
//
// Faithful port of PuffcoBLE's `src/puffcoble/puffco/constants.py`.
// All UUIDs, opcodes, and enums match the hardware-verified Python
// library. Filter constants (services, company id, name prefixes)
// are ported from peaksense's `puffcoFilters.ts` which extracted them
// from puffco.app console logs.

// ─── Service UUIDs ─────────────────────────────────────────────
export const LORAX_SERVICE = 'e276967f-ea8a-478a-a92e-d78f5dd15dd5';
export const PIKACHU_SERVICE = '06caf9c0-74d3-454f-9be9-e30cd999c17a';
export const PUP_SERVICE = '420b9b40-457d-4abe-a3bf-71609d79581b';
export const SILABS_OTA_SERVICE = '1d14d6ee-fd63-4fa1-bfa4-8f47b42119f0';

// ─── Lorax characteristics (on LORAX_SERVICE) ───────────────────
export const LORAX_CHARACTERISTIC = {
  VERSION: '05434bca-cc7f-4ef6-bbb3-b1c520b9800c',
  COMMAND: '60133d5c-5727-4f2c-9697-d842c5292a3c',
  REPLY:   '8dc5ec05-8f7d-45ad-99db-3fbde65dbd9c',
  EVENT:   '43312cd1-7d34-46ce-a7d3-0a98fd9b4cb8',
} as const;

// ─── Lorax opcodes ─────────────────────────────────────────────
// Frame on COMMAND is [seq:2 LE][op:1][...op-specific payload].
export const OP = {
  GET_ACCESS_SEED: 0x00,
  UNLOCK_ACCESS:   0x01,
  GET_LIMITS:      0x02,
  ACK_EVENTS:      0x03,
  READ_SHORT:      0x10,
  WRITE_SHORT:     0x11,
  STAT_SHORT:      0x12,
  UNLINK:          0x13,
  FILE_OPEN:       0x20,
  FILE_READ:       0x21,
  FILE_WRITE:      0x22,
  FILE_WATCH:      0x23,
  FILE_UNWATCH:    0x24,
  FILE_STAT:       0x25,
  FILE_CLOSE:      0x26,
  PRUNE_FILE_HANDLES: 0x27,
} as const;
export type OpCode = typeof OP[keyof typeof OP];

// ─── Mode commands (written to /p/app/mc as a single uint8) ─────
export const MODE_COMMAND = {
  MASTER_OFF: 0,
  SLEEP: 1,
  IDLE: 2,
  TEMP_SELECTION_BEGIN: 3,
  TEMP_SELECTION_END: 4,
  SHOW_BATTERY_LEVEL: 5,
  SHOW_VERSION: 6,
  HEAT_CYCLE_START: 7,
  HEAT_CYCLE_ABORT: 8,
  HEAT_CYCLE_BOOST: 9,
  FACTORY_TEST: 10,
  BONDING: 11,
} as const;
export type ModeCommand = typeof MODE_COMMAND[keyof typeof MODE_COMMAND];

// ─── Operating state (read from /p/app/stat/id) ────────────────
export const OPERATING_STATE = {
  INIT_MEMORY: 0,
  INIT_VERSION_DISP: 1,
  INIT_BATTERY_DISP: 2,
  MASTER_OFF: 3,
  SLEEP: 4,
  IDLE: 5,
  TEMP_SELECT: 6,
  HEAT_CYCLE_PREHEAT: 7,
  HEAT_CYCLE_ACTIVE: 8,
  HEAT_CYCLE_FADE: 9,
  VERSION_DISP: 10,
  BATTERY_DISP: 11,
  FACTORY_TEST: 12,
  BLE_BONDING: 13,
} as const;
export type OperatingState = typeof OPERATING_STATE[keyof typeof OPERATING_STATE];

// ─── Battery charge source ─────────────────────────────────────
export const BATTERY_CHARGE_SOURCE = {
  USB: 0,
  GENERIC_QI: 1,
  POWER_DOCK: 2,
  NONE: 3,
} as const;
export type BatteryChargeSource = typeof BATTERY_CHARGE_SOURCE[keyof typeof BATTERY_CHARGE_SOURCE];

// ─── Battery charge state (read from /p/bat/chg/stat) ─────────
export const BATTERY_CHARGE_STATE = {
  BULK: 0,
  TOPUP: 1,
  FULL: 2,
  TEMP_STOP: 3,
  DONE_DISCONNECTED: 4,
} as const;
export type BatteryChargeState = typeof BATTERY_CHARGE_STATE[keyof typeof BATTERY_CHARGE_STATE];

// ─── Chamber type (read from /p/htr/chmt) ──────────────────────
export const CHAMBER_TYPE = {
  NONE: 0,
  CLASSIC: 1,
  XL: 2,
  THREE_D: 3,
} as const;
export type ChamberType = typeof CHAMBER_TYPE[keyof typeof CHAMBER_TYPE];

// ─── Animation codes (LED feedback) ───────────────────────────
export const ANIMATION_CODE = {
  PRESERVE: 0,
  ALL_ON: 1,
  ALL_OFF: 2,
  BONDING_SUCCESSFUL: 3,
  CONNECT_SUCCESSFUL: 4,
  BREATHING: 5,
  RISING: 6,
  CIRCLING: 7,
  HEAT_CYCLE_ACTIVE: 8,
  TEMP_SELECT: 9,
  CHARGE_START: 10,
  CHARGING: 11,
  CHARGING_LOW: 12,
  IDLE_WAKEUP: 13,
  IDLE_TO_OFF: 14,
  HEAT_CYCLE_FADE: 15,
  STEALTH_ENGAGE: 16,
  STEALTH_DISENGAGE: 17,
  LOGO_ONLY: 18,
  FACTORY_RESET: 19,
  BONDING: 20,
  USER0: 240,
  USER1: 241,
  USER2: 242,
  USER3: 243,
  USER0_TO_1: 244,
  USER2_TO_3: 245,
  USER0_TO_3: 246,
  USER4: 247,
  USER5: 248,
  USER4_TO_5: 249,
} as const;
export type AnimationCode = typeof ANIMATION_CODE[keyof typeof ANIMATION_CODE];

// ─── Auth keys (base64). Disclosed publicly in puff-social/commons
//      and identical to PuffcoBLE's UnlockKeys.LORAX_KEY.
export const LORAX_KEY_B64 = 'ZMZFYlbyb1scoSc3pd1x+w==';
// The first/flat handshake key is exported for completeness but the
// Lorax handshake uses LORAX_KEY_B64 (the "second" key).
export const HANDSHAKE_KEY_B64 = 'FUrZc0WilhUBteT2JlCc+A==';