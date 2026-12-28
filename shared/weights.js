// What weight to start with, and what to try next. Deliberately on the light side:
// the first session should feel doable, and the log takes over from there.
import { readWeights } from './gear.js';
import { daysBetween } from './planner.js';
// how it's held, tool, then share of body weight for a new, some-experience and experienced lifter
const W = {
  goblet_squat: ['one', 'db', 0.1, 0.18, 0.28], romanian_deadlift: ['each', 'db', 0.08, 0.15, 0.25], dumbbell_lunge: ['each', 'db', 0.05, 0.1, 0.18], floor_press: ['each', 'db', 0.06, 0.13, 0.22], bench_press: ['each', 'db', 0.06, 0.14, 0.25],
  shoulder_press: ['each', 'db', 0.05, 0.1, 0.17], dumbbell_row: ['one', 'db', 0.08, 0.15, 0.26], biceps_curl: ['each', 'db', 0.05, 0.09, 0.14], triceps_extension: ['one', 'db', 0.06, 0.12, 0.18], lateral_raise: ['each', 'db', 0.03, 0.05, 0.08],
  kettlebell_deadlift: ['one', 'kb', 0.15, 0.3, 0.45], kettlebell_swing: ['one', 'kb', 0.1, 0.2, 0.3],
  back_squat: ['bar', 'bar', 0.3, 0.6, 0.9], barbell_deadlift: ['bar', 'bar', 0.4, 0.8, 1.15], barbell_row: ['bar', 'bar', 0.3, 0.42, 0.6], barbell_bench: ['bar', 'bar', 0.3, 0.5, 0.75],
  lat_pulldown: ['stack', 'stack', 0.3, 0.45, 0.65], leg_press: ['stack', 'stack', 0.4, 0.9, 1.4],
};
const SIZES = { db: [3, 5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90, 100], kb: [10, 15, 18, 26, 35, 44, 53, 62, 70, 88], bar: Array.from({ length: 80 }, (_, i) => 45 + i * 5), stack: Array.from({ length: 50 }, (_, i) => 10 + i * 10) };
export const HOLD = { each: 'in each hand', one: '', bar: 'including the bar', stack: 'on the machine' };
export const isWeighted = (ex) => !!W[ex.lib];
export const holdOf = (ex) => (W[ex.lib] ? W[ex.lib][0] : null);
export const keyOf = (ex) => ex.lib || ex.name.toLowerCase();
const nth = (me) => (/experienced|regularly/i.test(me.experience || '') ? 4 : /some/i.test(me.experience || '') ? 3 : 2);

// The most recent session before `date` where this move was logged
export function lastTime(logs, ex, date) {
  const k = keyOf(ex);
  for (const d of Object.keys(logs || {}).sort().reverse()) { if (d >= date) continue; const s = logs[d].sets?.[k]?.sets.filter((x) => x.ok && (x.lb || x.reps)); if (s?.length) return { date: d, sets: s, feel: logs[d].feel, top: Math.max(...s.map((x) => x.lb || 0)) }; }
  return null;
}
export const setsText = (sets, ex) => { const lbs = [...new Set(sets.map((s) => s.lb || 0))]; const n = sets.map((s) => s.reps).filter(Boolean).join(', '); const u = ex?.secs ? ' sec' : ''; return lbs.length === 1 ? `${lbs[0] ? `${lbs[0]} lb × ` : ''}${n}${u}` : sets.map((s) => `${s.lb || 0} lb × ${s.reps}`).join(', '); };

export function suggestWeight(ex, me, logs, date) {
  const last = lastTime(logs, ex, date); const w = W[ex.lib];
  if (!w && !last?.top) return { lb: 0, reps: 0, last, why: '' };
  const own = w?.[1] === 'db' ? readWeights(me.dumbbells) : []; const sizes = own.length ? own : SIZES[w?.[1] || 'db'];
  const up = (x) => sizes.find((s) => s > x) ?? x, down = (x) => [...sizes].reverse().find((s) => s < x) ?? x; const goal = ex.reps || 0;
  if (last?.top) {
    const low = Math.min(...last.sets.map((s) => s.reps || 0)); const away = daysBetween(last.date, date); if (away > 21) { const lb = down(last.top); return { lb, reps: goal, last, why: 'It’s been a few weeks, so start a little lighter. It comes back quickly.' }; }
    const full = last.sets.length >= Math.min(ex.sets || 1, 3); const top = goal >= 8 ? 12 : goal + 2; // the top of the range has to be reached before the weight goes up
    if (last.feel === 'tough' || (goal && low < goal * 0.75)) { const lb = low < goal * 0.75 ? down(last.top) : last.top; return { lb, reps: goal, last, why: lb < last.top ? 'Last time was a push, so ease back a little.' : 'Same again. Stay here until it feels smoother.' }; }
    if (goal && full && low >= top) { const lb = up(last.top); const big = lb > last.top * 1.1; if (lb === last.top) return { lb, reps: low + 1, last, why: 'You’re at your heaviest, so add a rep or slow each one down.' }; return { lb, reps: big && goal >= 8 ? 8 : goal, last, why: big && goal >= 8 ? `You did ${low} every set, so you’ve earned more weight. It’s a real jump, so do fewer reps.` : `You did ${low} every set, so you’ve earned a little more weight.` }; }
    if (goal && full && low >= goal) return { lb: last.top, reps: Math.min(top, low + 1), last, why: `Same weight, one more rep. At ${top} reps in every set, we go heavier.` };
    return { lb: last.top, reps: goal, last, why: 'Same as last time. Get every set to the target first.' };
  }
  const body = parseFloat(me.weight) || 150; let aim = body * w[nth(me)]; const age = parseInt(me.age, 10);
  if (age >= 60 || (age && age < 18)) aim *= 0.8; if (/pregnan|post\s?-?partum|surgery|c-?section/i.test(me.limits || '')) aim *= 0.7;
  const lb = [...sizes].reverse().find((s) => s <= aim * 1.15) ?? sizes[0];
  const why = lb > aim * 1.7 ? (w[1] === 'bar' ? 'That’s just the empty bar. If it feels heavy, swap to dumbbells.' : 'It’s your lightest, but it may feel heavy here. No weight at all is a fine start.') : w[1] === 'bar' && lb === 45 ? 'That’s just the empty bar, and it’s the right place to start.' : 'A light starting point. You should finish feeling you had 3 more in you.';
  return { lb, reps: ex.reps || 0, last, why };
}
export const volume = (log) => Object.entries(log?.sets || {}).reduce((t, [k, v]) => t + v.sets.reduce((s, x) => s + (x.ok ? (x.lb || 0) * (x.reps || 0) * (W[k]?.[0] === 'each' ? 2 : 1) : 0), 0), 0);
export const minutesOf = (log) => log?.mins || log?.est || 0;
