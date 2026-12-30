// Food targets for the coming days, next to the workout each one goes with. Tap days to add them up for cooking ahead.
import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Btn, Sheet, cx } from './ui.jsx';
import { coachOn, dayFor, set, targetsFor, today, useStore } from './store.js';
import { addDays, fromIso } from '../shared/planner.js';
import { dayFar } from '../shared/library.js';

const n0 = (v) => Math.round(v).toLocaleString(); const KEYS = ['calories', 'protein', 'carbs', 'fat'];
const day = (d, o) => fromIso(d).toLocaleDateString('en-US', o); const list = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
export const comingDays = (data, n) => Array.from({ length: n }, (_, i) => { const date = addDays(today(), i + 1), d = dayFor(data, date), mi = dayFar(d); return { date, t: targetsFor(data, date), what: d.rest ? 'Rest day' : mi && !/\d/.test(d.title) ? `${d.title}, ${mi} ${mi === 1 ? 'mile' : 'miles'}` : d.title }; });
const macros = (t) => `${n0(t.protein)} g protein, ${n0(t.carbs)} g carbs, ${n0(t.fat)} g fat`;
export function AheadSheet({ close }) {
  const s = useStore(); const { data } = s; const [n, setN] = useState(7); const [on, setOn] = useState([]); const days = comingDays(data, n); if (!days[0].t) return null;
  const same = comingDays(data, 14).every((x) => KEYS.every((k) => x.t[k] === days[0].t[k])); const picked = days.filter((x) => on.includes(x.date)); const sum = Object.fromEntries(KEYS.map((k) => [k, picked.reduce((a, x) => a + x.t[k], 0)]));
  const ask = () => { close(); set({ tab: 'coach', coachSend: `Help me meal prep for ${list(picked.map((x) => day(x.date, { weekday: 'long', month: 'long', day: 'numeric' }).replace(/,/, '')))}.` }); };
  return <Sheet tall title="The days ahead" onClose={close} foot={picked.length > 0 && <div className="space-y-3"><div className="flex items-center justify-between gap-3" role="status"><div className="min-w-0"><p className="text-[16px] font-semibold">{picked.length === 1 ? '1 day' : `${picked.length} days together`}</p><p className="text-[14px] tabular-nums leading-snug text-dusk-300">{macros(sum)}</p></div><p className="shrink-0 text-right font-head text-[26px] font-bold leading-none tabular-nums">{n0(sum.calories)}<span className="mt-0.5 block font-sans text-[12px] font-medium text-dusk-300">Calories</span></p></div>{coachOn(s) && <Btn kind="main" className="w-full" onClick={ask}>Plan the cooking with Coach</Btn>}</div>}>
    <p className="pb-2 text-[16px] leading-relaxed text-dusk-300">{same ? 'Your targets are the same every day. ' : ''}Cooking ahead? Tap the days you’re making food for and I’ll add them up.</p>
    <div className="divide-y divide-edge">{days.map((x) => { const p = on.includes(x.date); return <button type="button" key={x.date} aria-pressed={p} onClick={() => setOn(p ? on.filter((d) => d !== x.date) : [...on, x.date])} className="flex w-full items-center gap-3.5 py-3 text-left"><span className={cx('grid size-7 shrink-0 place-items-center rounded-full border-2', p ? 'border-glow-400 bg-glow-400 text-dusk-950' : 'border-dusk-500')}>{p && <Check size={17} strokeWidth={3} />}</span><span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold leading-snug">{day(x.date, { weekday: 'short', month: 'short', day: 'numeric' })}</span><span className="block text-[15px] leading-snug text-dusk-200">{x.what}</span>{!same && <span className="mt-0.5 block text-[14px] tabular-nums leading-snug text-dusk-300">{macros(x.t)}</span>}</span>{!same && <span className="shrink-0 text-right font-head text-[21px] font-bold leading-none tabular-nums">{n0(x.t.calories)}<span className="mt-0.5 block font-sans text-[12px] font-medium text-dusk-300">Calories</span></span>}</button>; })}</div>
    {n < 14 && <Btn className="mt-2 w-full" onClick={() => setN(14)}>Show another week</Btn>}{same && <p className="pt-3 text-[14px] tabular-nums text-dusk-300">Each day: {n0(days[0].t.calories)} calories, {macros(days[0].t)}.</p>}</Sheet>;
}
