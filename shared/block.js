// Four weeks that grow on purpose. Gemini (or the built-in planner) designs one good week;
// these fixed rules decide how it progresses, so the pace is never left to an AI.
import { BY_ID, fitName, alternatives, avoidGroups, detail, make, stepLevel, uid } from './library.js';
import { dayMinutes } from './library.js';
import { DAYS, REST, addDays, dayKey, daysBetween, level, weekStart } from './planner.js';

const copy = (x) => JSON.parse(JSON.stringify(x));
const groupOf = (e) => BY_ID[e.lib]?.g;
export const lightLast = (me) => level(me) === 3 && (me.trainDays || []).length >= 5; // only heavy training weeks get a planned easier one
// k = how many small steps up from the first week
export function step(e, k) {
  const n = { ...e }; const g = groupOf(e); if (!k || g === 'warmup' || g === 'mobility' || n.mi) return n; // a distance they chose stays that distance
  if (n.reps) { if (n.reps >= 8) n.reps = Math.min(Math.max(e.reps, BY_ID[e.lib]?.e.length ? 12 : 15), n.reps + k); } else if (n.secs) n.secs = Math.min(Math.max(e.secs, 60), n.secs + 5 * k); else if (n.mins >= 10 && !['intervals', 'tempo_run'].includes(e.lib)) n.mins = Math.min(120, Math.round(n.mins * (1 + 0.07 * k)));
  return n;
}
export function ease(e, less = 1) { // a lighter version of the same thing
  const g = groupOf(e); const n = { ...e }; if (g === 'warmup' || g === 'mobility') return n;
  if (n.sets) n.sets = Math.max(1, n.sets - less); if (n.reps > 8) n.reps = Math.max(8, n.reps - 1); if (n.mins >= 10) n.mins = Math.max(8, Math.round(n.mins * 0.8)); if (n.mi) { n.mi = Math.max(0.5, Math.round(n.mi * 1.6) / 2); if (['tempo_run', 'intervals'].includes(n.lib) && n.pace === undefined && /warm-up/.test(n.note || '')) n.note = `Shorter this week: ease in, keep the middle controlled, ease out${/at (\d[^,]*\/mi)/.exec(n.note) ? `. ${/at (\d[^,]*\/mi)/.exec(n.note)[1]}` : ''}`; } return n;
}
const mapWeek = (days, f) => Object.fromEntries(DAYS.map((d) => { const x = days?.[d] || REST; return [d, x.rest ? { ...REST, ex: x.ex || [], ...(x.fuel ? { fuel: x.fuel } : {}) } : x.race ? x : { ...x, ex: x.ex.map(f) }]; }));
export const buildWeeks = (days, me) => [0, 1, 2, 3].map((w) => mapWeek(copy(days), (e) => (w === 3 && lightLast(me) ? ease(step(e, 2)) : step(e, Math.min(w, 2)))));
const old = (me) => /^experienced/i.test(me?.experience || '');
export const NAMES = (me) => [old(me) ? 'Settle in' : 'Find your feet', 'Build a little', 'Build a little more', lightLast(me) ? 'Lighter week' : 'Own it'];
export const ABOUT = (me) => [old(me) ? 'Steady work at a level you can repeat.' : 'Get comfortable. Everything should feel doable.', 'A rep, a few seconds or a couple of minutes more.', 'One more small step up.', lightLast(me) ? 'Less work on purpose, because you train a lot. Then we go again.' : 'Same as last week, but smoother. That’s how you know it’s yours.'];

// Someone who starts late in the week keeps week one for the whole next week too.
export const anchor = (startedOn) => { const ws = weekStart(startedOn); return daysBetween(ws, startedOn) >= 3 ? addDays(ws, 7) : ws; };
export const weekIndex = (plan, date) => (plan?.startedOn ? Math.floor(daysBetween(anchor(plan.startedOn), weekStart(date)) / 7) : 0);
const lastWeek = (plan) => (plan?.weeks?.length || 4) - 1;
export const isOver = (plan, date) => weekIndex(plan, date) > lastWeek(plan); // past the last week it covers
export const clampWeek = (plan, date) => Math.min(lastWeek(plan), Math.max(0, weekIndex(plan, date)));
export const weekName = (plan, me, i) => (plan?.long ? plan.meta?.[i]?.name || 'Your plan' : NAMES(me)[i]);
const named = (days) => Object.fromEntries(Object.entries(days).map(([k, d]) => [k, fitName(d)]));
export const daysFor = (plan, date) => named(plan?.weeks?.[clampWeek(plan, date)] || plan?.days || {});
export const planDay = (plan, date) => (plan?.long && isOver(plan, date) ? REST : daysFor(plan, date)[dayKey(date)] || REST);
export const withWeeks = (plan, me) => (plan && !plan.weeks ? { ...plan, weeks: buildWeeks(plan.days, me || {}) } : plan);

