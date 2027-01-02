// Fiber, sugar, added sugar, saturated fat and sodium. Databases and labels often leave some out, so a missing number stays missing: it is never counted as zero.
const r1 = (v) => Math.round(v * 10) / 10;
// key, name, unit, the FDA's daily value from food labels (2,000 calories a day), and whether that is something to reach or to stay under
export const EXTRAS = [['fi', 'Fiber', 'g', 28, 'aim'], ['su', 'Sugar', 'g', 0, ''], ['as', 'Added sugar', 'g', 50, 'max'], ['sf', 'Saturated fat', 'g', 20, 'max'], ['na', 'Sodium', 'mg', 2300, 'max']];
export function cleanX(x) { const o = {}; if (x && typeof x === 'object') for (const [k] of EXTRAS) { if (x[k] === '' || x[k] === null || x[k] === undefined) continue; const v = Number(x[k]); if (Number.isFinite(v) && v >= 0 && v <= 100000) o[k] = r1(v); } return Object.keys(o).length ? o : null; }
export const timesX = (x, k) => { const c = cleanX(x); return c && cleanX(Object.fromEntries(Object.entries(c).map(([q, v]) => [q, v * k]))); };
export const withX = (o, x) => { const c = cleanX(x); return c ? { ...o, x: c } : o; };
export function sane(x, per) { // a database typo, such as more sugar than carbs, is worse than no number
  const c = cleanX(x); if (!c) return null; if (c.fi > per.c + 2) delete c.fi; if (c.su > per.c + 2) delete c.su; if (c.as > (c.su ?? per.c) + 1) delete c.as; if (c.sf > per.f + 1) delete c.sf; if (c.na > 40000) delete c.na; return cleanX(c);
}
export const xOf = (e) => cleanX(e?.x) || (e?.food?.per?.x ? timesX(e.food.per.x, (Number(e.food.g) || 0) / 100) : null);
export function dayExtras(food) { // totals, how many foods had the number, and where most of it came from
  const l = food?.entries || [], all = l.length + (food?.base ? 1 : 0); const xs = l.map((e) => [e, xOf(e)]);
  return { all, rows: EXTRAS.map(([k, name, u, dv, kind]) => { const have = xs.filter(([, x]) => x && x[k] !== undefined); const v = have.reduce((s, [, x]) => s + x[k], 0); return { k, name, u, dv, kind, v: u === 'mg' ? Math.round(v) : r1(v), n: have.length, top: have.filter(([, x]) => x[k] > 0).sort((a, b) => b[1][k] - a[1][k]).slice(0, 3).map(([e, x]) => ({ name: e.name, v: u === 'mg' ? Math.round(x[k]) : r1(x[k]) })) }; }) };
}
// ---- filling in foods saved before any of this was kept ----
const near = (a, b, k, min) => Math.abs((a || 0) - (b || 0)) <= Math.max(min, Math.max(a || 0, b || 0) * k);
export const samePer = (a, b, k = 0.03) => near(a.cal, b.cal, k, 3) && near(a.p, b.p, k, 0.6) && near(a.c, b.c, k, 0.8) && near(a.f, b.f, k, 0.6);
export const fillKey = (name, per) => `${String(name).toLowerCase().trim()}|${Math.round(per.cal)}|${Math.round(per.p)}`;
export function missing({ myFoods = [], food = {}, meals = [], favs = [] }, nameOf) { // what to look up, most useful first. Foods without a real weight can't be matched
  const out = new Map(); const add = (name, code, f) => { if (!f?.per || f.per.x || f.u === 'each' || !name) return; const k = fillKey(name, f.per); const o = out.get(k); if (!o) out.set(k, { k, name, code: code || '', per: { cal: f.per.cal, p: f.per.p, c: f.per.c, f: f.per.f }, u: f.u }); else if (code && !o.code) o.code = code; };
  const codes = new Map(myFoods.filter((x) => x.code).map((x) => [fillKey(nameOf(x), x.per), x.code]));
  const entry = (e) => e.food && add(e.name, codes.get(fillKey(e.name, e.food.per || { cal: 0, p: 0 })), e.food);
  for (const d of Object.keys(food).sort().reverse()) (food[d]?.entries || []).forEach(entry); myFoods.filter((x) => x.code).forEach((x) => add(nameOf(x), x.code, x)); meals.forEach((m) => m.items.forEach(entry)); favs.forEach(entry); return [...out.values()];
}
const give = (name, f, got) => { const x = f?.per && !f.per.x && f.u !== 'each' && got[fillKey(name, f.per)]; return x ? { ...f, per: { ...f.per, x } } : f; };
export function fillIn(data, got, nameOf) { // → only the lists that changed. Nothing but the new numbers is touched
  const entry = (e) => { const f = give(e.name, e.food, got); return f === e.food ? e : { ...e, food: f }; }; const list = (l, fn) => { const n = (l || []).map(fn); return n.some((x, i) => x !== l[i]) ? n : null; };
  const o = { food: {} }; for (const [d, v] of Object.entries(data.food || {})) { const e = list(v?.entries, entry); if (e) o.food[d] = { ...v, entries: e }; }
  const mine = list(data.myFoods, (x) => give(nameOf(x), x, got)); if (mine) o.myFoods = mine; const favs = list(data.favs, entry); if (favs) o.favs = favs; const meals = list(data.meals, (m) => { const i = list(m.items, entry); return i ? { ...m, items: i } : m; }); if (meals) o.meals = meals; return o;
}
