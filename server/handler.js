import * as S from './secrets.js';
import { vet } from '../shared/vet.js';
import { ask, keyWorks, systemFor, SCHEMAS, CoachError } from './gemini.js';
import { readPlanText, targetsOn } from '../shared/race.js';
import { MEDALS } from '../shared/medals.js';
import { FoodDown, foodSource } from './foods.js';
import { cleanFood, cleanMeals, cleanOwn, mealSum, rank, unmet, bareCode, fullCode, homeFoods, homeMeals, mineFor, fullName } from '../shared/foods.js'; import { cleanX, samePer, sane, withX } from '../shared/extras.js';
import { careNote, nothing, urgent } from '../shared/limits.js';
import { DAYS, dayKey, cleanPlan, cleanDay, planFromModel, shapeTargets, suggestTargets, targetBlock, remaining, foodTotals, addDays, weekStart, iso, CAL_FLOOR, buildPlan } from '../shared/planner.js';
import { BY_ID, fitName, avoidGroups, uid, dayMinutes, detail } from '../shared/library.js';
import { libOf, isHC, readFoodRecords, readHealth } from '../shared/health.js';
import { pull } from './garmin.js';
import { readMoves, screen } from '../shared/moves.js';
import { readReadings, sumFood, sumSteps } from '../shared/healthysync.js';
import { listen, readDays } from '../shared/listen.js';
import { settleAim, aimText } from '../shared/goal.js';
import { daysFor, withWeeks } from '../shared/block.js';
import { localNow, nudge } from '../shared/nudge.js';
import { keys, okEndpoint, send } from './push.js';
import { GEAR_LABEL, readGear } from '../shared/gear.js';

const YEAR = 31536000;
const respond = (v, status = 200, headers = {}) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
class Oops extends Error { constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra; } }
const txt = (v, n) => String(v ?? '').trim().slice(0, n);
const tenth = (v) => Math.min(2000, Math.max(0, Math.round((Number(v) || 0) * 10) / 10));
const num = (v, hi) => Math.min(hi, Math.max(0, Math.round(Number(v) || 0)));

