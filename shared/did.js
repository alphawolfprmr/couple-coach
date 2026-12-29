// What really happened on a day, which isn't always what was planned.
import { BY_ID, dayMinutes, estMinutes, make, matchByName, uid } from './library.js';
import { libOf } from './health.js';
import { freshCopy } from './moves.js';
const groupOf = (e) => (BY_ID[e.lib] || matchByName(e.name)).g;
export const isBlock = (e) => !!e.mins && !e.lib && !e.mi && /kettlebell|strength|weights?|lift|circuit|dumbbell|core/i.test(e.name || '');
export const isLift = (w) => { const l = libOf(w.name); return !l || l === 'strength'; };
export const sameKind = (w, e) => (isLift(w) ? !!e.sets || isBlock(e) : !!e.mins && (e.lib === libOf(w.name) || groupOf(e) === groupOf(make(libOf(w.name)))));
export const say = (w) => (w.mi ? `${w.mi} mile ${w.name.toLowerCase()}, ${w.mins} min` : `${w.mins} minute ${w.name.toLowerCase()}`);
// One watch workout, as moves. A saved routine brings its own moves, and the watch brings the time.
export function partOf(w, routine) { const lib = libOf(w.name); if (routine) return { name: routine.name, mins: w.mins, id: w.id, ex: freshCopy(routine.ex) }; const x = { mins: Math.min(600, w.mins), ...(w.mi ? { mi: w.mi } : {}), name: w.name }; return { name: w.name, mins: w.mins, id: w.id, ex: [lib && lib !== 'strength' ? make(lib, x) : { id: uid(), lib: null, ...x }] }; }
export function dayOf(parts, title) {
  const ex = parts.flatMap((p) => p.ex).slice(0, 20); const names = [...new Set(parts.map((p) => p.name))]; const mins = Math.min(600, Math.round(parts.reduce((s, p) => s + p.mins, 0)));
  return { day: { title: (title || (names.length > 2 ? `${names[0]} + ${names.length - 1} more` : names.join(' + '))).slice(0, 60), rest: false, own: true, ex }, log: { done: ex.map((e) => e.id), total: ex.length, finished: true, mins, est: mins, counted: parts.map((p) => p.id).filter(Boolean) } };
}
// "I did a 5 mile run and my kettlebells": use the watch's time and distance where it saw the same thing.
export function partsFromMoves(ex, seen = []) {
  const left = [...seen], parts = [], lifts = ex.filter((e) => !e.mins || isBlock(e)); const take = (f) => { const i = left.findIndex(f); return i < 0 ? null : left.splice(i, 1)[0]; };
  for (const e of ex.filter((x) => x.mins && !isBlock(x))) { const w = take((x) => !isLift(x) && sameKind(x, e)); parts.push({ name: e.name, mins: w?.mins || estMinutes(e), id: w?.id, ex: [w ? { ...e, pace: undefined, mins: w.mins, ...(e.mi || w.mi ? { mi: w.mi || e.mi } : {}) } : e] }); }
  if (lifts.length) { const w = take(isLift); const p = { name: lifts.length === 1 ? lifts[0].name : 'Strength', mins: w?.mins || dayMinutes({ ex: lifts }), id: w?.id, ex: lifts }; if (ex.findIndex((e) => !e.mins || isBlock(e)) < ex.findIndex((e) => e.mins && !isBlock(e))) parts.unshift(p); else parts.push(p); }
  return parts;
}
