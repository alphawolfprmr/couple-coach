import { flags } from './limits.js';
import { BY_ID, make, canDo, avoidGroups, LIBRARY, dayMinutes, uid, canGoFar, estMiles } from './library.js';

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_FULL = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
export const REST = { title: 'Rest & recovery', rest: true, ex: [] };

// ---- dates (always the person's own calendar day, never UTC) ----
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); };
export const dayKey = (s) => DAYS[(fromIso(s).getDay() + 6) % 7];
export const weekStart = (s) => addDays(s, -DAYS.indexOf(dayKey(s)));
export const daysBetween = (a, b) => Math.round((fromIso(b) - fromIso(a)) / 864e5);

// ---- who this person is ----
// "half a pound" is not a half marathon, and "I hate running" is not a running goal
export const isRunner = (me) => /endurance|\brun(ning|ner|s)?\b|marathon|\b(5|10)\s?k\b|\b(a|my|first|the) half\b(?! (a|an|of|pound|lb|hour))|\brac(e|es|ing)\b/i.test(String(me.goal || '').replace(/\b(hate|dislike|can.?t|cannot|don.?t|do not|not|no|never|without|avoid)\b( \w+){0,3}? run(ning|s)?\b/gi, ''));
export const level = (me) => (/experienced|regularly/i.test(me.experience || '') ? 3 : /some/i.test(me.experience || '') ? 2 : 1);

export function targetBlock(me) {
  const age = parseInt(me.age, 10);
  if (age && age < 18) return 'Growing bodies need plenty of fuel, so I don’t set calorie numbers for anyone under 18. We’ll focus on moving and feeling good.';
  const a = flags(me.limits || ''), b = flags(me.goal || ''); const f = (k) => a[k] || b[k];
  if (f('eating')) return 'Thank you for telling me that. I’m going to leave numbers out completely. A doctor or dietitian is the right person for food support, and I’m glad to help with movement you enjoy.';
  if (f('pregnant') || f('feeding') || f('conceive')) return 'With what you’ve shared, calorie numbers are a conversation for your doctor or midwife. I’ll leave them out and we’ll focus on movement.';
  if (a.birth) return 'You’ve had a baby recently, so I’ll leave calorie numbers out for now. Healing takes energy, and feeding a baby takes even more. When your doctor says you’re ready to work on weight, change “Be careful with” in About me and I’ll add them.';
  if (f('sugar') || f('kidney')) return 'Food targets affect the condition you told me about, so those should come from your doctor or dietitian. I’ll leave numbers out and we’ll focus on movement.';
  return null;
}

