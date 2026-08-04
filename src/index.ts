// puffcoble-ts — TypeScript Web Bluetooth library for Puffco Peak Pro / Proxy.
//
// Faithful port of github.com/Fr0st3h/PuffcoBLE. Public surface.

// ─── Entry points ─────────────────────────────────────────────
export { connect, connectLastKnown, type ConnectOptions } from './connect';
export { PuffcoDevice } from './device';

// ─── Errors ──────────────────────────────────────────────────
export {
  PuffcoError,
  PuffcoDeviceNotFound,
  PuffcoNotConnected,
  PuffcoAuthError,
  PuffcoTimeoutError,
  PuffcoReplyError,
  PuffcoWriteError,
  PuffcoUnsupportedBrowser,
} from './errors';

// ─── Lorax constants & enums ─────────────────────────────────
export {
  LORAX_SERVICE,
  PIKACHU_SERVICE,
  PUP_SERVICE,
  SILABS_OTA_SERVICE,
  LORAX_CHARACTERISTIC,
  OP,
  MODE_COMMAND,
  OPERATING_STATE,
  BATTERY_CHARGE_SOURCE,
  BATTERY_CHARGE_STATE,
  CHAMBER_TYPE,
  ANIMATION_CODE,
  LORAX_KEY_B64,
  HANDSHAKE_KEY_B64,
  type OpCode,
  type ModeCommand,
  type OperatingState,
  type BatteryChargeSource,
  type BatteryChargeState,
  type ChamberType,
  type AnimationCode,
} from './lorax/constants';

// ─── Codec ────────────────────────────────────────────────────
export { encodeValue, decodeValue, type LoraxType } from './lorax/codec';

// ─── Frames ──────────────────────────────────────────────────
export { frame, nextSeq, readShortCmd, writeShortCmd } from './lorax/frames';

// ─── Auth ────────────────────────────────────────────────────
export { authenticate, deriveAccessKey, getAccessSeedFrame, unlockAccessFrame } from './lorax/auth';

// ─── CBOR ────────────────────────────────────────────────────
export { encodeCbor, decodeCbor } from './cbor/codec';
export { hexify } from './cbor/hexify';
export { decodePuffcoJson } from './cbor/decode';
export { ulid26To16, ulid16ToStr } from './cbor/ulid';

// ─── Paths ───────────────────────────────────────────────────
export { PATH_REGISTRY, getPathInfo, type LoraxPathInfo } from './paths/registry';
export { getProductInfo, type ProductInfo } from './paths/productInfo';
export { revisionNumberToString } from './paths/revision';
export { buildPuffcoFilters, PUFFCO_SERVICES, PUFFCO_COMPANY_ID, PUFFCO_NAME_PREFIXES } from './paths/filters';

// ─── Bluefy (iOS Web Bluetooth) resilience ────────────────────
export {
  isBluefyBrowser,
  buildSimplifiedFilters,
  retryGattOp,
  GATT_RETRY_DELAYS_MS,
} from './bluefy';

// ─── Telemetry ───────────────────────────────────────────────
export {
  createTelemetryApi,
  DEFAULT_TELEMETRY_PATHS,
  type TelemetryApi,
  type TelemetrySnapshot,
  type TelemetryPath,
  type StreamOptions,
} from './telemetry/stream';