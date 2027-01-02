// More nutrition: fiber, sugar, added sugar, saturated fat and sodium. One tap away, never on the main screen.
import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Dots, Sheet, cx } from './ui.jsx';
import { api, get, local, save, today, useStore } from './store.js';
import { foodOn } from './food.jsx';
import { fullName } from '../shared/foods.js';
import { EXTRAS, cleanX, dayExtras, fillIn, missing } from '../shared/extras.js';
import { addDays, daysBetween, fromIso } from '../shared/planner.js';

const say = (v, u) => `${(u === 'mg' ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString()} ${u}`;
// For one food, under its calories and macros.
export function MoreOf({ x }) {
  const [open, setOpen] = useState(() => !!local.get('morex')); const c = cleanX(x); const flip = () => { setOpen(!open); local.set('morex', !open); };
  return <div><button type="button" aria-expanded={open} onClick={flip} className="mx-auto flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-glow-300">More nutrition<ChevronDown size={18} className={cx('transition-transform', open && 'rotate-180')} /></button>
    {open && (c ? <dl className="rise divide-y divide-edge rounded-3xl bg-soft px-4">{EXTRAS.map(([k, l, u]) => <div key={k} className="flex min-h-11 items-center justify-between gap-3 text-[16px]"><dt>{l}</dt><dd className={cx('tabular-nums', c[k] === undefined ? 'text-dusk-400' : 'font-semibold')}>{c[k] === undefined ? 'Not listed' : say(c[k], u)}</dd></div>)}</dl> : <p className="rise rounded-3xl bg-soft px-4 py-3 text-[15px] leading-relaxed text-dusk-300">This one only lists calories, protein, carbs and fat.</p>)}</div>;
}
// Foods saved before these numbers were kept: look them up once, quietly, a few at a time.
export function useFill(on) {
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!on) return; let live = true; (async () => {
    const t = today(), tried = Object.fromEntries(Object.entries(local.get('xtried') || {}).filter(([, d]) => daysBetween(d, t) < 30)); const list = missing(get().data, fullName).filter((i) => !tried[i.k]).slice(0, 48); if (!list.length) return; setBusy(true);
    try { for (let i = 0; i < list.length && live; i += 8) { const r = await api('POST', 'foods/fill', { items: list.slice(i, i + 8) }); for (const k of r.tried || []) tried[k] = t; local.set('xtried', tried);
      if (Object.keys(r.x || {}).length) { const n = fillIn(get().data, r.x, fullName); /* from what's there now, so nothing logged meanwhile is lost */ for (const [d, f] of Object.entries(n.food)) save.food(d, f); if (n.myFoods) save.myfoods(n.myFoods); if (n.meals) save.meals(n.meals); if (n.favs) save.favs(n.favs); } } } catch { /* offline or busy: next time */ } if (live) setBusy(false); })(); return () => { live = false; }; }, [on]);
  return busy;
}
export function ExtrasSheet({ date = today(), close }) {
  const { data } = useStore(); const f = foodOn(data, date), { all, rows } = dayExtras(f); const busy = useFill(true); const t = today(); const some = rows.some((r) => r.n); const when = date === t ? 'today' : date === addDays(t, -1) ? 'yesterday' : `on ${fromIso(date).toLocaleDateString(undefined, { weekday: 'long' })}`;
  return <Sheet title="More nutrition" onClose={close}><div className="space-y-4 pt-1">{busy && <p role="status" className="flex items-center gap-3 rounded-2xl bg-soft px-4 py-3 text-[15px] text-dusk-200"><Dots />Looking up the foods you saved earlier</p>}
    {!all ? <p className="text-[16px] leading-relaxed text-dusk-200">Nothing logged {when}. Fiber, sugar, saturated fat and sodium will show here as you add food.</p> : !some ? <p className="text-[16px] leading-relaxed text-dusk-200">What you logged {when} only lists calories, protein, carbs and fat. Foods you scan, search for or tell Coach about from now on will bring the rest along when it’s known.</p>
      : <><p className="text-[15px] leading-relaxed text-dusk-300">{rows.some((r) => r.n && r.n < all) ? `What you had ${when}. Some foods don’t list everything, so “at least” means it could be higher.` : `What you had ${when}.`}</p>
        <div className="divide-y divide-edge rounded-3xl bg-soft px-4">{rows.map((r) => <section key={r.k} className="py-3.5"><div className="flex items-baseline justify-between gap-3"><h3 className="text-[17px] font-semibold">{r.name}</h3><p className="tabular-nums">{!r.n ? <span className="text-[15px] text-dusk-400">Not listed</span> : !r.v && r.n < all ? <span className="text-[15px] text-dusk-300">None found</span> : <>{r.n < all && <span className="mr-1.5 text-[14px] text-dusk-300">At least</span>}<span className="font-head text-[20px] font-bold">{say(r.v, r.u)}</span></>}</p></div>
          {r.v > 0 && r.dv > 0 && <div className="mt-2 h-2 overflow-hidden rounded-full bg-dusk-700" role="progressbar" aria-label={r.name} aria-valuenow={Math.round(r.v)} aria-valuemax={r.dv}><div className={cx('h-full rounded-full', r.kind === 'aim' ? 'bg-mint' : 'bg-cardio')} style={{ width: `${Math.min(100, (r.v / r.dv) * 100)}%` }} /></div>}
          {r.v > 0 && <p className="mt-1.5 flex justify-between gap-4 text-[14px] leading-snug text-dusk-300"><span className="min-w-0 truncate">Most from {r.top[0].name}</span>{r.dv > 0 && <span className="shrink-0 tabular-nums">{r.kind === 'aim' ? 'Aim for' : 'Up to'} {say(r.dv, r.u)}</span>}</p>}</section>)}</div>
        <p className="text-[14px] leading-relaxed text-dusk-400">“Aim for” and “up to” are the general amounts used on US food labels, not personal targets. Sugar has none because it counts fruit and milk too. Foods Coach estimated are estimates here as well. If a doctor has given you limits, follow those.</p></>}</div></Sheet>;
}
