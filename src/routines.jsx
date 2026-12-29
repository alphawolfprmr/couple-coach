// Your own workouts, saved once and dropped into any day.
import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { Btn, Card, DoseEditor, Pic, Sheet, cx } from './ui.jsx';
import { AddSheet } from './week.jsx';
import { dayFor, get, logFor, save, set, toast, today, useStore } from './store.js';
import { dayMinutes, detail, uid } from '../shared/library.js';
import { DAY_FULL, addDays, dayKey } from '../shared/planner.js';
import { freshCopy } from '../shared/moves.js';

const about = (r) => `${r.ex.length} ${r.ex.length === 1 ? 'move' : 'moves'}, about ${dayMinutes(r)} min`;
const dayWord = (d) => (d === today() ? 'today' : DAY_FULL[dayKey(d)]);
export function saveRoutine(r) { // same name again means an update
  const old = get().data.routines || []; const same = old.find((x) => x.id === r.id) || old.find((x) => x.name.toLowerCase() === r.name.toLowerCase());
  save.routines(same ? old.map((x) => (x === same ? { ...r, id: same.id } : x)) : [{ ...r, id: r.id || uid() }, ...old]); return () => save.routines(old);
}
export function addToDay(r, date) { // only this one day, never the weeks ahead
  const { data } = get(); const day = dayFor(data, date), blank = day.rest || !day.ex.length, old = data.over[date] || null, log = data.logs[date];
  save.over(date, { ...day, rest: false, title: blank ? r.name : day.title, ex: [...(blank ? [] : day.ex), ...freshCopy(r.ex)] }); if (log?.finished) save.log(date, { ...log, finished: false });
  toast(`Added ${r.name} to ${dayWord(date)}`, () => { save.over(date, old); if (log?.finished) save.log(date, log); });
}
const Row = ({ r, onClick, end }) => <button type="button" onClick={onClick} className="flex min-h-16 w-full items-center gap-3.5 py-2 text-left"><Pic ex={r.ex[0]} className="size-12 rounded-xl" /><span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-semibold">{r.name}</span><span className="block text-[14px] text-dusk-300">{about(r)}</span></span>{end}</button>;

export function RoutinesCard() { // on the Workouts tab
  const list = useStore((s) => s.data.routines) || [];
  return <Card className="space-y-2"><h2 className="text-[17px] font-semibold">My routines</h2>
    {list.length ? <div className="divide-y divide-edge">{list.map((r) => <Row key={r.id} r={r} onClick={() => set({ sheet: { kind: 'routine', id: r.id } })} end={<ChevronRight size={19} className="shrink-0 text-dusk-500" />} />)}</div> : <p className="text-[15px] leading-relaxed text-dusk-300">Have a workout you do often? Save it once, then add the whole thing to any day in two taps.</p>}
    <Btn className="w-full" onClick={() => set({ sheet: { kind: 'routine' } })}><Plus size={18} />New routine</Btn></Card>;
}
export function RoutinePicks({ date, close }) { // at the top of "Add a move"
  const list = useStore((s) => s.data.routines) || [];
  if (!list.length) return null;
  return <div className="mb-5"><h3 className="mb-1 text-[15px] font-semibold text-dusk-400">My routines</h3>{list.map((r) => <div key={r.id} className="border-b border-edge"><Row r={r} onClick={() => { addToDay(r, date); close(); }} end={<Plus size={19} className="shrink-0 text-glow-300" />} /></div>)}<button type="button" className="flex min-h-12 w-full items-center gap-2 text-left text-[15px] font-medium text-glow-300" onClick={() => set({ sheet: { kind: 'routine', to: date } })}><Plus size={18} />Make a routine</button></div>;
}

