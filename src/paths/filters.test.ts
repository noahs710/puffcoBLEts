import { describe, it, expect } from 'vitest';
import {
  PUFFCO_SERVICES,
  PUFFCO_COMPANY_ID,
  PUFFCO_NAME_PREFIXES,
  buildPuffcoFilters,
} from './filters';

describe('paths/filters', () => {
  it('exposes 4 Puffco services', () => {
    expect(PUFFCO_SERVICES.length).toBe(4);
  });

  it('exposes company id 3075', () => {
    expect(PUFFCO_COMPANY_ID).toBe(3075);
  });

  it('exposes 94 name prefixes', () => {
    expect(PUFFCO_NAME_PREFIXES.length).toBe(94);
  });

  it('buildPuffcoFilters default has 4 service + 1 manufacturer + 94 namePrefix filters', () => {
    const filters = buildPuffcoFilters();
    const serviceFilters = filters.filter((f) => 'services' in f);
    const manufacturerFilters = filters.filter((f) => 'manufacturerData' in f);
    const namePrefixFilters = filters.filter((f) => 'namePrefix' in f);
    expect(serviceFilters.length).toBe(4);
    expect(manufacturerFilters.length).toBe(1);
    expect(namePrefixFilters.length).toBe(94);
  });

  it('buildPuffcoFilters with namePrefix produces exactly 1 namePrefix filter', () => {
    const filters = buildPuffcoFilters({ namePrefix: '000B57' });
    const namePrefixFilters = filters.filter((f) => 'namePrefix' in f);
    expect(namePrefixFilters.length).toBe(1);
    expect(namePrefixFilters[0]).toEqual({ namePrefix: '000B57' });
  });

  it('keeps the service and manufacturer filters even when namePrefix is targeted', () => {
    const filters = buildPuffcoFilters({ namePrefix: '000B57' });
    expect(filters.filter((f) => 'services' in f).length).toBe(4);
    expect(filters.filter((f) => 'manufacturerData' in f).length).toBe(1);
  });
});