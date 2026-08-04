import { describe, it, expect } from 'vitest';
import {
  LORAX_SERVICE,
  LORAX_CHARACTERISTIC,
  OP,
  MODE_COMMAND,
  OPERATING_STATE,
  BATTERY_CHARGE_SOURCE,
  BATTERY_CHARGE_STATE,
  CHAMBER_TYPE,
  ANIMATION_CODE,
  LORAX_KEY_B64,
} from './constants';

describe('lorax/constants', () => {
  it('exposes the Lorax service UUID', () => {
    expect(LORAX_SERVICE).toBe('e276967f-ea8a-478a-a92e-d78f5dd15dd5');
  });

  it('exposes the four Lorax characteristic UUIDs', () => {
    expect(LORAX_CHARACTERISTIC.VERSION).toBe('05434bca-cc7f-4ef6-bbb3-b1c520b9800c');
    expect(LORAX_CHARACTERISTIC.COMMAND).toBe('60133d5c-5727-4f2c-9697-d842c5292a3c');
    expect(LORAX_CHARACTERISTIC.REPLY).toBe('8dc5ec05-8f7d-45ad-99db-3fbde65dbd9c');
    expect(LORAX_CHARACTERISTIC.EVENT).toBe('43312cd1-7d34-46ce-a7d3-0a98fd9b4cb8');
  });

  it('exposes opcodes matching PuffcoBLE', () => {
    expect(OP.GET_ACCESS_SEED).toBe(0);
    expect(OP.UNLOCK_ACCESS).toBe(1);
    expect(OP.GET_LIMITS).toBe(2);
    expect(OP.READ_SHORT).toBe(16);
    expect(OP.WRITE_SHORT).toBe(17);
    expect(OP.STAT_SHORT).toBe(18);
    expect(OP.FILE_OPEN).toBe(0x20);
    expect(OP.PRUNE_FILE_HANDLES).toBe(0x27);
  });

  it('exposes mode commands matching PuffcoBLE', () => {
    expect(MODE_COMMAND.MASTER_OFF).toBe(0);
    expect(MODE_COMMAND.SLEEP).toBe(1);
    expect(MODE_COMMAND.SHOW_BATTERY_LEVEL).toBe(5);
    expect(MODE_COMMAND.SHOW_VERSION).toBe(6);
    expect(MODE_COMMAND.HEAT_CYCLE_START).toBe(7);
    expect(MODE_COMMAND.HEAT_CYCLE_ABORT).toBe(8);
    expect(MODE_COMMAND.HEAT_CYCLE_BOOST).toBe(9);
    expect(MODE_COMMAND.BONDING).toBe(11);
  });

  it('exposes operating states matching PuffcoBLE', () => {
    expect(OPERATING_STATE.SLEEP).toBe(4);
    expect(OPERATING_STATE.IDLE).toBe(5);
    expect(OPERATING_STATE.HEAT_CYCLE_PREHEAT).toBe(7);
    expect(OPERATING_STATE.HEAT_CYCLE_ACTIVE).toBe(8);
    expect(OPERATING_STATE.HEAT_CYCLE_FADE).toBe(9);
  });

  it('exposes battery enums matching PuffcoBLE', () => {
    expect(BATTERY_CHARGE_SOURCE.USB).toBe(0);
    expect(BATTERY_CHARGE_SOURCE.NONE).toBe(3);
    expect(BATTERY_CHARGE_STATE.BULK).toBe(0);
    expect(BATTERY_CHARGE_STATE.FULL).toBe(2);
    expect(BATTERY_CHARGE_STATE.DONE_DISCONNECTED).toBe(4);
  });

  it('exposes chamber types matching PuffcoBLE', () => {
    expect(CHAMBER_TYPE.NONE).toBe(0);
    expect(CHAMBER_TYPE.CLASSIC).toBe(1);
    expect(CHAMBER_TYPE.XL).toBe(2);
    expect(CHAMBER_TYPE.THREE_D).toBe(3);
  });

  it('exposes animation codes matching PuffcoBLE', () => {
    expect(ANIMATION_CODE.PRESERVE).toBe(0);
    expect(ANIMATION_CODE.BREATHING).toBe(5);
    expect(ANIMATION_CODE.HEAT_CYCLE_ACTIVE).toBe(8);
    expect(ANIMATION_CODE.USER5).toBe(248);
  });

  it('exposes the disclosed LORAX_KEY', () => {
    expect(LORAX_KEY_B64).toBe('ZMZFYlbyb1scoSc3pd1x+w==');
  });
});