export function RoutineSheet({ id, from, to, close }) {
  const { data } = useStore(); const had = (data.routines || []).find((r) => r.id === id); const src = from ? dayFor(data, from) : null;
  const [edit, setEdit] = useState(!had); const [name, setName] = useState(had?.name || src?.title || ''); const [ex, setEx] = useState(had?.ex || (src ? freshCopy(src.ex) : [])); const [open, setOpen] = useState(null); const [adding, setAdding] = useState(false); const [err, setErr] = useState('');
  if (adding) return <AddSheet onAdd={(e) => { setEx([...ex, e]); setErr(''); setAdding(false); }} close={() => setAdding(false)} />;
  if (!edit && had) { const t = today(); const days = Array.from({ length: 7 }, (_, i) => addDays(t, i)); return <Sheet title={had.name} onClose={close} foot={<Btn kind="main" className="w-full" onClick={() => { addToDay(had, t); close(); }}>Add to today</Btn>}><div className="space-y-5 pt-1">
    <div className="space-y-1">{had.ex.map((e) => <button type="button" key={e.id} onClick={() => set({ sheet: { kind: 'ex', date: t, ex: e, readOnly: true } })} className="flex w-full items-center gap-3.5 py-1.5 text-left"><Pic ex={e} className="size-14 rounded-2xl" /><span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold leading-snug">{e.name}</span><span className="block text-[14px] tabular-nums text-dusk-300">{detail(e)}{e.note ? `. ${e.note}` : ''}</span></span></button>)}</div>
    <div><p className="mb-2 text-[16px] font-semibold">Or add it to another day</p><div className="grid grid-cols-3 gap-2">{days.slice(1).map((d) => <Btn key={d} className="!min-h-11" onClick={() => { addToDay(had, d); close(); }}>{dayKey(d)}</Btn>)}</div></div>
    <div className="grid grid-cols-2 gap-2"><Btn onClick={() => { setName(had.name); setEx(had.ex); setEdit(true); }}>Edit</Btn><Btn onClick={() => { const old = data.routines; save.routines(old.filter((r) => r.id !== had.id)); close(); toast(`Deleted ${had.name}`, () => save.routines(old)); }}><Trash2 size={17} />Delete</Btn></div></div></Sheet>; }
  const done = () => { if (!ex.length) { setErr('Add at least one move first.'); return; } const r = { id: had?.id || uid(), name: name.trim() || 'My routine', ex }; const undo = saveRoutine(r); if (to) { addToDay(r, to); close(); } else { close(); toast(`Saved ${r.name}`, undo); } };
  const swap = (i, j) => { const n = [...ex]; [n[i], n[j]] = [n[j], n[i]]; setEx(n); };
  return <Sheet title={had ? 'Edit routine' : 'New routine'} onClose={close} foot={<Btn kind="main" className="w-full" disabled={!ex.length} onClick={done}>{to ? `Save and add to ${dayWord(to)}` : 'Save routine'}</Btn>}><div className="space-y-4 pt-1">
    <label className="block text-[14px] text-dusk-300">Name<input className="field mt-1" value={name} maxLength={60} placeholder="Kettlebell routine" onChange={(e) => setName(e.target.value)} /></label>
    {ex.length > 0 && <div className="space-y-2">{ex.map((e, i) => <div key={e.id} className="rounded-2xl bg-soft p-2"><button type="button" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)} className="flex w-full items-center gap-3 text-left"><Pic ex={e} className="size-12 rounded-xl" /><span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold leading-snug">{e.name}</span><span className="block text-[14px] tabular-nums text-dusk-300">{detail(e)}</span></span><ChevronDown size={19} className={cx('mr-1 shrink-0 text-dusk-400 transition-transform', open === e.id && 'rotate-180')} /></button>
      {open === e.id && <div className="rise space-y-2.5 pt-3"><DoseEditor ex={e} onChange={(n) => setEx(ex.map((x) => (x.id === e.id ? n : x)))} /><div className="grid grid-cols-3 gap-2"><Btn className="!min-h-11 !px-2" disabled={!i} aria-label={`Move ${e.name} up`} onClick={() => swap(i, i - 1)}><ArrowUp size={18} /></Btn><Btn className="!min-h-11 !px-2" disabled={i === ex.length - 1} aria-label={`Move ${e.name} down`} onClick={() => swap(i, i + 1)}><ArrowDown size={18} /></Btn><Btn className="!min-h-11 !px-2" aria-label={`Remove ${e.name}`} onClick={() => setEx(ex.filter((x) => x.id !== e.id))}><Trash2 size={17} /></Btn></div></div>}</div>)}</div>}
    <Btn className="w-full" onClick={() => setAdding(true)}><Plus size={18} />Add a move</Btn>{err && <p role="alert" className="text-[15px] text-amber-200">{err}</p>}
    {!had && !ex.length && <p className="text-[15px] leading-relaxed text-dusk-300">Or just tell Coach what’s in it. <button type="button" className="min-h-11 font-semibold text-glow-300 underline underline-offset-4" onClick={() => set({ sheet: null, tab: 'coach', coachDraft: `Save this as my ${name.trim() || 'kettlebell'} routine: ` })}>Tell Coach</button></p>}
  </div></Sheet>;
}
