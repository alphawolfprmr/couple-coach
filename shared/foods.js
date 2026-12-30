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
const plainName = (t) => String(t || '').replace(/,?\s*\b(NFS|NS as to [^,)]*)/gi, '').replace(/\s+,/g, ',').trim(); // the USDA's own shorthand, no use to anyone else
const portion = (t) => nice(String(t || '').replace(/,?\s*\bnfs\b/gi, '').replace(/\(no ice\)/i, '').replace(/\((?:\d[^)]*)\)/g, '').replace(/\b0\.5\b/, '1/2').replace(/\b0?\.25\b/, '1/4').replace(/\b0\.33\d*\b/, '1/3').replace(/\b0\.67\d*\b|\b0\.66\d*\b/, '2/3').replace(/\b0\.75\b/, '3/4').replace(/\b1\.0+\b/, '1').toLowerCase()).replace(/^[A-Z]/, (c) => c).slice(0, 40);
export function fromUsda(x) {
  const v = (...ids) => { for (const id of ids) { const m = (x.foodNutrients || []).find((q) => q.nutrientId === id || q.nutrient?.id === id); const a = m && (m.value ?? m.amount); if (a !== undefined && a !== null) return n(a); } return null; };
  const p = v(1003) ?? 0, c = v(1005, 1050) ?? 0, f = v(1004, 1085) ?? 0; const cal = v(1008, 2048, 2047) ?? p * 4 + c * 4 + f * 9; const per = { cal: r1(cal), p: r1(p), c: r1(c), f: r1(f) }; if (!x.description || !ok(per)) return null;
  const u = unitOf(x.servingSizeUnit); const sizes = []; const g = n(x.servingSize); if (g > 0 && g < 2000) sizes.push({ l: portion(x.householdServingFullText) || '1 serving', g: r1(g) });
  for (const m of (x.foodMeasures || []).slice().sort((a, b) => (a.rank || 0) - (b.rank || 0))) { const w = n(m.gramWeight), l = portion(m.disseminationText); if (w > 0 && w < 2000 && l && !/not specified/i.test(l) && !sizes.some((s) => s.l === l) && sizes.length < 6) sizes.push({ l, g: r1(w) }); }
  const brand = x.dataType === 'Branded' ? nice(x.brandName || x.brandOwner || '') : ''; return { id: `u${x.fdcId}`, name: nice(x.dataType === 'Branded' ? x.description : plainName(x.description)).slice(0, 80), brand: brand.slice(0, 40), code: bareCode(x.gtinUpc), u, per, sizes, src: 'USDA', plain: x.dataType !== 'Branded' };
}
export function fromOff(x) {
  const m = { ...(x?.nutriments || {}) }; const sq = n(x?.serving_quantity); if (m['energy-kcal_100g'] === undefined && !m['energy_100g'] && m['energy-kcal_serving'] !== undefined && sq > 0) for (const k of ['energy-kcal', 'proteins', 'carbohydrates', 'fat']) m[`${k}_100g`] = (n(m[`${k}_serving`]) / sq) * 100; // some only list one serving
  const e = m['energy-kcal_100g'] ?? (m['energy_100g'] ? m['energy_100g'] / 4.184 : null); const name = x?.product_name_en || x?.product_name; if (!name || e === null || e === undefined) return null;
  const per = { cal: r1(e), p: r1(m.proteins_100g), c: r1(m.carbohydrates_100g), f: r1(m.fat_100g) }; if (!ok(per)) return null; const g = n(x.serving_quantity); const u = /ml|fl/i.test(x.serving_quantity_unit || (/\bml\b/i.test(x.serving_size || '') ? 'ml' : '')) ? 'ml' : 'g'; const l = portion(x.serving_size);
  return { id: `o${x.code}`, name: nice(name).slice(0, 80), brand: nice(String(Array.isArray(x.brands) ? x.brands[0] || '' : x.brands || '').split(',')[0]).slice(0, 40), code: bareCode(x.code), u, per, sizes: g > 0 && g < 2000 ? [{ l: l && !/^[\d.]+ ?(g|ml|oz)?$/i.test(l) ? l : '1 serving', g: r1(g) }] : [], src: 'Open Food Facts', plain: false };
}
const words = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '').replace(/[^a-z0-9%]+/g, ' ').trim().split(' ').filter((w) => w && !SMALL.has(w)).map((w) => (w.length > 3 ? w.replace(/(?<!s)s$/, '') : w));
const has = (x, all, k) => all.has(k) || (k.length > 2 && [...all].some((a) => a.startsWith(k)));
const bag = (x) => new Set([...words(x.name), ...words(x.brand)]);
// The words nothing matched, usually a brand. When there are any, it's worth looking somewhere else too.
export const unmet = (list, q) => { const w = words(q); const best = list.map((x) => { const b = bag(x); return w.filter((k) => !has(x, b, k)); }).sort((a, b) => a.length - b.length)[0]; return best || w; };
export function rank(list, q) { // best match first. A rare word like a brand name counts for much more than "protein" or "powder"
  const l = list.filter(Boolean), w = words(q), bags = l.map(bag); const df = w.map((k) => bags.filter((b, i) => has(l[i], b, k)).length); const wt = w.map((_, i) => 0.4 + Math.log(1 + l.length / (1 + df[i]))), sum = wt.reduce((a, b) => a + b, 0) || 1; const seen = new Set();
  return l.map((x, i) => { const nm = words(x.name); const got = w.map((k) => has(x, bags[i], k)); const hit = got.reduce((t, g, j) => t + (g ? wt[j] : 0), 0) / sum; const extra = nm.filter((k) => !w.some((q1) => k.startsWith(q1))); const raw = x.plain && extra.every((k) => ['raw', 'fresh', 'whole', 'plain'].includes(k)); return { x, hit, n: got.filter(Boolean).length, s: hit * 10 - Math.min(4, extra.length * 0.35) + (x.plain ? 1.2 : 0) + (x.plain && nm[0] === w[0] ? 0.8 : 0) + (raw ? 1.5 : 0) + (x.sizes.length ? 0.6 : 0) - i * 0.01 }; })
    .filter((r) => r.n / Math.max(1, w.length) >= 0.5).sort((a, b) => b.s - a.s).map((r) => r.x).filter((x) => { const nm = words(x.name).filter((k) => !words(x.brand).includes(k)).sort().join(' '); const k = x.plain ? `|${nm}` : `${words(x.brand).join(' ')}|${nm}|${Math.round(x.per.cal / 5)}|${Math.round(x.per.p)}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 25);
}
// ---- foods people add themselves, from a label ----
export function ownFood({ id, name, brand, code, serving, size, u, cal, p, c, f, ...rest }) { const w = n(size), each = !(w > 0), g = each ? 100 : w; if (!String(name || '').trim()) return null; const k = 100 / g; const r2 = (v) => Math.round(n(v) * k * 100) / 100; const l = String(serving || '').trim().slice(0, 40).replace(/^1 (?=[a-z])/i, each ? '' : '1 '); return { id: id || `m${uid()}`, name: String(name).trim().slice(0, 80).replace(/^\p{Ll}/u, (x) => x.toUpperCase()), brand: String(brand || '').trim().slice(0, 40), code: bareCode(code), u: each ? 'each' : u === 'ml' ? 'ml' : 'g', per: { cal: r2(cal), p: r2(p), c: r2(c), f: r2(f) }, sizes: [{ l: l || (each ? 'serving' : '1 serving'), g: r1(g) }], src: 'Yours', plain: false, ...(rest.n ? { n: rest.n } : {}), ...(rest.o ? { o: rest.o } : {}), ...(rest.m ? { m: rest.m } : {}) }; } // no weight on the label is fine: it's counted by the serving
export const MAX_OWN = 1200;
export const cleanOwn = (l) => (Array.isArray(l) ? l : []).slice(0, MAX_OWN).map((x) => { const f = cleanFood({ ...x, g: 100 }); if (!f || !x.name) return null; const st = x.start && Number(x.start.n) > 0 ? { n: Math.min(10000, Math.round(Number(x.start.n) * 1000) / 1000), k: String(x.start.k || '').slice(0, 40) } : null; return { id: String(x.id || uid()).slice(0, 16), name: String(x.name).slice(0, 80), brand: String(x.brand || '').slice(0, 40), code: bareCode(x.code).slice(0, 14), u: f.u, per: f.per, sizes: f.sizes, src: 'Yours', plain: false, ...(x.n > 0 ? { n: Math.min(99999, Math.round(x.n)) } : {}), ...(st ? { start: st } : {}), ...(['mfp', 'scan'].includes(x.o) ? { o: x.o } : {}), ...(['b', 'l', 'd', 's'].includes(x.m) ? { m: x.m } : {}) }; }).filter(Boolean);
// The amount to offer first: what they usually have, or one serving.
export const usual = (x) => { const l = units(x); const u = x.start && l.find((q) => q.k === x.start.k); return u ? { n: x.start.n, unit: u } : { n: l[0].g === 1 ? 100 : 1, unit: l[0] }; };
export const cleanMeals = (l) => (Array.isArray(l) ? l : []).slice(0, 150).map((m) => ({ id: String(m?.id || uid()).slice(0, 16), name: String(m?.name || 'My meal').trim().slice(0, 60) || 'My meal', ...(['b', 'l', 'd', 's'].includes(m?.m) ? { m: m.m } : {}), ...(m?.n > 0 ? { n: Math.min(99999, Math.round(m.n)) } : {}), ...(m?.shared ? { shared: true } : {}), ...(m?.k > 0 && m.k !== 1 ? { k: Math.min(20, Math.max(0.01, Math.round(m.k * 1000) / 1000)) } : {}), items: (Array.isArray(m?.items) ? m.items : []).slice(0, 40).map((e) => ({ name: String(e?.name || 'Food').slice(0, 80), cal: Math.min(20000, Math.max(0, Math.round(Number(e?.cal) || 0))), p: r1(Math.max(0, e?.p)), c: r1(Math.max(0, e?.c)), f: r1(Math.max(0, e?.f)), ...(e?.amt ? { amt: String(e.amt).slice(0, 60) } : {}), ...(cleanFood(e?.food) ? { food: cleanFood(e.food) } : {}) })) })).filter((m) => m.items.length);
export const mealSum = (m) => m.items.reduce((s, e) => ({ cal: s.cal + e.cal, p: s.p + e.p, c: s.c + e.c, f: s.f + e.f }), { cal: 0, p: 0, c: 0, f: 0 });
export const scaled = (e, k) => { if (k === 1) return e; const o = { ...e, cal: Math.round(e.cal * k), p: r1(e.p * k), c: r1(e.c * k), f: r1(e.f * k) }; if (e.food) { const u = units(e.food).find((x) => x.k === e.food.k); const q = Math.round(e.food.n * k * 1000) / 1000; o.food = { ...e.food, n: q, g: r1(e.food.g * k) }; o.amt = u ? amountText(q, u, e.food) : e.amt; } else o.amt = e.amt && !/ of it$/.test(e.amt) ? `${part(k)} × ${e.amt}` : `${part(k)} of it`; return o; };
export const mineFor = (list, q) => { const w = words(q); return w.length ? (list || []).filter((x) => { const b = bag(x); return w.every((k) => has(x, b, k)); }) : []; };
// ---- how much of it ----
export const units = (x) => [...x.sizes.map((s) => ({ ...s, k: s.l })), ...(x.u === 'each' ? [] : x.u === 'ml' ? [{ k: 'ml', l: 'ml', g: 1 }, { k: 'fl oz', l: 'fl oz', g: 29.57 }] : [{ k: 'g', l: 'Grams', g: 1 }, { k: 'oz', l: 'Ounces', g: 28.35 }])];
export const amount = (t) => { const s = String(t || '').trim().replace(',', '.'); const m = /^(\d+)?\s*(\d+)\/(\d+)$/.exec(s); if (m) return +m[3] ? (+(m[1] || 0)) + +m[2] / +m[3] : 0; const v = parseFloat(s); return v > 0 && v < 10000 ? v : 0; };
export const portionOf = (per, g) => ({ cal: Math.round((per.cal * g) / 100), p: r1((per.p * g) / 100), c: r1((per.c * g) / 100), f: r1((per.f * g) / 100) });
export const amountText = (qty, unit, x) => { const g = Math.round(qty * unit.g * 10) / 10; const q = Math.round(qty * 100) / 100; const bare = !/^\d/.test(unit.l); if (x.u === 'each') return bare ? `${q} ${unit.l}` : q === 1 ? unit.l : `${q} × ${unit.l}`; return ['g', 'ml', 'oz', 'fl oz'].includes(unit.k) ? `${q} ${unit.k}` : bare ? `${q} ${unit.l} (${g} ${x.u})` : `${q === 1 ? unit.l : `${q} × ${unit.l}`} (${g} ${x.u})`; };
export const fullName = (x) => `${x.brand && !words(x.brand).every((k) => words(x.name).includes(k)) ? `${x.brand} ` : ''}${x.name}`.slice(0, 80);
export const entryOf = (x, qty, unit) => { const g = r1(qty * unit.g); return { id: uid(), name: fullName(x), ...portionOf(x.per, g), amt: amountText(qty, unit, x), food: { per: x.per, u: x.u, sizes: x.sizes, g, k: unit.k, n: Math.round(qty * 1000) / 1000 } }; };
export function cleanFood(f) { // what's kept with a diary entry, so its amount can be changed later
  if (!f || !f.per) return null; const per = {}; for (const k of ['cal', 'p', 'c', 'f']) per[k] = Math.min(100000, Math.round((Number(f.per[k]) || 0) * 100) / 100); return { per, u: ['ml', 'each'].includes(f.u) ? f.u : 'g', sizes: (Array.isArray(f.sizes) ? f.sizes : []).slice(0, 6).map((s) => ({ l: String(s?.l || '').slice(0, 40), g: Math.min(2000, r1(s?.g)) })).filter((s) => s.l && s.g), g: Math.min(20000, r1(f.g)), k: String(f.k || 'g').slice(0, 40), n: Math.min(10000, Math.round((Number(f.n) || 1) * 1000) / 1000) };
}

// Five store brands of the same oats are one food to the person looking for oats. A brand they asked for by name always stays on its own.
export function fold(list, q) {
  const w = words(q); const nm = (x) => words(x.name).filter((k) => !words(x.brand).includes(k)).sort().join(' '); const g = (x) => { const u = usual(x); return u.n * u.unit.g; }; const near = (a, b, k, min) => Math.abs(a - b) <= Math.max(min, Math.max(a, b) * k); const out = [];
  for (const x of list) { const name = nm(x); if (!x.per.cal && list.some((y) => y.per.cal > 20 && nm(y) === name)) continue; // a blank label, sent in with no numbers
    const own = x.plain || !x.brand || words(x.brand).some((k) => w.includes(k)); const o = !own && out.find((y) => !y.own && y.name === name && near(y.x.per.cal, x.per.cal, 0.04, 4) && near(y.x.per.p, x.per.p, 0.1, 1.5) && near(y.x.per.c, x.per.c, 0.1, 2) && near(y.x.per.f, x.per.f, 0.15, 1.5) && near(g(y.x), g(x), 0.1, 2)); if (o) o.n++; else out.push({ x, name, own, n: 1 }); }
  return out.map(({ x, n: k }) => (k > 1 ? { ...x, brand: '', also: k } : x));
}
// What this person usually has at this meal, best guess first: saved meals and single foods in one list. A meal logged whole counts as the meal, not as its parts.
export function usuals(data, slot, max = Infinity) { // all of them by default: search looks through this list, so nothing may fall off the end
  const low = (t) => t.toLowerCase().trim(); const all = {}; const put = (k, row, here, any) => { const o = (all[k] ||= { ...row, here: 0, any: 0 }); o.here += here; o.any += any; return o; };
  const theirs = data.partner?.meals || [], meals = [...(data.meals || []), ...theirs]; for (const m of meals) { const k = theirs.includes(m) ? 0.5 : m.n || 1; put(`meal ${m.id}`, { kind: 'meal', meal: m, name: m.name }, m.m === slot ? k : 0, k); }
  const inside = {}; for (const m of meals) for (const e of m.items) inside[low(e.name)] = (inside[low(e.name)] || 0) + (m.n || 1); // times it was only there as part of a meal
  for (const x of data.myFoods || []) { const k = low(fullName(x)), alone = Math.max(0, (x.n || 0) - (inside[k] || 0)); /* added but not eaten yet: findable, never "usual" */ put(k, { kind: 'food', food: x, name: x.name }, x.m === slot ? alone : 0, alone); }
  for (const d of Object.keys(data.food || {}).sort()) for (const s of ['b', 'l', 'd', 's', '']) { let l = (data.food[d]?.entries || []).filter((e) => (e.m || '') === s); const here = s === slot ? 4 : 0;
    for (const m of [...meals].sort((a, b) => b.items.length - a.items.length)) { if (m.items.length < 2) continue; const names = l.map((e) => low(e.name)); if (!m.items.every((e) => names.includes(low(e.name)))) continue; const o = put(`meal ${m.id}`, {}, here, 4); o.last = d; const left = m.items.map((e) => low(e.name)); l = l.filter((e) => { const i = left.indexOf(low(e.name)); if (i < 0) return true; left.splice(i, 1); return false; }); }
    for (const e of l) { const o = put(low(e.name), { kind: 'entry', name: e.name }, here, 4); o.entry = e; o.last = d; } }
  for (const e of data.favs || []) { const o = put(low(e.name), { kind: 'entry', name: e.name }, 6, 6); o.entry = e; }
  return Object.values(all).sort((a, b) => b.here - a.here || b.any - a.any || (b.last || '').localeCompare(a.last || '')).slice(0, max);
}

// What the other person in the house may see: the food and what's on its label. Never how much, how often or when someone had it.
export const homeFoods = (list) => (list || []).filter((x) => x.o !== 'mfp' || x.n >= 2).map(({ id, name, brand, code, u, per, sizes }) => ({ id: `h${id}`, name, brand, code, u, per, sizes, src: 'Home', plain: false }));
export const homeMeals = (list) => (list || []).filter((m) => m.shared).map(({ id, name, m, items }) => ({ id: `h${id}`, name, ...(m ? { m } : {}), items }));

// 0.25 reads as ¼
export const part = (k) => { const w = Math.floor(k + 0.005), f = k - w; const hit = [[0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾']].find(([v]) => Math.abs(f - v) < 0.012); return hit ? `${w || ''}${hit[1]}` : String(Math.round(k * 100) / 100); };
// Something logged with only its totals, such as a dish Coach estimated, can still be had in any amount.
export const asFood = (e) => e.food || { per: { cal: e.cal, p: e.p, c: e.c, f: e.f }, u: 'each', sizes: [{ l: 'portion', g: 100 }], g: 100, k: 'portion', n: 1 };

// Scanning a whole cupboard: what a barcode means for the foods someone already has.
export const ownByCode = (list, code) => { const c = bareCode(fullCode(code)); return c ? (list || []).find((f) => f.code === c) || null : null; };
export function stock(list, x, code) { // → [the new list, the food as it is kept]
  const c = bareCode(fullCode(code || x.code)); const twin = (list || []).find((f) => !f.code && fullName(f).toLowerCase() === fullName(x).toLowerCase()); if (twin) { const f = { ...twin, code: c }; return [list.map((y) => (y === twin ? f : y)), f]; } // the same food without its barcode, such as one from an old diary
  const f = { id: `m${uid()}`, name: x.name, brand: x.brand || '', code: c, u: x.u, per: x.per, sizes: x.sizes, src: 'Yours', plain: false, o: 'scan' }; return [[f, ...(list || [])], f];
}
