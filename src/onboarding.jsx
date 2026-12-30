import React, { useEffect, useRef, useState } from 'react';
import { PlanFacts } from './why.jsx';
import { ArrowUp, ChevronLeft, Pencil } from 'lucide-react';
import { Coachy } from './clay.jsx';
import { Btn, Chip, Dots, Text, cx } from './ui.jsx';
import { DEMO, api, get, local, refresh, save, set, today, toast, useStore } from './store.js';
import GearPicker, { gearText } from './gear.jsx';
import { GEAR_LABEL, readGear } from '../shared/gear.js';
import { SPREAD, listen } from '../shared/listen.js';
import { careNote, nothing } from '../shared/limits.js';
import { avoidGroups, leftOut } from '../shared/library.js';
import { aimDate, aimText, longDate, settleAim } from '../shared/goal.js';
import { buildWeeks } from '../shared/block.js';
import { Weeks } from './month.jsx';
import { DAYS, DAY_FULL, buildPlan, cleanPlan, suggestTargets, targetBlock, tweakTargets, level } from '../shared/planner.js';

const HEIGHTS = Array.from({ length: 25 }, (_, i) => `${Math.floor((56 + i) / 12)}'${(56 + i) % 12}`);
const STEPS = ['name', 'goal', 'more', 'stats', 'experience', 'days', 'gear', 'limits', 'check', 'targets', 'plan'];
const fresh = () => ({ step: 'name', d: { trainDays: [], minutes: 30, equipment: [] }, log: [{ who: 'coach', text: get().join ? 'Hi, I’m your new coach. I’m an AI, I’m patient, and there are no silly questions here. Our chats stay between us.\n\nThis takes about three minutes. A few questions, then I’ll build a plan just for you. What should I call you?' : 'Hi, I’m your new AI coach. No pressure and no strict rules here. A few questions, about three minutes, then I’ll build your plan. What should I call you?' }], past: [] });
const macros = (t) => `**${t.calories.toLocaleString()} calories** a day: ${t.protein} g protein, ${t.carbs} g carbs and ${t.fat} g fat`;

export function Bubble({ who, children }) { return who === 'me' ? <div className="rise ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-glow-400 px-4 py-2.5 text-[16px] leading-snug text-dusk-950">{children}</div> : <div className="rise w-fit max-w-[92%] rounded-3xl rounded-tl-md bg-card px-4 py-3 text-[16px] leading-relaxed text-dusk-100">{children}</div>; }
export function Composer({ placeholder, onSend, busy, label = 'Send', auto, value, onValue, left }) {
  const [own, setOwn] = useState(''); const v = value ?? own; const put = onValue || setOwn; const ref = useRef();
  useEffect(() => { if (ref.current) { const el = ref.current; el.style.height = 'auto'; const h = el.scrollHeight + el.offsetHeight - el.clientHeight; el.style.height = `${Math.min(140, h)}px`; el.style.overflowY = h > 140 ? 'auto' : 'hidden'; } }, [v]);
  const go = () => { if (v.trim() && !busy) { onSend(v.trim()); put(''); } };
  return <form onSubmit={(e) => { e.preventDefault(); go(); }} className="flex items-end gap-2">{left}<textarea ref={ref} rows={1} autoFocus={auto} value={v} onChange={(e) => put(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } }} placeholder={placeholder} aria-label={placeholder} className="field max-h-36 resize-none rounded-3xl px-4 leading-snug" /><button type="submit" aria-label={label} disabled={!v.trim() || busy} className="grid size-12 shrink-0 place-items-center rounded-full bg-glow-400 text-dusk-950 disabled:bg-dusk-800 disabled:text-dusk-500">{busy ? <Dots /> : <ArrowUp size={22} strokeWidth={2.4} />}</button></form>;
}

