// Reads the printable diary from MyFitnessPal's website, as copied or saved by its owner. Fixed rules only, on the phone, so every number is copied and nothing is sent anywhere to be read.
import { bareCode } from './foods.js';
import { uid } from './library.js';
const MON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100; const num = (t) => (t === '--' ? 0 : parseFloat(String(t).replace(/,/g, '')) || 0);
const VAL = String.raw`(?:-?[\d,]+(?:\.\d+)?\s?(?:mg|g|mcg|%)?|--)`; const ROW = new RegExp(`^(.*?)[\\t ]+(-?[\\d,]+)((?:[\\t ]+${VAL})+)$`);
const mealOf = (t) => (/break|morning/i.test(t) ? 'b' : /lunch|noon/i.test(t) ? 'l' : /dinner|supper|evening/i.test(t) ? 'd' : 's');
const COLS = [['cal', /^calor/i], ['c', /^carb/i], ['f', /^fat/i], ['p', /^prot/i]];
const blank = (t) => { let s = t, w; do { w = s; s = s.replace(/\([^()]*\)/g, (m) => '\u0001'.repeat(m.length)); } while (s !== w); return s; };
// "Russet potato, baked, 198 g" → the food, how much, and in what
export function splitAmount(t) {
  const s = String(t).replace(/\s+/g, ' ').trim(); const m = /^(.*), ((?:\d+ )?\d+\/\d+|[\d,]*\.?\d+)\s+([^\d\s].*)$/.exec(blank(s)); if (!m) return null; const at = m[1].length, tail = s.slice(at + 2), q = m[2]; const fr = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(q); const n = fr ? +(fr[1] || 0) + fr[2] / fr[3] : num(q); if (!(n > 0)) return null; return { name: s.slice(0, at), n, unit: unitName(tail.slice(q.length).trim()) };
}
function unitName(t) { let u = t.replace(/\(s\)/gi, '').replace(/\s+/g, ' ').trim(); u = u.replace(/^(.+?) 1 \1$/i, '$1'); const low = u.toLowerCase(); if (/^(g|gram|grams|gr)\b\.?/.test(low)) return 'g'; if (/^(fl\.? ?oz|fluid ounces?)\b/.test(low)) return 'fl oz'; if (/^(oz|ounces?)\b\.?/.test(low)) return 'oz'; if (/^(ml|milliliters?)\b/.test(low)) return 'ml'; if (/^(lbs?|pounds?)\b/.test(low)) return 'lb'; return low.replace(/^(tablespoons?|tbsps?)\b\.?/, 'tbsp').replace(/^(teaspoons?|tsps?)\b\.?/, 'tsp').replace(/^cups\b/, 'cup').replace(/^(slice|piece|scoop|serving|cake|bar|egg)s\b/, '$1').slice(0, 36); }
const G = { g: 1, oz: 28.35, lb: 453.6 }, ML = { ml: 1, 'fl oz': 29.57 };
// "Skittles - Skittles - Original" says it twice. So do a lot of them.
export function foodName(t) { const parts = String(t).replace(/\s+/g, ' ').trim().split(' - ').map((x) => x.trim()).filter(Boolean); const out = []; for (const p of parts) { if (out.length && /^\d[\d./ ]*(cup|oz|g|tbsp|tsp|serving|slice)s?$/i.test(p)) continue; const prev = out.at(-1); if (prev && p.toLowerCase().startsWith(prev.toLowerCase())) out[out.length - 1] = p; else if (!out.some((o) => o.toLowerCase() === p.toLowerCase())) out.push(p); } return out.join(' ').replace(/^./, (c) => c.toUpperCase()).slice(0, 80); }