// An edit today carries into the weeks ahead, keeping their progression.
export function editFrom(plan, date, day) {
  const p = copy(plan), i = clampWeek(plan, date), k = dayKey(date); const before = p.weeks[i][k]; p.weeks[i][k] = day;
  if (!plan.long) for (let j = i + 1; j < 4; j++) { const old = p.weeks[j][k]; const up = Math.min(j, 2) - Math.min(i, 2);
    p.weeks[j][k] = { ...day, ex: day.ex.map((e) => { const was = before?.ex.find((x) => x.id === e.id), later = old?.ex.find((x) => x.id === e.id); return was && later && JSON.stringify(was) === JSON.stringify(e) ? later : step({ ...e }, up); }) }; }
  p.days = p.weeks[0]; return p;
}
export function swapDays(plan, date, a, b) { const p = copy(plan); for (let j = clampWeek(plan, date); j < p.weeks.length; j++) if (!DAYS.some((d) => p.weeks[j][d].race)) [p.weeks[j][a], p.weeks[j][b]] = [p.weeks[j][b], p.weeks[j][a]]; p.days = p.weeks[0]; return p; }

// ---- check-ins shape what's ahead ----
export function adjust(plan, i, feel) { // i = the week they're telling us about
  const p = copy(plan);
  if (plan.long) { // dates lead to a race, so the plan bends for one week and never slides
    if (feel === 'tough' && p.weeks[i + 1]) p.weeks[i + 1] = mapWeek(p.weeks[i + 1], (e) => ease(e)); p.days = p.weeks[0]; p.why = { tough: 'I made one week lighter, about a fifth less. After that the plan carries on as written.', easy: 'Good sign. The plan already builds, so we stay with it as written.', right: 'It’s working. We carry on as written.' }[feel]; return p;
  }
  if (feel === 'tough') { const here = p.weeks[i]; const rest = p.weeks.slice(i, 3); p.weeks = p.weeks.map((w, j) => (j <= i ? w : j === i + 1 ? mapWeek(copy(here), (e) => ease(e)) : copy(rest[Math.min(j - i - 2, rest.length - 1)] || here))); }
  if (feel === 'easy') p.weeks = p.weeks.map((w, j) => (j <= i ? w : mapWeek(w, (e) => step(e, 1))));
  p.why = { tough: 'Next week is a little lighter, then we climb again from there. Training you can recover from is the kind that works.', easy: 'You’ve got more in you, so I nudged the weeks ahead up a small step.', right: 'It’s working. We carry on exactly as planned.' }[feel]; return p;
}
export function nextBlock(plan, me, feel = 'right') { // a new four weeks that starts a touch above where the last one began
  const last = plan.weeks[plan.long ? Math.max(0, plan.weeks.length - 4) : 2]; const avoid = avoidGroups(me.limits);
  const days = mapWeek(copy(last), (e) => {
    const x = BY_ID[e.lib]; const n = { ...e, id: uid() }; if (!x || x.g === 'warmup' || x.g === 'mobility') return n; if (feel === 'tough') return n.reps ? { ...n, reps: Math.max(8, n.reps - 2) } : n;
    if (n.reps && n.reps >= 11 && !x.e.length) { const h = stepLevel(e, me, 1); if (h && !avoid.has(h.id) && !avoid.has(h.g) && h.lv - x.lv === 1) return { ...make(h.id), sets: n.sets, id: n.id, note: `A step up from ${x.n}` }; }
    if (n.reps && n.reps > 9) n.reps = 9; if (n.sets === 2 && feel === 'easy' && (me.minutes || 30) >= 25) n.sets = 3; return n;
  });
  return { label: 'Your next four weeks', why: 'You finished a full block. I kept what worked, moved you up to harder versions where you’ve earned it, and reset the reps so you can climb again.', days, weeks: buildWeeks(days, me) };
}
export function restart(plan, date, gap) { // after time away
  if (plan.long) { const p = copy(plan), i = clampWeek(plan, date); p.weeks[i] = mapWeek(p.weeks[i], (e) => ease(e, 1)); if (gap >= 21 && p.weeks[i + 1]) p.weeks[i + 1] = mapWeek(p.weeks[i + 1], (e) => ease(e)); p.days = p.weeks[0]; p.why = 'A lighter week, then back to the plan as written.'; return p; }
  const p = copy(plan); const at = clampWeek(plan, addDays(date, -gap)); const total = p.weeks.map((w) => weekMinutes(w, dayMinutes)); let from = gap >= 28 ? 0 : Math.min(2, at); for (let j = from + 1; j < 3; j++) if (total[j] < total[from]) from = j; // if a week was eased for them, climb from that one
  const base = p.weeks[from]; const next = [mapWeek(copy(base), (e) => ease(e)), copy(base), copy(p.weeks[Math.min(2, from + 1)]), copy(p.weeks[total[3] < total[2] ? 3 : 2])];
  return { ...p, weeks: next, days: next[0], startedOn: date, why: 'An easier week to find your feet, then we pick up where you were.' };
}
export function daysAway(plan, logs, today) { // days since they last did anything on this plan
  if (!plan?.startedOn) return 0; const done = Object.entries(logs || {}).filter(([d, l]) => d <= today && (l.finished || l.done?.length)).map(([d]) => d).sort().at(-1); return daysBetween([done || plan.startedOn, plan.startedOn].sort().at(-1), today);
}
// Swaps sore-spot moves out of one day, and remembers what was there so it can come back.
export function dodgeDay(day, me, keep = []) {
  if (day.rest || day.race) return { day, out: [] }; const av = avoidGroups(me.limits); const ex = [], out = []; const used = (id) => day.ex.some((o) => o.lib === id) || ex.some((o) => o.lib === id); 
  for (const e of day.ex) {
    const x = BY_ID[e.lib]; if (keep.includes(e.id) || !x || (!av.has(x.id) && !av.has(x.g))) { ex.push(e); continue; }
    const alt = alternatives(e, me).find((a) => !used(a.id)); out.push({ from: e.name, to: alt?.n || null }); if (!alt) continue;
    const n = make(alt.id, { id: e.id }); for (const k of ['sets', 'reps', 'secs', 'mins']) if (n[k] && e[k]) n[k] = e[k]; n.was = { ...(e.was || e) }; delete n.was.was; ex.push(n);
  }
  if (!ex.length) return { day: { ...REST, ex: [], ...(day.fuel ? { fuel: day.fuel } : {}) }, out };
  return { day: { ...day, ex }, out };
}
export function dodge(plan, date, me) { // the weeks ahead
  const p = copy(plan), i = clampWeek(plan, date), out = [];
  p.weeks = p.weeks.map((w, j) => (j < i || (plan.long && j > i + 1) ? w : /* a long plan only bends for this week and next */ Object.fromEntries(DAYS.map((d) => { const r = dodgeDay(w[d], me); r.out.forEach((o) => { if (!out.some((q) => q.from === o.from)) out.push(o); }); return [d, r.day]; }))));
  p.days = p.weeks[0]; return { plan: p, changed: out };
}
// Feeling better: the old moves return a notch lighter, unless something else still rules them out.
export function comeBack(plan, date, me) {
  const p = copy(plan), i = clampWeek(plan, date), av = avoidGroups(me.limits), back = [];
  p.weeks = p.weeks.map((w, j) => (j < i ? w : mapWeek(w, (e) => { const x = BY_ID[e.was?.lib]; if (!x || av.has(x.id) || av.has(x.g)) return e; if (!back.includes(x.n)) back.push(x.n); return ease({ ...e.was, id: e.id }); })));
  for (let j = i; j < p.weeks.length; j++) for (const d of DAYS) { const day = p.weeks[j][d]; if (!day.rest && day.ex.some((e) => BY_ID[e.lib]?.g === 'run')) day.title = day.title.replace(/\bcardio\b/i, 'run'); }
  p.days = p.weeks[0]; return { plan: p, back };
}
export const weekMinutes = (days, mins) => DAYS.reduce((s, d) => s + (days[d]?.rest === false ? mins(days[d]) : 0), 0);
export { detail };