export const CAL_FLOOR = 1400;
// Roughly what they burn in a day. Uses height and age when we have them.
export function upkeep(me) {
  const lbs = parseFloat(me.weight) || 0, w = lbs || 155; const n = (me.trainDays || []).length || 3; const m = /(\d)'(\d+)/.exec(me.height || ''); const age = parseInt(me.age, 10); const goal = (me.goal || '').toLowerCase();
  if (lbs && m && age) return (10 * (lbs / 2.2046) + 6.25 * ((+m[1] * 12 + +m[2]) * 2.54) - 5 * age - 78) * (1.35 + n * (level(me) === 3 ? 0.05 : 0.03)); // midpoint of the two standard formulas
  return w * (isRunner(me) ? 15.2 : /strong/.test(goal) ? 14 : 13.2) + n * 35;
}
export function suggestTargets(me) {
  const lbs = parseFloat(me.weight) || 0; const goal = (me.goal || '').toLowerCase(); const a = me.aim; const base = upkeep(me); const n = (me.trainDays || []).length || 3;
  const type = a?.type || (/lose|lean|slim|weight loss|drop.*(lb|pound)/.test(goal) ? 'lose' : ''); const rate = a?.rate || (type === 'gain' ? 0.25 : 0.5); const gap = type === 'lose' ? -rate * 500 : type === 'gain' ? rate * 500 : 0; // about 3,500 calories to a pound
  const t = shapeTargets({ calories: base + gap, protein: (lbs || 155) * (type === 'lose' || type === 'gain' || /strong|muscle/.test(goal) ? 0.75 : 0.65), rough: !lbs });
  const real = Math.round(((base - t.calories) / 500) * 10) / 10; let why;
  if (!lbs) why = 'This is a rough guess, since I don’t know your weight. Tell me any time and I’ll sharpen it.';
  else if (type === 'lose' && t.calories <= CAL_FLOOR && real < rate - 0.1) why = `That’s as low as I go, so you have the energy to train and live. Expect ${real > 0.1 ? `closer to ${real} lb a week` : 'slow, steady change'}, with walking doing the rest.`;
  else if (type === 'lose') why = `That’s about ${Math.round(-gap / 10) * 10} calories a day under what you burn, which works out to around ${rate === 0.5 ? 'half a pound' : `${rate} lb`} a week. Normal meals, nothing extreme.`;
  else if (type === 'gain') why = `A little more than you burn, for slow gains of about ${rate} lb a week.`; else why = `Based on what you told me and ${n} active days a week.`;
  return { ...t, rationale: `${why}${lbs ? ' We’ll adjust it from how it really goes.' : ''}` };
}
export function shapeTargets(t) {
  const calories = Math.round(Math.min(5000, Math.max(CAL_FLOOR, t.calories)) / 50) * 50;
  const protein = Math.round(Math.min(280, Math.max(50, Math.min(t.protein, (calories * 0.35) / 4))) / 5) * 5;
  const fat = Math.round(Math.max(35, t.fat || (calories * 0.29) / 9) / 5) * 5;
  const carbs = Math.max(60, Math.round((calories - protein * 4 - fat * 9) / 20) * 5);
  return { calories, protein, carbs, fat, rationale: t.rationale || '', ...(t.rough ? { rough: true } : {}) };
}
export function tweakTargets(cur, text) {
  const t = text.toLowerCase(); let { calories, protein, fat } = cur; let note;
  const down = /low|less|fewer|cut|reduc|smaller|drop/.test(t); const up = /high|more|increas|bump|rais|bigger|hungry/.test(t);
  if (/protein/.test(t)) { protein += down ? -20 : 20; note = down ? 'Eased protein down by 20 g.' : 'Bumped protein up by 20 g and kept calories the same.'; }
  else if (/carb/.test(t)) { fat += down ? 12 : -10; protein += down ? 10 : 0; note = down ? 'Trimmed carbs and moved that energy to protein and fats.' : 'Made more room for carbs.'; }
  else if (/cal|food|eat|hungry/.test(t) && (up || down)) { calories += down && !/hungry/.test(t) ? -150 : 150; fat = 0; note = down && !/hungry/.test(t) ? 'Lowered it by about 150 calories.' : 'Added about 150 calories so you have more fuel.'; }
  else return { targets: cur, note: 'I can nudge calories, protein or carbs up or down. For example: “a bit more protein”.' };
  const next = shapeTargets({ ...cur, calories, protein, fat });
  if (down && cur.calories <= CAL_FLOOR && next.calories === CAL_FLOOR && /cal|food|eat/.test(t)) note = `I keep a floor of ${CAL_FLOOR} calories so you have the energy to train and recover.`;
  return { targets: next, note };
}

