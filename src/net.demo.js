// Preview build: the real server code, running inside the page with nothing saved.
import { createHandler } from '../server/handler.js';
import { memoryStore } from '../server/store.js';
import { buildPlan, suggestTargets, addDays, dayKey, iso } from '../shared/planner.js';
import { dayMinutes } from '../shared/library.js';
import { keyOf, suggestWeight } from '../shared/weights.js';
const SIZE = [3, 5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150];
export class ApiError extends Error { constructor(msg, status, coach) { super(msg); this.status = status; this.coach = coach; this.offline = !status; } }
const handle = createHandler({ store: memoryStore(), json: (data, status = 200, headers = {}) => ({ data, status, headers }) });
const jars = { me: '', them: '' };
async function go(who, method, path, body, today, extra) {
  const h = { ...extra, cookie: jars[who], 'x-coach': '1', 'x-today': today };
  const r = await handle({ url: 'https://preview.local/api/' + path, method, headers: { get: (k) => h[k] || null }, json: async () => JSON.parse(JSON.stringify(body || {})) });
  if (r.headers['set-cookie']) jars[who] = r.headers['set-cookie'].split(';')[0];
  if (r.status >= 400) throw new ApiError(r.data.error, r.status, r.data.coach);
  return JSON.parse(JSON.stringify(r.data));
}
export const call = async (...a) => { await new Promise((r) => setTimeout(r, 120)); return go('me', ...a); };
export const DEMO = true;
export async function samplePartner() {
  const t = iso(); const { token } = await go('me', 'POST', 'invite', {}, t); await go('them', 'POST', 'join', { token }, t);
  const me = { name: 'Sample partner', platform: 'android', weight: '175', experience: 'Experienced / train regularly', goal: 'Endurance / running', trainDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], minutes: 60, equipment: ['gym'], onboarded: true };
  const plan = buildPlan(me); await go('them', 'PUT', 'save/me', { doc: { ...me, targets: suggestTargets(me) } }, t); await go('them', 'PUT', 'save/plan', { doc: plan }, t);
  for (const n of [-1, -2]) { const d = addDays(t, n), day = plan.days[dayKey(d)]; if (!day.rest) await go('them', 'PUT', `save/log/${d}`, { doc: { title: day.title, total: day.ex.length, done: day.ex.map((e) => e.id), finished: true, feel: 'right' } }, t); }
  await go('them', 'PUT', `save/food/${t}`, { doc: { entries: [{ id: 'a', name: 'Oats', cal: 620, p: 32, c: 88, f: 14 }] } }, t);
  await go('them', 'POST', 'react', { text: 'Proud of you' }, t);
}

export async function sampleHistory() { // made-up, clearly labelled, and only in the preview
  const t = iso(); const st = await go('me', 'GET', 'state', null, t); let n = 0;
  for (let back = 70; back > 0; back--) { const d = addDays(t, -back); const day = st.plan.days[dayKey(d)]; const wk = Math.floor((70 - back) / 7);
    if (dayKey(d) === 'Mon' && !st.me.hideWeight) await go('me', 'PUT', `save/weight/${d}`, { doc: { lb: Math.round(((parseFloat(st.me.weight) || 162) + 6 - wk * 0.7 + (wk % 3) * 0.5) * 10) / 10 } }, t);
    if (back < 45 && back % 3) await go('me', 'PUT', `save/food/${d}`, { doc: { entries: [{ id: 'x', name: 'Day', cal: 1750 + ((back * 97) % 400), p: 95 + (back % 5) * 6, c: 190, f: 60 }] } }, t);
    if (day.rest || ++n % 6 === 0) continue; const sets = {};
    for (const e of day.ex) if (e.sets) { const w = suggestWeight(e, st.me, {}, d).lb; const up = SIZE.filter((s) => s >= w)[Math.min(3, Math.floor(wk / 3))] || w; sets[keyOf(e)] = { name: e.name, sets: Array.from({ length: e.sets }, () => ({ lb: w ? up : 0, reps: e.reps || e.secs, ok: true })) }; }
    await go('me', 'PUT', `save/log/${d}`, { doc: { title: day.title, total: day.ex.length, done: day.ex.map((e) => e.id), finished: true, feel: 'right', mins: dayMinutes(day) + (back % 5) - 1, sets } }, t); }
}

export async function sampleWatch() { // made-up data, in the same format the iPhone helper app sends
  const t = iso(); const { key } = await go('me', 'POST', 'sync-key', {}, t); const at = (d, h) => `${d} ${h}:00 -0500`; const days = Array.from({ length: 28 }, (_, i) => addDays(t, -i)); const v = (i, a, b) => a + ((i * 7919) % b);
  const metric = (name, units, f) => ({ name, units, data: days.map((d, i) => ({ date: at(d, '00:00'), qty: f(i) })) });
  await go('me', 'POST', 'health-sync', { data: { metrics: [metric('step_count', 'count', (i) => (i ? v(i, 5200, 3600) - i * 45 : 4380)), metric('apple_exercise_time', 'min', (i) => (i ? v(i, 12, 30) : 24)), metric('active_energy', 'kcal', (i) => (i ? v(i, 260, 200) : 214)), metric('walking_running_distance', 'mi', (i) => (i ? 2.4 : 1.9))], workouts: [{ id: 'w1', name: 'Outdoor Walk', start: at(t, '07:10'), end: at(t, '07:36'), duration: 1560 }] } }, t, { authorization: 'Bearer ' + key });
}
