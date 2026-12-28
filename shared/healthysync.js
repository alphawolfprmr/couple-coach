// The free HealthySync iPhone app (github.com/xgleb/healthysync, upload contract in backend/UPLOAD_API.md).
// It sends single readings as they happen, sometimes more than once, so each is kept by its own id and the day is added up here.
const n = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
const FOOD = { dietary_energy: 'cal', dietary_protein: 'p', dietary_carbs: 'c', dietary_fat: 'f' };
const dayIn = (tz) => { let f; try { f = new Intl.DateTimeFormat('en-CA', { timeZone: tz }); } catch { f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }); } return (t) => { const d = new Date(t); return isNaN(d) ? null : f.format(d); }; };
const sid = (id) => String(id || '').replace(/^healthkit:/, '').slice(0, 36);
export function readReadings(b, tz) {
  const day = dayIn(b.timezone || tz || 'America/New_York'); const steps = [], food = [], workouts = [], totals = {};
  for (const m of (Array.isArray(b.metrics) ? b.metrics : []).slice(0, 2000)) {
    const isStep = m?.type === 'steps' || m?.type === 'step_count', k = FOOD[m?.type]; if ((!isStep && !k) || !n(m.value)) continue; const date = day(m.start_at); if (!date) continue;
    if (String(m.id).startsWith('healthkit:aggregate:')) { if (isStep) totals[date] = Math.max(totals[date] || 0, Math.min(99999, Math.round(m.value))); continue; } // a whole-day step count, already sorted out by Apple. Food is only added up from single entries
    const a = Date.parse(m.start_at), z = Math.max(a, Date.parse(m.end_at) || a), src = String(m.source_name || '').slice(0, 40);
    if (isStep) steps.push({ date, id: sid(m.id), v: [Math.round(a / 1000), Math.round(z / 1000), Math.round(m.value * 10) / 10, src] }); else food.push({ date, id: sid(m.id), v: [k, Math.round(m.value * 10) / 10, src] });
  }
  for (const w of (Array.isArray(b.workouts) ? b.workouts : []).slice(0, 500)) { const date = day(w?.start_at), mins = Math.round(n(w?.duration_seconds) / 60); if (!date || mins < 3 || !w.id) continue; const mi = Math.round((n(w.distance_meters) / 1609.344) * 10) / 10; workouts.push({ date, id: sid(w.id), name: nameOf(String(w.activity_type || '')), mins: Math.min(600, mins), ...(mi > 0 ? { mi } : {}) }); }
  const gone = (Array.isArray(b.deletions) ? b.deletions : []).slice(0, 2000).map((x) => sid(x?.id)).filter(Boolean);
  return { steps, food, workouts, totals, gone };
}
const NAMES = { highIntensityIntervalTraining: 'HIIT workout', traditionalStrengthTraining: 'Strength workout', functionalStrengthTraining: 'Strength workout', coreTraining: 'Core workout', running: 'Run', walking: 'Walk', hiking: 'Hike', cycling: 'Bike ride', swimming: 'Swim', rowing: 'Row', mixedCardio: 'Cardio', other: 'Workout' };
const nameOf = (t) => NAMES[t] || (!t || t.startsWith('hk_') ? 'Workout' : t.replace(/([A-Z])/g, ' $1').toLowerCase().trim().replace(/^./, (c) => c.toUpperCase()).slice(0, 40));
// A phone and a watch both count the same walk. Trust the watch, and add from anything else only for the time the watch missed.
export function sumSteps(readings) {
  const by = {}; for (const r of Object.values(readings || {})) (by[r[3]] ||= []).push(r); const tot = (k) => by[k].reduce((s, r) => s + r[2], 0);
  const order = Object.keys(by).sort((a, b) => /watch/i.test(b) - /watch/i.test(a) || tot(b) - tot(a)); let sum = 0, covered = [];
  for (const k of order) { for (const [a, z, q] of by[k]) { if (z <= a) { if (!covered.some(([x, y]) => a >= x && a <= y)) sum += q; continue; } let left = z - a; for (const [x, y] of covered) left -= Math.max(0, Math.min(z, y) - Math.max(a, x)); sum += q * Math.max(0, left / (z - a)); }
    covered = merge([...covered, ...by[k].map(([a, z]) => [a, z])]); }
  return Math.min(99999, Math.round(sum));
}
const merge = (l) => { const out = []; for (const [a, z] of l.sort((p, q) => p[0] - q[0])) { const e = out.at(-1); if (e && a <= e[1]) e[1] = Math.max(e[1], z); else out.push([a, z]); } return out; };
export function sumFood(entries) { const t = { cal: 0, p: 0, c: 0, f: 0 }; for (const [k, v] of Object.values(entries || {})) t[k] += v; for (const k in t) t[k] = Math.min(20000, Math.round(t[k])); return t; }