export function readDiary(text) {
  const days = {}; let date = null, cols = null, meal = 's', held = null, tabbed = false, on = false; let bad = 0;
  for (const raw of String(text || '').replace(/\u00a0/g, ' ').split(/\r?\n/)) {
    const l = raw.replace(/[ ]+$/g, '').replace(/^[ \t]+/, ''); if (!l.trim()) continue; const d = /^(?:\w+,? )?([A-Z][a-z]+) (\d{1,2}), (20\d\d)$/.exec(l.trim());
    if (d && MON.includes(d[1].toLowerCase())) { date = `${d[3]}-${String(MON.indexOf(d[1].toLowerCase()) + 1).padStart(2, '0')}-${d[2].padStart(2, '0')}`; days[date] = { items: [], total: null }; on = false; held = null; meal = 's'; continue; }
    if (/^foods\b/i.test(l)) { const names = l.split(/\t+|\s{2,}|\s(?=[A-Z])/).map((x) => x.trim()).filter(Boolean).slice(1); cols = COLS.map(([k, r]) => [k, names.findIndex((n) => r.test(n))]); on = !!date; continue; } if (/^(exercises?|cardiovascular|strength training|notes|food notes|exercise notes)\b/i.test(l) && !ROW.test(l)) { on = false; continue; } if (!on || !cols) continue;
    const m = ROW.exec(l.trim()); if (!m) { held = l.trim(); tabbed = /\t/.test(raw); if (/^(breakfast|lunch|dinner|snacks?|supper)$/i.test(held)) { meal = mealOf(held); held = null; } continue; }
    const vals = [m[2], ...m[3].trim().split(/[\t ]+(?=-|\d)/)].map((x) => x.trim()); const v = Object.fromEntries(cols.map(([k, i]) => [k, i < 0 ? 0 : Math.max(0, num(vals[i] ?? '--'))]));
    if (/^totals?\b/i.test(m[1])) { days[date].total = v; on = false; held = null; continue; }
    let q = splitAmount(m[1]); if (held) { if (!q || (!tabbed && (/^[^A-Z]/.test(m[1]) || held.split(' ').length > 4))) q = splitAmount(`${held} ${m[1]}`); else meal = mealOf(held); held = null; } if (!q) { bad++; continue; } days[date].items.push({ ...q, name: foodName(q.name), m: meal, ...v }); // a name too long for its line carries on to the next
  }
  for (const k in days) if (!days[k].items.length) delete days[k]; const list = Object.values(days); return { days, skipped: bad, off: Object.entries(days).filter(([, x]) => x.total && Math.abs(x.items.reduce((s, i) => s + i.cal, 0) - x.total.cal) > Math.max(12, x.items.length * 0.6)).map(([k]) => k), entries: list.reduce((s, x) => s + x.items.length, 0) };
}

