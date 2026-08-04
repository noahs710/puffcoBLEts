import { describe, it, expect } from 'vitest';
import {
  PuffcoError,
  PuffcoDeviceNotFound,
  PuffcoNotConnected,
  PuffcoAuthError,
  PuffcoTimeoutError,
  PuffcoReplyError,
  PuffcoWriteError,
  PuffcoUnsupportedBrowser,
} from './errors';

describe('errors', () => {
  it('every subclass extends PuffcoError and Error', () => {
    const classes = [
      PuffcoDeviceNotFound,
      PuffcoNotConnected,
      PuffcoAuthError,
      PuffcoTimeoutError,
      PuffcoReplyError,
      PuffcoWriteError,
      PuffcoUnsupportedBrowser,
    ];
    for (const Cls of classes) {
      const err = new Cls('msg');
      expect(err).toBeInstanceOf(PuffcoError);
      expect(err).toBeInstanceOf(Error);
    }
  });

  it('sets name to the subclass name', () => {
    expect(new PuffcoDeviceNotFound('m').name).toBe('PuffcoDeviceNotFound');
    expect(new PuffcoNotConnected().name).toBe('PuffcoNotConnected');
    expect(new PuffcoAuthError('m').name).toBe('PuffcoAuthError');
    expect(new PuffcoTimeoutError('m', 16, 42).name).toBe('PuffcoTimeoutError');
    expect(new PuffcoReplyError('m', 2, 16, 42).name).toBe('PuffcoReplyError');
    expect(new PuffcoWriteError('m').name).toBe('PuffcoWriteError');
    expect(new PuffcoUnsupportedBrowser().name).toBe('PuffcoUnsupportedBrowser');
  });

  it('PuffcoError carries optional cause', () => {
    const inner = new Error('inner');
    const err = new PuffcoAuthError('outer', inner);
    expect(err.cause).toBe(inner);
  });

  it('PuffcoTimeoutError carries opcode and seq', () => {
    const err = new PuffcoTimeoutError('timeout', 16, 0x1234);
    expect(err.opcode).toBe(16);
    expect(err.seq).toBe(0x1234);
  });

  it('PuffcoReplyError carries status, opcode, seq', () => {
    const err = new PuffcoReplyError('reply error', 2, 16, 0x5678);
    expect(err.status).toBe(2);
    expect(err.opcode).toBe(16);
    expect(err.seq).toBe(0x5678);
  });

  it('PuffcoNotConnected has a default message', () => {
    const err = new PuffcoNotConnected();
    expect(err.message).toBe('PuffcoDevice is not connected');
  });

  it('PuffcoUnsupportedBrowser has a default message', () => {
    const err = new PuffcoUnsupportedBrowser();
    expect(err.message).toBe('Web Bluetooth is not available in this browser');
  });
});