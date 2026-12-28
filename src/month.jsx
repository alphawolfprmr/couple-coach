import React, { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Card, FIELD, PlanDays, cx } from './ui.jsx';
import { dayFor, isDone, today, useStore } from './store.js';
import { Why } from './why.jsx';
import { dayMinutes, kindOf } from '../shared/library.js';
import { ABOUT, NAMES, anchor, clampWeek, weekIndex, weekMinutes } from '../shared/block.js';
import { DAYS, addDays, dayKey, fromIso } from '../shared/planner.js';
import { whyPlan } from '../shared/why.js';
const span = (d) => { const a = fromIso(d), b = fromIso(addDays(d, 6)); const f = (x, o) => x.toLocaleDateString(undefined, o); return `${f(a, { month: 'short', day: 'numeric' })} to ${f(b, a.getMonth() === b.getMonth() ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}`; };
// All four weeks. Works for the plan she's on and for one she hasn't accepted yet.
export function Weeks({ plan, preview }) {
  const { data } = useStore(); const t = today(); const now = preview ? -1 : clampWeek(plan, t); const [open, setOpen] = useState(preview ? 0 : -1); const a = anchor(plan.startedOn || t); const names = NAMES(data.me), about = ABOUT(data.me); const max = Math.max(...plan.weeks.map((w) => weekMinutes(w, dayMinutes)));
  return <div className="space-y-2.5">{plan.weeks.map((w, i) => { const mon = addDays(a, i * 7); const mins = weekMinutes(w, dayMinutes); return <div key={i} className={cx('rounded-3xl p-3.5', i === now ? 'bg-soft ring-2 ring-glow-400' : preview ? 'bg-soft' : 'bg-card', i < now && 'opacity-70')}>
    <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-start justify-between gap-3 text-left"><span className="min-w-0"><span className="block font-head text-lg font-semibold leading-tight">Week {i + 1}: {names[i]}</span><span className="block text-[14px] text-dusk-300">{span(mon)}, about {mins} minutes</span></span><ChevronDown size={20} className={cx('mt-1 shrink-0 text-dusk-400 transition-transform', open === i && 'rotate-180')} /></button>
    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-dusk-800" aria-hidden="true"><div className="h-full rounded-full bg-glow-400" style={{ width: `${(mins / max) * 100}%` }} /></div>
    <div className="mt-3 grid grid-cols-7 gap-1">{DAYS.map((d, n) => { const dt = addDays(mon, n); const day = preview ? w[d] : (data.over?.[dt] || w[d]); const ok = !preview && isDone(data.logs[dt], day); return <span key={d} className="flex flex-col items-center gap-1 text-[12px] text-dusk-400">{d[0]}<span className={cx('grid size-7 place-items-center rounded-full text-[12px] font-semibold', ok ? 'bg-mint text-dusk-950' : day.rest ? 'text-dusk-600' : cx(FIELD[kindOf(day)], 'text-dusk-950'), dt === t && !preview && 'ring-2 ring-white')}>{ok ? <Check size={14} strokeWidth={3.5} /> : fromIso(dt).getDate()}</span></span>; })}</div>
    {open === i && <div className="rise mt-3"><p className="text-[15px] text-dusk-200">{about[i]}</p><PlanDays plan={{ days: w }} /></div>}</div>; })}</div>;
}
export function Month() {
  const { data } = useStore(); const past = weekIndex(data.plan, today()) > 3;
  return <div className="space-y-3"><Weeks plan={data.plan} />{past && <Card><p className="text-[16px]">You’ve finished these four weeks. Your next check-in builds the next four.</p></Card>}<Why why={whyPlan(data.me)} label="Why is it built this way?" /></div>;
}