// ---- building a week without needing Gemini ----
const FIRST_WEIGHTS = new Set(['goblet_squat', 'romanian_deadlift', 'floor_press', 'shoulder_press', 'dumbbell_row', 'lat_pulldown', 'leg_press', 'kettlebell_deadlift']); // fine for beginners who own them
export function buildPlan(me, seed = 0) {
  const lv = level(me); const runner = isRunner(me); const avoid = avoidGroups(me.limits);
  const mins = me.minutes || 30; const eq = me.equipment || [];
  const ok = (x) => canDo(x.id, eq) && !avoid.has(x.id) && !avoid.has(x.g);
  const used = {};
  const pick = (g, n = 0) => {
    const list = LIBRARY.filter((x) => x.g === g && (x.lv <= lv || FIRST_WEIGHTS.has(x.id)) && ok(x)).sort((a, b) => b.lv - a.lv || a.id.localeCompare(b.id));
    if (!list.length) return null;
    used[g] = (used[g] ?? -1) + 1;
    return list[(used[g] + n + seed) % Math.min(list.length, lv === 3 ? 2 : 3)].id;
  };
  const tune = (id) => {
    const e = make(id);
    if (e.sets) e.sets = Math.min(e.sets, mins <= (lv === 1 ? 20 : 15) ? 2 : 3 + (lv === 3 ? 1 : 0));
    return e;
  };
  const strength = (title, groups, budget = mins) => {
    const ex = []; let left = budget;
    if (budget >= 15) { ex.push(make('march', { mins: 3 })); left -= 3; }
    const stretch = budget >= 20; const cool = budget >= 25 ? 4 : 2; if (stretch) left -= cool;
    const cap = budget < 20 ? 4 : budget <= 35 ? 5 : 7; let count = 0;
    for (const g of groups) {
      if (count >= cap) break;
      const id = pick(g) || pick({ squat: 'glutes', lunge: 'glutes', hinge: 'glutes', glutes: 'squat', press: 'pull', push: 'press' }[g] || 'core');
      if (!id || ex.some((e) => e.lib === id)) continue;
      const e = tune(id); const cost = dayMinutes({ ex: [e] });
      if (cost > left + 1.5) continue;
      ex.push(e); left -= cost; count++;
    }
    if (stretch) ex.push(make('full_stretch', { mins: cool }));
    return { title, ex };
  };
  const A = () => strength('Full body: squat & push', ['squat', 'push', 'pull', 'core', 'glutes', 'arms']);
  const B = () => strength('Full body: hips & back', ['hinge', 'pull', 'press', 'core', 'glutes', 'calves']);
  const C = () => strength('Full body: legs & arms', ['lunge', 'push', 'pull', 'arms', 'core', 'calves']);
  const canRun = !avoid.has('run');
  const machines = LIBRARY.filter((x) => x.g === 'walk' && x.e.length && ok(x)).map((x) => x.id); let turn = seed;
  const cardioPick = () => (machines.length && !eq.includes('gym') ? machines[turn++ % machines.length] : [lv > 1 ? 'brisk_walk' : 'easy_walk', ...machines][turn++ % (1 + machines.length)]);
  const jog = () => (canDo('treadmill_run', eq) && !eq.includes('gym') ? 'treadmill_run' : 'run_walk');
  const walk = (title) => ((id) => ({ title: title || (id.includes('walk') ? 'Walk & loosen up' : 'Easy cardio & stretch'), ex: [make(id, { mins: Math.max(10, Math.min(40, mins - 5)) }), make(ok(BY_ID.hip_flexor_stretch) ? 'hip_flexor_stretch' : 'full_stretch', { mins: 2 }), ...(ok(BY_ID.cat_cow) ? [make('cat_cow')] : [])] }))(cardioPick());
  const run = (id0, m, title0) => { const calm = lv > 1 && avoid.has(id0); const id = calm ? 'easy_run' : id0, title = calm ? 'Easy run' : title0; /* no hard running for a heart that shouldn't have it */ return { title, ex: [make(lv === 1 ? jog() : id, { mins: Math.round(m / 5) * 5 }), make('hamstring_stretch', { mins: 3 })] }; };
  const runPlus = (title, groups) => { const half = Math.round(Math.max(10, mins * 0.45) / 5) * 5; const s = strength('', groups, Math.max(8, mins - half)); return { title, ex: [make(lv === 1 ? jog() : 'easy_run', { mins: half }), ...s.ex.filter((e) => e.lib !== 'march')] }; };
  const days = [...(me.trainDays?.length ? me.trainDays : ['Mon', 'Wed', 'Sat'])].sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b));
  const n = days.length;
  let list;
  if (runner && canRun) {
    const long = () => run('long_run', lv === 1 ? mins : Math.max(mins, Math.floor(Math.min(90, mins * 1.4) / 5) * 5), 'Long easy run');
    const tempo = () => run('tempo_run', Math.min(mins, 45), lv === 1 ? 'Run / walk' : 'Tempo run');
    const ints = () => run('intervals', Math.min(mins, 50), lv === 1 ? 'Run / walk' : 'Intervals');
    const eA = () => runPlus('Easy run + upper body', ['push', 'pull', 'core', 'press', 'arms', 'pull']);
    const eB = () => runPlus('Easy run + legs & hips', ['hinge', 'squat', 'core', 'lunge', 'calves', 'glutes']);
    const shake = () => run('easy_run', Math.max(15, Math.min(35, mins * 0.7)), 'Easy shakeout');
    list = { 1: [eA], 2: [eA, eB], 3: [eA, eB, long], 4: [eA, ints, eB, long], 5: [eA, ints, eB, tempo, long], 6: [eA, ints, eB, tempo, shake, long], 7: [eA, ints, eB, tempo, shake, long, walk] }[n];
  } else if (lv === 1) list = { 1: [A], 2: [A, B], 3: [A, walk, B], 4: [A, walk, B, walk], 5: [A, walk, B, walk, C], 6: [A, walk, B, walk, C, () => walk('Easy weekend walk')], 7: [A, walk, B, walk, C, walk, walk] }[n];
  else list = { 1: [A], 2: [A, B], 3: [A, B, C], 4: [A, B, walk, C], 5: [A, B, walk, C, walk], 6: [A, B, walk, C, A, walk], 7: [A, B, walk, C, A, B, walk] }[n];
  const out = {};
  DAYS.forEach((d) => { out[d] = { ...REST, ex: [] }; });
  days.forEach((d, i) => { out[d] = { rest: false, ...list[i]() }; });
  const what = runner && canRun ? (lv === 1 ? 'run/walks and short strength' : 'running and strength') : lv === 1 ? 'simple strength and walks' : 'strength with easy cardio';
  const why = `${n} day${n > 1 ? 's' : ''} of ${what}, around ${mins} minutes each${me.limits ? `, built around what you said about “${me.limits.slice(0, 60)}”` : ''}. ${lv === 1 ? 'It starts easier than you might expect on purpose, so finishing feels good.' : 'Harder days are followed by easier ones so you recover.'}`;
  return { label: 'Your first four weeks', why, days: out };
}

