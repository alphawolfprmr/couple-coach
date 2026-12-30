// Every plan an AI writes goes through these fixed rules before anyone sees it. The AI brings the personal touch;
// this makes sure the week is balanced, starts at the right level, fits the time, and leaves room to recover.
import { BY_ID, LIBRARY, avoidGroups, canDo, dayMinutes, leftOut, make } from './library.js';
import { DAYS, REST, buildPlan, isRunner, level } from './planner.js';
const FIRST = new Set(['goblet_squat', 'romanian_deadlift', 'floor_press', 'shoulder_press', 'dumbbell_row', 'lat_pulldown', 'leg_press', 'kettlebell_deadlift']); // steady with a light weight, so fine from day one
const AREAS = [['legs', ['squat', 'lunge']], ['hips', ['hinge', 'glutes']], ['push', ['push', 'press']], ['pull', ['pull']], ['core', ['core']]];
const g = (e) => BY_ID[e.lib]?.g; const LIGHT = ['warmup', 'mobility', 'walk', 'run'];
const lifts = (d) => d.ex.filter((e) => !LIGHT.includes(g(e))); const strong = (d) => !!d && !d.rest && lifts(d).length >= 2;
const covers = (days) => AREAS.filter(([, l]) => DAYS.some((d) => days[d]?.rest === false && days[d].ex.some((e) => l.includes(g(e))))).map(([k]) => k);
const apart = (days) => DAYS.reduce((n, d, i) => n + (strong(days[d]) && strong(days[DAYS[(i + 1) % 7]]) ? 1 : 0), 0); // strength days that touch
const tooHard = (x, lv) => (lv === 1 ? x.lv === 3 || (x.lv === 2 && !x.e.length && x.g !== 'run' && !FIRST.has(x.id)) || ['easy_run', 'long_run'].includes(x.id) : false);

