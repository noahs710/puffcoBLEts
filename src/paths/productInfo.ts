// puffcoble-ts — ProductInfo lookup table.
//
// Faithful port of PuffcoBLE's `utils/product_info.py`. Static data
// only — no I/O, no globals. Maps hardware model codes (read from
// /p/sys/hw/mdcd) and product codes to marketing names.

export interface ProductInfo {
  type: string;
  productCode: number;
  modelCodes: readonly number[];
  marketingName: string;
}

const _PRODUCT_INFOS: readonly ProductInfo[] = [
  { type: 'pikachu', productCode: 21, modelCodes: [0, 21, 0xffffffff], marketingName: 'OG' },
  { type: 'pikachu', productCode: 22, modelCodes: [1, 22], marketingName: 'Opal' },
  { type: 'pikachu', productCode: 25, modelCodes: [2], marketingName: 'Indiglow' },
  { type: 'pikachu', productCode: 26, modelCodes: [4], marketingName: 'Guardian' },
  { type: 'raichu',  productCode: 51, modelCodes: [0, 0xffffffff], marketingName: 'OG' },
  { type: 'peach',   productCode: 71, modelCodes: [13], marketingName: 'Onyx' },
  { type: 'peach',   productCode: 72, modelCodes: [12], marketingName: 'Pearl' },
  { type: 'peach',   productCode: 74, modelCodes: [13, 15], marketingName: 'Desert' },
  { type: 'peach',   productCode: 75, modelCodes: [17], marketingName: 'Flourish' },
  { type: 'peach',   productCode: 78, modelCodes: [19], marketingName: 'Storm' },
  { type: 'peach',   productCode: 79, modelCodes: [13], marketingName: 'Onyx' },
  { type: 'peach',   productCode: 80, modelCodes: [12], marketingName: 'Pearl' },
  { type: 'peach',   productCode: 81, modelCodes: [23], marketingName: 'Daybreak' },
];

const _BY_PRODUCT_CODE: ReadonlyMap<number, ProductInfo> = new Map(
  _PRODUCT_INFOS.map((p) => [p.productCode, p]),
);

const _BY_MODEL_CODE = new Map<number, ProductInfo>();
for (const p of _PRODUCT_INFOS) {
  for (const mc of p.modelCodes) {
    if (!_BY_MODEL_CODE.has(mc)) _BY_MODEL_CODE.set(mc, p);
  }
}

export interface ProductInfoLookup {
  productCode?: number;
  modelCode?: number;
}

export function getProductInfo({ productCode, modelCode }: ProductInfoLookup): ProductInfo | undefined {
  if (productCode !== undefined) {
    const info = _BY_PRODUCT_CODE.get(productCode);
    if (info) return info;
  }
  if (modelCode !== undefined) {
    return _BY_MODEL_CODE.get(modelCode);
  }
  return undefined;
}