// 15-minute version of whatever today already is.
export function shortVersion(day) {
  const main = day.ex.filter((e) => !['warmup', 'mobility'].includes(BY_ID[e.lib]?.g));
  const cardio = main.find((e) => e.mins && ['walk', 'run'].includes(BY_ID[e.lib]?.g));
  if (cardio) return { title: `${day.title}, short version`, rest: false, short: true, ex: [{ ...cardio, id: uid(), mins: Math.min(12, cardio.mins), mi: undefined, pace: undefined, ...(cardio.mi ? { note: undefined } : {}), lib: cardio.lib === 'intervals' || cardio.lib === 'tempo_run' || cardio.lib === 'long_run' ? 'easy_run' : cardio.lib, name: ['intervals', 'tempo_run', 'long_run'].includes(cardio.lib) ? 'Easy Run' : cardio.name }, make('full_stretch', { mins: 3 })] };
  const ex = [make('march', { mins: 2 })];
  for (const e of main) {
    const s = { ...e, id: uid(), sets: Math.min(2, e.sets || 2) };
    if (dayMinutes({ ex: [...ex, s] }) <= 13) ex.push(s);
  }
  ex.push(make('full_stretch', { mins: 2 }));
  return { title: `${day.title}, short version`, rest: false, short: true, ex };
}

