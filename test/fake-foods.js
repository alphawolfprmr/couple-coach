// Stand-ins for the two food databases, in their real reply formats.
const nu = (id, value) => ({ nutrientId: id, value }); const nut = (cal, p, c, f) => [nu(1008, cal), nu(1003, p), nu(1005, c), nu(1004, f)];
export const USDA = [
  { fdcId: 1, dataType: 'Branded', description: 'OLD FASHIONED OATS', brandOwner: 'Wal-Mart Stores, Inc.', brandName: 'GREAT VALUE', gtinUpc: '078742371047', servingSize: 40, servingSizeUnit: 'GRM', householdServingFullText: '0.5 cup', foodNutrients: nut(375, 12.5, 67.5, 6.25) },
  { fdcId: 2, dataType: 'Branded', description: 'OLD FASHIONED OATS', brandOwner: 'Wal-Mart Stores, Inc.', brandName: 'GREAT VALUE', gtinUpc: '078742000001', servingSize: 40, servingSizeUnit: 'g', householdServingFullText: '1/2 cup', foodNutrients: nut(375, 12.5, 67.5, 6.25) },
  { fdcId: 3, dataType: 'Branded', description: 'OATS & HONEY GRANOLA', brandName: 'GREAT VALUE', gtinUpc: '078742000002', servingSize: 55, servingSizeUnit: 'g', householdServingFullText: '2/3 cup', foodNutrients: nut(436, 9.1, 70.9, 14.5) },
  { fdcId: 4, dataType: 'Branded', description: 'BANANA CHIPS', brandName: 'SUNNY', servingSize: 30, servingSizeUnit: 'g', foodNutrients: nut(530, 2, 58, 33) },
  { fdcId: 5, dataType: 'Survey (FNDDS)', description: 'Banana, raw', foodNutrients: nut(97, 0.7, 23, 0.3), foodMeasures: [{ disseminationText: 'Quantity not specified', gramWeight: 126, rank: 9 }, { disseminationText: '1 banana', gramWeight: 126, rank: 1 }, { disseminationText: '1 cup, sliced', gramWeight: 150, rank: 2 }] },
  { fdcId: 6, dataType: 'Branded', description: 'BROKEN ROW', brandName: 'BANANA CO', foodNutrients: nut(9000, 0, 0, 0) },
];
const OFF = { '0012345678905': { product_name: 'Peanut Butter Creamy', brands: 'Jif, Smucker', serving_size: '2 Tbsp (33 g)', serving_quantity: '33', nutriments: { 'energy-kcal_100g': 576, proteins_100g: 21.2, carbohydrates_100g: 24.2, fat_100g: 48.5 } } };
export function foodReply(url, key, body) { // → [status, json]
  if (/foods\/search/.test(url)) { if (!/^GOODFOODKEY/.test(key || '')) return [403, { error: { code: 'API_KEY_INVALID' } }]; const q = String(body.query).toLowerCase(); const w = q.split(' '); const l = USDA.filter((x) => body.dataType.includes(x.dataType)).filter((x) => { const t = `${x.description} ${x.brandName || ''} ${x.gtinUpc || ''}`.toLowerCase(); return body.requireAllWords ? w.every((k) => t.includes(k)) : w.some((k) => t.includes(k)); }); return [200, { totalHits: l.length, foods: l }]; }
  if (/api\/v2\/product/.test(url)) { const c = /product\/(\d+)/.exec(url)[1]; return OFF[c] ? [200, { code: c, status: 1, product: OFF[c] }] : [404, { status: 0 }]; }
  return [200, { products: [{ code: '0078742371047', product_name: 'Old Fashioned Oats', brands: 'Great Value', serving_size: '0.5 cup (40 g)', serving_quantity: 40, nutriments: { 'energy-kcal_100g': 375, proteins_100g: 12.5, carbohydrates_100g: 67.5, fat_100g: 6.25 } }, { code: '1', product_name: 'No numbers', nutriments: {} }] }];
}
