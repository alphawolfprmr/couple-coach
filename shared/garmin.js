// Turns Garmin's answers into the same shape as every other source.
const DAY = /^\d{4}-\d\d-\d\d/; const num = (...v) => v.find((x) => typeof x === 'number' && Number.isFinite(x)) ?? 0;
export function readSteps(body) { // daily totals, wherever Garmin nests them
  const out = {}; const walk = (o, depth) => { if (!o || typeof o !== 'object' || depth > 5) return; if (Array.isArray(o)) { o.slice(0, 60).forEach((x) => walk(x, depth + 1)); return; }
    if (DAY.test(String(o.calendarDate || ''))) { const v = o.values || {}; const steps = num(o.totalSteps, o.steps, v.totalSteps, v.steps, o.movement?.steps), m = num(o.totalDistance, v.totalDistance, o.totalDistanceMeters); if (steps > 0) out[o.calendarDate.slice(0, 10)] = { steps: Math.min(99999, Math.round(steps)), ...(m > 0 ? { dist: Math.round((m / 1609.344) * 10) / 10 } : {}) }; return; }
    Object.values(o).forEach((x) => walk(x, depth + 1)); }; walk(body, 0); return out;
}
const NAMES = [[/treadmill/, 'Treadmill run'], [/trail_run/, 'Trail run'], [/run/, 'Run'], [/hik/, 'Hike'], [/walk/, 'Walk'], [/indoor_cycl|spin/, 'Indoor ride'], [/cycl|bik|ride/, 'Bike ride'], [/swim/, 'Swim'], [/strength/, 'Strength workout'], [/yoga/, 'Yoga'], [/pilates/, 'Pilates'], [/ellip/, 'Elliptical'], [/row/, 'Row'], [/hiit/, 'HIIT workout'], [/cardio/, 'Cardio']];
const nameOf = (k) => NAMES.find(([r]) => r.test(k))?.[1] || (k ? k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : 'Workout'); // never Garmin's own title, which can include a place
export function readActivities(body) {
  const list = Array.isArray(body) ? body : body?.activities || body?.data || body?.activityList || []; const out = [];
  for (const a of (Array.isArray(list) ? list : []).slice(0, 60)) { const start = String(a.startTimeLocal || ''); const mins = Math.round(num(a.duration, a.movingDuration, a.elapsedDuration) / 60); if (!DAY.test(start) || !a.activityId || mins < 3) continue; const mi = Math.round((num(a.distance) / 1609.344) * 10) / 10; out.push({ date: start.slice(0, 10), id: 'g' + String(a.activityId).slice(0, 30), name: nameOf(String(a.activityType?.typeKey || a.activityType || '').toLowerCase()), mins: Math.min(600, mins), ...(mi > 0 ? { mi } : {}) }); }
  return out;
}
// What they ate, if MyFitnessPal is linked to Garmin (calories) or they log food in Garmin itself (macros too).
export function readFood(log, summary) { const f = log?.dailyNutritionContent || {}; const r = (v, hi) => Math.min(hi, Math.round(num(v))); const v = { cal: r(f.calories, 20000), p: r(f.protein, 2000), c: r(f.carbs, 3000), f: r(f.fat, 2000) }; if (!v.cal) v.cal = r(summary?.consumedKilocalories, 20000); return Object.fromEntries(Object.entries(v).filter(([, x]) => x > 0)); }