export function createHandler({ store, env = {}, json = respond }) {
  // ---- sign-in ----
  const cookie = (token, secure) => `coach=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${YEAR}${secure ? '; Secure' : ''}`;
  async function signIn(userId, dk, secure) {
    const token = S.random();
    await store.put('sess:' + (await S.idOf(token)), { uid: userId, key: await S.wrapKey(token, dk), at: Date.now() });
    return { 'set-cookie': cookie(token, secure) };
  }
  async function whoami(req) {
    const token = /(?:^|;\s*)coach=([\w-]+)/.exec(req.headers.get('cookie') || '')?.[1];
    if (!token) return null;
    const sid = await S.idOf(token); const s = await store.get('sess:' + sid);
    const me = s && (await store.get('user:' + s.uid));
    if (!me) return null;
    return { me, sid, dk: await S.unwrapKey(token, s.key) };
  }
  async function limit(what, max, minutes) {
    const slot = Math.floor(Date.now() / (minutes * 6e4)); const k = `rate:${what}`;
    const r = (await store.get(k)) || {}; const n = r.slot === slot ? r.n : 0;
    if (n >= max) throw new Oops(429, 'That’s a lot in a short time. Give it a little while and try again.');
    await store.put(k, { slot, n: n + 1 });
  }
  const secret = async (key, dk, dflt) => { const b = await store.get(key); return b ? S.openJson(dk, b.box) : dflt; };
  const keep = async (key, dk, v) => store.put(key, { box: await S.sealJson(dk, v) });

  // ---- partner: the only place another person's data is ever read ----
  async function partnerOf(me) {
    const house = await store.get('house'); const id = house?.users.find((u) => u !== me.id);
    return id ? store.get('user:' + id) : null;
  }
  async function partnerView(me, today) {
    const p = await partnerOf(me);
    if (!p) return null;
    if (!p.onboarded) return { name: p.name || 'Your partner', settingUp: true, sharing: false };
    if (!p.sharing) return { name: p.name, sharing: false };
    const [meals, plan, food, logs, over] = await Promise.all([store.get('meals:' + p.id), store.get('plan:' + p.id), store.get(`food:${p.id}:${today}`), store.list(`log:${p.id}:`, addDays(today, -30)), store.list(`over:${p.id}:`, weekStart(today))]);
    const strip = (d) => ({ title: fitName(d).title, rest: d.rest, ex: d.ex.map(({ note, was, ...e }) => e) });
    return {
      name: p.name, sharing: true, foods: p.shareFoods !== false, meals: homeMeals(meals), targets: targetsOn(p, plan, Object.fromEntries(over.map(({ k, v }) => [k, v])), today) || null, food: foodTotals(food),
      plan: plan && { days: Object.fromEntries(Object.entries(daysFor(plan, today)).map(([k, d]) => [k, strip(d)])) },
      over: Object.fromEntries(over.map(({ k, v }) => [k, strip(v)])),
      logs: Object.fromEntries(logs.map(({ k, v }) => [k, { title: v.title, done: v.done, total: v.total, finished: v.finished }])),
    };
  }
  async function kitchen(me) { // the other person's foods, for searching and scanning. Only while they share
    const p = await partnerOf(me); return p?.onboarded && p.sharing && p.shareFoods !== false ? homeFoods(await store.get('foods:' + p.id)) : [];
  }
  async function stateOf(me, today) {
    const from = addDays(today, -400);
    const [plan, logs, over, foods, favs, note, partner, reacts, weights, moves, seen] = await Promise.all([
      store.get('plan:' + me.id), store.list(`log:${me.id}:`, from), store.list(`over:${me.id}:`, weekStart(today)), store.list(`food:${me.id}:`, addDays(today, -400)),
      store.get('favs:' + me.id), store.get(`note:${me.id}`), partnerView(me, today), store.get('react:' + me.id), store.list(`weight:${me.id}:`, from), store.list(`move:${me.id}:`, from), store.get('seen:' + me.id)]); const after = await store.get('after:' + me.id), gar = await store.get('garmin:' + me.id), routines = await store.get('routines:' + me.id);
    const food = foods.find((x) => x.k === today)?.v;
    if (!me.joined) { me.joined = today; await store.put('user:' + me.id, me); } // here before this was kept
    if (seen?.opened !== today) await store.put('seen:' + me.id, { ...seen, opened: today }); const { syncKey, ...mine } = me;
    const obj = (l) => Object.fromEntries(l.map(({ k, v }) => [k, v]));
    return { owner: (await store.get('house'))?.users?.[0] === me.id, me: { ...mine, hasSync: !!syncKey || !!gar, hasPhone: !!syncKey }, garmin: gar ? { at: gar.at || null, err: gar.err || null } : null, plan: withWeeks(plan, me), logs: obj(logs), over: obj(over), food: { ...Object.fromEntries(foods.filter(({ k }) => k >= addDays(today, -14)).map(({ k, v }) => [k, v])), [today]: food || { entries: [], base: null } }, foodDays: Object.fromEntries(foods.map(({ k, v }) => [k, foodTotals(v)]).filter(([, t]) => t.cal || t.p)), move: obj(moves), seen: seen?.at || null, weights: Object.fromEntries(weights.map(({ k, v }) => [k, v.lb])), favs: favs || [], routines: routines || [], note: note?.date === today ? note.text : null, after: after?.date === today ? after.text : null, partner, reacts: reacts || [], coach: await coachStatus(), foodKey: !!(await foodKey()), myFoods: (await store.get('foods:' + me.id)) || [], meals: (await store.get('meals:' + me.id)) || [] };
  }
  const foodKey = async () => env.USDA_API_KEY || (await store.get('foodkey'))?.key || null; // one free key for the household, never sent back to a phone
  async function coachStatus(fresh) {
    if (!env.GEMINI_API_KEY) return 'nokey';
    const c = await store.get('coachstatus');
    if (!fresh && c && Date.now() - c.at < 6e5) return c.s;
    const s = await keyWorks(env); await store.put('coachstatus', { s, at: Date.now() }); return s;
  }

  // ---- saving: whole documents, so saving twice is harmless ----
  const DATE = /^\d{4}-\d\d-\d\d$/;
  const cleanAim = (a) => { if (!a || typeof a !== 'object') return null; const o = {}; if (['lose', 'gain', 'maintain'].includes(a.type)) o.type = a.type; const f = (v, lo, hi) => { v = Number(v); return v >= lo && v <= hi ? Math.round(v * 100) / 100 : undefined; };
    o.rate = f(a.rate, 0.05, 2); o.target = f(a.target, 80, 600); o.steps = f(a.steps, 1000, 40000); if (DATE.test(a.by)) o.by = a.by; if (a.event) o.event = txt(a.event, 40); if (a.start && DATE.test(a.start.date)) o.start = { lb: f(a.start.lb, 50, 900), date: a.start.date }; for (const k in o) if (o[k] === undefined) delete o[k]; return Object.keys(o).length ? o : null; };
  const savers = {
    move: async (me, d, b) => { const k = `move:${me.id}:${d}`; const old = (await store.get(k)) || {}; await store.put(k, { ...old, steps: num(b.steps, 99999), typed: true }); },
    plan: async (me, _, b) => { await store.del('note:' + me.id); return store.put('plan:' + me.id, cleanPlan(b)); }, // today's note was about the old plan
    over: async (me, d, b) => { await store.del('note:' + me.id); return (b ? store.put(`over:${me.id}:${d}`, cleanDay(b)) : store.del(`over:${me.id}:${d}`)); },
    log: async (me, d, b) => store.put(`log:${me.id}:${d}`, {
      title: txt(b.title, 60), total: num(b.total, 30), done: (b.done || []).slice(0, 30).map((x) => txt(x, 12)), finished: !!b.finished, mins: num(b.mins, 600), est: num(b.est, 600),
      counted: (b.counted || []).slice(0, 10).map((x) => txt(x, 40)), did: (Array.isArray(b.did) ? b.did : []).slice(0, 30).map((x) => ({ lib: BY_ID[x?.lib] ? x.lib : null, name: txt(x?.name, 60), d: txt(x?.d, 40) })),
      feel: ['easy', 'right', 'tough'].includes(b.feel) ? b.feel : null, note: txt(b.note, 300),
      sets: Object.fromEntries(Object.entries(b.sets || {}).slice(0, 30).map(([k, w]) => [txt(k, 60), { name: txt(w.name, 60), sets: (w.sets || []).slice(0, 12).map((x) => ({ lb: Math.min(1500, Math.max(0, Number(x?.lb) || 0)), reps: num(x?.reps, 999), ok: !!x?.ok })) }])),
    }),
    food: async (me, d, b) => {
      const it = (e) => withX({ cal: num(e.cal, 20000), p: tenth(e.p), c: tenth(e.c), f: tenth(e.f) }, e.x);
      const old = await store.get(`food:${me.id}:${d}`); const oldBase = old?.base; let base = b.base ? { ...it(b.base), src: txt(b.base.src, 40), at: num(b.base.at, 9e15) } : null;
      if (oldBase && oldBase.src !== 'Typed in' && oldBase.at > (base?.at || 0) && !b.clear) base = oldBase; // a phone sync that arrived meanwhile wins
      let now; try { now = new Intl.DateTimeFormat('en-CA', { timeZone: me.tz || 'America/New_York' }).format(new Date()); } catch { now = iso(new Date()); } const fresh = (d === now || d === addDays(now, -1)) && (b.entries?.length || base?.src === 'Typed in'); // by the server's clock: logged on the day, or caught up the day after
      await store.put(`food:${me.id}:${d}`, { ...(old?.live || fresh ? { live: true } : {}), base, entries: (b.entries || []).slice(0, 60).map((e) => ({ id: txt(e.id, 12), name: txt(e.name, 80), ...it(e), ...(['b', 'l', 'd', 's'].includes(e.m) ? { m: e.m } : {}), ...(e.amt ? { amt: txt(e.amt, 60) } : {}), ...(cleanFood(e.food) ? { food: cleanFood(e.food) } : {}) })) });
    },
    weight: async (me, d, b) => { const lb = Math.round((Number(b?.lb) || 0) * 10) / 10; if (lb >= 50 && lb <= 900) await store.put(`weight:${me.id}:${d}`, { lb }); else await store.del(`weight:${me.id}:${d}`); },
    favs: async (me, _, b) => store.put('favs:' + me.id, (Array.isArray(b) ? b : []).slice(0, 60).map((e) => ({ id: txt(e.id, 12), name: txt(e.name, 80), cal: num(e.cal, 20000), p: tenth(e.p), c: tenth(e.c), f: tenth(e.f), ...(cleanX(e.x) ? { x: cleanX(e.x) } : {}), ...(e.amt ? { amt: txt(e.amt, 60) } : {}), ...(cleanFood(e.food) ? { food: cleanFood(e.food) } : {}) }))),
    meals: async (me, _, b) => store.put('meals:' + me.id, cleanMeals(b)),
    myfoods: async (me, _, b) => store.put('foods:' + me.id, cleanOwn(b)),
    routines: async (me, _, b) => { await store.put('routines:' + me.id, (Array.isArray(b) ? b : []).slice(0, 40).map((r) => ({ id: txt(r?.id, 12) || uid(), name: txt(r?.name, 60) || 'My routine', ex: cleanDay({ ex: r?.ex }).ex })).filter((r) => r.ex.length)); },
    me: async (me, _, b) => {
      const t = { name: 40, platform: 10, age: 3, height: 6, weight: 5, experience: 60, goal: 1200, followUp: 800, limits: 500, guard: 500, lastCheckin: 10, gear: 300, dumbbells: 80, aimTweak: 10, tz: 60, syncVia: 10 };
      for (const k in t) if (k in b) me[k] = txt(b[k], t[k]);
      for (const k of ['sharing', 'onboarded', 'hideNumbers', 'hideWeight', 'tourDone', 'shareFoods']) if (k in b) me[k] = !!b[k];
      if (/^(auto|light|dark) (plum|ocean|forest|berry|plain)$/.test(b.theme)) me.theme = b.theme;
      if ('nudge' in b) me.nudge = { on: !!b.nudge?.on, hour: num(b.nudge?.hour, 23), cheers: b.nudge?.cheers !== false };
      if ('hurts' in b) me.hurts = (b.hurts || []).slice(0, 12).map((h) => ({ id: txt(h.id, 12), area: txt(h.area, 20), date: DATE.test(h.date) ? h.date : iso(new Date()), asked: DATE.test(h.asked) ? h.asked : null }));
      if ('medals' in b) me.medals = Object.fromEntries(Object.entries({ ...me.medals, ...b.medals }).filter(([k]) => MEDALS.some((m) => m.id === k)).map(([k, d]) => [k, DATE.test(d) ? d : '']));
      if ('aim' in b) me.aim = cleanAim(b.aim);
      if ('runIn' in b) me.runIn = ['mi', 'min'].includes(b.runIn) ? b.runIn : null;
      if ('minutes' in b) me.minutes = Math.min(120, Math.max(10, num(b.minutes, 120)));
      if ('trainDays' in b) me.trainDays = (b.trainDays || []).filter((d) => /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.test(d));
      if ('equipment' in b) me.equipment = [...new Set([...(b.equipment || []), ...readGear(b.gear)])].filter((d) => GEAR_LABEL[d]);
      if ('targets' in b) me.targets = b.targets && !targetBlock(me) ? shapeTargets(b.targets) : null;
      if (targetBlock(me)) { me.targets = null; if (me.aim && ['lose', 'gain'].includes(me.aim.type)) me.aim = me.aim.steps ? { steps: me.aim.steps } : null; }
      await store.put('user:' + me.id, me);
    },
  };
  async function wipe(me) {
    for (const p of ['plan', 'favs', 'routines', 'chat', 'mem', 'brief', 'foods', 'meals', 'react', 'note', 'after', 'seen', 'push', 'nudged', 'garmin']) await store.del(`${p}:${me.id}`);
    for (const p of ['log', 'food', 'over', 'weight', 'move', 'hc', 'raw']) for (const { k } of await store.list(`${p}:${me.id}:`)) await store.del(`${p}:${me.id}:${k}`);
    if (me.syncKey) await store.del('sync:' + me.syncKey);
  }

  // ---- coach ----
  async function coachCtx(who, today, { withPartner } = {}) {
    const { me, dk } = who;
    const [plan, logs, food, mem] = await Promise.all([store.get('plan:' + me.id), store.list(`log:${me.id}:`, addDays(today, -21)), store.get(`food:${me.id}:${today}`), secret('mem:' + me.id, dk, [])]); const brief = await secret('brief:' + me.id, dk, null); const over = Object.fromEntries((await store.list(`over:${me.id}:`, weekStart(today))).map(({ k, v }) => [k, v]));
    const weights = targetBlock(me) || me.hideWeight ? [] : await store.list(`weight:${me.id}:`, addDays(today, -60));
    let partner = null;
    if (withPartner && me.sharing) { const p = await partnerOf(me); if (p?.onboarded && p.sharing && p.targets) partner = { name: p.name, left: remaining(targetsOn(p, await store.get('plan:' + p.id), {}, today), await store.get(`food:${p.id}:${today}`)) }; }
    const [move, foods] = await Promise.all([store.list(`move:${me.id}:`, addDays(today, -7)), store.list(`food:${me.id}:`, addDays(today, -15))]);
    const usual = {}; for (const { v } of foods) for (const e of v.entries || []) { const k = e.name.toLowerCase(); usual[k] = { name: e.name, n: (usual[k]?.n || 0) + 1, cal: e.cal, p: e.p }; }
    for (const x of ((await store.get('foods:' + me.id)) || []).filter((y) => y.n > 5).slice(0, 25)) { const k = x.name.toLowerCase(); if (!usual[k]) usual[k] = { name: x.name, n: x.n / 20, cal: Math.round(x.per.cal), p: Math.round(x.per.p), per: x.u === 'each' ? `1 ${x.sizes[0]?.l || 'serving'}` : `100 ${x.u}` }; }
    const meals = ((await store.get('meals:' + me.id)) || []).slice(0, 25).map((m) => ({ name: m.name, ...mealSum(m) }));
    let now = ''; try { now = new Intl.DateTimeFormat('en-US', { timeZone: me.tz || 'America/New_York', hour: 'numeric', minute: '2-digit' }).format(new Date()); } catch { /* no clock, no harm */ }
    return { now, meals, usual: Object.values(usual).sort((a, b) => b.n - a.n).slice(0, 20), brief, over, targets: targetsOn(me, plan, over, today), routines: await store.get('routines:' + me.id), me, plan, logs, food, mem, today, partner, weights, move, foodDays: Object.fromEntries(foods.map(({ k, v }) => [k, foodTotals(v)])) };
  }
  async function askCoach(kind, ctx, contents) {
    await limit('coach:' + ctx.me.id, 200, 1440);
    try { const r = await ask(env, { system: systemFor(kind, ctx), contents, schema: SCHEMAS[kind] }); return r; } catch (e) {
      if (e instanceof CoachError) { if (e.kind === 'badkey') await store.put('coachstatus', { s: 'badkey', at: Date.now() }); throw new Oops(503, e.message, { coach: e.kind }); }
      throw e;
    }
  }
  const image = (b) => { const m = /^data:(image\/(?:jpeg|png|webp));base64,([\w+/=]+)$/.exec(b || ''); if (b && (!m || m[2].length > 2.5e6)) throw new Oops(400, 'That photo didn’t work. Try another one.'); return m ? [{ inlineData: { mimeType: m[1], data: m[2] } }] : []; };
  const says = (text, img) => [{ role: 'user', parts: [...image(img), { text }] }];
  const moreOf = (m) => cleanX(Array.isArray(m.more) ? Object.fromEntries(['fi', 'su', 'as', 'sf', 'na'].map((k, i) => [k, m.more[i]])) : { fi: m.fiber, su: m.sugar, as: m.added_sugar, sf: m.saturated_fat, na: m.sodium_mg }); const meal = (m) => { if (!m) return m; const o = { cal: num(m.calories, 5000), p: num(m.protein, 500), c: num(m.carbs, 800), f: num(m.fat, 400) }; return { name: txt(m.name, 80), ...withX(o, sane(moreOf(m), o)) }; };

  // Gemini's reading of what they said, checked, with our own reading filling any gaps
  function factsFrom(g, text, today) {
    const f = listen(text, today); if (!g) return f; if (g.age >= 13 && g.age < 100) f.age = String(g.age); if (g.height_inches >= 48 && g.height_inches < 90) f.height = `${Math.floor(g.height_inches / 12)}'${g.height_inches % 12}`; if (g.weight_lb >= 70 && g.weight_lb < 700) f.weight = String(g.weight_lb);
    if (['Just starting out', 'Some experience', 'Experienced / train regularly'].includes(g.experience)) f.experience = g.experience; const d = readDays((g.training_days || []).join(' ')); if (d.length > 1) f.trainDays = d; if (g.minutes >= 10 && g.minutes <= 120) f.minutes = g.minutes;
    const eq = (g.equipment || []).filter((k) => GEAR_LABEL[k]); if (eq.length) f.equipment = [...new Set([...eq, ...(f.equipment || [])])]; if (g.careful_with && !nothing(g.careful_with)) { const mine = f.limits || '', theirs = txt(g.careful_with, 300); const had = avoidGroups(theirs); f.limits = mine && ([...avoidGroups(mine)].some((x) => !had.has(x)) || careNote(mine) !== careNote(theirs)) ? txt(`${theirs}. ${mine}`, 300) : theirs; } if (g.goal) f.aim = { ...f.aim, ...aimFrom(g.goal) }; return f;
  }
  const aimFrom = (g) => ({ ...(g.pounds_per_week > 2 ? { rate: Math.min(20, g.pounds_per_week) } : {}), ...cleanAim({ type: g.type, rate: g.pounds_per_week, target: g.target_weight_lb, by: g.by_date, event: g.event, steps: g.daily_steps }) });
  // a daily calorie number that's too low, unless it's the size of a gap ("250 calories a day under")
  const tooLow = (t) => [...String(t).matchAll(/(\d[\d,]{2,4})\s*(?:k?cal(?:ories)?)\s*(?:a|per|each)\s*day(.{0,24})/gi)].some((m) => { const v = +m[1].replace(/,/g, ''); return v >= 500 && v < CAL_FLOOR && !/^\s*(under|below|less|fewer|deficit|short|more|extra|over|above)/i.test(m[2]) && !/(cut|deficit|gap|burn\w*|under|less|fewer|never|not|below)\D{0,30}$/i.test(t.slice(Math.max(0, m.index - 40), m.index)); });
  const calm = (t) => String(t).replace(/(\S) ?— ?(?=\S)/g, '$1, '); // people don't talk in long dashes
  const true2app = (t) => t.replace(/\b(counts?|tracks?|counting|tracking) (?:the |your |all your )?reps\b(?! you)/gi, (_, v) => `${/ing$/i.test(v) ? 'keeping' : /s$/i.test(v) ? 'keeps' : 'keep'} track of your sets`); // the player counts sets, not reps
  const slotOf = (x) => ({ breakfast: 'b', lunch: 'l', dinner: 'd', snack: 's' })[x];
  function shape(r, ctx, me, text, today) { // Gemini's answer, checked and turned into what the app shows
    const msg = { id: uid(), role: 'coach', text: calm(txt(r.reply, 4000)).replace(/[^.!?\n]*\b(?:app|screen|it|timer)\b[^.!?\n]*/gi, true2app), at: Date.now() };
    const say = (r.replies || []).map((x) => txt(x, 60)).filter(Boolean).slice(0, 3); if (say.length) msg.replies = say;
    if (r.plan && (!ctx.plan?.long || /\b(new|different|replace|scrap|start over|from scratch|rebuild|instead of)\b[^.?!]{0,40}\b(plan|program|schedule|block)\b|\bstart over\b/i.test(text))) { const raw = planFromModel(r.plan, me); msg.plan = (raw && vet(raw, me, { asked: text })) || undefined; } // a plan they brought isn't swapped out by a passing remark
    if (r.targets && !targetBlock(me)) msg.targets = shapeTargets(r.targets);
    if (r.meal && !targetBlock(me)) msg.meal = { ...meal(r.meal), ingredients: (r.meal.ingredients || []).slice(0, 20).map((x) => txt(x, 100)), steps: (r.meal.steps || []).slice(0, 12).map((x) => txt(x, 300)) };
    const act = r.actions || {}; const do_ = {};
    const nums = (text.match(/\d[\d,]*(\.\d+)?\s?k?\b/gi) || []).map((x) => parseFloat(x.replace(/,/g, '')) * (/k$/i.test(x.trim()) ? 1000 : 1)); /* only numbers they really said go in the record */ if (act.weight_lb >= 50 && act.weight_lb < 900 && nums.some((x) => Math.abs(x - act.weight_lb) < 0.06 || Math.abs(x * 2.2046 - act.weight_lb) < 0.6)) do_.log_weight = act.weight_lb; if (act.ate?.length && !targetBlock(me)) do_.food = act.ate.slice(0, 5).map((x) => ({ id: uid(), ...meal(x), ...(slotOf(x.meal) ? { m: slotOf(x.meal) } : {}), ...(x.amount ? { amt: txt(x.amount, 60) } : {}) })); const sm = act.save_meal; if (sm?.items?.length && !targetBlock(me)) do_.meal_save = { name: txt(sm.name, 60) || 'My meal', ...(slotOf(sm.meal) ? { m: slotOf(sm.meal) } : {}), ...(sm.servings > 1 && sm.servings <= 40 ? { k: Math.round(1000 / sm.servings) / 1000 } : {}), items: sm.items.slice(0, 20).map((x) => ({ ...meal(x), ...(x.amount ? { amt: txt(x.amount, 60) } : {}) })) }; if (['short', 'rest'].includes(act.today)) do_.today = act.today; if (act.move_today_to) do_.move_to = act.move_today_to === 'tomorrow' ? 'tomorrow' : readDays(act.move_today_to)[0]; if (act.steps >= 100 && (nums.some((x) => Math.abs(x - act.steps) <= act.steps * 0.02) || /thousand|hundred/i.test(text))) do_.log_steps = num(act.steps, 99999);
    const lines = act.workout?.moves?.length ? readMoves(act.workout.moves, ctx.routines) : null; const day1 = /\b(today|tonight|tomorrow)\b/i.exec(text);
    if (lines?.ex.length) do_.workout = { done: !!act.workout.done, when: ['tomorrow', 'yesterday', ...DAYS].includes(act.workout.when) ? act.workout.when : 'today', mode: act.workout.mode === 'add' ? 'add' : 'replace', title: txt(act.workout.title, 60), ex: lines.ex };
    else if (msg.plan && day1 && !/\b(week|weeks|plan|every|schedule)\b/i.test(text)) { const w = /tomorrow/i.test(day1[0]) ? 'tomorrow' : 'today', d = msg.plan.days[dayKey(w === 'today' ? today : addDays(today, 1))]; if (d && !d.rest) do_.workout = { when: w, mode: 'replace', title: d.title, ex: d.ex }; } // one day was asked for, so don't hand back a whole new plan
    if (do_.workout?.done) { delete msg.plan; delete do_.today; } else if (do_.workout) { delete msg.plan; delete do_.today; const sc = screen(do_.workout.ex, me.limits); do_.workout.ex = sc.ex; if (sc.out.length) msg.text += `\n\nI left out ${sc.out.join(', ')} because of what you’ve told me about your health. Check with your doctor first.`; if (!do_.workout.ex.length) delete do_.workout; }
    if (lines?.missing.length) msg.text += `\n\nI don’t have “${lines.missing[0]}” saved yet. Tell me what’s in it and I’ll keep it.`;
    if (act.save_routine?.moves?.length) { const rx = readMoves(act.save_routine.moves, ctx.routines).ex; if (rx.length) do_.routine = { name: txt(act.save_routine.name, 60) || 'My routine', ex: rx }; } if (act.better) do_.better = txt(act.better, 100);
    if (act.careful_with) do_.limits = txt(act.careful_with, 300); for (const k in do_) if (!do_[k]) delete do_[k]; if (Object.keys(do_).length) msg.do = do_;
    if (act.goal) { const aim = settleAim(aimFrom(act.goal), me, today); if (aim && aimText(aim)) { msg.aim = aim; if (aim.type && !targetBlock(me)) msg.targets = suggestTargets({ ...me, aim }); } }
    if (act.weight_lb && !do_.log_weight && /\b(logged|saved|recorded|noted|added)\b/i.test(msg.text) && /\b(weight|weigh-in|scale|pounds|lb)\b/i.test(msg.text)) msg.text += '\n\nI haven’t written a weight down yet, though. Tell me the number on the scale and I’ll log it.';
    if (/\b(save|add|store|remember|create|make)\b[^.?!]{0,60}\b(meals?|recipes?|foods?)\b/i.test(text) && /\b(saved|added|stored|created)\b/i.test(msg.text) && !do_.meal_save && !do_.food && !msg.meal && !do_.routine) msg.text += '\n\nActually, I don’t see it in your meals yet. Tell me what’s in it and roughly how much of each, and I’ll save it properly.';
    if (/\b(is|are|isn'?t|if)\b[^.?!]{0,30}\b(this|it|any of this|the plan|these)\b[^.?!]{0,20}\bworking\b/i.test(text.replace(/’/g, "'")) && (ctx.logs || []).filter(({ v }) => v.finished).length < 8 && /^\s*(yes|yep|absolutely|definitely|of course|it is( definitely)? working|it'?s( definitely)? working)\b/i.test(msg.text.replace(/’/g, "'"))) msg.text = `It’s too soon to tell, and that’s completely normal.${msg.text.replace(/^[^.!?]*[.!?]+/, '')}`; // no promises it can't back up yet
    const flag = urgent(text); if (flag) { msg.help = flag; delete msg.plan; delete msg.replies; delete msg.meal; delete msg.targets; if (msg.do) for (const k of ['workout', 'today', 'move_to']) delete msg.do[k]; }
    if (!targetBlock(me) && tooLow(msg.text)) msg.text += `\n\nOne thing I hold firm on: I don’t go under ${CAL_FLOOR.toLocaleString('en-US')} calories a day, so ignore any lower number.`;
    return msg;
  }
  // ---- practice: a made-up beginner, so Coach can be tried out without touching anyone's chat, memory or plan ----
  function pretend(mood, today, tz) {
    const back = (n) => dayKey(addDays(today, -n)); const me = { id: 'practice', name: 'Jamie', age: '34', height: "5'5", weight: '158', experience: 'Just starting out', goal: 'Lose a little weight and have more energy. Two kids, no idea where to start, a bit scared of weights', limits: 'my lower back gets sore sometimes', trainDays: DAYS.filter((d) => (['new', 'today'].includes(mood) ? [back(0), back(5), back(2)] : [back(1), back(3), back(5)]).includes(d)), minutes: 20, equipment: ['dumbbells'], onboarded: true, tz: '' }; me.aim = { type: 'lose', rate: 0.5 }; me.targets = suggestTargets(me);
    const plan = withWeeks({ ...buildPlan(me), startedOn: mood === 'new' ? today : weekStart(addDays(today, -7)) }, me); const did = (n, feel) => { const day = plan.days[back(n)]; return { k: addDays(today, -n), v: { title: day.title, done: day.ex.map((e) => e.id), total: day.ex.length, finished: true, feel, sets: {} } }; };
    return { me, plan, logs: mood === 'new' ? [] : mood === 'today' ? [did(7, 'tough'), did(5, 'right'), did(2, 'right')] : mood === 'away' ? [did(12, 'right'), did(10, 'right'), did(8, 'tough')] : [did(8, 'tough'), did(3, 'right'), did(1, 'tough')], food: null, mem: [], meals: [], usual: [], brief: null, over: {}, targets: me.targets, routines: [], today, partner: null, weights: [], move: [], foodDays: {}, now: new Intl.DateTimeFormat('en-US', { timeZone: tz || 'America/New_York', hour: 'numeric', minute: '2-digit' }).format(new Date()) };
  }
  const lines7 = (p) => DAYS.map((d) => `${d}: ${p.days[d].rest ? 'Rest' : `${p.days[d].title} (${dayMinutes(p.days[d])} min). ${p.days[d].ex.map((e) => `${e.name} ${detail(e)}${e.note ? ` [${e.note}]` : ''}`).join(', ')}`}`).join('\n');
  const coach = {
    async practice(who, b, today) {
      if ((await store.get('house'))?.users?.[0] !== who.me.id) throw new Oops(403, 'This one isn’t for you.'); await limit('practice:' + who.me.id, 80, 1440); const ctx = pretend(['new', 'away', 'today'].includes(b.mood) ? b.mood : 'sore', today, who.me.tz); const { me } = ctx;
      if (b.kind === 'plan') { const raw = planFromModel(await askCoach('plan', ctx, says('Write my first week.')), me, { lockDays: true }); const p = raw && vet(raw, me, { full: true }); if (!p) throw new Oops(503, 'That week didn’t come through cleanly', { coach: 'garbled' }); return { msg: { text: `${p.why}\n\n${lines7(p)}` } }; }
      if (b.kind === 'after') { const r = await askCoach('after', ctx, says('I just finished: Full body: squat & push, 7 of 7 moves. It felt: tough. I also want to tell you: I almost quit halfway but I didn’t')); return { msg: { text: calm(txt(r.note, 400)) } }; }
      const text = txt(b.text, 800); if (!text) throw new Oops(400, 'Say something first.'); const past = (Array.isArray(b.past) ? b.past : []).slice(-10).map((m) => ({ role: m.role === 'me' ? 'user' : 'model', parts: [{ text: m.role === 'me' ? txt(m.text, 800) : JSON.stringify({ reply: txt(m.text, 1500) }) }] })); while (past.length && past[0].role !== 'user') past.shift();
      const msg = shape(await askCoach('chat', ctx, [...past, ...says(text)]), ctx, me, text, today); const did = Object.keys(msg.do || {}).map((k) => ({ workout: 'change a workout', today: 'change today', move_to: 'move a workout', food: 'log food', meal_save: 'save a meal', log_weight: 'log a weight', log_steps: 'log steps', limits: 'remember something to be careful with', routine: 'save a routine', better: 'bring moves back' }[k])).filter(Boolean); if (msg.do?.workout) did.push(`make it: ${msg.do.workout.ex.map((e) => `${e.name} ${detail(e)}`).join(', ')}`); if (msg.plan) did.push('suggest a new plan'); if (msg.targets) did.push('suggest food targets'); if (msg.meal) did.push('show a recipe');
      return { msg: { text: msg.text, ...(msg.help ? { help: msg.help } : {}), ...(did.length ? { did } : {}) } };
    },
    async intake(who, b, today) {
      const ctx = await coachCtx(who, today);
      const r = await askCoach('intake', ctx, says(txt(b.text, 1200) || 'Hi'));
      return { reply: calm(txt(r.reply, 500)), question: r.question ? calm(txt(r.question, 240)) : null, facts: factsFrom(r.facts, b.text, today) };
    },
    async plan(who, b, today) {
      const ctx = await coachCtx(who, today);
      ctx.plan = withWeeks(ctx.plan, who.me); if (b.current) ctx.plan = cleanPlan(b.current);
      const how = { first: 'Write my first week.', revise: `Change my week like this: ${txt(b.text, 800)}`, block: `I just finished a four-week block. It felt: ${txt(b.feel, 20)}. ${txt(b.text, 800)} Write week one of my next four weeks. The current plan shown is a sensible starting point: keep what is working, freshen a few moves, and stay near that difficulty.` }[b.mode] || 'Write my week.';
      const raw = planFromModel(await askCoach('plan', ctx, says(how)), who.me, { lockDays: b.mode === 'first' }); const plan = raw && vet(raw, who.me, b.mode === 'revise' ? { asked: txt(b.text, 800) } : { full: true }); if (plan) plan.why = calm(plan.why);
      if (!plan) throw new Oops(503, 'That week didn’t come through cleanly', { coach: 'garbled' });
      return { plan };
    },
    async import(who, b) { // only for plans our own reader couldn't follow
      const text = txt(b.text, 30000); if (text.length < 40) throw new Oops(400, 'Paste a bit more of the plan and I’ll read it.'); const today = b.today;
      const r = await askCoach('import', { me: who.me, today }, says(`Today is ${today}. Here is the plan:\n\n${text}`));
      const own = readPlanText(text, today); const ok = (d) => DATE.test(d) && d >= addDays(today, -60) && d <= addDays(today, 420); const range = (a, z, hi) => (a > 0 && a <= hi ? [Math.round(a), Math.round(z > 0 && z <= hi ? z : a)] : null);
      const days = (r.days || []).slice(0, 420).filter((d) => ok(d.date)).map((d) => ({ date: d.date, week: txt(d.week, 40), title: txt(d.title, 60), mi: d.miles > 0 && d.miles <= 100 ? d.miles : 0, mins: d.minutes > 0 && d.minutes <= 600 ? Math.round(d.minutes) : 0, pace: txt(d.pace, 24), note: txt(d.note, 160), moves: (d.moves || []).slice(0, 14).map((x) => txt(x, 160)), rest: !!d.rest, ...(d.calories >= 1000 ? { fuel: { calories: num(d.calories, 6000), protein: num(d.protein, 400), carbs: num(d.carbs, 1000), fat: num(d.fat, 300) } } : {}) }));
      const phases = own.phases.length ? own.phases : (r.phases || []).slice(0, 12).filter((p) => ok(p.from) && ok(p.to) && p.to >= p.from && range(p.miles_from, p.miles_to, 200)).map((p) => ({ name: txt(p.name, 40), from: p.from, to: p.to, miles: range(p.miles_from, p.miles_to, 200), long: range(p.long_from, p.long_to, 40), down: p.miles_to < p.miles_from }));
      return { days, phases, race: own.race || (ok(r.race?.date) && r.race.date > today ? { name: txt(r.race.name, 60) || 'Race', date: r.race.date, mi: Math.min(200, Number(r.race.miles) || 0) } : null), rate: own.rate, easeWeeks: own.easeWeeks, avg: own.avg };
    },
    async targets(who, b, today) {
      const block = targetBlock(who.me); if (block) return { blocked: block };
      const cur = shapeTargets(b.current || suggestTargets(who.me));
      const r = await askCoach('targets', await coachCtx(who, today), says(`Current targets: ${JSON.stringify(cur)}. ${txt(b.text, 500)}`));
      return { reply: txt(r.reply, 500), targets: shapeTargets(r.targets) };
    },
    async food(who, b, today) {
      if (targetBlock(who.me)) throw new Oops(400, 'I’m keeping numbers out of this for you.');
      const r = await askCoach('food', await coachCtx(who, today), says(txt(b.text, 600) || 'Here’s what I ate.', b.image));
      return { items: (r.items || []).slice(0, 5).map((x) => ({ id: uid(), ...meal(x) })), note: txt(r.note, 200) };
    },
    async names(who, b, today) { // short everyday names for saved meals
      const l = (Array.isArray(b.meals) ? b.meals : []).slice(0, 60).map((m) => (Array.isArray(m) ? m : []).slice(0, 14).map((x) => txt(x, 60)).filter(Boolean)); if (!l.length) throw new Oops(400, 'There’s nothing to name yet.');
      const r = await askCoach('names', { me: who.me, today }, says(l.map((m, i) => `${i + 1}. ${m.join('; ')}`).join('\n'))); const n = (r.names || []).map((x) => txt(x, 40)); if (n.length !== l.length) throw new Oops(502, 'That didn’t come out right. Try again in a minute.'); const seen = new Set(); return { names: n.map((x) => { const k = x.toLowerCase(); if (!x || seen.has(k)) return ''; seen.add(k); return x[0].toUpperCase() + x.slice(1); }) };
    },
    async label(who, b, today) { // copy a nutrition label, word for word
      if (targetBlock(who.me)) throw new Oops(400, 'I’m keeping numbers out of this for you.'); if (!b.image) throw new Oops(400, 'Take a photo of the nutrition label first.');
      const r = await askCoach('label', { me: who.me, today }, says('Copy this nutrition label.', b.image)); const v = (x, hi) => Math.min(hi, Math.max(0, Math.round((Number(x) || 0) * 10) / 10)); if (!r.readable) throw new Oops(422, 'I couldn’t read that label. Try again closer up, with good light, or type it in.');
      return { name: txt(r.name, 80), brand: txt(r.brand, 40), serving: txt(r.serving, 40), size: v(r.serving_amount, 2000), u: r.serving_unit === 'ml' ? 'ml' : 'g', cal: v(r.calories, 5000), p: v(r.protein, 500), c: v(r.carbs, 1000), f: v(r.fat, 500), ...(moreOf(r) || {}) };
    },
    async after(who, b, today) { // what a coach texts right after a workout. Once per day
      const old = await store.get('after:' + who.me.id); if (old?.date === today) return { note: old.text }; const log = await store.get(`log:${who.me.id}:${today}`); if (!log?.finished) throw new Oops(400, 'Finish a workout first.');
      const r = await askCoach('after', await coachCtx(who, today), says(`I just finished: ${txt(log.title, 60)}, ${log.done.length} of ${log.total} moves. It felt: ${{ easy: 'easy, I had more in me', right: 'just right', tough: 'tough' }[log.feel] || 'I didn’t say'}.${log.note ? ` I also want to tell you: ${txt(log.note, 400)}` : ''}`)); const text = [calm(txt(r.note, 400)), txt(b.tail, 300)].filter(Boolean).join('\n\n'); if (!r.note) throw new Oops(503, 'Nothing came through', { coach: 'garbled' });
      await store.put('after:' + who.me.id, { date: today, text }); const { me, dk } = who; const chat = await secret('chat:' + me.id, dk, []); const say = (r.replies || []).map((x) => txt(x, 60)).filter(Boolean).slice(0, 2); const flag = urgent(log.note || ''); await keep('chat:' + me.id, dk, [...chat, { id: uid(), role: 'coach', text, at: Date.now(), ...(say.length ? { replies: say } : {}), ...(flag ? { help: flag } : {}) }].slice(-200)); return { note: text };
    },
    async daily(who, b, today) {
      const old = await store.get('note:' + who.me.id); if (old?.date === today) return { note: old.text };
      const r = await askCoach('daily', await coachCtx(who, today), says('Write today’s note.'));
      const text = calm(txt(r.note, 260)); await store.put('note:' + who.me.id, { date: today, text }); return { note: text };
    },
    async chat(who, b, today) {
      const text = txt(b.text, 2000); if (!text && !b.image) throw new Oops(400, 'Say something first.');
      const { me, dk } = who; const chat = await secret('chat:' + me.id, dk, []);
      const shared = /dinner|partner|both of us|together|\bshare/i.test(text);
      const ctx = await coachCtx(who, today, { withPartner: shared });
      const past = chat.slice(-16).map((m) => ({ role: m.role === 'me' ? 'user' : 'model', parts: [{ text: m.role === 'me' ? m.text : JSON.stringify({ reply: m.text }) }] }));
      while (past.length && past[0].role !== 'user') past.shift();
      const r = await askCoach('chat', ctx, [...past, ...says(text || 'What do you think of this?', b.image)]);
      const msg = shape(r, ctx, me, text, today);
      const mine = { id: uid(), role: 'me', text: text || 'Photo', photo: !!b.image, at: Date.now() - 1 };
      await keep('chat:' + me.id, dk, [...chat, mine, msg].slice(-200));
      const fresh = (r.remember || []).map((x) => txt(x, 200)).filter(Boolean).slice(0, 3);
      if (fresh.length) await keep('mem:' + me.id, dk, [...ctx.mem, ...fresh.filter((t) => !ctx.mem.some((m) => m.text === t)).map((t) => ({ id: uid(), text: t }))].slice(-40));
      return { mine, msg };
    },
  };

  // The same run can arrive from Garmin and from Apple Health. Same kind and about the same length on one day counts once.
  const joinWorkouts = (old = [], add) => { const out = [...old]; for (const w of add) { const i = out.findIndex((x) => x.id === w.id); if (i >= 0) out[i] = w; else if (!out.some((x) => (/^g\d/.test(x.id) !== /^g\d/.test(w.id)) && (libOf(x.name) || x.name) === (libOf(w.name) || w.name) && Math.abs(x.mins - w.mins) <= Math.max(3, w.mins * 0.1))) out.push(w); } return out.slice(-12); };
  // Every watch and food app ends up here, in the same shape.
  async function takeIn(uid_, u, got, local, from) {
        const src = from || 'Apple Health'; const have = []; const back = addDays(local, -40), ahead = addDays(local, 1);
        for (const [d, v] of Object.entries(got.days).filter(([d]) => d >= back && d <= ahead).slice(-41)) {
          const w = got.workouts.filter((x) => x.date === d).map(({ date, ...x }) => x);
          if (v.steps || v.active || v.exercise || v.dist || w.length) { // daily totals only ever climb, so a partial update can't undo a fuller one
            const k = `move:${uid_}:${d}`; const o = (await store.get(k)) || {}; const top = (key, hi) => Math.max(o.typed && key === 'steps' ? 0 : o[key] || 0, Math.min(hi, Math.round((v[key] || 0) * (key === 'dist' ? 10 : 1)) / (key === 'dist' ? 10 : 1)));
            await store.put(k, { steps: v.steps ? top('steps', 99999) : o.steps || 0, active: top('active', 9999), exercise: top('exercise', 1440), dist: top('dist', 200), workouts: joinWorkouts(o.workouts, w), at: Date.now() }); have.push('move'); }
          if (v.weight >= 50 && v.weight < 900 && !(await store.get(`weight:${uid_}:${d}`))) { await store.put(`weight:${uid_}:${d}`, { lb: Math.round(v.weight * 10) / 10 }); have.push('weight'); }
          if (v.cal || v.p || v.c || v.f) { const k = `food:${uid_}:${d}`; const old = (await store.get(k)) || { entries: [], base: null }; if (from === 'Garmin' && ['MyFitnessPal', 'Apple Health'].includes(old.base?.src)) continue; /* straight from the phone is fuller */ const base = { ...(old.base || { cal: 0, p: 0, c: 0, f: 0 }) }; for (const key of ['cal', 'p', 'c', 'f']) if (v[key]) base[key] = num(v[key], 20000); await store.put(k, { ...old, base: { ...base, src, at: Date.now() } }); have.push('food'); }
        }
        for (const x of got.workouts.filter((x) => !got.days[x.date] && x.date >= back && x.date <= ahead)) { const k = `move:${uid_}:${x.date}`; const o = (await store.get(k)) || {}; const { date, ...w } = x; await store.put(k, { ...o, workouts: joinWorkouts(o.workouts, [w]), at: Date.now() }); have.push('move'); }
        if (!from) await store.put('seen:' + uid_, { ...(await store.get('seen:' + uid_)), at: Date.now() }); return [...new Set(have)]; // Garmin keeps its own time
  }
  async function takeFood(id, u, sent, local) { // Android sends food one item at a time
    const { items, gone } = readFoodRecords(sent, u.tz); const lo = addDays(local, -40), hi = addDays(local, 1); const by = {}; const load = async (d) => (by[d] ||= (await store.get(`hc:${id}:${d}`)) || {});
    if (gone.length) for (const { k, v } of await store.list(`hc:${id}:`, lo)) if (gone.some((x) => x in v)) { by[k] = v; gone.forEach((x) => delete v[x]); }
    for (const x of items) if (x.date >= lo && x.date <= hi) (await load(x.date))[x.id] = x.v;
    for (const [d, v] of Object.entries(by)) { await store.put(`hc:${id}:${d}`, Object.fromEntries(Object.entries(v).slice(-80))); const k = `food:${id}:${d}`; const old = (await store.get(k)) || { entries: [], base: null }; const sum = { cal: 0, p: 0, c: 0, f: 0 }; for (const x of Object.values(v)) for (const m in sum) sum[m] += x[m] || 0; await store.put(k, { ...old, base: Object.keys(v).length ? { ...sum, src: 'MyFitnessPal', at: Date.now() } : old.base?.src === 'MyFitnessPal' ? null : old.base }); }
    await store.put('seen:' + id, { ...(await store.get('seen:' + id)), at: Date.now() }); return Object.keys(by).length ? ['food'] : [];
  }
  async function takeReadings(id, u, sent, local) { // HealthySync on iPhone. It wants this exact reply, or it keeps resending
    const r = readReadings(sent, u.tz); const all = (sent.metrics?.length || 0) + (sent.workouts?.length || 0), reply = { ok: true, received: all, duplicates: 0, deleted: r.gone.length }; const lo = addDays(local, -40), hi = addDays(local, 1); const near = (x) => x.date >= lo && x.date <= hi; // its first sync sends years of history, and most of that is let go here
    const by = {}; let newDay = false; const load = async (d) => { if (by[d]) return by[d]; const v = await store.get(`raw:${id}:${d}`); if (!v && d === local) newDay = true; return (by[d] = v || { s: {}, f: {} }); }; const feet = new Set(), ate = new Set();
    for (const x of r.steps.filter(near)) { (await load(x.date)).s[x.id] = x.v; feet.add(x.date); } for (const x of r.food.filter(near)) { (await load(x.date)).f[x.id] = x.v; ate.add(x.date); }
    if (r.gone.length) for (let i = 0; i < 4; i++) { const d = addDays(local, -i), v = await load(d); for (const g of r.gone) { if (g in v.s) { delete v.s[g]; feet.add(d); } if (g in v.f) { delete v.f[g]; ate.add(d); } } const mv = await store.get(`move:${id}:${d}`); if (mv?.workouts?.some((w) => r.gone.includes(w.id))) await store.put(`move:${id}:${d}`, { ...mv, workouts: mv.workouts.filter((w) => !r.gone.includes(w.id)) }); }
    const got = { days: {}, workouts: r.workouts.filter(near) }; for (const [d, v] of Object.entries(r.totals)) if (near({ date: d })) got.days[d] = { steps: v };
    for (const d of new Set([...feet, ...ate])) { const v = by[d]; v.s = Object.fromEntries(Object.entries(v.s).slice(-1500)); v.f = Object.fromEntries(Object.entries(v.f).slice(-400)); await store.put(`raw:${id}:${d}`, v); if (feet.has(d)) got.days[d] = { steps: Math.max(got.days[d]?.steps || 0, sumSteps(v.s)) }; }
    for (const d of ate) { const v = Object.values(by[d].f), k = `food:${id}:${d}`, old = (await store.get(k)) || { entries: [], base: null }; const src = v.length && v.every((x) => /fitness ?pal/i.test(x[2])) ? 'MyFitnessPal' : 'Apple Health'; await store.put(k, { ...old, base: v.length ? { ...sumFood(by[d].f), src, at: Date.now() } : old.base?.src ? null : old.base }); }
    if (Object.keys(got.days).length || got.workouts.length) await takeIn(id, u, got, local); else if (ate.size) await store.put('seen:' + id, { ...(await store.get('seen:' + id)), at: Date.now() });
    if (newDay) for (let i = 41; i < 48; i++) await store.del(`raw:${id}:${addDays(local, -i)}`); // single readings aren't needed once the day is well past
    return reply;
  }
  const localDay = (u, at = new Date()) => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: u.tz || 'America/New_York' }).format(at); } catch { return iso(at); } };
  async function garmin(u, days, at, now) { const local = localDay(u, at); const r = await pull(store, env, u.id, local, days, now); if (r?.got) await takeIn(u.id, u, r.got, local, 'Garmin'); return r; }
  // ---- the coach speaks first ----
  async function pushTo(id, msg) { const list = (await store.get('push:' + id)) || []; const keep_ = []; let n = 0; for (const s of list) { let ok = true; try { ok = await send(store, env, s, msg); if (ok) n++; } catch (e) { console.warn('push failed', String(e).slice(0, 200)); } if (ok) keep_.push(s); } if (keep_.length !== list.length) await store.put('push:' + id, keep_); return n; }
  async function tick(at = new Date()) { // runs every hour
    const out = []; const h = await store.get('house'); for (const id of h?.users || []) {
      const me = await store.get('user:' + id); if (!me?.nudge?.on) continue; const now = localNow(me.tz, at); if (now.hour !== me.nudge.hour || !((await store.get('push:' + id)) || []).length) continue; const obj = (l) => Object.fromEntries(l.map(({ k, v }) => [k, v]));
      const [plan, logs, over, seen, sent] = await Promise.all([store.get('plan:' + id), store.list(`log:${id}:`, addDays(now.date, -90)), store.list(`over:${id}:`, addDays(now.date, -1)), store.get('seen:' + id), store.get('nudged:' + id)]);
      const m = nudge({ me, plan: withWeeks(plan, me), logs: obj(logs), over: obj(over), opened: seen?.opened, sent: sent || [] }, now.date); if (!m) continue; if (await pushTo(id, { title: m.title, body: m.body, go: m.go })) { await store.put('nudged:' + id, [...(sent || []), { date: now.date, kind: m.kind }].slice(-30)); out.push({ id, ...m }); } }
    for (const id of h?.users || []) try { const u = await store.get('user:' + id); if (u) await garmin(u, 3, at); } catch (e) { console.warn('garmin', String(e.message || e).slice(0, 120)); }
    return out;
  }
  // ---- routes ----
  handle.tick = tick; return handle;
  async function handle(req) {
    const url = new URL(req.url); const path = url.pathname.replace(/^\/api\//, ''); const secure = url.protocol === 'https:'; const M = req.method;
    try {
      // Apple Shortcuts / Android automations post here with the person's own sync key.
      if ((path === 'health-sync' || path === 'apple-health/sync') && M === 'POST') {
        const key = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
        const link = key && (await store.get('sync:' + (await S.idOf(key))));
        if (!link) { await limit('sync', 60, 10); throw new Oops(401, 'Sync key not recognised'); }
        const u = await store.get('user:' + link.uid); let local; try { local = new Intl.DateTimeFormat('en-CA', { timeZone: u.tz || 'America/New_York' }).format(new Date()); } catch { local = iso(new Date()); }
        const sent = await req.json().catch(() => ({}));
        if (path === 'apple-health/sync') return json(await takeReadings(link.uid, u, sent, local));
        if (isHC(sent)) return json({ ok: true, saved: await takeFood(link.uid, u, sent, local) });
        return json({ ok: true, saved: await takeIn(link.uid, u, readHealth(sent, local), local) });
      }
      if (M !== 'GET' && req.headers.get('x-coach') !== '1') throw new Oops(403, 'Not from the app');
      const body = M === 'GET' ? {} : await req.json().catch(() => ({}));
      const t = req.headers.get('x-today'); const now = iso(new Date());
      const today = DATE.test(t) && t >= addDays(now, -2) && t <= addDays(now, 2) ? t : now;
      const who = await whoami(req);

      if (path === 'status') { const h = await store.get('house'); return json({ signedIn: !!who, claimed: !!h?.users.length, needsCode: !!env.SETUP_CODE }); }
      if (path === 'start' && M === 'POST') {
        await limit('start', 20, 60);
        if (env.SETUP_CODE && S.tidy(body.code) !== S.tidy(env.SETUP_CODE)) throw new Oops(403, 'That setup code isn’t right.');
        const id = uid() + uid();
        const h = await store.get('house');
        if (h?.users.length) throw new Oops(409, 'This coach already belongs to someone. Ask them for an invite link.');
        if (h) await store.put('house', { users: [id] }); else if (!(await store.add('house', { users: [id] }))) throw new Oops(409, 'This coach already belongs to someone. Ask them for an invite link.');
        await store.put('user:' + id, { id, sharing: true, onboarded: false, targets: null, joined: iso(new Date()) });
        return json({ ok: true }, 200, await signIn(id, S.random(), secure));
      }
      if (path === 'join' && M === 'POST') {
        await limit('join', 30, 60);
        const k = 'invite:' + (await S.idOf(txt(body.token, 100))); const inv = await store.get(k);
        if (!inv || inv.exp < Date.now()) throw new Oops(410, 'This invite has expired or was already used. Ask for a new one.');
        const h = await store.get('house'); if (!h || h.users.length >= 2) throw new Oops(409, 'There are already two people here.');
        if (who) throw new Oops(409, 'You’re already signed in on this phone. Send this link to your partner instead.');
        if (!(await store.del(k))) throw new Oops(410, 'This invite was already used.');
        const id = uid() + uid(); await store.put('house', { users: [...h.users, id] });
        await store.put('user:' + id, { id, sharing: true, onboarded: false, targets: null, joined: iso(new Date()) });
        return json({ ok: true }, 200, await signIn(id, S.random(), secure));
      }
      if (path === 'use-code' && M === 'POST') {
        await limit('code', 20, 10);
        const c = S.tidy(body.code); const k = (c.length > 10 ? 'rec:' : 'link:') + (await S.idOf(c)); const l = await store.get(k);
        if (!l || (l.exp && l.exp < Date.now())) throw new Oops(410, 'That code didn’t match. Codes last 15 minutes, so you may need a new one.');
        const dk = await S.unwrapKey(c, l.key); if (l.exp) await store.del(k);
        return json({ ok: true }, 200, await signIn(l.uid, dk, secure));
      }

      if (!who) throw new Oops(401, 'Please sign in');
      const { me, dk } = who;
      if (path === 'state') return json(await stateOf(me, today));
      const save = /^save\/(\w+)(?:\/(\d{4}-\d\d-\d\d))?$/.exec(path);
      if (save && M === 'PUT') { const f = savers[save[1]]; if (!f || (['log', 'food', 'over', 'weight', 'move'].includes(save[1]) && !save[2])) throw new Oops(404, 'Nothing here'); await f(me, save[2], body.doc); return json({ ok: true }); }

      if (path === 'react' && M === 'POST') {
        const p = await partnerOf(me); if (!p?.sharing || !p.onboarded) throw new Oops(403, 'Sharing is off');
        await limit('react:' + me.id, 30, 60);
        await store.put('react:' + p.id, [{ id: uid(), from: me.name, text: txt(body.text, 80), at: Date.now() }, ...((await store.get('react:' + p.id)) || [])].slice(0, 5)); if (p.nudge?.on && p.nudge.cheers !== false) await pushTo(p.id, { title: me.name, body: txt(body.text, 80), go: 'today' }).catch(() => {}); return json({ ok: true });
      }
      if (path === 'push' && M === 'GET') return json({ key: (await keys(store)).pub, phones: ((await store.get('push:' + me.id)) || []).length });
      if (path === 'push' && M === 'POST') { const s = body.sub; if (!okEndpoint(s?.endpoint) || !s.keys?.p256dh || !s.keys?.auth) throw new Oops(400, 'This browser can’t receive messages.'); const l = ((await store.get('push:' + me.id)) || []).filter((x) => x.endpoint !== s.endpoint); await store.put('push:' + me.id, [...l, { endpoint: txt(s.endpoint, 1000), keys: { p256dh: txt(s.keys.p256dh, 200), auth: txt(s.keys.auth, 60) } }].slice(-4)); return json({ ok: true }); }
      if (path === 'push' && M === 'DELETE') { await store.del('push:' + me.id); return json({ ok: true }); }
      if (path === 'push/test' && M === 'POST') { await limit('pushtest:' + me.id, 5, 60); return json({ sent: await pushTo(me.id, { title: `Hi ${me.name}`, body: 'This is where I’ll say hello. Nothing pushy, promise.', go: 'today' }) }); }
      if (path === 'react' && M === 'DELETE') { await store.del('react:' + me.id); return json({ ok: true }); }
      if (path === 'invite' && M === 'POST') {
        const h = await store.get('house'); if (h.users.length >= 2) throw new Oops(409, 'Your partner is already here.');
        const token = S.random(18); await store.put('invite:' + (await S.idOf(token)), { from: me.id, exp: Date.now() + 7 * 864e5 }); return json({ token });
      }
      if (path === 'link-code' && M === 'POST') { await limit('link:' + me.id, 10, 60); const c = S.code(6); await store.put('link:' + (await S.idOf(c)), { uid: me.id, exp: Date.now() + 9e5, key: await S.wrapKey(c, dk) }); return json({ code: c }); }
      if (path === 'recovery' && M === 'POST') { for (const { k, v } of await store.list('rec:')) if (v.uid === me.id) await store.del('rec:' + k); const c = S.code(20); await store.put('rec:' + (await S.idOf(c)), { uid: me.id, key: await S.wrapKey(c, dk) }); return json({ code: c.replace(/(.{5})(?=.)/g, '$1-') }); }
      if (path === 'sync-key' && M === 'POST') { if (me.syncKey) await store.del('sync:' + me.syncKey); const key = S.random(24); me.syncKey = await S.idOf(key); await store.put('sync:' + me.syncKey, { uid: me.id }); await store.put('user:' + me.id, me); return json({ key }); }
      if ((path === 'foods/search' || path === 'foods/code') && M === 'POST') {
        await (path.endsWith('code') ? limit('codes:' + me.id, 500, 60) : limit('foods:' + me.id, 240, 60)); const q = txt(path.endsWith('code') ? String(body.code || '').replace(/\D/g, '') : body.q, 80); if (q.length < 2) return json({ foods: [] }); const key = await foodKey(); const shelf = await kitchen(me), home = path.endsWith('code') ? [] : mineFor(shelf, q).slice(0, 8);
        try { const s = foodSource(env, key); if (path.endsWith('code')) return json({ food: q.length >= 8 && q.length <= 14 ? shelf.find((x) => x.code && x.code === bareCode(fullCode(q))) || (await s.code(q)) : null }); const near = key ? await s.search(q) : { foods: [], weak: true }; if (key && !body.wide) return json({ ...near, home, key: true }); let far = [], err = null; try { far = await s.wide(q, unmet(near.foods, q)); } catch (e) { if (!(e instanceof FoodDown) || !near.foods.length) throw e; err = e.why; } return json({ foods: rank([...near.foods, ...far], q), home, weak: false, wide: !err, key: !!key }); } catch (e) { if (!(e instanceof FoodDown)) throw e; if (home.length) return json({ foods: [], home, weak: false, wide: false, key: !!key }); throw new Oops(503, e.why === 'key' ? 'The food search key stopped working. Add it again from the Food page.' : e.why === 'busy' ? 'The food database is busy. Give it a minute, or let Coach estimate it.' : 'The food database isn’t answering right now. You can still let Coach estimate it.'); }
      }
      if (path === 'foods/fill' && M === 'POST') { // fiber, sugar and so on, for foods saved before those were kept. Only an exact match counts
        await limit('fill:' + me.id, 40, 60); const key = await foodKey(), src = foodSource(env, key); const l = (Array.isArray(body.items) ? body.items : []).slice(0, 8).map((i) => ({ k: txt(i?.k, 140), name: txt(i?.name, 80), code: bareCode(i?.code).slice(0, 14), u: i?.u, per: cleanFood({ per: i?.per })?.per })).filter((i) => i.k && i.per); const x = {}, tried = [];
        await Promise.all(l.map(async (i) => { try { const list = i.code ? [await src.code(i.code)] : key ? (await src.search(i.name)).foods.filter((f) => fullName(f).toLowerCase() === i.name.toLowerCase()) : []; const hit = list.find((f) => f?.per.x && (f.u === 'ml') === (i.u === 'ml') && samePer(f.per, i.per, i.code ? 0.08 : 0.03)); if (hit) x[i.k] = hit.per.x; tried.push(i.k); } catch { /* the database is busy or away: it can be asked again */ } }));
        return json({ x, tried });
      }
      if (path === 'foods/history' && M === 'POST') { // daily totals from another diary. Never over something already logged here
        await limit('history:' + me.id, 60, 60); const lo = addDays(today, -1100), days = Object.entries(body.days || {}).filter(([d, v]) => DATE.test(d) && d >= lo && d < today && Array.isArray(v) && v[0] > 0).slice(0, 400); if (!days.length) return json({ ok: true, saved: 0 });
        const had = Object.fromEntries((await store.list(`food:${me.id}:`, days.map(([d]) => d).sort()[0])).map(({ k, v }) => [k, v])); const put = days.filter(([d]) => { const o = had[d]; return !o || (!o.entries?.length && (!o.base || o.base.src === 'Garmin')); }).map(([d, v]) => [`food:${me.id}:${d}`, { entries: [], base: { cal: num(v[0], 20000), p: num(v[1], 2000), c: num(v[2], 2000), f: num(v[3], 2000), src: 'MyFitnessPal', at: Date.now() } }]); await store.putMany(put); return json({ ok: true, saved: put.length });
      }
      if (path === 'foods/key' && M === 'POST') { await limit('foodkey:' + me.id, 10, 60); const key = String(body.key || '').trim(); if (!/^[A-Za-z0-9_-]{20,80}$/.test(key)) throw new Oops(400, 'That doesn’t look like a whole key. Copy it again from the email.'); try { await foodSource(env, key).check(); } catch (e) { throw new Oops(e.why === 'key' ? 400 : 502, e.why === 'key' ? 'They didn’t accept that key. New keys can take a minute, so try once more.' : 'The food database isn’t answering. Your key is fine to try again in a few minutes.'); } await store.put('foodkey', { key }); return json({ ok: true }); }
      if (path === 'garmin' && M === 'POST') { // connect with the key they made on Garmin's site
        await limit('garmin:' + me.id, 8, 60); const key = String(body.key || '').trim().replace(/^ApiKey\s+/i, ''); if (key.length < 16 || key.length > 4000 || /\s/.test(key)) throw new Oops(400, 'That doesn’t look like a whole Garmin key. Copy it again and paste it in.');
        const was = await store.get('garmin:' + me.id); await store.put('garmin:' + me.id, { key }); const r = await garmin(me, 28);
        if (r.err) { if (was) await store.put('garmin:' + me.id, was); else await store.del('garmin:' + me.id); throw new Oops(r.err === 'key' ? 400 : 502, r.err === 'key' ? 'Garmin didn’t accept that key. Make a new one and copy all of it.' : 'Garmin isn’t answering right now. Your key is fine to try again in a few minutes.'); }
        return json({ ok: true, days: Object.keys(r.got.days).length, workouts: r.got.workouts.length });
      }
      if (path === 'garmin' && M === 'DELETE') { await store.del('garmin:' + me.id); return json({ ok: true }); }
      if (path === 'garmin/pull' && M === 'POST') { const g = await store.get('garmin:' + me.id); if (!g || (!body.now && Date.now() - (g.at || 0) < 18e4)) return json({ ok: true, fresh: false }); if (body.now) await limit('pull:' + me.id, 20, 60); const r = await garmin(me, 3, undefined, !!body.now); const d = localDay(me); return json({ ok: true, fresh: !!r?.got, err: r?.err || null, steps: r?.got?.days[d]?.steps || 0, workouts: (r?.got?.workouts || []).filter((w) => w.date === d).length }); }
      if (path === 'sign-out' && M === 'POST') { await store.del('sess:' + who.sid); return json({ ok: true }, 200, { 'set-cookie': 'coach=; Path=/; HttpOnly; Max-Age=0' }); }
      if (path === 'reset' && M === 'POST') {
        await wipe(me);
        if (!body.leave) { await store.put('user:' + me.id, { id: me.id, sharing: true, onboarded: false, targets: null, joined: me.joined || iso(new Date()) }); return json({ ok: true }); }
        for (const p of ['sess', 'rec', 'link']) for (const { k, v } of await store.list(p + ':')) if (v.uid === me.id) await store.del(`${p}:${k}`);
        for (const { k, v } of await store.list('invite:')) if (v.from === me.id) await store.del('invite:' + k);
        for (const r of ['coach', 'react', 'link']) await store.del(`rate:${r}:${me.id}`);
        const h = await store.get('house'); await store.put('house', { users: h.users.filter((u) => u !== me.id) }); await store.del('user:' + me.id);
        return json({ ok: true }, 200, { 'set-cookie': 'coach=; Path=/; HttpOnly; Max-Age=0' });
      }
      if (path === 'coach/status') return json({ coach: await coachStatus(true) });
      if (path === 'coach/history' && M === 'GET') return json({ chat: await secret('chat:' + me.id, dk, []), mem: await secret('mem:' + me.id, dk, []), brief: await secret('brief:' + me.id, dk, null) });
      if (path === 'coach/history' && M === 'DELETE') { await store.del('chat:' + me.id); return json({ ok: true }); }
      if (path === 'coach/brief' && M === 'PUT') { const x = txt(body.text, 14000); if (x) await keep('brief:' + me.id, dk, { text: x, date: today }); else await store.del('brief:' + me.id); return json({ ok: true }); }
      if (path === 'coach/mem' && M === 'PUT') { await keep('mem:' + me.id, dk, (body.mem || []).slice(0, 40).map((m) => ({ id: txt(m.id, 12), text: txt(m.text, 200) }))); return json({ ok: true }); }
      const c = /^coach\/(\w+)$/.exec(path); if (c && M === 'POST' && Object.hasOwn(coach, c[1])) return json(await coach[c[1]](who, c[1] === 'import' ? { ...body, today } : body, today));
      throw new Oops(404, 'Nothing here');
    } catch (e) {
      if (e instanceof Oops) return json({ error: e.message, ...e.extra }, e.status);
      console.error(e.stack || e); return json({ error: 'Something went wrong on our side.' }, 500);
    }
  }
}
