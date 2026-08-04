// puffcoble-ts — Path registry.
//
// Static registry of every Lorax path the library knows about.
// Port of PuffcoBLE's path usage across `puffcoble.py` (each get_*
// / set_* method references a specific path; we collect them here so
// the UI, the device layer, and the codec all agree on names and
// types).

export type LoraxNamespace = 'p' | 'u' | 'logv';
export type LoraxAccess = 'ro' | 'wo' | 'rw';

export interface LoraxPathInfo {
  /** Path string, e.g. "/p/app/htr/temp". Stable identifier within
   *  the library AND what the firmware expects on the wire. */
  name: string;
  /** Lorax wire type. */
  type: 'int8' | 'uint8' | 'int16' | 'uint16' | 'int32' | 'uint32' | 'int64' | 'uint64' | 'float32' | 'float64' | 'bool' | 'bytes' | 'string';
  access: LoraxAccess;
  namespace: LoraxNamespace;
  desc: string;
}

const STR = 'string' as const;
const U8 = 'uint8' as const;
const U32 = 'uint32' as const;
const F32 = 'float32' as const;
const BYTES = 'bytes' as const;

function makeHcPaths(): LoraxPathInfo[] {
  const out: LoraxPathInfo[] = [];
  const fields: Array<[string, LoraxPathInfo['type'], LoraxAccess, string]> = [
    ['name', STR, 'rw', 'Profile name (UTF-8, up to 16 bytes)'],
    ['temp', F32, 'rw', 'Profile setpoint temperature, float32 Celsius'],
    ['time', F32, 'rw', 'Profile session time, float32 seconds'],
    ['colr', BYTES, 'rw', 'Profile color/animation, CBOR-encoded'],
  ];
  for (let slot = 0; slot < 4; slot++) {
    for (const [field, type, access, desc] of fields) {
      out.push({
        name: `/u/app/hc/${slot}/${field}`,
        type,
        access,
        namespace: 'u',
        desc,
      });
    }
  }
  return out;
}

const RAW: LoraxPathInfo[] = [
  // Device info / hardware.
  { name: '/p/sys/hw/mdcd', type: U32, access: 'ro', namespace: 'p', desc: 'Hardware model code (uint32), used for product lookup' },
  { name: '/p/sys/hw/ser', type: STR, access: 'ro', namespace: 'p', desc: 'Device serial number (UTF-8 string)' },
  { name: '/u/sys/name', type: STR, access: 'rw', namespace: 'u', desc: 'User-facing device name' },
  { name: '/p/sys/fw/ver', type: BYTES, access: 'ro', namespace: 'p', desc: 'Firmware version bytes; first byte = revision number' },
  { name: '/p/sys/fw/bver', type: U8, access: 'ro', namespace: 'p', desc: 'Bootloader version bytes; first byte = revision number' },
  { name: '/p/sys/uptm', type: BYTES, access: 'ro', namespace: 'p', desc: 'Device uptime (raw bytes)' },

  // Heater / chamber.
  { name: '/p/htr/chmt', type: U8, access: 'ro', namespace: 'p', desc: 'Chamber type code (0=None, 1=Classic, 2=XL, 3=3D)' },
  { name: '/p/app/htr/temp', type: F32, access: 'ro', namespace: 'p', desc: 'Heater element temperature, float32 Celsius' },

  // Battery.
  { name: '/p/bat/cap', type: F32, access: 'ro', namespace: 'p', desc: 'Battery capacity, float32' },
  { name: '/p/bat/chg/stat', type: U8, access: 'ro', namespace: 'p', desc: 'Battery charge state (0=Bulk, 1=Topup, 2=Full, 3=TempStop, 4=Done)' },

  // Operating state.
  { name: '/p/app/stat/id', type: U8, access: 'ro', namespace: 'p', desc: 'Current operating state (OperatingState enum)' },

  // Usage info.
  { name: '/p/app/info/drem', type: F32, access: 'ro', namespace: 'p', desc: 'Approx dabs remaining (float32)' },
  { name: '/p/app/info/dpd', type: F32, access: 'ro', namespace: 'p', desc: 'Dabs per day average (float32)' },
  { name: '/p/app/info/dtot', type: U32, access: 'ro', namespace: 'p', desc: 'Total dabs lifetime (uint32)' },

  // Commands (write-only).
  { name: '/p/app/mc', type: U8, access: 'wo', namespace: 'p', desc: 'Mode command (single uint8 ModeCommand value)' },
  { name: '/p/app/ltrn/cmd', type: U8, access: 'wo', namespace: 'p', desc: 'Lantern command (1=start, 0=stop)' },
  { name: '/p/app/facr', type: U8, access: 'wo', namespace: 'p', desc: 'Factory reset trigger (write 1)' },

  // UI.
  { name: '/u/app/ui/lbrt', type: BYTES, access: 'rw', namespace: 'u', desc: 'LED brightness, 4 bytes (base, mid, glass, logo)' },
  { name: '/u/app/ui/stlm', type: U8, access: 'rw', namespace: 'u', desc: 'Stealth mode flag (0=off, 1=on)' },

  // Profile selection + current profile.
  { name: '/p/app/hcs', type: 'int8', access: 'rw', namespace: 'p', desc: 'Active profile index (0..3)' },
  { name: '/p/app/thc/name', type: STR, access: 'ro', namespace: 'p', desc: 'Current profile name' },
  { name: '/p/app/thc/temp', type: F32, access: 'ro', namespace: 'p', desc: 'Current profile temperature, float32 Celsius' },
  { name: '/p/app/thc/time', type: F32, access: 'ro', namespace: 'p', desc: 'Current profile time, float32 seconds' },
  { name: '/p/app/thc/colr', type: BYTES, access: 'ro', namespace: 'p', desc: 'Current profile color/animation, CBOR-encoded' },

  // Per-slot profile paths.
  ...makeHcPaths(),
];

export const PATH_REGISTRY: readonly LoraxPathInfo[] = RAW;

export function getPathInfo(name: string): LoraxPathInfo | undefined {
  return PATH_REGISTRY.find((p) => p.name === name);
}