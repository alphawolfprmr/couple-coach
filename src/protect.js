// One way to plan around a sore spot, whether they pressed "This hurts" or just told the coach.
import { dayFor, get, logFor, save, today } from './store.js';
import { comeBack, dodge, dodgeDay } from '../shared/block.js';
import { avoidGroups, uid } from '../shared/library.js';
import { careNote, concernParts } from '../shared/limits.js';
export const AREAS = ['knee', 'back', 'shoulder', 'hip', 'wrist', 'elbow', 'ankle', 'neck'];
export const soreLine = (area) => `sore ${area}`;
const LASTING = /surger|torn|tear|replace|chronic|arthrit|herniat|disc|fractur|broke|no \w+|hate|avoid/i;
export function areasIn(text) { const t = concernParts(text).join('. ').toLowerCase(); return AREAS.filter((a) => new RegExp(`\\b${a}s?\\b`).test(t)); }
function apply(add, areas, date) { // changes today, moved days and the weeks ahead, with one undo for all of it
  const { data } = get(); const t = today(); const { me } = data; const old = { plan: data.plan, limits: me.limits || '', hurts: me.hurts || [], over: {} };
  const kept = old.limits.split('. ').filter((x) => x && !areas.includes(x.trim().toLowerCase()) && !add.includes(x)); const limits = [...kept, ...add].join('. ').slice(0, 500); const next = { ...me, limits };
  const { plan, changed } = dodge(data.plan, date < t ? date : t, next); const note = (l) => l.forEach((o) => { if (!changed.some((c) => c.from === o.from)) changed.push(o); });
  const days = [...new Set([date, ...Object.keys(data.over || {}).filter((d) => d >= t && data.over[d])])].map((d) => { const day = dayFor(data, d); return day.rest ? null : [d, dodgeDay(day, next, logFor(data, d, day).done)]; }).filter((x) => x && x[1].out.length);
  save.me({ limits, guard: limits, hurts: [...old.hurts.filter((h) => !areas.includes(h.area)), ...areas.map((area) => ({ id: uid(), area, date: t, asked: null }))] }); save.plan(plan);
  for (const [d, r] of days) { old.over[d] = data.over[d] || null; note(r.out); save.over(d, r.day); }
  return { changed, undo: () => { save.plan(old.plan); for (const d in old.over) save.over(d, old.over[d]); save.me({ limits: old.limits, guard: old.limits, hurts: old.hurts }); } };
}
export const protect = (area, date) => apply([soreLine(area)], [area], date);
export function planAround(text) { // from the coach chat, in whatever words were used
  const areas = LASTING.test(text) || careNote(text) ? [] : areasIn(text); const covered = avoidGroups(areas.map(soreLine).join('. ')); const extra = !areas.length || [...avoidGroups(text)].some((x) => !covered.has(x));
  return { areas, ...apply([...areas.map(soreLine), ...(extra ? [text.trim()] : [])], areas, today()) };
}
// Whatever is on the careful-with list, however it got there, the plan has to match. Runs once per change to that list.
export function keepSafe() {
  const { data } = get(); const { me } = data; const limits = me.limits || ''; if ((me.guard || '') === limits || !data.plan) return null; if (!limits) { save.me({ guard: '' }); return null; }
  const bare = AREAS.filter((a) => limits.split('. ').some((x) => x.trim().toLowerCase() === a)); // "knee" on its own came from chat: treat it like any sore spot, and ask about it later
  const r = apply(bare.map(soreLine), bare, today()); return r.changed.length ? { ...r, limits: get().data.me.limits, undo: () => { r.undo(); save.me({ guard: limits }); } } : null;
}
// Better now: stop avoiding it, and bring the old moves back a notch lighter. Anything that sounds lasting stays on the list until they take it off themselves.
export function healed(areas) {
  const { data } = get(); const { me } = data; const t = today(); const parts = (me.limits || '').split('. '); const keep = parts.filter((x) => LASTING.test(x) || !areasIn(x).length || !areasIn(x).every((a) => areas.includes(a))); if (keep.length === parts.length) return null;
  const limits = keep.join('. '), next = { ...me, limits }, r = comeBack(data.plan, t, next), old = { plan: data.plan, limits: me.limits, guard: me.guard || '', hurts: me.hurts || [] };
  save.me({ limits, guard: limits, hurts: old.hurts.filter((h) => !areas.includes(h.area)) }); save.plan(r.plan); return { back: r.back, undo: () => { save.plan(old.plan); save.me({ limits: old.limits, guard: old.guard, hurts: old.hurts }); } };
}
