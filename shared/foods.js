// Real foods from real databases, turned into one simple shape: numbers per 100 g (or ml), plus the ways people measure them.
import { uid } from './library.js';
const r1 = (v) => Math.round((Number(v) || 0) * 10) / 10; const n = (v) => { const x = parseFloat(v); return Number.isFinite(x) && x >= 0 ? x : 0; };
const SMALL = new Set(['and', 'with', 'in', 'of', 'the', 'or', 'a', 'no', 'from', 'for']);
export const nice = (t) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); if (!s) return ''; if (/[a-z]/.test(s) && !/\b[A-Z]{4,}\b/.test(s)) return s[0].toUpperCase() + s.slice(1); return s.toLowerCase().split(' ').map((w, i) => (i && SMALL.has(w) ? w : w.replace(/^[("']*[a-z]/, (c) => c.toUpperCase()).replace(/([-/&][a-z])/g, (c) => c.toUpperCase()))).join(' '); };
export const bareCode = (c) => String(c || '').replace(/\D/g, '').replace(/^0+/, '');
// Small cans carry a squeezed 8-digit code. This opens it back up to the full one.
export function fullCode(c) { const d = String(c || '').replace(/\D/g, ''); if (d.length !== 8 || !/^[01]/.test(d)) return d; const s = d[0], m = d.slice(1, 7), k = d[7], l = m[5]; const body = '012'.includes(l) ? `${m.slice(0, 2)}${l}0000${m.slice(2, 5)}` : l === '3' ? `${m.slice(0, 3)}00000${m.slice(3, 5)}` : l === '4' ? `${m.slice(0, 4)}00000${m[4]}` : `${m.slice(0, 5)}0000${l}`; const long = s + body; const sum = [...long].reduce((t, x, i) => t + +x * (i % 2 ? 1 : 3), 0); return (10 - (sum % 10)) % 10 === +k ? long + k : d; }
const ok = (p) => p.cal <= 950 && p.p <= 101 && p.c <= 101 && p.f <= 101 && (p.cal > 0 || p.p + p.c + p.f < 2);
const unitOf = (u) => (/^(ml|mlt|milliliter)/i.test(u || '') ? 'ml' : 'g');
const portion = (t) => nice(String(t || '').replace(/\((?:\d[^)]*)\)/g, '').replace(/\b0\.5\b/, '1/2').replace(/\b0?\.25\b/, '1/4').replace(/\b0\.33\d*\b/, '1/3').replace(/\b0\.67\d*\b|\b0\.66\d*\b/, '2/3').replace(/\b0\.75\b/, '3/4').replace(/\b1\.0+\b/, '1').toLowerCase()).replace(/^[A-Z]/, (c) => c).slice(0, 40);
export function fromUsda(x) {
  const v = (...ids) => { for (const id of ids) { const m = (x.foodNutrients || []).find((q) => q.nutrientId === id || q.nutrient?.id === id); const a = m && (m.value ?? m.amount); if (a !== undefined && a !== null) return n(a); } return null; };
  const p = v(1003) ?? 0, c = v(1005, 1050) ?? 0, f = v(1004, 1085) ?? 0; const cal = v(1008, 2048, 2047) ?? p * 4 + c * 4 + f * 9; const per = { cal: r1(cal), p: r1(p), c: r1(c), f: r1(f) }; if (!x.description || !ok(per)) return null;
  const u = unitOf(x.servingSizeUnit); const sizes = []; const g = n(x.servingSize); if (g > 0 && g < 2000) sizes.push({ l: portion(x.householdServingFullText) || '1 serving', g: r1(g) });
  for (const m of (x.foodMeasures || []).slice().sort((a, b) => (a.rank || 0) - (b.rank || 0))) { const w = n(m.gramWeight), l = portion(m.disseminationText); if (w > 0 && w < 2000 && l && !/not specified/i.test(l) && !sizes.some((s) => s.l === l) && sizes.length < 6) sizes.push({ l, g: r1(w) }); }
  const brand = x.dataType === 'Branded' ? nice(x.brandName || x.brandOwner || '') : ''; return { id: `u${x.fdcId}`, name: nice(x.description).slice(0, 80), brand: brand.slice(0, 40), code: bareCode(x.gtinUpc), u, per, sizes, src: 'USDA', plain: x.dataType !== 'Branded' };
}
export function fromOff(x) {
  const m = x?.nutriments || {}; const e = m['energy-kcal_100g'] ?? (m['energy_100g'] ? m['energy_100g'] / 4.184 : null); const name = x?.product_name_en || x?.product_name; if (!name || e === null || e === undefined) return null;
  const per = { cal: r1(e), p: r1(m.proteins_100g), c: r1(m.carbohydrates_100g), f: r1(m.fat_100g) }; if (!ok(per)) return null; const g = n(x.serving_quantity); const u = /ml|fl/i.test(x.serving_quantity_unit || (/\bml\b/i.test(x.serving_size || '') ? 'ml' : '')) ? 'ml' : 'g'; const l = portion(x.serving_size);
  return { id: `o${x.code}`, name: nice(name).slice(0, 80), brand: nice(String(x.brands || '').split(',')[0]).slice(0, 40), code: bareCode(x.code), u, per, sizes: g > 0 && g < 2000 ? [{ l: l && !/^[\d.]+ ?(g|ml|oz)?$/i.test(l) ? l : '1 serving', g: r1(g) }] : [], src: 'Open Food Facts', plain: false };
}
const words = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '').replace(/[^a-z0-9%]+/g, ' ').trim().split(' ').filter((w) => w && !SMALL.has(w)).map((w) => (w.length > 3 ? w.replace(/(?<!s)s$/, '') : w));
export function rank(list, q) { // best match first, plain foods ahead of brands when no brand was named
  const w = words(q); const seen = new Set(); return list.filter(Boolean).map((x, i) => { const nm = words(x.name), all = new Set([...nm, ...words(x.brand)]); const hit = w.filter((k) => all.has(k) || [...all].some((a) => k.length > 2 && a.startsWith(k))).length / Math.max(1, w.length); const extra = nm.filter((k) => !w.includes(k)).length; return { x, s: hit * 10 - Math.min(4, extra * 0.35) + (x.plain ? 1.6 : 0) + (x.plain && nm[0] === w[0] ? 0.8 : 0) + (x.sizes.length ? 0.4 : 0) - i * 0.01, hit }; })
    .filter((r) => r.hit >= 0.5).sort((a, b) => b.s - a.s).map((r) => r.x).filter((x) => { const k = `${words(x.brand).join(' ')}|${words(x.name).sort().join(' ')}|${Math.round(x.per.cal / 5)}|${Math.round(x.per.p)}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 25);
}
// ---- how much of it ----
export const units = (x) => [...x.sizes.map((s) => ({ ...s, k: s.l })), ...(x.u === 'ml' ? [{ k: 'ml', l: 'ml', g: 1 }, { k: 'fl oz', l: 'fl oz', g: 29.57 }] : [{ k: 'g', l: 'Grams', g: 1 }, { k: 'oz', l: 'Ounces', g: 28.35 }])];
export const amount = (t) => { const s = String(t || '').trim().replace(',', '.'); const m = /^(\d+)?\s*(\d+)\/(\d+)$/.exec(s); if (m) return +m[3] ? (+(m[1] || 0)) + +m[2] / +m[3] : 0; const v = parseFloat(s); return v > 0 && v < 10000 ? v : 0; };
export const portionOf = (per, g) => ({ cal: Math.round((per.cal * g) / 100), p: r1((per.p * g) / 100), c: r1((per.c * g) / 100), f: r1((per.f * g) / 100) });
export const amountText = (qty, unit, x) => { const g = Math.round(qty * unit.g * 10) / 10; const q = Math.round(qty * 100) / 100; return ['g', 'ml', 'oz', 'fl oz'].includes(unit.k) ? `${q} ${unit.k}` : `${q === 1 ? unit.l : `${q} × ${unit.l}`} (${g} ${x.u})`; };
export const entryOf = (x, qty, unit) => { const g = r1(qty * unit.g); const has = x.brand && words(x.brand).every((k) => words(x.name).includes(k)); return { id: uid(), name: `${x.brand && !has ? `${x.brand} ` : ''}${x.name}`.slice(0, 80), ...portionOf(x.per, g), amt: amountText(qty, unit, x), food: { per: x.per, u: x.u, sizes: x.sizes, g, k: unit.k, n: Math.round(qty * 1000) / 1000 } }; };
export function cleanFood(f) { // what's kept with a diary entry, so its amount can be changed later
  if (!f || !f.per) return null; const per = {}; for (const k of ['cal', 'p', 'c', 'f']) per[k] = Math.min(1000, r1(f.per[k])); return { per, u: f.u === 'ml' ? 'ml' : 'g', sizes: (Array.isArray(f.sizes) ? f.sizes : []).slice(0, 6).map((s) => ({ l: String(s?.l || '').slice(0, 40), g: Math.min(2000, r1(s?.g)) })).filter((s) => s.l && s.g), g: Math.min(20000, r1(f.g)), k: String(f.k || 'g').slice(0, 40), n: Math.min(10000, Math.round((Number(f.n) || 1) * 1000) / 1000) };
}
