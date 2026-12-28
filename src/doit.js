// Carries out what someone just told their coach, and offers a way back.
import { dayFor, get, save, today, logFor } from './store.js';
import { planAround } from './protect.js';
import { DAY_FULL, REST, addDays, dayKey, shortVersion, targetBlock } from '../shared/planner.js';
import { uid } from '../shared/library.js';
export function carryOut(a) {
  const out = []; if (!a) return out; const t = today(); const now = () => get().data; const { me } = now();
  if (a.log_weight) { const old = now().weights?.[t] || null, was = me.weight; save.weight(t, a.log_weight); save.me({ weight: String(a.log_weight) }); out.push({ text: `Logged ${a.log_weight} lb`, undo: () => { save.weight(t, old); save.me({ weight: was }); } }); }
  if (a.log_steps) { const old = now().move?.[t]?.steps || 0; save.move(t, a.log_steps); out.push({ text: `Logged ${a.log_steps.toLocaleString()} steps`, undo: () => save.move(t, old) }); }
  if (a.food?.length && !targetBlock(me)) { const f = now().food[t] || { entries: [], base: null }; save.food(t, { ...f, entries: [...f.entries, ...a.food.map((x) => ({ ...x, id: uid() }))] }); out.push({ text: `Added ${a.food.map((x) => x.name).join(', ')}${me.hideNumbers ? '' : `, ${a.food.reduce((s, x) => s + x.cal, 0)} calories`}`, undo: () => save.food(t, f) }); }
  if (a.limits) { const r = planAround(a.limits); const what = r.areas.length ? `your ${r.areas.join(' and ')}` : a.limits; const sw = r.changed.slice(0, 2).map((c) => (c.to ? `${c.from} is now ${c.to}` : `${c.from} is out`)).join(', ');
    out.push({ text: `I’ll be careful with ${what}. ${sw ? `${sw}${r.changed.length > 2 ? `, plus ${r.changed.length - 2} more` : ''}.` : 'Your plan already works around it.'}`, undo: r.undo }); }
  const day = dayFor(now(), t), old = now().over[t] || null; const started = logFor(now(), t, day).done.length > 0;
  if (a.move_to && !day.rest) {
    const to = a.move_to === 'tomorrow' ? addDays(t, 1) : [1, 2, 3, 4, 5, 6].map((i) => addDays(t, i)).find((d) => dayKey(d) === a.move_to);
    if (to) { const o2 = now().over[to] || null, other = dayFor(now(), to); save.over(t, structuredClone(other)); save.over(to, structuredClone(day)); out.push({ text: other.rest ? `Moved today’s workout to ${DAY_FULL[dayKey(to)]}` : `Swapped today with ${DAY_FULL[dayKey(to)]}`, undo: () => { save.over(t, old); save.over(to, o2); } }); }
  } else if (a.today === 'short' && !day.rest && !day.short && !started) { save.over(t, shortVersion(day)); out.push({ text: 'Swapped today to a 15-minute version', undo: () => save.over(t, old) }); } else if (a.today === 'rest' && !day.rest && !started) { save.over(t, { ...REST, ex: [] }); out.push({ text: 'Made today a rest day', undo: () => save.over(t, old) }); }
  return out;
}
