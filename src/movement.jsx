// Steps and workouts from her watch (or phone), and connecting it.
import React, { useState } from 'react';
import { Icon } from './clay.jsx';
import { RefreshCw, Watch } from 'lucide-react';
import { Btn, Card, Sheet } from './ui.jsx';
import { ago, isPhone } from './connect.jsx';
import { dayFor, get, logFor, save, set, toast, today, useStore } from './store.js';
import { BY_ID, estMinutes, make, matchByName, uid } from '../shared/library.js';
import { targetBlock } from '../shared/planner.js';
import { Why } from './why.jsx';
import { WHY_STEPS } from '../shared/why.js';
import { libOf, stepGoal } from '../shared/health.js';

export const SHORTCUT = 'shortcuts://run-shortcut?name=Coach%20Sync';

function countIt(w) { // put a watch workout into today's log, matched to the plan when it fits
  const t = today(); const { data } = get(); const day = dayFor(data, t), log = logFor(data, t, day), old = data.over[t] || null, was = data.logs[t] || null; const lib = libOf(w.name); const mark = (patch) => { const d2 = get().data; const dd = dayFor(d2, t); save.log(t, { ...logFor(d2, t, dd), title: dd.title, total: dd.ex.length, ...patch, counted: [...(log.counted || []), w.id] }); };
  const undo = () => { save.over(t, old); save.log(t, { ...(was || { title: day.title, total: day.ex.length, done: [], sets: {} }), counted: [...(log.counted || []), w.id] }); };
  if (lib === 'strength' && !day.rest) mark({ done: day.ex.map((e) => e.id), finished: true, mins: Math.max(log.mins || 0, w.mins) });
  else {
    const hit = !day.rest && lib !== 'strength' && day.ex.find((e) => e.mins && !log.done.includes(e.id) && ['walk', 'run'].includes((BY_ID[e.lib] || matchByName(e.name)).g));
    if (hit) { const done = [...log.done, hit.id]; mark({ done, est: Math.round(day.ex.filter((e) => done.includes(e.id)).reduce((s, e) => s + (e.id === hit.id ? w.mins : estMinutes(e)), 0)), finished: day.ex.every((e) => done.includes(e.id)) }); }
    else { const ex = lib && lib !== 'strength' ? make(lib, { mins: Math.min(180, w.mins), name: w.name }) : { id: uid(), lib: null, name: w.name, mins: Math.min(180, w.mins) }; save.over(t, day.rest ? { title: w.name, rest: false, ex: [ex] } : { ...day, ex: [...day.ex, ex] }); const done = [...log.done, ex.id]; mark({ done, est: (log.est || 0) + w.mins, finished: day.rest || log.finished }); }
  }
  toast(`Counted your ${w.name.toLowerCase()}`, undo);
}
export function MoveCard() {
  const { data } = useStore(); const t = today(); const m = data.move?.[t]; const { me } = data; if (!me.hasSync && !m) return null; const goal = stepGoal(me, data.move, t); const steps = m?.steps || 0; const day = dayFor(data, t), log = logFor(data, t, day); const fresh = (m?.workouts || []).filter((w) => !(log.counted || []).includes(w.id) && !(log.finished && log.mins)); const quiet = targetBlock(me) || me.hideNumbers;
  return <Card className="space-y-3"><div className="flex items-start justify-between gap-2"><button type="button" className="text-left" onClick={() => set({ sheet: { kind: 'steps' } })}><h2 className="flex items-center gap-2 text-xl font-semibold"><Icon name="shoe" size={36} />Movement today</h2><p className="mt-1 font-head text-[34px] font-bold leading-none tabular-nums">{steps.toLocaleString()}</p><p className="mt-1 text-[15px] text-dusk-300">Steps{goal ? (steps >= goal ? '. That’s a good day of moving' : `, ${(goal - steps).toLocaleString()} more to reach ${goal.toLocaleString()}`) : ''}</p></button>{me.hasSync && isPhone() && me.syncVia === 'shortcut' ? <a href={SHORTCUT} aria-label="Update from my watch now" className="grid size-12 shrink-0 place-items-center rounded-full bg-soft text-glow-300"><RefreshCw size={20} /></a> : <span className="grid size-12 shrink-0 place-items-center rounded-full bg-cardio text-dusk-950"><Icon name="shoe" size={36} /></span>}</div>
    {goal && <div className="h-2.5 overflow-hidden rounded-full bg-dusk-800" role="progressbar" aria-label="Steps" aria-valuenow={steps} aria-valuemax={goal}><div className="h-full rounded-full bg-cardio transition-[width] duration-500" style={{ width: `${Math.min(100, (steps / goal) * 100)}%` }} /></div>}
    {(m?.exercise > 0 || (m?.active > 0 && !quiet) || m?.dist > 0) && <p className="flex flex-wrap gap-x-4 gap-y-1 text-[15px] text-dusk-300">{m.exercise > 0 && <span><strong className="font-semibold text-dusk-100">{m.exercise}</strong> exercise min</span>}{m.dist > 0 && <span><strong className="font-semibold text-dusk-100">{m.dist}</strong> miles</span>}{m.active > 0 && !quiet && <span><strong className="font-semibold text-dusk-100">{m.active}</strong> active calories</span>}</p>}
    {fresh.map((w) => <div key={w.id} className="flex items-center gap-3 rounded-2xl bg-cardio py-2 pl-3.5 pr-2 text-dusk-950"><Watch size={20} className="shrink-0" /><p className="min-w-0 flex-1 text-[15px] font-medium leading-snug">Your watch saw a {w.mins} minute {w.name.toLowerCase()}</p><Btn kind="dark" className="!min-h-11 !px-3.5 !text-[14px]" onClick={() => countIt(w)}>Count it</Btn></div>)}
    {goal && !me.aim?.steps && <Why why={WHY_STEPS} label="Why this goal?" />}
    {me.hasSync && <p className="text-[13px] text-dusk-400">{data.seen ? `Updated ${ago(data.seen)}` : 'Waiting for the first update'}</p>}
    {data.garmin?.err === 'key' && <button type="button" className="min-h-11 text-left text-[15px] font-semibold text-amber-200 underline underline-offset-4" onClick={() => set({ sheet: { kind: 'garmin' } })}>Your Garmin key ran out. Make a new one</button>}</Card>;
}
export function Steps({ close }) {
  const { data } = useStore(); const t = today(); const [v, setV] = useState(String(data.move?.[t]?.steps || '')); const n = parseInt(v, 10);
  return <Sheet title="Steps today" onClose={close} foot={<Btn kind="main" className="w-full" disabled={!(n >= 0 && n < 100000)} onClick={() => { save.move(t, n); close(); toast('Saved'); }}>Save</Btn>}><div className="space-y-4 pt-1"><input inputMode="numeric" aria-label="Steps" className="field text-center font-head text-3xl font-bold" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, '').slice(0, 5))} />{!data.me.hasSync && <Btn className="w-full" onClick={() => set({ sheet: { kind: 'apps' } })}><Watch size={18} />Connect my watch instead</Btn>}</div></Sheet>;
}
