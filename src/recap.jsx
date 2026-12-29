// Looking back at a day, and putting it right when the plan and the day didn't match.
import React, { useState } from 'react';
import { Check, Play } from 'lucide-react';
import { Btn, Chip, Pic, Sheet, Toggle, cx } from './ui.jsx';
import { dayFor, get, logFor, save, set, toast, today, useStore } from './store.js';
import { detail } from '../shared/library.js';
import { DAY_FULL, addDays, dayKey, fromIso, weekStart } from '../shared/planner.js';
import { keyOf, minutesOf, setsText, volume } from '../shared/weights.js';
import { dayOf, isBlock, isLift, partOf, sameKind, say } from '../shared/did.js';

const when = (d) => (d === today() ? 'today' : d === addDays(today(), -1) ? 'yesterday' : DAY_FULL[dayKey(d)]);
export function setDid(date, parts, title) { // the day becomes what was really done. Returns a way back
  const { data } = get(); const over = data.over[date] || null, was = data.logs[date] || null, d0 = dayFor(data, date); const { day, log } = dayOf(parts, title); const keep = logFor(data, date, day); const ids = [...new Set([...(was?.counted || []), ...log.counted])];
  save.over(date, day); save.log(date, { ...keep, ...log, title: day.title, counted: ids }); return () => { save.over(date, over); save.log(date, was || { ...logFor({ logs: {} }, date, d0) }); };
}
const keptParts = (day, log) => { const ex = day.ex.filter((e) => log.done.includes(e.id)); return ex.length ? [{ name: ex.length === day.ex.length ? day.title : ex.every((e) => e.sets || isBlock(e)) ? 'Strength' : ex.length === 1 ? ex[0].name : 'Part of the plan', mins: minutesOf(log), ex }] : []; };
export function countIt(w, date = today()) { // straight in when it's obvious, otherwise ask
  const { data } = get(); const day = dayFor(data, date), log = logFor(data, date, day); const named = isLift(w) && (data.routines || []).length > 0;
  const hit = !isLift(w) && !day.rest && !day.own && day.ex.find((e) => !log.done.includes(e.id) && sameKind(w, e)); if (hit) { asPlanned(w, date); return; }
  if (isLift(w) && !day.rest && !day.own && !day.ex.some((e) => e.sets) && day.ex.some((e) => isBlock(e) && !log.done.includes(e.id))) { asPlanned(w, date); return; } // the plan already has a strength block waiting
  if ((day.rest || day.own) && !named) { onTop(w, date); return; } set({ sheet: { kind: 'count', date, id: w.id } });
}
function asPlanned(w, date) { // tick only the moves this workout covers, never the whole day
  const { data } = get(); const day = dayFor(data, date), log = logFor(data, date, day), over = data.over[date] || null, was = data.logs[date] || null; const lift = isLift(w); const hits = lift ? day.ex.filter((e) => e.sets || isBlock(e)) : [day.ex.find((e) => !log.done.includes(e.id) && sameKind(w, e)) || day.ex.find((e) => e.mins && !log.done.includes(e.id))].filter(Boolean); const ids = hits.map((e) => e.id);
  const next = lift ? day : { ...day, ex: day.ex.map((e) => (e.id === ids[0] ? { ...(sameKind(w, e) ? e : { ...partOf(w).ex[0], id: e.id }), mins: w.mins, mi: w.mi || undefined, pace: undefined } : e)) }; if (!lift) save.over(date, next); const done = [...new Set([...log.done, ...ids])]; const all = next.ex.every((e) => done.includes(e.id));
  save.log(date, { ...log, title: next.title, total: next.ex.length, done, finished: all, est: minutesOf(log) + w.mins, mins: log.mins ? log.mins + w.mins : 0, counted: [...(log.counted || []), w.id] }); toast(`Counted your ${w.name.toLowerCase()}`, () => { save.over(date, over); save.log(date, was || logFor({ logs: {} }, date, day)); });
}
function onTop(w, date, routine) { const { data } = get(); const day = dayFor(data, date), log = logFor(data, date, day); if (day.rest || day.own) { toast(`Counted your ${(routine?.name || w.name).toLowerCase()}`, setDid(date, [...(day.rest ? [] : keptParts(day, log)), partOf(w, routine)])); return; }
  const p = partOf(w, routine), over = data.over[date] || null, was = data.logs[date] || null; const ex = [...day.ex, ...p.ex]; save.over(date, { ...day, ex }); save.log(date, { ...log, total: ex.length, done: [...log.done, ...p.ex.map((e) => e.id)], est: minutesOf(log) + w.mins, mins: log.mins ? log.mins + w.mins : 0, counted: [...(log.counted || []), w.id] }); toast(`Added your ${p.name.toLowerCase()}`, () => { save.over(date, over); save.log(date, was || logFor({ logs: {} }, date, day)); }); }
