// Carries out what someone just told their coach, and offers a way back.
import { dayFor, get, save, today, logFor } from './store.js';
import { areasIn, healed, planAround } from './protect.js';
import { freshCopy, screen } from '../shared/moves.js';
import { saveRoutine } from './routines.jsx';
import { mealNow } from './food.jsx';
import { mealSum } from '../shared/foods.js';
import { setDid } from './recap.jsx';
import { partsFromMoves } from '../shared/did.js';
import { DAYS, DAY_FULL, REST, addDays, dayKey, shortVersion, targetBlock } from '../shared/planner.js';
import { detail, uid } from '../shared/library.js';
export function carryOut(a) {
  const out = []; if (!a) return out; const t = today(); const now = () => get().data; const { me } = now();
  if (a.log_weight) { const old = now().weights?.[t] || null, was = me.weight; save.weight(t, a.log_weight); save.me({ weight: String(a.log_weight) }); out.push({ text: `Logged ${a.log_weight} lb`, undo: () => { save.weight(t, old); save.me({ weight: was }); } }); }
  if (a.log_steps) { const old = now().move?.[t]?.steps || 0; save.move(t, a.log_steps); out.push({ text: `Logged ${a.log_steps.toLocaleString()} steps`, undo: () => save.move(t, old) }); }
  if (a.food?.length && !targetBlock(me)) { const f = now().food[t] || { entries: [], base: null }; save.food(t, { ...f, entries: [...f.entries, ...a.food.map((x) => ({ m: mealNow(), ...x, id: uid() }))] }); out.push({ text: `Added ${a.food.map((x) => x.name).join(', ')}${me.hideNumbers ? '' : `, ${a.food.reduce((s, x) => s + x.cal, 0)} calories`}`, undo: () => save.food(t, f) }); }
  if (a.meal_save?.items?.length && !targetBlock(me)) { const old = now().meals || [], same = old.find((x) => x.name.toLowerCase() === a.meal_save.name.toLowerCase()); const n = { ...(same || {}), m: mealNow(), ...a.meal_save, id: same?.id || uid() }; save.meals(same ? old.map((x) => (x === same ? n : x)) : [n, ...old]); const sum = mealSum(n); out.push({ text: `Saved “${n.name}” to your meals${me.hideNumbers ? '' : `, ${Math.round(sum.cal).toLocaleString()} calories in all`}`, undo: () => save.meals(old) }); }
  if (a.limits) { const r = planAround(a.limits); const what = r.areas.length ? `your ${r.areas.join(' and ')}` : a.limits; const sw = r.changed.slice(0, 2).map((c) => (c.to ? `${c.from} is now ${c.to}` : `${c.from} is out`)).join(', ');
    out.push({ text: `I’ll be careful with ${what}. ${sw ? `${sw}${r.changed.length > 2 ? `, plus ${r.changed.length - 2} more` : ''}.` : 'Your plan already works around it.'}`, undo: r.undo }); }
  if (a.better) { const ar = areasIn(a.better).length ? areasIn(a.better) : areasIn(`sore ${a.better}`); const r = ar.length ? healed(ar) : null; out.push(r ? { text: `I’ll stop working around your ${ar.join(' and ')}${r.back.length ? `. ${r.back.slice(0, 2).join(' and ')} ${r.back.length > 1 ? 'are' : 'is'} back` : ''}`, undo: r.undo } : { text: 'Your careful-with list is in Settings, under About me' }); }
  if (a.routine?.ex?.length) out.push({ text: `Saved “${a.routine.name}” to your routines`, undo: saveRoutine({ id: uid(), name: a.routine.name, ex: freshCopy(a.routine.ex) }) });
  if (a.workout?.ex?.length && a.workout.done) { // what they already did
    const w = a.workout; const date = w.when === 'yesterday' ? addDays(t, -1) : DAYS.includes(w.when) ? [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(t, -i)).find((d) => dayKey(d) === w.when) : t; const day = dayFor(now(), date), log = logFor(now(), date, day); const kept = w.mode === 'add' && !day.rest ? day.ex.filter((e) => log.done.includes(e.id)) : [];
    const parts = [...(kept.length ? [{ name: day.title, mins: log.mins || log.est || 0, ex: kept }] : []), ...partsFromMoves(freshCopy(w.ex), (now().move?.[date]?.workouts || []).filter((x) => !kept.length || !(log.counted || []).includes(x.id)))]; const undo = setDid(date, parts, kept.length ? '' : w.title); out.push({ text: `Written down for ${date === t ? 'today' : date === addDays(t, -1) ? 'yesterday' : DAY_FULL[dayKey(date)]}: ${parts.flatMap((p) => p.ex).slice(0, 4).map((e) => `${e.name} (${detail(e)})`).join(', ')}`, undo }); return out;
  }
  if (a.workout?.ex?.length) { // one day, exactly as asked
    const w = a.workout; const date = w.when === 'today' ? t : w.when === 'tomorrow' ? addDays(t, 1) : [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(t, i)).find((d) => dayKey(d) === w.when) || t; const was = now().over[date] || null, d0 = dayFor(now(), date), log = now().logs[date]; const more = w.mode === 'add' && !d0.rest;
    const kept = more ? d0.ex : d0.rest ? [] : d0.ex.filter((e) => log?.done.includes(e.id)); save.over(date, { title: more ? d0.title : w.title || `${w.ex[0].name}${w.ex[0].mins && w.ex.some((e) => e.sets) ? ' + strength' : ''}`, rest: false, ex: [...kept, ...freshCopy(w.ex)] }); if (log?.finished) save.log(date, { ...log, finished: false }); // moves already ticked off stay
    const care = screen(w.ex, now().me.limits).care; const say = date === t ? 'today' : DAY_FULL[dayKey(date)];
    out.push({ text: `${more ? `Added to ${say}` : `Changed ${say}`}: ${w.ex.slice(0, 3).map((e) => `${e.name} (${detail(e)})`).join(', ')}${w.ex.length > 3 ? `, and ${w.ex.length - 3} more` : ''}`, undo: () => { save.over(date, was); if (log?.finished) save.log(date, log); } });
    if (care.length) out.push({ note: true, text: `${care[0]} is on your careful list (${now().me.limits}). Stop if it hurts. If it’s better, tell me and I’ll take it off.` }); return out;
  }
  const day = dayFor(now(), t), old = now().over[t] || null; const started = logFor(now(), t, day).done.length > 0;
  if (a.move_to && !day.rest) {
    const to = a.move_to === 'tomorrow' ? addDays(t, 1) : [1, 2, 3, 4, 5, 6].map((i) => addDays(t, i)).find((d) => dayKey(d) === a.move_to);
    if (to) { const o2 = now().over[to] || null, other = dayFor(now(), to); save.over(t, structuredClone(other)); save.over(to, structuredClone(day)); out.push({ text: other.rest ? `Moved today’s workout to ${DAY_FULL[dayKey(to)]}` : `Swapped today with ${DAY_FULL[dayKey(to)]}`, undo: () => { save.over(t, old); save.over(to, o2); } }); }
  } else if (a.today === 'short' && !day.rest && !day.short && !started) { save.over(t, shortVersion(day)); out.push({ text: 'Swapped today to a 15-minute version', undo: () => save.over(t, old) }); } else if (a.today === 'rest' && !day.rest && !started) { save.over(t, { ...REST, ex: [] }); out.push({ text: 'Made today a rest day', undo: () => save.over(t, old) }); }
  return out;
}