// Accepts anything (Gemini, an old client, a typo) and returns a safe, complete week.
const DATE = /^\d{4}-\d\d-\d\d$/;
const clamp = (v, lo, hi, dflt) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(hi, Math.max(lo, n)) : dflt; };
export function cleanDay(day, inner) {
  const ex = (Array.isArray(day?.ex) ? day.ex : []).slice(0, 20).map((e) => {
    const x = BY_ID[e.lib]; const o = { id: String(e.id || uid()).slice(0, 12), lib: x ? x.id : null, name: String(e.name || x?.n || 'Exercise').slice(0, 60) };
    if (e.mins) { o.mins = clamp(e.mins, 1, 600, 10); const mi = Math.round(Number(e.mi) * 10) / 10; if (mi >= 0.1 && mi <= 100) o.mi = mi; if (o.mi && /^\d{1,2}:\d\d(–\d{1,2}:\d\d)?\/mi$/.test(e.pace || '')) o.pace = e.pace; }
    else { o.sets = clamp(e.sets, 1, 8, 3); if (e.secs) o.secs = clamp(e.secs, 5, 300, 20); else o.reps = clamp(e.reps, 1, 50, 10); }
    if (e.side && !o.mins) o.side = true;
    if (e.note) o.note = String(e.note).slice(0, 160);
    if (!inner && BY_ID[e.was?.lib]) o.was = cleanDay({ ex: [e.was] }, true).ex[0]; // the move a sore spot replaced
    return o;
  });
  const rest = !!day?.rest || (!ex.length && !!day?.rest);
  return { title: String(day?.title || (rest ? REST.title : 'Workout')).slice(0, 60), rest, ex, ...(day?.short ? { short: true } : {}), ...(day?.own ? { own: true } : {}), ...(day?.race ? { race: true } : {}), ...(cleanFuel(day?.fuel) ? { fuel: cleanFuel(day.fuel) } : {}) };
}
function cleanFuel(f) { if (!f || !(f.calories >= CAL_FLOOR)) return null; const o = {}; for (const [k, hi] of [['calories', 6000], ['protein', 400], ['carbs', 1000], ['fat', 300]]) o[k] = Math.min(hi, Math.max(0, Math.round(Number(f[k]) || 0))); return o; }
export function cleanPlan(p) {
  if (p?.long && Array.isArray(p.weeks) && p.weeks.length && DATE.test(p.startedOn)) { // a plan they brought: any length, tied to real dates
    const weeks = p.weeks.slice(0, 60).map((w) => Object.fromEntries(DAYS.map((d) => [d, w?.[d] ? cleanDay(w[d]) : { ...REST, ex: [] }]))); const base = cleanFuel(p.base);
    return { label: String(p.label || 'Your plan').slice(0, 60), why: String(p.why || '').slice(0, 600), days: weeks[0], startedOn: weekStart(p.startedOn), weeks, long: true, meta: weeks.map((_, i) => ({ name: String(p.meta?.[i]?.name || 'Your plan').slice(0, 40), written: !!p.meta?.[i]?.written })), ...(DATE.test(p.race?.date) ? { race: { name: String(p.race.name || 'Race').slice(0, 60), date: p.race.date, mi: Math.min(200, Math.max(0, Number(p.race.mi) || 0)) } } : {}), ...(base ? { base } : {}), week: 1 };
  }
  const days = {};
  DAYS.forEach((d) => { days[d] = p?.days?.[d] ? cleanDay(p.days[d]) : { ...REST, ex: [] }; });
  return { label: String(p?.label || 'My week').slice(0, 60), why: String(p?.why || '').slice(0, 600), days, startedOn: /^\d{4}-\d\d-\d\d$/.test(p?.startedOn) ? p.startedOn : null, ...(Array.isArray(p?.weeks) && p.weeks.length === 4 ? { weeks: p.weeks.map((w) => Object.fromEntries(DAYS.map((d) => [d, w?.[d] ? cleanDay(w[d]) : { ...REST, ex: [] }]))) } : {}), week: clamp(p?.week, 1, 999, 1) };
}
// Gemini's flat format to ours.
export function planFromModel(m, me, { lockDays = false } = {}) {
  const avoid = avoidGroups(me.limits);
  const days = {};
  for (const d of m.days || []) {
    if (!DAYS.includes(d.day)) continue;
    const ex = (d.exercises || []).filter((e) => BY_ID[e.exercise] && canDo(e.exercise, me.equipment) && !avoid.has(e.exercise) && !avoid.has(BY_ID[e.exercise].g)).map((e) => {
      const x = BY_ID[e.exercise]; const o = make(x.id);
      if (x.m === 'time') { const mi = Math.round(Number(e.miles) * 10) / 10; if (mi >= 0.1 && mi <= 100 && canGoFar(o)) { o.mi = mi; const p = /(\d{1,2}:\d\d)(?:\s*(?:-|–|to)\s*(\d{1,2}:\d\d))?/.exec(e.pace || ''); if (p) o.pace = `${p[1]}${p[2] ? `–${p[2]}` : ''}/mi`; o.mins = estMiles(o); } else o.mins = clamp(e.minutes, 1, 150, o.mins); }
      else { o.sets = clamp(e.sets, 1, 5, o.sets); if (x.m === 'hold') o.secs = clamp(e.seconds, 10, 90, o.secs); else o.reps = clamp(e.reps, 3, x.lv === 3 && x.e.length ? 12 : 20, o.reps); }
      if (e.note) o.note = e.note;
      return o;
    });
    const rest = d.rest || !ex.length || (lockDays && !(me.trainDays || []).includes(d.day));
    days[d.day] = rest ? { ...REST, ex: [] } : { title: d.title, rest: false, ex };
  }
  const plan = cleanPlan({ label: m.label, why: m.why, days });
  return DAYS.some((d) => !plan.days[d].rest) ? plan : null;
}

// Garmin passes along how much was eaten but not what it was made of. No macros then means unknown, not zero.
export const calsOnly = (food) => { const b = food?.base; return !!b && b.src === 'Garmin' && b.cal > 0 && !b.p && !b.c && !b.f; };
export function foodTotals(food) {
  const t = { cal: 0, p: 0, c: 0, f: 0 };
  for (const x of [food?.base, ...(food?.entries || [])]) if (x) for (const k in t) t[k] += Number(x[k]) || 0;
  for (const k in t) t[k] = Math.round(t[k]); // foods keep tenths of a gram, totals don't need them
  return t;
}
export const remaining = (targets, food) => { const t = foodTotals(food); return targets && { calories: Math.max(0, targets.calories - t.cal), protein: Math.max(0, targets.protein - t.p), carbs: Math.max(0, targets.carbs - t.c), fat: Math.max(0, targets.fat - t.f) }; };