export function vet(plan, me, { full = false, asked = '' } = {}) {
  const lv = level(me), mins = me.minutes || 30, avoid = avoidGroups(me.limits), said = asked.toLowerCase(); const ok = (x) => canDo(x.id, me.equipment) && !avoid.has(x.id) && !avoid.has(x.g); const wanted = (x) => said && x.n.toLowerCase().split(/[\s/-]+/).some((w) => w.length > 3 && said.includes(w.replace(/s$/, '')));
  const choose = (groups, used) => LIBRARY.filter((x) => groups.includes(x.g) && ok(x) && !tooHard(x, lv) && x.lv < 3 && !used.has(x.id)).sort((a, b) => (FIRST.has(b.id) - FIRST.has(a.id)) || groups.indexOf(a.g) - groups.indexOf(b.g) || a.lv - b.lv)[0];
  const add = (id) => { const e = make(id); if (e.sets) e.sets = Math.min(e.sets, lv === 1 && mins <= 20 ? 2 : 3); return e; };
  const days = {}; for (const d of DAYS) { const day = plan.days[d]; if (!day || day.rest) { days[d] = { ...REST, ex: [] }; continue; } const used = new Set(); const ex = [];
    for (const e0 of day.ex) { let e = { ...e0 }; let x = BY_ID[e.lib]; if (!x) { ex.push(e); continue; }
      if (tooHard(x, lv) && !wanted(x)) { const alt = x.g === 'run' ? ['treadmill_run', 'run_walk'].map((id) => BY_ID[id]).find((y) => ok(y)) : choose([x.g], used); if (!alt) continue; const n = add(alt.id); if (n.mins && e.mins) n.mins = e.mins; if (n.sets && e.sets) n.sets = Math.min(n.sets, e.sets); e = n; x = alt; }
      if (used.has(x.id)) continue; used.add(x.id); if (lv === 1) { if (e.sets) e.sets = Math.min(e.sets, 3); if (e.reps) e.reps = Math.min(15, Math.max(6, e.reps)); if (e.secs) e.secs = Math.min(40, e.secs); }
      if (/\b\d+(\.\d+)?\s?(lbs?|pounds?|kgs?|kilos?)\b/i.test(e.note || '')) delete e.note; // the app picks weights from what they really lift
      ex.push(e); }
    days[d] = ex.some((e) => !['warmup', 'mobility'].includes(g(e))) ? { ...day, ex } : { ...REST, ex: [] }; }
  const out = (dd) => ({ ...plan, days: dd }); if (!full) return DAYS.some((d) => !days[d].rest) ? out(days) : null;

  // ---- a whole new week: check it as a week ----
  const own = buildPlan(me); const chosen = me.trainDays?.length ? me.trainDays : DAYS.filter((d) => !own.days[d].rest); for (const d of chosen) { const x = days[d]; if (x.rest || dayMinutes(x) < mins * 0.4 || (!strong(x) && !x.ex.some((e) => ['walk', 'run'].includes(g(e))))) days[d] = own.days[d]; else days[d] = { ...x, ex: x.ex.map((e) => (e.sets === 1 ? { ...e, sets: 2 } : e)) }; } // a day with next to nothing in it isn't a workout
  const n = chosen.length, need = Math.min(2, n); const run = isRunner(me) && !avoid.has('run'); if (DAYS.filter((d) => strong(days[d])).length < need) return { ...own, why: own.why }; // not a balanced week, so use the one built by rule
  if (run && !DAYS.some((d) => days[d].ex.some((e) => g(e) === 'run'))) return own;
  const S = () => DAYS.filter((d) => strong(days[d])).sort((a, b) => dayMinutes(days[a]) - dayMinutes(days[b]));
  for (const [k, l] of AREAS) if (!covers(days).includes(k)) { const d = S()[0]; const x = choose(l, new Set(days[d].ex.map((e) => e.lib))); if (!x) continue; const at = days[d].ex.findIndex((e) => g(e) === 'mobility'); const e = add(x.id); e.vital = true; days[d] = { ...days[d], ex: at < 0 ? [...days[d].ex, e] : [...days[d].ex.slice(0, at), e, ...days[d].ex.slice(at)] }; }
  for (const d of DAYS) { let day = days[d]; if (day.rest) continue; const twice = day.ex.filter((e) => ['walk', 'run'].includes(g(e))).sort((a, b) => b.mins - a.mins); if (twice.length > 1) day = { ...day, ex: day.ex.filter((e) => !twice.slice(1).includes(e)) }; /* one cardio piece a day is plenty */ if (strong(day)) {
      if (!['warmup', 'walk', 'run'].includes(g(day.ex[0]))) { const w = ['march', 'step_jack', 'easy_walk'].find((id) => ok(BY_ID[id])); const had = day.ex.find((e) => g(e) === 'warmup'); if (w) day = { ...day, ex: [had || make(w, { mins: 3 }), ...day.ex.filter((e) => e !== had)] }; }
      if (mins >= 20 && !day.ex.some((e) => g(e) === 'mobility')) day = { ...day, ex: [...day.ex, make('full_stretch', { mins: mins >= 25 ? 4 : 2 })] }; }
    const only = (e) => AREAS.some(([, l]) => l.includes(g(e)) && !DAYS.some((q) => (q === d ? day : days[q]).ex.some((o) => o !== e && l.includes(g(o))))); // the week's one move for that area
    for (let i = 0; i < 40 && dayMinutes(day) > mins + 4 && !day.ex.some((e) => e.mi); i++) { /* a distance they gave is never cut to fit the clock */ const ex = day.ex.map((e) => ({ ...e })); const c = ex.filter((e) => e.mins > 8 && !['warmup', 'mobility'].includes(g(e))).sort((a, b) => b.mins - a.mins)[0]; const w = lifts(day); const spare = w.length > 3 && [...ex].reverse().find((e) => ['arms', 'calves'].includes(g(e))) || (w.length > 4 && [...ex].reverse().find((e) => !LIGHT.includes(g(e)) && !only(day.ex.find((o) => o.id === e.id)))); const many = [...ex].reverse().find((e) => e.sets > 2); const warm = ex.find((e) => ['warmup', 'mobility'].includes(g(e)) && e.mins > 4);
      if (c && (!w.length || c.mins > mins / 2)) c.mins = Math.max(8, c.mins - 5); else if (warm) warm.mins = 4; else if (many) many.sets--; else if (spare) ex.splice(ex.indexOf(spare), 1); else if (c) c.mins = Math.max(8, c.mins - 5); else break; day = { ...day, ex }; }
    const c = day.ex.find((e) => ['walk', 'run'].includes(g(e))); if (c && !strong(day) && dayMinutes(day) < mins * 0.7) day = { ...day, ex: day.ex.map((e) => (e === c ? { ...e, mins: Math.min(60, Math.round((e.mins + mins * 0.9 - dayMinutes(day)) / 5) * 5) } : e)) };
    days[d] = { ...day, ex: day.ex.map(({ vital, ...e }) => e) }; }
  // a day between strength days when the week allows it
  const ds = DAYS.filter((d) => !days[d].rest); if (apart(days) && ds.length <= 6) { let best = days, low = apart(days); const go = (left, acc) => { if (!low) return; if (!left.length) { const t = { ...days }; ds.forEach((d, i) => { t[d] = acc[i]; }); const k = apart(t); if (k < low) { low = k; best = t; } return; } left.forEach((x, i) => go(left.filter((_, j) => j !== i), [...acc, x])); }; go(ds.map((d) => days[d]), []); return out(best); }
  return out(days);
}

// What's true about a plan, in plain words. Nothing is claimed that this week doesn't really do.
export function strengths(plan, me) {
  const days = plan.weeks?.[0] || plan.days; const S = DAYS.filter((d) => strong(days[d])), c = covers(days), r = []; const all = c.length === AREAS.length; const lv = level(me);
  if (S.length >= 2) r.push([all ? `Your whole body, ${S.length === 2 ? 'twice' : `${S.length} times`} a week` : `Strength ${S.length === 2 ? 'twice' : `${S.length} times`} a week`, all ? 'Legs, hips, chest, back and core are all in there. At least two days a week is the standard advice for adults.' : 'At least two days a week is the standard advice for adults.']);
  if (lv === 1) r.push(['It starts easy on purpose', 'Beginner-friendly moves, two or three sets each. You should finish feeling you could have done a bit more.']);
  if (S.length >= 2 && !apart(days)) r.push(['A day between strength days', 'Your muscles rebuild while you rest. That’s when you get stronger.']);
  if (S.length && S.every((d) => ['warmup', 'walk', 'run'].includes(g(days[d].ex[0])))) r.push(['You warm up first, every time', 'A few easy minutes so nothing starts cold.']);
  if (plan.weeks?.length === 4 || !plan.weeks) r.push(['It grows in small steps', 'About one more rep, or a minute or two more, each week. Then we hold steady so it feels like yours.']);
  const l = leftOut(me.limits); if (l) r.push(['It works around what you told me', `I left out ${l}.`]); return r;
}