const Which = ({ w, r, onPick }) => { const list = useStore((s) => s.data.routines) || []; return isLift(w) && list.length > 0 && <div className="flex flex-wrap gap-2" role="group" aria-label="What was it?"><Chip on={!r} onClick={() => onPick(null)}>{w.name}</Chip>{list.slice(0, 8).map((x) => <Chip key={x.id} on={r?.id === x.id} onClick={() => onPick(x)}>{x.name}</Chip>)}</div>; };

export function CountSheet({ date, id, close }) {
  const { data } = useStore(); const w = (data.move?.[date]?.workouts || []).find((x) => x.id === id); const [r, setR] = useState(null); const day = dayFor(data, date), log = logFor(data, date, day); if (!w) return null;
  const free = day.rest || day.own; const planned = !free && !r && !log.finished && (isLift(w) ? day.ex.some((e) => e.sets || isBlock(e)) : day.ex.some((e) => e.mins && !log.done.includes(e.id) && /walk|run/.test(e.lib || ''))); const go = (f) => { close(); f(); };
  return <Sheet title={`Your ${say(w)}`} onClose={close}><div className="space-y-5 pt-1">
    {isLift(w) && (data.routines || []).length > 0 && <div><p className="mb-2.5 text-[16px] font-semibold">What was it?</p><Which w={w} r={r} onPick={setR} /></div>}
    {free ? <Btn kind="main" className="w-full" onClick={() => go(() => onTop(w, date, r))}>Count it</Btn> : <div className="space-y-2.5"><p className="text-[16px] leading-relaxed text-dusk-200">The plan {date === today() ? 'today' : `for ${when(date)}`} is <strong className="text-dusk-100">{day.title}</strong>.</p>
      <Btn kind="main" className="w-full" onClick={() => go(() => toast(`Counted your ${(r?.name || w.name).toLowerCase()}`, setDid(date, [...(log.finished ? [] : keptParts(day, log)), partOf(w, r)])))}>I did this instead</Btn>
      <Btn className="w-full" onClick={() => go(() => onTop(w, date, r))}>I did this as well</Btn>{planned && <Btn className="w-full" onClick={() => go(() => asPlanned(w, date))}>{isLift(w) ? 'This was the strength part of it' : 'This was the cardio part of it'}</Btn>}</div>}
  </div></Sheet>;
}
export function FixSheet({ date, close }) {
  const { data } = useStore(); const seen = data.move?.[date]?.workouts || []; const [off, setOff] = useState([]); const [as, setAs] = useState({}); const on = seen.filter((w) => !off.includes(w.id)); const word = when(date);
  return <Sheet title={`What did you do ${date < addDays(today(), -1) ? `on ${word}` : word}?`} onClose={close} foot={seen.length > 0 && <Btn kind="main" className="w-full" disabled={!on.length} onClick={() => { const undo = setDid(date, on.map((w) => partOf(w, as[w.id]))); set({ sheet: { kind: 'recap', date } }); toast('Fixed. That’s what counts now', undo); }}>Use this</Btn>}><div className="space-y-5 pt-1 text-[16px] leading-relaxed text-dusk-200">
    {seen.length > 0 ? <><p>Your watch saw {seen.length === 1 ? 'this' : 'these'}. I’ll replace what’s there now.</p>{seen.map((w) => <div key={w.id} className="space-y-3 rounded-3xl bg-soft p-4"><div className="flex items-center justify-between gap-3"><span className="font-semibold text-dusk-100">{say(w).replace(/^./, (c) => c.toUpperCase())}</span><Toggle label={`Include ${say(w)}`} on={!off.includes(w.id)} onChange={(v) => setOff(v ? off.filter((x) => x !== w.id) : [...off, w.id])} /></div>{!off.includes(w.id) && <Which w={w} r={as[w.id]} onPick={(r) => setAs({ ...as, [w.id]: r })} />}</div>)}</> : <p>Tell Coach what you did, and it’ll be written down that way.</p>}
    <div className="space-y-2.5"><Btn className="w-full" onClick={() => set({ sheet: null, tab: 'coach', coachDraft: `What I actually did ${date === today() || date === addDays(today(), -1) ? word : `on ${word}`} was ` })}>Tell Coach instead</Btn><Btn kind="bare" className="w-full" onClick={() => { const was = data.logs[date]; save.log(date, { ...was, done: [], sets: {}, finished: false, mins: 0, est: 0, feel: null, counted: [] }); close(); toast('Cleared. Nothing is ticked off', () => save.log(date, was)); }}>I didn’t work out</Btn></div>
  </div></Sheet>;
}
export function RecapSheet({ date, close }) {
  const { data } = useStore(); const live = date >= weekStart(today()); const day = live ? dayFor(data, date) : null; const log = data.logs[date]; if (!log) return null; const lb = volume(log);
  const rows = day && day.ex.some((e) => log.done.includes(e.id)) ? day.ex.map((e) => ({ e, ok: log.done.includes(e.id), sub: (() => { const s = log.sets?.[keyOf(e)]?.sets.filter((x) => x.ok); return s?.length && s.some((x) => x.lb) ? setsText(s, e) : detail(e); })() })) : (log.did || []).map((x, i) => ({ e: { id: i, lib: x.lib, name: x.name }, ok: true, sub: x.d })); const missed = rows.filter((r) => !r.ok).length;
  const stats = [[minutesOf(log), 'Minutes'], [rows.filter((r) => r.ok).length || log.done.length, 'Moves done'], ...(lb ? [[lb.toLocaleString(), 'Pounds lifted']] : [])];
  return <Sheet title={date === today() ? 'What you did today' : fromIso(date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} onClose={close}><div className="space-y-5 pt-1">
    <div><h3 className="font-head text-2xl font-bold">{log.title}</h3>{log.feel && <p className="mt-0.5 text-[15px] text-dusk-300">Felt {{ easy: 'easy', right: 'just right', tough: 'tough' }[log.feel]}{log.note ? `. “${log.note}”` : ''}</p>}</div>
    <div className={cx('grid gap-2.5', stats.length > 2 ? 'grid-cols-3' : 'grid-cols-2')}>{stats.map(([v, l]) => <div key={l} className="rounded-2xl bg-rest px-3.5 py-3 text-dusk-950"><p className="font-head text-2xl font-bold leading-none tabular-nums">{v}</p><p className="mt-1 text-[13px] font-medium">{l}</p></div>)}</div>
    <div className="space-y-1">{rows.map(({ e, ok, sub }) => <div key={e.id} className="flex items-center gap-3.5 py-1.5"><Pic ex={e} className={cx('size-14 rounded-2xl', !ok && 'opacity-40')} /><span className="min-w-0 flex-1"><span className={cx('block text-[16px] font-semibold leading-snug', !ok && 'text-dusk-400')}>{e.name}</span><span className="block text-[14px] tabular-nums text-dusk-300">{ok ? sub : 'Not done, and that’s fine'}</span></span>{ok && <Check size={20} strokeWidth={3} className="shrink-0 text-mint" />}</div>)}{!rows.length && <p className="text-[15px] text-dusk-300">I kept the total for this day, but not each move.</p>}</div>
    {missed > 0 && date === today() && <Btn className="w-full" onClick={() => set({ sheet: null, player: date })}><Play size={17} className="fill-current" />Do the rest</Btn>}
    {live && <Btn className="w-full" onClick={() => set({ sheet: { kind: 'fix', date } })}>That’s not what I did</Btn>}
  </div></Sheet>;
}
