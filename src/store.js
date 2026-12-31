import { useSyncExternalStore } from 'react';
import { call, ApiError, DEMO, samplePartner, sampleHistory, sampleWatch } from 'virtual:net';
import { foodTotals, iso, weekStart, addDays, dayKey, DAY_FULL } from '../shared/planner.js';
import { detail, fitName, estMinutes } from '../shared/library.js';
import { editFrom, planDay } from '../shared/block.js';
import { targetsOn } from '../shared/race.js';
import { keyOf } from '../shared/weights.js';
export { call as rawCall, ApiError, DEMO, samplePartner, sampleHistory, sampleWatch };

const LS = { get(k) { try { return JSON.parse(localStorage.getItem('coach.' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('coach.' + k) : localStorage.setItem('coach.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
export const local = DEMO ? { get: () => null, set() {} } : LS;

let state = { phase: 'loading', data: null, online: true, toast: null, tab: 'today', sheet: null, player: null, coachDown: null, localChat: [] };
const subs = new Set();
export const set = (patch) => { state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }; subs.forEach((f) => f()); };
export const get = () => state;
export const useStore = (pick = (s) => s) => pick(useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state));
export const today = () => iso();
let tt; export const toast = (msg, undo) => { clearTimeout(tt); set({ toast: { msg, undo } }); tt = setTimeout(() => set({ toast: null }), undo ? 6000 : 2800); };

let sending = 0; export const working = () => sending;
export async function api(method, path, body) {
  const counts = path !== 'state'; if (counts) sending++;
  try { const r = await call(method, path, body, today()); if (!state.online) set({ online: true }); if (/^coach\/(chat|plan|intake|targets|food|daily)/.test(path)) set({ coachDown: null }); return r; } catch (e) {
    if (e.offline) set({ online: false });
    if (e.coach) set({ coachDown: e.coach });
    if (e.status === 401 && state.phase === 'app') { local.set('data', null); set({ phase: 'signin', data: null }); }
    throw e;
  } finally { if (counts) sending--; }
}

// ---- saving: change the screen first, then send. Unsent changes wait on the phone and retry. ----
let outbox = local.get('outbox') || []; let flushing = null;
const putBox = () => local.set('outbox', outbox.length ? outbox : null);
export const pending = () => outbox.length;
export function flush() {
  return (flushing ||= (async () => {
    while (outbox.length) {
      const job = outbox[0];
      try { await api('PUT', job.path, { doc: job.doc }); } catch (e) { if (e.offline || e.status >= 500 || e.status === 429 || e.status === 401) break; }
      if (outbox[0] === job) outbox.shift(); putBox();
    }
  })().finally(() => { flushing = null; }));
}
const send = (path, doc) => {
  const i = outbox.findIndex((j, n) => j.path === path && (n > 0 || !flushing));
  if (i >= 0) outbox[i] = { path, doc: path === 'save/me' ? { ...outbox[i].doc, ...doc } : doc }; else outbox.push({ path, doc });
  putBox(); return flush();
};
const mutate = (fn) => set((s) => { const data = { ...s.data }; fn(data); local.set('data', data); return { data }; });
export const save = {
  me(patch) { mutate((d) => { d.me = { ...d.me, ...patch }; }); return send('save/me', patch); },
  plan(plan) { mutate((d) => { d.plan = plan; d.note = null; }); return send('save/plan', plan); },
  over(date, day) { mutate((d) => { d.note = null; d.over = { ...d.over }; if (day) d.over[date] = day; else delete d.over[date]; }); return send(`save/over/${date}`, day); },
  log(date, log0) { const day = date >= weekStart(today()) && state.data.plan ? dayFor(state.data, date) : null; const log = day ? { ...log0, did: day.ex.filter((e) => log0.done.includes(e.id)).map((e) => ({ lib: e.lib, name: e.name, d: detail(e) })) } : log0; /* kept with the day, because the plan moves on */ mutate((d) => { d.logs = { ...d.logs, [date]: log }; }); return send(`save/log/${date}`, log); },
  food(date, food) { mutate((d) => { d.food = { ...d.food, [date]: food }; d.foodDays = { ...d.foodDays, [date]: foodTotals(food) }; }); return send(`save/food/${date}`, food); },
  weight(date, lb) { mutate((d) => { d.weights = { ...d.weights }; if (lb) d.weights[date] = lb; else delete d.weights[date]; }); return send(`save/weight/${date}`, { lb }); },
  move(date, steps) { mutate((d) => { d.move = { ...d.move, [date]: { ...d.move?.[date], steps, typed: true } }; }); return send(`save/move/${date}`, { steps }); },
  meals(list) { mutate((d) => { d.meals = list; }); return send('save/meals', list); },
  myfoods(list) { mutate((d) => { d.myFoods = list; }); return send('save/myfoods', list); },
  routines(list) { mutate((d) => { d.routines = list; }); return send('save/routines', list); },
  favs(favs) { mutate((d) => { d.favs = favs; }); return send('save/favs', favs); },
};

export async function refresh() {
  await flush(); if (outbox.length) return;
  try { const data = await api('GET', 'state'); if (outbox.length) return; local.set('data', data); set({ data, phase: data.me.onboarded ? 'app' : 'onboard' }); const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (tz && data.me.tz !== tz) save.me({ tz }); const ua = navigator.userAgent, ph = /iPhone|iPad/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : ''; if (ph && data.me.onboarded && !data.me.platform) save.me({ platform: ph }); } catch (e) { if (e.status === 401) { local.set('data', null); set({ phase: 'signin', data: null }); } }
}
export async function pullGarmin() { // fresh numbers when the app is opened
  const g = get().data?.garmin; if (DEMO || !g || g.err === 'key' || Date.now() - (g.at || 0) < 18e4) return; try { if ((await api('POST', 'garmin/pull', {})).fresh) await refresh(); } catch { /* the hourly check will catch it */ }
}
export async function boot() {
  const cached = local.get('data'); const join = /[#&]join=([\w-]+)/.exec(location.hash)?.[1];
  if (cached?.me?.onboarded) set({ data: cached, phase: 'app' });
  try {
    const s = await api('GET', 'status');
    if (s.signedIn) { setTimeout(pullGarmin, 1500); if (join) { history.replaceState(null, '', '/'); toast('This phone is already set up'); } return refresh(); }
    if (cached) { local.set('data', null); local.set('outbox', null); outbox = []; }
    if (join) set({ phase: 'onboard', data: null, join });
    else if (s.claimed) set({ phase: 'signin', data: null });
    else set({ phase: 'onboard', data: null, needsCode: s.needsCode });
  } catch { if (!cached) set({ phase: 'offline' }); }
}
export function forget() { local.set('data', null); local.set('outbox', null); local.set('onboard', null); local.set('setup', null); outbox = []; set({ data: null, localChat: [], sheet: null, player: null, tab: 'today' }); }

// ---- small shared readings of the data ----
export const targetsFor = (data, date) => targetsOn(data.me, data.plan, data.over, date);
export const dayFor = (data, date) => fitName(data.over?.[date]) || planDay(data.plan, date);
export const logFor = (data, date, day) => ({ title: day.title, total: day.ex.length, done: [], finished: false, feel: null, note: '', sets: {}, mins: 0, est: 0, ...data.logs?.[date] });
const estOf = (day, done) => Math.round(day.ex.filter((e) => done.includes(e.id)).reduce((t, e) => t + estMinutes(e), 0));
// The numbers to show for one set: what was typed, else the set before it, else the suggestion.
export function setNow(log, ex, i, sug) { const hint = sug?.lb || 0; const rows = log.sets?.[keyOf(ex)]?.sets || []; const r = rows[i]; let lb = r?.lb; for (let j = i - 1; !lb && j >= 0; j--) lb = rows[j]?.lb; return { lb: lb || hint || 0, reps: r?.reps || sug?.reps || ex.reps || ex.secs || 0, ok: !!r?.ok }; }
export function writeSet(date, ex, i, patch, hint) {
  const { data } = state; const day = dayFor(data, date); const log = logFor(data, date, day); const k = keyOf(ex); const rows = [...(log.sets[k]?.sets || [])]; while (rows.length <= i) rows.push({ lb: 0, reps: 0, ok: false });
  rows[i] = { ...(patch.ok ? setNow(log, ex, i, hint) : rows[i]), ...patch }; const all = rows.filter((r) => r.ok).length >= (ex.sets || 1);
  const done = all ? [...new Set([...log.done, ex.id])] : patch.ok === false ? log.done.filter((x) => x !== ex.id) : log.done;
  save.log(date, { ...log, title: day.title, total: day.ex.length, sets: { ...log.sets, [k]: { name: ex.name, sets: rows } }, done, est: estOf(day, done), finished: log.finished && done.length >= log.done.length || (day.ex.length > 0 && day.ex.every((e) => done.includes(e.id))) });
  return all;
}
export const isDone = (log, day) => !!log && (log.finished || (day?.ex.length > 0 && day.ex.every((e) => log.done.includes(e.id))));
export function toggleDone(date, exId, force) {
  const { data } = state; const day = dayFor(data, date); const log = logFor(data, date, day); const on = force ?? !log.done.includes(exId);
  const done = on ? [...new Set([...log.done, exId])] : log.done.filter((x) => x !== exId); const all = day.ex.every((e) => done.includes(e.id));
  save.log(date, { ...log, title: day.title, total: day.ex.length, done, est: estOf(day, done), finished: on ? log.finished || all : false }); return all && on;
}
export function editDay(date, fn) { const { data } = state; const day = fn(structuredClone(dayFor(data, date))); if (data.over?.[date] || data.plan?.long) save.over(date, { ...(day.fuel ? {} : dayFor(data, date).fuel ? { fuel: dayFor(data, date).fuel } : {}), ...day }); else save.plan(editFrom(data.plan, date, day)); }
export const coachOn = (s = state) => s.online && s.data?.coach === 'on' && !['nokey', 'badkey'].includes(s.coachDown);

// Right after a workout: something true and personal. Written by the coach when it can be, by these rules when it can't.
export function afterRules(data, date, feel) {
  const log = data.logs[date] || {}; const first = Object.values(data.logs).filter((l) => l.finished).length <= 1; const lift = Object.values(log.sets || {}).some((s) => s.sets.some((x) => x.ok)); let next = ''; for (let i = 1; i < 8 && !next; i++) { const d = addDays(date, i), n = dayFor(data, d); if (!n.rest) next = `Next up is ${n.title} ${i === 1 ? 'tomorrow' : `on ${DAY_FULL[dayKey(d)]}`}.`; }
  const body = [first ? 'That’s your first one, and starting is the hardest part.' : log.done?.length < log.total ? 'You did what you could today, and that counts in full.' : 'Another one done. This is how it adds up.', { easy: 'Easy is a good sign. I’ll build from here.', tough: 'Tough is useful to know. If you’d like the next one lighter, just tell me.', right: 'Just right is exactly where I want you.' }[feel], next].filter(Boolean).join(' ');
  const tail = first && lift ? 'You might feel sore tomorrow, and a bit more the day after. That’s normal when something is new, and it fades. A gentle walk helps. Sharp pain or pain in a joint is different, so tell me if you feel that.' : ''; return { body, tail };
}
export async function afterword(date, feel) { if (date !== today()) return; const { body, tail } = afterRules(state.data, date, feel); const put = (after) => set((x) => ({ data: { ...x.data, after } })); set({ writing: true, tab: 'today' }); try { await flush(); const r = await api('POST', 'coach/after', { tail }); put(r.note); } catch { put([body, tail].filter(Boolean).join('\n\n')); } set({ writing: false }); }