export default function Onboarding() {
  const [s, setS] = useState(() => local.get('onboard') || fresh()); const [busy, setBusy] = useState(null); const [chatting, setChatting] = useState(false); const [stats, setStats] = useState({ age: '', height: '', weight: '' }); const [code, setCode] = useState(''); const [redo, setRedo] = useState('');
  const planJob = useRef(null); const end = useRef(); const needsCode = useStore((x) => x.needsCode && !x.data); const { step, d } = s;
  useEffect(() => { local.set('onboard', s); }, [s]);
  useEffect(() => { if (step === 'plan' && !busy) lead.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); /* start at what the coach says about it, not at week four */ else end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [s.log, busy, step, chatting]); const lead = useRef();
  const say = (mine, coach, next, patch = {}) => setS((p) => ({ ...p, step: next || p.step, d: { ...p.d, ...patch }, log: [...p.log, ...(mine ? [{ who: 'me', text: mine }] : []), ...(coach ? [{ who: 'coach', text: coach }] : [])], past: next && next !== p.step ? [...p.past, { step: p.step, d: p.d, log: p.log }] : p.past }));
  const back = () => { planJob.current = null; setBusy(null); setChatting(false); setS((p) => { const last = p.past.at(-1); return last ? { ...last, past: p.past.slice(0, -1) } : p; }); };
  const store = (patch) => { if (get().data?.me) save.me(patch); };

  async function name(n) {
    if (!get().data?.me) {
      setBusy('coach');
      try { await api('POST', get().join ? 'join' : 'start', { token: get().join, code }); if (get().join) history.replaceState(null, '', '/'); const data = await api('GET', 'state'); local.set('data', data); set({ data, join: null }); } catch (e) { setBusy(null); return toast(e.message); }
      setBusy(null);
    }
    const ua = navigator.userAgent; const platform = /iPhone|iPad/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : ''; store({ name: n, ...(platform ? { platform } : {}) });
    say(n, `Lovely to meet you, ${n}. So, tell me what you want, in your own words. One line is plenty, and I’ll work out the rest.\n\nIf you’d rather talk than type, tap the microphone on your keyboard.`, 'goal', { name: n, platform });
  }
  // What she said decides what's still worth asking.
  const known = (k, x) => x.know?.includes(k);
  const ORDER = ['stats', 'experience', 'days', 'gear', 'limits'];
  const ASK = {
    stats: (x) => `${x.aim?.type === 'lose' || x.aim?.type === 'gain' ? 'To get your numbers right, a few basics.' : 'A few basics help me pitch this right.'} Share as much or as little as you like.`,
    experience: () => 'Where are you starting from?', days: () => 'Which days could you realistically move? Two or three is a great start.',
    gear: () => 'What do you have to train with? Type it, tap it, or say nothing at all works too.', limits: (x) => x.limits ? `Besides that (${x.limits.toLowerCase()}), anything else I should be careful with? Pregnancy, a recent birth or surgery, a heart condition?` : x.baby ? 'Last one. You mentioned a little one. If you gave birth in the last year, tell me when, because it changes what’s right for you. Anything else I should be careful with? A sore knee, a bad back, moves you hate?' : 'Last one. Anything I should be careful with? A sore knee, a bad back, pregnancy, a recent birth or surgery, or just moves you hate.',
  };
  function goOn(mine, patch, lead) { // record an answer and move to the next thing we don't know
    const cur = { ...d, ...patch }; const { know, ...save_ } = patch; if (Object.keys(save_).length) store(save_); const next = ORDER.find((k) => !known(k, cur));
    if (!next) return check(mine, patch, lead); say(mine, [lead, ASK[next](cur)].filter(Boolean).join('\n\n'), next, patch);
  }
  // Before building anything, she sees what the coach understood and can fix any line of it.
  const check = (mine, patch, lead) => say(mine, [lead, 'Here’s what I’ve got. Did I hear you right? Tap anything to fix it.'].filter(Boolean).join('\n\n'), 'check', patch);
  const fix = (k) => { if (k === 'limits') setRedo(d.limits || ''); say(null, k === 'goal' ? 'No problem. Tell me again what you want.' : k === 'limits' ? 'Of course. Change or add to what’s in the box, then send it. Clear it if there’s nothing.' : ASK[k](d), k, { know: (d.know || []).filter((x) => x !== k), ...(k === 'limits' ? { limits: '', baby: false } : {}) }); };
  async function goal(g) {
    say(g, null, null, { goal: g }); store({ goal: g }); setBusy('coach'); let r; try { r = await api('POST', 'coach/intake', { text: g }); } catch { r = { reply: '', facts: listen(g, today()) }; } setBusy(null);
    const f = r.facts || {}; const me = { ...d, ...f }; const aim = settleAim(f.aim, me, today()); const know = [...new Set([...(d.know || []), 'goal'])]; if (f.weight && (f.age || f.height)) know.push('stats'); if (f.experience) know.push('experience'); if (f.trainDays?.length > 1) know.push('days'); if (f.equipment) know.push('gear'); if (f.limits === '') know.push('limits');
    if (f.dumbbells && !f.equipment) f.equipment = ['dumbbells']; const { aim: _, ...facts } = f; setStats({ age: f.age || '', height: f.height || '', weight: f.weight || '' }); const lead = [r.reply || (Object.keys(f).length ? 'Love it. Thank you for telling me.' : 'I love that. Leave the details to me.'), aim?.note, careNote(facts.limits)].filter(Boolean).join('\n\n');
    const patch = { ...facts, goal: g, aim: aim && { ...aim, note: undefined }, raw: f.aim || null, know };
    if (r.question && !d.goal && know.length < 5) { store({ ...facts, goal: g, aim: patch.aim }); return say(null, `${lead}\n\n${r.question}`, 'more', patch); }
    const cur = { ...d, ...patch }; store({ ...facts, goal: g, aim: patch.aim }); const next = ORDER.find((k) => !known(k, cur)); if (!next) return check(null, patch, lead); say(null, `${lead}\n\n${ASK[next](cur)}`, next, patch);
  }
  const add = (k) => [...(d.know || []), k];
  const more = (t) => { const f = t ? listen(t, today()) : {}; const { aim: _, limits, ...facts } = f; const know = [...(d.know || [])]; if (facts.trainDays?.length > 1) know.push('days'); if (facts.equipment) know.push('gear'); if (facts.experience) know.push('experience'); goOn(t || 'Let’s keep going', { ...facts, ...(limits ? { limits } : {}), followUp: t || '', know }, t ? 'That’s useful, I’ll build around it.' : ''); };
  const basics = (skip) => { const v = skip ? {} : stats; const aim = settleAim(d.raw, { ...d, ...v }, today()); goOn(skip || !Object.values(v).some(Boolean) ? 'I’ll skip that' : [v.age && `${v.age} years old`, v.height, v.weight && `${v.weight} lb`].filter(Boolean).join(', '), { ...v, ...(d.raw ? { aim: aim && { ...aim, note: undefined } } : {}), know: add('stats') }, aim?.note || 'Thanks, that helps.'); };
  const experience = (x) => goOn(x, { experience: x, know: add('experience') }, /starting/i.test(x) ? 'Perfect. I’ll show you every move and explain as we go.' : 'That’s a good place to be.');
  const days = (auto) => { const n = auto ? { trainDays: d.trainDays.length > 1 ? d.trainDays : SPREAD[3], minutes: /starting/.test(d.experience || 'starting') ? 20 : 30 } : { trainDays: d.trainDays, minutes: d.minutes }; goOn(auto ? 'You choose' : `${n.trainDays.join(', ')}, about ${n.minutes} minutes`, { ...n, know: add('days') }, auto ? `Then let’s say ${n.trainDays.map((x) => DAY_FULL[x]).join(', ')}, ${n.minutes} minutes each. You can move any of it, any time.` : 'That’s very doable.'); };
  const gear = () => { const equipment = [...new Set([...d.equipment, ...readGear(d.gear)])]; goOn(gearText(d), { equipment, gear: d.gear || '', dumbbells: d.dumbbells || '', know: add('gear') }); };
  const limits = (raw) => { const t = nothing(raw) ? '' : raw; const all = [d.limits, t].filter(Boolean).join('. '); const note = careNote(all) === careNote(d.limits) ? '' : careNote(all); goOn(raw || (d.limits ? 'Nothing else' : 'Nothing to worry about'), { limits: all, know: add('limits') }, note || (!t ? '' : avoidGroups(t).size ? 'Noted. I’ll work around that.' : 'Thanks, I’ve written that down. I can’t tell which moves it affects, so skip any that don’t feel right.')); };
  function finishTalk(mine, cur, lead) {
    const me = { ...cur }; delete me.know; const block = targetBlock(me); makePlan(me);
    if (block) { say(mine, [lead, block].filter(Boolean).join('\n\n'), null, { ...cur, targets: null, aim: null }); return showPlan(false, { ...me, targets: null }); }
    const targets = suggestTargets(me); const w = me.aim?.start?.lb, when = aimDate(me.aim, w, today()); const goalLine = me.aim?.type === 'lose' || me.aim?.type === 'gain' ? `For your goal, **${aimText(me.aim).toLowerCase().replace(/^r/, 'r')}**, I’d start around ${macros(targets)}.${when ? ` At that pace you’d be there around ${longDate(when)}.` : ''}` : `Here’s an optional starting point for food: ${macros(targets)}.`;
    say(mine, [lead, `I’m putting your first four weeks together. ${goalLine}`, targets.rationale, level(me) === 1 ? 'You don’t have to count anything to start. These are here if you want them, and you can turn them on or off any time.' : ''].filter(Boolean).join('\n\n'), 'targets', { ...cur, targets });
  }
  const makePlan = (me) => { planJob.current = (async () => { await save.me({}); const p = await api('POST', 'coach/plan', { mode: 'first' }); return p.plan; })().catch(() => ({ ...buildPlan(me), builtIn: true })); return planJob.current; };
  async function tweak(t) {
    say(t); setBusy('coach'); let r;
    try { r = await api('POST', 'coach/targets', { text: t, current: d.targets }); if (r.blocked) { setBusy(null); return say(null, r.blocked); } } catch { const x = tweakTargets(d.targets, t); r = { reply: x.note, targets: x.targets }; }
    setBusy(null); say(null, `${r.reply}\n\nThat makes it ${macros(r.targets)}.`, null, { targets: r.targets });
  }
  async function showPlan(accept, meNow) {
    const me = meNow || d; if (!meNow) say(accept ? 'Sounds good' : 'Skip the numbers for now', null, null, accept ? {} : { targets: null });
    setBusy('plan'); const plan = await (planJob.current || makePlan(me)); setBusy(null);
    say(null, `Your plan is ready${me.name ? `, ${me.name}` : ''}. ${plan.why}\n\nThat’s week one below, and the three after it grow a little at a time. Nothing here is locked in.`, 'plan', { plan, targets: accept ? me.targets : null });
  }
  async function change(t) {
    say(t); setBusy('plan');
    try { const r = await api('POST', 'coach/plan', { mode: 'revise', text: t, current: d.plan }); say(null, r.plan.why, null, { plan: r.plan }); } catch { say(null, 'I can’t rework it this second, because my connection dropped. Try me again in a minute, or load it now and change anything later.'); }
    setBusy(null);
  }
  function finish() {
    const base = cleanPlan(d.plan); const plan = { ...base, startedOn: today(), weeks: buildWeeks(base.days, d) }; save.plan(plan); if (parseFloat(d.weight) >= 50 && !d.plan.blocked && !targetBlock(d)) save.weight(today(), parseFloat(d.weight)); save.me({ onboarded: true, aim: targetBlock(d) ? null : d.aim || null, aimTweak: today(), targets: d.targets || null, lastCheckin: today() }); local.set('onboard', null); set({ phase: 'app', tab: 'today', sheet: DEMO || matchMedia('(display-mode: standalone)').matches || navigator.standalone ? null : { kind: 'install', first: true } }); refresh();
  }

  const at = STEPS.indexOf(step); const flip = (k, v) => setS((p) => ({ ...p, d: { ...p.d, [k]: p.d[k].includes(v) ? p.d[k].filter((x) => x !== v) : [...p.d[k], v].sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b)) } }));
  return (
    <div className="mx-auto flex h-dvh max-w-[480px] flex-col sm:max-w-[600px] bg-ink pt-[env(safe-area-inset-top)]">
      <header className="flex items-center gap-2 px-3 py-3">
        <button type="button" onClick={back} disabled={!s.past.length || !!busy} aria-label="Back to the last question" className="grid size-11 place-items-center rounded-full text-dusk-400 active:bg-soft disabled:opacity-0"><ChevronLeft size={24} /></button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-dusk-800" role="progressbar" aria-label="Setup progress" aria-valuenow={at + 1} aria-valuemax={STEPS.length}><div className="h-full rounded-full bg-glow-400 transition-[width] duration-500" style={{ width: `${((at + 1) / STEPS.length) * 100}%` }} /></div><span className="w-11" />
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-4" aria-live="polite">
        <div className="flex items-center gap-3 pt-1"><Coachy mood={busy ? 'think' : step === 'name' ? 'wave' : step === 'plan' ? 'cheer' : 'idle'} size={step === 'name' ? 150 : 84} />{DEMO && <p className="text-[14px] leading-snug text-dusk-400">Preview. Nothing is saved, and Gemini isn’t connected, so replies here are built in.</p>}</div>
        {s.log.map((m, i) => <div key={i} ref={i === s.log.length - 1 ? lead : null} className="scroll-mt-2"><Bubble who={m.who}><Text>{m.text}</Text></Bubble></div>)}
        {busy && <div className="rise flex items-center gap-3 text-[15px] text-dusk-400"><Dots />{busy === 'plan' && 'Fitting this to your week. It can take up to half a minute.'}</div>}
        {step === 'check' && <div className="rise divide-y divide-edge rounded-3xl bg-card px-4">{[
          ['goal', 'Your goal', aimText(d.aim) || d.goal], ['days', 'When', `${(d.trainDays || []).join(', ')}, about ${d.minutes} minutes`], ['gear', 'Training with', d.equipment?.length ? d.equipment.map((k) => GEAR_LABEL[k]).join(', ') : 'Just your body'], ['experience', 'Starting point', d.experience || 'Just starting out'],
          ['limits', 'Careful with', (d.limits || 'Nothing right now').replace(/^\w/, (c) => c.toUpperCase()), leftOut(d.limits) && `I’ll leave out ${leftOut(d.limits)}.`], ['stats', 'About you', [d.age && `${d.age} years old`, d.height, d.weight && `${d.weight} lb`].filter(Boolean).join(', ') || 'Skipped'],
        ].map(([k, l, v, sub]) => <button type="button" key={k} onClick={() => fix(k)} aria-label={`${l}: ${v}. Change`} className="flex min-h-14 w-full items-center gap-3 py-2.5 text-left"><span className="min-w-0 flex-1"><span className="block text-[14px] text-dusk-400">{l}</span><span className="line-clamp-2 text-[16px] font-medium leading-snug">{v}</span>{sub && <span className="block text-[14px] text-dusk-300">{sub}</span>}</span><Pencil size={17} className="shrink-0 text-dusk-500" /></button>)}</div>}
        {step === 'plan' && d.plan && !busy && <div className="rise space-y-3"><PlanFacts plan={d.plan} me={d} /><Weeks preview plan={{ ...d.plan, startedOn: today(), weeks: buildWeeks(d.plan.days, d) }} /></div>}
        <div ref={end} />
      </div>
      <div className={cx('space-y-3 border-t border-edge px-5 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom))]', busy && 'pointer-events-none opacity-40')}>
        {step === 'name' && <>{needsCode && <input className="field" placeholder="Setup code" aria-label="Setup code" value={code} onChange={(e) => setCode(e.target.value)} />}<Composer auto placeholder="Your first name" onSend={name} busy={!!busy} /></>}
        {step === 'stats' && <><div className="grid grid-cols-3 gap-2.5">
          <label className="text-[13px] text-dusk-400">Age<input inputMode="numeric" maxLength={3} className="field mt-1" value={stats.age} onChange={(e) => setStats({ ...stats, age: e.target.value.replace(/\D/g, '') })} /></label>
          <label className="text-[13px] text-dusk-400">Height<select className="field mt-1 h-[50px] appearance-none" value={stats.height} onChange={(e) => setStats({ ...stats, height: e.target.value })}><option value="">–</option>{HEIGHTS.map((h) => <option key={h} value={h}>{h}"</option>)}</select></label>
          <label className="text-[13px] text-dusk-400">Weight (lb)<input inputMode="decimal" maxLength={5} className="field mt-1" value={stats.weight} onChange={(e) => setStats({ ...stats, weight: e.target.value.replace(/[^\d.]/g, '') })} /></label></div>
          <div className="flex gap-2.5"><Btn kind="bare" onClick={() => basics(true)}>Skip</Btn><Btn kind="main" className="flex-1" onClick={() => basics(false)}>Continue</Btn></div></>}
        {step === 'experience' && <div className="grid gap-2">{[['Just starting out', 'New to this, or it’s been a long while'], ['Some experience', 'I’ve worked out on and off'], ['Experienced / train regularly', 'I train most weeks']].map(([x, sub]) => <Btn key={x} className="!justify-start !text-left" onClick={() => experience(x)}><span><span className="block text-[16px]">{x}</span><span className="block text-[14px] font-normal text-dusk-300">{sub}</span></span></Btn>)}</div>}
        {step === 'goal' && <><div className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5">{['Lose half a pound a week', 'Get stronger', 'More energy, feel better', 'Run a 5K'].map((g) => <Chip key={g} className="shrink-0" onClick={() => goal(g)}>{g}</Chip>)}</div><Composer auto placeholder="I want to lose half a pound a week. Busy mom, 20 minutes, I have dumbbells…" onSend={goal} busy={!!busy} /></>}
        {step === 'more' && <><Composer placeholder="Your answer" onSend={more} /><Btn kind="bare" className="w-full" onClick={() => more('')}>Skip this one</Btn></>}
        {step === 'days' && <><div className="grid grid-cols-7 gap-1.5">{DAYS.map((x) => <button key={x} type="button" aria-pressed={d.trainDays.includes(x)} onClick={() => flip('trainDays', x)} className={cx('h-12 rounded-xl border text-[15px] font-medium', d.trainDays.includes(x) ? 'border-glow-400 bg-glow-400 text-dusk-950' : 'border-dusk-700 bg-soft')}>{x}</button>)}</div>
          <p className="text-[15px] text-dusk-400">How long feels realistic?</p><div className="grid grid-cols-5 gap-1.5">{[15, 20, 30, 45, 60].map((m) => <Chip key={m} on={d.minutes === m} className="!px-0" onClick={() => setS((p) => ({ ...p, d: { ...p.d, minutes: m } }))}>{m}</Chip>)}</div>
          <Btn kind="main" className="w-full" disabled={d.trainDays.length < 2 || d.trainDays.length > 6} onClick={() => days()}>{d.trainDays.length < 2 ? 'Pick at least two days' : d.trainDays.length > 6 ? 'Leave one day to rest' : `${d.trainDays.length} days, ${d.minutes} minutes`}</Btn><Btn kind="bare" className="!min-h-10 w-full" onClick={() => days(true)}>You choose for me</Btn></>}
        {step === 'gear' && <><div className="-mx-5 max-h-[46dvh] overflow-y-auto px-5"><GearPicker v={d} onChange={(patch) => setS((p) => ({ ...p, d: { ...p.d, ...patch } }))} /></div><Btn kind="main" className="w-full" onClick={gear}>{d.equipment.length || d.gear?.trim() ? 'Continue' : 'Nothing, just me'}</Btn></>}
        {step === 'limits' && <><Composer placeholder="My left knee gets sore on stairs…" value={redo} onValue={setRedo} onSend={limits} /><Btn className="w-full" onClick={() => limits('')}>{d.limits ? 'Nothing else' : 'Nothing to worry about'}</Btn></>}
        {step === 'check' && <Btn kind="main" className="w-full" onClick={() => finishTalk('Yes, that’s right', d, '')}>Yes, that’s right</Btn>}
        {step === 'targets' && <>{chatting && <Composer auto placeholder="A bit more protein, please" onSend={tweak} busy={!!busy} />}<Btn kind="main" className="w-full" onClick={() => showPlan(true)}>Sounds good</Btn><div className="grid grid-cols-2 gap-2.5"><Btn onClick={() => setChatting(!chatting)}>Change them</Btn><Btn onClick={() => showPlan(false)}>Skip for now</Btn></div></>}
        {step === 'plan' && <><Btn kind="main" className="w-full" onClick={finish}>Looks good, load my plan</Btn><Composer placeholder="Or tell me what to change…" onSend={change} busy={!!busy} /></>}
      </div>
    </div>
  );
}
