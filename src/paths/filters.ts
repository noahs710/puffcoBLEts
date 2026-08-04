// puffcoble-ts — Puffco Web Bluetooth filters.
//
// Port of peaksense's `puffcoFilters.ts` — the service UUIDs, company
// id, and name prefixes extracted from puffco.app console logs. The
// single source of truth for `requestDevice()` filter construction.

export const PUFFCO_SERVICES = [
  'e276967f-ea8a-478a-a92e-d78f5dd15dd5', // Lorax
  '06caf9c0-74d3-454f-9be9-e30cd999c17a', // Pikachu
  '420b9b40-457d-4abe-a3bf-71609d79581b', // Pup
  '1d14d6ee-fd63-4fa1-bfa4-8f47b42119f0', // SilabsOta
];

export const PUFFCO_COMPANY_ID = 3075;

export const PUFFCO_NAME_PREFIXES = [
  '000B57', '003C84', '040D84', '048727', '04CD15', '04E3E5',
  '086BD7', '08B95F', '08DDEB', '0C2A6F', '0C4314', '0CAE5F',
  '0CEFF6', '142D41', '14B457', '187A3E', '1C34F1', '1CC089',
  '286847', '287681', '28DBA7', '2C1165', '30FB10', '3410F4',
  '3425B4', '38398F', '385B44', '385CFB', '3C2EF5', '403059',
  '44E2F8', '4C5BB3', '4C97A1', '50325F', '540F57', '583BC2',
  '588E81', '5C0272', '5CC7C1', '60A423', '60B647', '60EFAB',
  '680AE2', '6C5CB1', '6CFD22', '705464', '70AC08', '70C59C',
  '7CC6B6', '804B50', '842712', '842E14', '847127', '84B4DB',
  '84BA20', '84FD27', '881A14', '8C65A3', '8C6FB9', '8CF681',
  '9035EA', '90395E', '90AB96', '90FD9F', '943469', '94B216',
  '94DEB8', '94EC32', '980C33', 'A46DD4', 'A49E69', 'B0C7DE',
  'B43522', 'B43A31', 'B4E3F9', 'BC026E', 'BC33AC', 'C4D8C8',
  'CC86EC', 'CCCCCC', 'D0CF5E', 'D44867', 'D87A3B', 'DC8E95',
  'E0798D', 'E406BF', 'E8E07E', 'EC1BBD', 'ECF64C', 'F082C0',
  'F4B3B1', 'F84477', 'FC4D6A', 'F0AD4E',
];

export interface BuildPuffcoFiltersOptions {
  /** When set, the namePrefix fan-out is replaced with a single
   *  namePrefix filter for this prefix (used for the targeted
   *  reconnect chooser). */
  namePrefix?: string;
}

export function buildPuffcoFilters(opts: BuildPuffcoFiltersOptions = {}): Array<Record<string, unknown>> {
  const filters: Array<Record<string, unknown>> = [];

  for (const service of PUFFCO_SERVICES) {
    filters.push({ services: [service] });
  }

  filters.push({
    manufacturerData: [{ companyIdentifier: PUFFCO_COMPANY_ID }],
  });

  if (opts.namePrefix) {
    filters.push({ namePrefix: opts.namePrefix });
  } else {
    for (const prefix of PUFFCO_NAME_PREFIXES) {
      filters.push({ namePrefix: prefix });
    }
  }

  return filters;
}