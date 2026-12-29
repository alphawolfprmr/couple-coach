import React, { useState } from 'react';
import { CalendarClock, Check, ChevronDown, Lock, Play, Plus, CheckCircle2 } from 'lucide-react';
import { ExRow } from './exercise.jsx';
import { Month } from './month.jsx';
import { RoutinePicks, RoutinesCard } from './routines.jsx';
import { areasIn, healed } from './protect.js';
import { readMove } from '../shared/moves.js';
import { ABOUT, NAMES, clampWeek, daysFor, swapDays } from '../shared/block.js';
import { Bar, Btn, Card, Chip, Cues, Demo, DoseEditor, FIELD, Pic, Sheet, cx } from './ui.jsx';
import { dayFor, editDay, isDone, logFor, save, set, toast, toggleDone, today, useStore } from './store.js';
import { minutesOf } from '../shared/weights.js';
import { avoidGroups, GROUP_LABEL, LIBRARY, alternatives, canDo, dayMinutes, detail, kindOf, make, matchByName, swapTo, uid } from '../shared/library.js';
import { DAYS, DAY_FULL, REST, addDays, dayKey, fromIso, weekStart } from '../shared/planner.js';

function AddSheet({ date, close, onAdd }) { // onAdd: building a routine instead of filling a day
  const { data } = useStore(); const [q, setQ] = useState(''); const [picked, setPicked] = useState(null);
  const list = LIBRARY.filter((x) => (q ? (x.n + GROUP_LABEL[x.g]).toLowerCase().includes(q.toLowerCase()) : canDo(x.id, data.me.equipment)));
  const add = () => { if (onAdd) { onAdd(picked); return; } editDay(date, (d) => ({ ...d, rest: false, title: d.rest ? 'My workout' : d.title, ex: [...(d.rest ? [] : d.ex), picked] })); toast(`Added ${picked.name}`); close(); };
  if (picked) return <Sheet title={picked.name} onClose={close} foot={<div className="flex gap-2.5"><Btn onClick={() => setPicked(null)}>Back</Btn><Btn kind="main" className="flex-1" onClick={add}>{onAdd ? 'Add to routine' : `Add to ${DAY_FULL[dayKey(date)]}`}</Btn></div>}><div className="space-y-4"><Demo ex={picked} /><DoseEditor ex={picked} onChange={setPicked} /><Cues ex={picked} /></div></Sheet>;
  const own = q.trim() && !list.some((x) => x.n.toLowerCase() === q.trim().toLowerCase());
  return <Sheet title={onAdd ? 'Add a move' : `Add to ${DAY_FULL[dayKey(date)]}`} onClose={close}><input className="field mb-3" placeholder="Search, or type your own" aria-label="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} />
    {own && <Btn className="mb-3 w-full" onClick={() => { const x = matchByName(q); setPicked(/\d/.test(q) && readMove(q) || { ...(x.id === 'custom' ? { id: uid(), sets: 3, reps: 10 } : make(x.id)), lib: null, name: q.trim().slice(0, 60) }); }}><Plus size={18} />Add “{q.trim()}”</Btn>}
    {!onAdd && !q && <RoutinePicks date={date} close={close} />}
    {Object.keys(GROUP_LABEL).map((g) => { const l = list.filter((x) => x.g === g); return l.length ? <div key={g} className="mb-4"><h3 className="mb-1 text-[15px] font-semibold text-dusk-400">{GROUP_LABEL[g]}</h3>{l.map((x) => <button type="button" key={x.id} className="flex min-h-12 w-full items-center justify-between border-b border-edge gap-3 py-1.5 text-left text-[16px]" onClick={() => setPicked(make(x.id))}><Pic ex={{ lib: x.id, name: x.n }} className="size-12 rounded-xl" /><span className="flex-1">{x.n}</span><Plus size={19} className="text-glow-300" /></button>)}</div> : null; })}</Sheet>;
}
function DaySheet({ date, close }) {
  const { data } = useStore(); const day = dayFor(data, date); const k = dayKey(date); const monday = weekStart(date);
  const [always, setAlways] = useState(false);
  const move = (to) => {
    const target = addDays(monday, DAYS.indexOf(to)); const old = data.plan, o1 = data.over[date] || null, o2 = data.over[target] || null; const other = dayFor(data, target);
    if (always) { save.over(date, null); save.over(target, null); save.plan(swapDays(old, date, k, to)); } else { save.over(date, structuredClone(other)); save.over(target, structuredClone(day)); }
    toast(other.rest ? `Moved to ${DAY_FULL[to]}` : `Swapped with ${DAY_FULL[to]}`, () => { if (always) save.plan(old); save.over(date, o1); save.over(target, o2); set({ weekDay: date }); }); set({ weekDay: target }); close();
  };
  return <Sheet title={DAY_FULL[k]} onClose={close}><div className="space-y-5 pt-1">
    {!day.rest && <><label className="block text-[13px] text-dusk-400">Name<input className="field mt-1" defaultValue={day.title} maxLength={60} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== day.title) editDay(date, (d) => ({ ...d, title: v })); }} /></label>
      <div><p className="mb-2 text-[16px] font-semibold">Move this workout to</p><div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-ink p-1">{[[false, 'Just this week'], [true, 'Every week']].map(([v, l]) => <button type="button" key={l} aria-pressed={always === v} onClick={() => setAlways(v)} className={cx('min-h-11 rounded-xl text-[15px] font-medium', always === v ? 'bg-dusk-700 text-white' : 'text-dusk-400')}>{l}</button>)}</div><div className="grid grid-cols-3 gap-2">{DAYS.filter((d) => d !== k).map((d) => <Btn key={d} className="!min-h-11" onClick={() => move(d)}>{d}{!(always ? daysFor(data.plan, date)[d] : dayFor(data, addDays(monday, DAYS.indexOf(d)))).rest && <span className="text-[13px] text-dusk-500">swap</span>}</Btn>)}</div></div></>}
    {!day.rest && day.ex.length > 0 && <Btn className="w-full" onClick={() => set({ sheet: { kind: 'routine', from: date } })}>Save as a routine</Btn>}
    <Btn className="w-full" onClick={() => { const old = structuredClone(day); const undo = () => editDay(date, () => old); if (day.rest) { editDay(date, (d) => ({ title: d.ex.length ? 'My workout' : 'My workout', rest: false, ex: d.ex })); close(); set({ sheet: { kind: 'add', date } }); } else { editDay(date, (d) => ({ ...REST, ex: d.ex })); toast(`${DAY_FULL[k]} is a rest day now`, undo); close(); } }}>{day.rest ? 'Make this a workout day' : 'Make this a rest day'}</Btn>
  </div></Sheet>;
}
export { AddSheet, DaySheet };

