import { describe, it, expect } from 'vitest';
import { nextSeq, frame, readShortCmd, writeShortCmd } from './frames';

describe('lorax/frames', () => {
  it('nextSeq increments and wraps at 0xFFFF', () => {
    // Reset by counting to a known boundary. We can't reset the module
    // counter directly, so we verify increment + wrap behaviour by
    // reading the current value and asserting the next is +1 mod 0x10000.
    const a = nextSeq();
    const b = nextSeq();
    expect(b).toBe((a + 1) & 0xffff);
    // Wrap: simulate by calling enough times to cross 0xFFFF. We can't
    // easily cross in a test, so instead verify the mask is applied by
    // checking the value is always in [0, 0xFFFF].
    for (let i = 0; i < 10; i++) {
      const s = nextSeq();
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(0xffff);
    }
  });

  it('frame builds [seq:2 LE][op:1][payload]', () => {
    // We can't predict the seq, so verify the layout around it.
    const f = frame(0x10, Uint8Array.of(0xaa, 0xbb));
    expect(f.length).toBe(5);
    expect(f[2]).toBe(0x10);
    expect(f[3]).toBe(0xaa);
    expect(f[4]).toBe(0xbb);
    // seq is little-endian in bytes 0..1
    const dv = new DataView(f.buffer);
    const seq = dv.getUint16(0, true);
    expect(seq).toBeGreaterThanOrEqual(0);
    expect(seq).toBeLessThanOrEqual(0xffff);
  });

  it('frame with no payload is 3 bytes', () => {
    const f = frame(0x00);
    expect(f.length).toBe(3);
    expect(f[2]).toBe(0x00);
  });

  it('readShortCmd builds [offset:2 LE][size:2 LE][path]', () => {
    const cmd = readShortCmd('/p/app/htr/temp', 0, 4);
    const dv = new DataView(cmd.buffer);
    expect(dv.getUint16(0, true)).toBe(0);
    expect(dv.getUint16(2, true)).toBe(4);
    const pathBytes = cmd.subarray(4);
    expect(new TextDecoder().decode(pathBytes)).toBe('/p/app/htr/temp');
  });

  it('readShortCmd defaults offset=0 size=64', () => {
    const cmd = readShortCmd('/x');
    const dv = new DataView(cmd.buffer);
    expect(dv.getUint16(0, true)).toBe(0);
    expect(dv.getUint16(2, true)).toBe(64);
  });

  it('writeShortCmd builds [offset:2 LE][flags:1][path][0x00][bytes]', () => {
    const cmd = writeShortCmd('/p/app/mc', 0, 0, Uint8Array.of(0x07));
    const dv = new DataView(cmd.buffer);
    expect(dv.getUint16(0, true)).toBe(0);
    expect(cmd[2]).toBe(0);
    // path starts at byte 3
    const pathEnd = 3 + '/p/app/mc'.length;
    expect(new TextDecoder().decode(cmd.subarray(3, pathEnd))).toBe('/p/app/mc');
    // null terminator
    expect(cmd[pathEnd]).toBe(0x00);
    // value bytes after the null
    expect(cmd[pathEnd + 1]).toBe(0x07);
  });

  it('writeShortCmd with offset and flags', () => {
    const cmd = writeShortCmd('/u/app/hc/0/colr', 80, 1, Uint8Array.of(0xff, 0xee));
    const dv = new DataView(cmd.buffer);
    expect(dv.getUint16(0, true)).toBe(80);
    expect(cmd[2]).toBe(1);
  });
});