const mid = (l) => l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)];
const key = (n) => n.toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim();
export function buildFoods(days) { // every food once, worked out from all the times it was logged, so rounding evens out
  const by = {}; for (const d of Object.keys(days).sort()) for (const i of days[d].items) { const f = (by[key(i.name)] ||= { name: i.name, n: 0, obs: {}, amts: {}, last: d }); f.n++; f.last = d; (f.obs[i.unit] ||= []).push(i); const a = `${i.n}|${i.unit}`; f.amts[a] = { n: (f.amts[a]?.n || 0) + 1, d, i }; }
  return Object.entries(by).map(([k, f]) => {
    const rate = (l) => { const c0 = mid(l.map((i) => i.cal / i.n)); const near = l.filter((i) => Math.abs(i.cal / i.n - c0) <= Math.max(0.6 / i.n, c0 * 0.12)); const use = near.length ? near : l; const t = use.reduce((s, i) => s + i.n, 0); return Object.fromEntries(['cal', 'p', 'c', 'f'].map((q) => [q, use.reduce((s, i) => s + i[q], 0) / t])); };
    const us = Object.keys(f.obs).sort((a, b) => f.obs[b].length - f.obs[a].length); const wet = us.find((u) => ML[u]), dry = us.find((u) => G[u]); const base = dry || wet; const T = dry ? G : ML; let per, u, sizes = [];
    if (base) { u = dry ? 'g' : 'ml'; const all = us.filter((x) => T[x]).flatMap((x) => f.obs[x].map((i) => ({ ...i, n: i.n * T[x] }))); const r = rate(all); per = Object.fromEntries(Object.entries(r).map(([q, v]) => [q, r2(v * 100)])); for (const x of us.filter((y) => !T[y])) { const e = rate(f.obs[x]); const g = r.cal > 0.02 && e.cal > 0 ? r1(e.cal / r.cal) : 0; if (g > 0 && g < 2000) sizes.push({ l: x, g }); } }
    else { u = 'each'; const r = rate(f.obs[us[0]]); per = Object.fromEntries(Object.entries(r).map(([q, v]) => [q, r2(v)])); sizes = us.map((x, i) => { if (!i) return { l: x, g: 100 }; const e = rate(f.obs[x]); return { l: x, g: r.cal > 0 && e.cal > 0 ? r1((e.cal / r.cal) * 100) : 0 }; }).filter((s) => s.g > 0); }
    const known = (x) => T[x] || sizes.some((s) => s.l === x); const top = Object.entries(f.amts).filter(([a]) => known(a.split('|')[1])).sort((a, b) => b[1].n - a[1].n || (a[1].d < b[1].d ? 1 : -1))[0]; const [sn, su] = top ? top[0].split('|') : ['1', sizes[0]?.l || u]; const start = su === 'lb' ? { n: r2(+sn * 16), k: 'oz' } : { n: +sn, k: su };
    return { key: k, id: `m${uid()}`, name: f.name, brand: '', code: bareCode(''), u, per, sizes: sizes.slice(0, 6), src: 'Yours', plain: false, o: 'mfp', n: f.n, last: f.last, start };
  }).sort((a, b) => b.n - a.n || (a.last < b.last ? 1 : -1));
}
// Foods that keep turning up together are almost certainly a saved meal.
export function findMeals(days, foods) {
  const dates = Object.keys(days).sort(); const tr = []; for (const d of dates) for (const m of ['b', 'l', 'd', 's']) { const it = days[d].items.filter((i) => i.m === m); if (it.length > 2) tr.push({ d, m, it }); } if (!tr.length) return [];
  const need = dates.length > 60 ? 4 : dates.length > 20 ? 3 : 2; const occ = new Map(), last = new Map(); tr.forEach((t, x) => t.it.forEach((i) => { const a = `${key(i.name)}|${i.n}|${i.unit}`; if (!occ.has(a)) occ.set(a, new Set()); occ.get(a).add(x); last.set(a, i); })); const ids = [...occ.keys()].filter((a) => occ.get(a).size >= need).sort((a, b) => occ.get(b).size - occ.get(a).size).slice(0, 320);
  const sim = ids.map((a) => ids.map((b) => { let n = 0; for (const x of occ.get(a)) if (occ.get(b).has(x)) n++; return n < need ? 0 : n / (occ.get(a).size + occ.get(b).size - n); })); let cl = ids.map((_, i) => [i]); const link = (A, B) => { let s = 0; for (const i of A) for (const j of B) { if (!sim[i][j]) return 0; s += sim[i][j]; } return s / (A.length * B.length); };
  const S = cl.map((A, i) => cl.map((B, j) => (i === j ? 0 : link(A, B)))); const live = new Set(cl.keys()); for (;;) { let best = 0.5, at = null; for (const i of live) for (const j of live) if (i < j && S[i][j] >= best) { best = S[i][j] + 1e-9; at = [i, j]; } if (!at) break; const [i, j] = at; cl[i] = [...cl[i], ...cl[j]]; live.delete(j); for (const k of live) if (k !== i) S[i][k] = S[k][i] = link(cl[i], cl[k]); }
  const out = []; for (const c of live) { const set = cl[c].map((i) => ids[i]); if (set.length < 2) continue; const where = tr.filter((t, x) => set.filter((a) => occ.get(a).has(x)).length >= Math.max(2, Math.ceil(set.length * 0.7))); if (where.length < need) continue; const names = new Set(set.map((a) => a.split('|')[0])); const items = set.map((a) => last.get(a));
    const seen = {}; for (const t of where) { const ix = t.it.map((i, x) => (set.includes(`${key(i.name)}|${i.n}|${i.unit}`) ? x : -1)).filter((x) => x >= 0); const near = t.it.slice(Math.max(0, ix[0] - 1), ix.at(-1) + 2); for (const k of new Set(near.map((i) => key(i.name)))) if (!names.has(k)) (seen[k] ||= []).push(near.filter((i) => key(i.name) === k).at(-1)); } // a saved meal is logged in one block, so only its neighbors count
     for (const l of Object.values(seen)) if (l.length / where.length >= 0.75) items.push(l.at(-1)); // the chicken is in there every time, just never the same weight
    if (items.length < 3) continue; const order = where.at(-1).it.map((i) => key(i.name)); items.sort((a, b) => order.indexOf(key(a.name)) - order.indexOf(key(b.name))); const cnt = {}; where.forEach((t) => { cnt[t.m] = (cnt[t.m] || 0) + 1; }); out.push({ id: uid(), times: where.length, last: where.at(-1).d, m: Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0], items }); }
  const f = Object.fromEntries(foods.map((x) => [x.key, x])); const short = (n) => { const w = n.split(',')[0].split(' '); let s = ''; for (const x of w) { if (`${s} ${x}`.length > 26) break; s += ` ${x}`; } return s.trim() || n.slice(0, 26); };
  const end = dates.at(-1), old = (x) => (Date.parse(end) - Date.parse(x.last) > 90 * 864e5 ? 0.4 : 1); return out.sort((a, b) => b.times * b.items.length * old(b) - a.times * a.items.length * old(a)).slice(0, 40).map((x) => { const top = [...x.items].sort((a, b) => b.cal - a.cal); return { ...x, name: `${short(top[0].name)} + ${short(top[1].name)}`.slice(0, 60), items: x.items.map((i) => mealItem(i, f[key(i.name)])) }; });
}
const say = (n, u) => `${r2(n)} ${u}`;
function mealItem(i, x) { const T = { ...G, ...ML }; const one = x?.sizes.find((s) => s.l === i.unit)?.g || (x && x.u !== 'each' ? T[i.unit] : 0); const k = i.unit === 'lb' ? 'oz' : i.unit, n = i.unit === 'lb' ? r2(i.n * 16) : i.n; return { name: i.name, cal: i.cal, p: i.p, c: i.c, f: i.f, amt: say(n, k), ...(x && one ? { food: { per: x.per, u: x.u, sizes: x.sizes, g: r1(one * i.n), k, n } } : {}) }; }
export const dayTotals = (days) => Object.fromEntries(Object.entries(days).map(([d, x]) => { const t = x.total || x.items.reduce((s, i) => ({ cal: s.cal + i.cal, p: s.p + i.p, c: s.c + i.c, f: s.f + i.f }), { cal: 0, p: 0, c: 0, f: 0 }); return [d, [t.cal, t.p, t.c, t.f].map(Math.round)]; }));