// Being careful with something changes the whole plan, so say so where the plan is.
function Around() {
  const { data } = useStore(); const { me } = data; const areas = areasIn(me.limits || ''); if (!areas.length) return null; const runs = /run|marathon|5k|10k|race/i.test(`${me.goal} ${data.plan?.label}`) && avoidGroups(me.limits).has('run');
  return <div className="rounded-3xl bg-stretch px-4 pb-1.5 pt-3.5 text-dusk-950"><p className="text-[16px] leading-snug">I’m working around your <strong>{me.limits.replace(/\. /g, ', ').toLowerCase()}</strong>.{runs ? ' That’s why your runs are walks for now.' : ''}</p><div className="flex gap-5"><button type="button" className="min-h-11 font-semibold" onClick={() => { const r = healed(areas); if (r) toast(r.back.length ? `Glad to hear it. ${r.back.slice(0, 2).join(' and ')} ${r.back.length > 1 ? 'are' : 'is'} back, a little lighter` : 'Glad to hear it. I’ll stop avoiding it', r.undo); else set({ sheet: { kind: 'about' } }); }}>It’s better now</button><button type="button" className="min-h-11 underline underline-offset-4" onClick={() => set({ sheet: { kind: 'about' } })}>Change this</button></div></div>;
}
export default function Week() {
  const s = useStore(); const { data } = s; const date0 = today(); const p = data.partner; const viewing = s.viewing && !!p; const monday = weekStart(date0);
  const sel = s.weekDay && s.weekDay >= monday && s.weekDay <= addDays(monday, 6) ? s.weekDay : null; const [all, setAll] = useState(false);
  const src = viewing ? { plan: p.plan, over: p.over || {}, logs: p.logs || {} } : data; const hidden = viewing && !p.sharing;
  const history = Object.entries(src.logs || {}).filter(([, l]) => l.finished || l.done.length).sort().reverse();
  return (
    <div className="space-y-4">
      <header className="pt-2"><h1 className="text-[32px] font-bold leading-tight">{viewing ? `${p.name}’s week` : 'My plan'}</h1>{!viewing && data.plan && !s.month && <p className="mt-1 text-[15px] leading-relaxed text-dusk-300"><strong className="font-semibold text-dusk-100">Week {clampWeek(data.plan, date0) + 1} of 4: {NAMES(data.me)[clampWeek(data.plan, date0)]}.</strong> {ABOUT(data.me)[clampWeek(data.plan, date0)]}</p>}</header>
      {p && <div className="grid grid-cols-2 gap-1 rounded-2xl border border-edge bg-card p-1">{[[false, 'My week'], [true, `${p.name}’s week`]].map(([v, l]) => <button type="button" key={l} aria-pressed={viewing === v} onClick={() => { set({ viewing: v }); }} className={cx('flex min-h-11 items-center justify-center gap-1.5 truncate rounded-xl px-2 text-[15px] font-medium', viewing === v ? 'bg-dusk-700 text-white' : 'text-dusk-400')}>{v && !p.sharing && <Lock size={15} />}<span className="truncate">{l}</span></button>)}</div>}
      {!viewing && data.plan && <div className="grid grid-cols-2 gap-1 rounded-2xl bg-card p-1">{[[false, 'This week'], [true, 'All four weeks']].map(([v, l]) => <button type="button" key={l} aria-pressed={!!s.month === v} onClick={() => set({ month: v })} className={cx('min-h-11 rounded-xl text-[15px] font-medium', !!s.month === v ? 'bg-dusk-700 text-white' : 'text-dusk-300')}>{l}</button>)}</div>}
      {!viewing && s.month && data.plan ? <Month /> : hidden ? <Card className="space-y-2 !py-10 text-center"><Lock size={26} className="mx-auto text-dusk-500" /><h2 className="text-lg font-semibold">{p.settingUp ? `${p.name} is still getting set up` : `${p.name} is keeping this private`}</h2><p className="mx-auto max-w-[30ch] text-[15px] text-dusk-400">{p.settingUp ? 'Their week will show here once they’re done.' : 'Workouts, food and targets are hidden until they share again.'}</p></Card> : <>
        {!viewing && <Around />}
        <div className="space-y-2">{DAYS.map((d, i) => { const dt = addDays(monday, i), day = dayFor(src, dt), log = logFor(src, dt, day), ok = isDone(log, day), on = sel === dt; return <div key={d} className={cx('rounded-3xl bg-card', dt === date0 && 'ring-2 ring-glow-400')}>
          <button type="button" aria-expanded={on} onClick={() => set({ weekDay: on ? null : dt })} className="flex min-h-[68px] w-full items-center gap-3.5 px-3.5 py-2.5 text-left"><span className={cx('grid size-11 shrink-0 place-items-center rounded-full text-[16px] font-semibold tabular-nums', ok ? 'bg-mint text-dusk-950' : day.rest ? 'bg-soft text-dusk-400' : cx(FIELD[kindOf(day)], 'text-dusk-950'))}>{ok ? <Check size={20} strokeWidth={3.2} /> : fromIso(dt).getDate()}</span>
            <span className="min-w-0 flex-1"><span className="block text-[14px] text-dusk-300">{DAY_FULL[d]}{dt === date0 ? ', today' : ''}</span><span className={cx('block text-[17px] font-semibold leading-snug', day.rest && 'font-normal text-dusk-400')}>{day.rest ? 'Rest' : day.title}</span></span>{!day.rest && <span className="shrink-0 text-[14px] tabular-nums text-dusk-300">{(ok && minutesOf((data.logs[dt] || {}))) || dayMinutes(day)} min</span>}<ChevronDown size={19} className={cx('shrink-0 text-dusk-500 transition-transform', on && 'rotate-180')} /></button>
          {on && <div className="rise space-y-2.5 px-2.5 pb-3">{day.rest ? <p className="px-1.5 text-[15px] text-dusk-300">Recovery is part of the plan.</p> : <div className="space-y-1 px-1">{day.ex.map((e) => <ExRow key={e.id} ex={e} date={dt} me={data.me} logs={src.logs} readOnly={viewing} done={log.done.includes(e.id)} onOpen={() => set({ sheet: viewing ? { kind: 'ex', date: dt, ex: e, readOnly: true } : { kind: 'ex', date: dt, id: e.id } })} />)}</div>}
            {!viewing && <>{!day.rest && day.ex.length > 0 && <Btn kind="main" className="w-full" onClick={() => set(ok ? { sheet: { kind: 'recap', date: dt } } : { player: dt })}>{!ok && <Play size={17} className="fill-current" />}{ok ? 'See what you did' : log.done.length ? 'Keep going' : 'Start this workout'}</Btn>}<div className="grid grid-cols-2 gap-2">{!day.rest && <Btn className="!px-2 !text-[14px]" onClick={() => set({ sheet: { kind: 'add', date: dt } })}><Plus size={17} />Add moves</Btn>}<Btn className={cx('!px-2 !text-[14px]', day.rest && 'col-span-2')} onClick={() => set({ sheet: { kind: 'day', date: dt } })}><CalendarClock size={17} />{day.rest ? 'Make it a workout day' : 'Move or change'}</Btn></div></>}</div>}</div>; })}</div>
        {viewing && p.food && p.targets && <Card className="space-y-3.5"><h2 className="text-[15px] text-dusk-400">{p.name}’s food today</h2><Bar label="Calories" unit="" now={p.food.cal} goal={p.targets.calories} /><Bar label="Protein" now={p.food.p} goal={p.targets.protein} /><Bar label="Carbs" now={p.food.c} goal={p.targets.carbs} color="bg-amber-300" /><Bar label="Fat" now={p.food.f} goal={p.targets.fat} color="bg-dusk-300" /></Card>}
        {!viewing && <RoutinesCard />}
        {history.length > 0 && <Card><div className="flex items-baseline justify-between"><h2 className="text-[17px] font-semibold">Completed days</h2><span className="text-[14px] text-dusk-500">{history.length} so far</span></div>
          <div className="mt-1 divide-y divide-edge">{history.slice(0, all ? 90 : 3).map(([d, l]) => <button type="button" key={d} disabled={viewing} onClick={() => set({ sheet: { kind: 'recap', date: d } })} className="flex min-h-12 w-full items-center gap-3 py-2.5 text-left"><CheckCircle2 size={19} className="shrink-0 text-mint" /><span className="min-w-0 flex-1 text-[15px]">{l.title}{l.done.length < l.total && l.total ? <span className="text-dusk-500">, {l.done.length} of {l.total} moves</span> : ''}</span><span className="shrink-0 text-[14px] text-dusk-500">{d === date0 ? 'Today' : fromIso(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></button>)}{history.length > 3 && !all && <Btn kind="bare" className="w-full" onClick={() => setAll(true)}>Show more</Btn>}</div></Card>}
      </>}
    </div>
  );
}
