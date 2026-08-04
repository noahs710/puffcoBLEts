import { describe, it, expect } from 'vitest';
import { getProductInfo } from './productInfo';

describe('paths/productInfo', () => {
  it('looks up by productCode 22 → Opal', () => {
    const info = getProductInfo({ productCode: 22 });
    expect(info).toBeDefined();
    expect(info!.marketingName).toBe('Opal');
    expect(info!.type).toBe('pikachu');
  });

  it('looks up by modelCode 4 → Guardian', () => {
    const info = getProductInfo({ modelCode: 4 });
    expect(info).toBeDefined();
    expect(info!.marketingName).toBe('Guardian');
  });

  it('looks up Pikachu OG by productCode 21', () => {
    const info = getProductInfo({ productCode: 21 });
    expect(info!.marketingName).toBe('OG');
    expect(info!.type).toBe('pikachu');
  });

  it('looks up Raichu OG by productCode 51', () => {
    const info = getProductInfo({ productCode: 51 });
    expect(info!.marketingName).toBe('OG');
    expect(info!.type).toBe('raichu');
  });

  it('looks up Peach Daybreak by productCode 81', () => {
    const info = getProductInfo({ productCode: 81 });
    expect(info!.marketingName).toBe('Daybreak');
    expect(info!.type).toBe('peach');
  });

  it('returns undefined for an unknown productCode', () => {
    expect(getProductInfo({ productCode: 999 })).toBeUndefined();
  });

  it('returns undefined for an unknown modelCode', () => {
    expect(getProductInfo({ modelCode: 999 })).toBeUndefined();
  });

  it('prefers productCode when both are given', () => {
    const info = getProductInfo({ productCode: 22, modelCode: 999 });
    expect(info!.marketingName).toBe('Opal');
  });

  it('returns undefined when neither is given', () => {
    expect(getProductInfo({})).toBeUndefined();
  });
});