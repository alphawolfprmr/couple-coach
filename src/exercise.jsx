// One exercise, everywhere it appears: the row, the set log, and the full how-to sheet.
import React, { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Clock, HeartCrack, MessageCircle, Repeat, SlidersHorizontal, Trash2 } from 'lucide-react';
import { Btn, Cues, Demo, DoseEditor, Pic, Sheet, cx, show } from './ui.jsx';
import { dayFor, editDay, logFor, set, setNow, toast, toggleDone, today, useStore, writeSet } from './store.js';
import { BY_ID, alternatives, detail, said, swapTo } from '../shared/library.js';
import { fromIso } from '../shared/planner.js';
import { Icon } from './clay.jsx';
import { burst, buzz } from './joy.js';
import { Why } from './why.jsx';
import { whyMove, whyWeight } from '../shared/why.js';
import { HOLD, holdOf, isWeighted, keyOf, setsText, suggestWeight } from '../shared/weights.js';

export const shortDate = (d) => (d === today() ? 'today' : fromIso(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
export const Tick = ({ on, className }) => <span className={cx('grid size-8 place-items-center rounded-full border-2 transition-colors', on ? 'pop border-mint bg-mint text-dusk-950' : 'border-dusk-600', className)}>{on && <Check size={18} strokeWidth={3.2} />}</span>;

export function ExRow({ ex, date, done, onOpen, readOnly, me, logs }) {
  const w = !readOnly && !ex.mins ? suggestWeight(ex, me, logs, date) : null; const now = !readOnly && logs[date]?.sets?.[keyOf(ex)]?.sets.filter((s) => s.ok);
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3.5 rounded-2xl py-1.5 text-left active:bg-soft"><Pic ex={ex} className={cx('size-16 rounded-2xl', done && 'opacity-55')} />
        <span className="min-w-0 flex-1"><span className={cx('block text-[16px] font-semibold leading-snug', done && 'text-dusk-400')}>{ex.name}</span><span className="block text-[14px] tabular-nums text-dusk-400">{now?.length && (now[0].lb || done) ? setsText(now, ex) : <>{said(ex)}{w?.last?.top ? <span className="text-dusk-200">, last time {w.last.top} lb</span> : w?.lb ? `, try ${w.lb} lb${holdOf(ex) === 'each' ? ' each hand' : ''}` : ''}</>}</span>{ex.mi && ex.note && !done && <span className="block text-[14px] leading-snug text-dusk-200">{ex.note}</span>}<span className="flex items-center text-[13px] text-glow-300">How to do it<ChevronRight size={14} /></span></span></button>
      {!readOnly && <button type="button" role="checkbox" aria-checked={done} aria-label={`${ex.name}, done`} onClick={(e) => { if (!done) { burst(e.currentTarget); buzz(); } if (toggleDone(date, ex.id)) toast('That’s the whole workout. Nice.'); }} className="grid size-14 shrink-0 place-items-center"><Tick on={done} /></button>}
    </div>
  );
}

function Num({ value, onSave, label, wide, ghost }) {
  const [t, setT] = useState(null);
  return <input inputMode="decimal" aria-label={label} value={t ?? (value || '')} placeholder="0" onFocus={(e) => { setT(value ? String(value) : ''); e.target.select(); }} onChange={(e) => setT(e.target.value.replace(/[^\d.]/g, '').slice(0, 5))} onBlur={() => { const n = parseFloat(t); if (t !== null && n !== value && (n > 0 || t === '')) onSave(n || 0); setT(null); }} className={cx('h-12 rounded-xl border border-edge bg-ink text-center font-semibold tabular-nums focus:border-glow-400 focus:outline-none', wide ? 'w-full' : 'w-16', ghost && 'text-dusk-400')} />;
}
export function SetLog({ ex, date, onSet }) {
  const { data } = useStore(); const day = dayFor(data, date); const log = logFor(data, date, day); const hint = suggestWeight(ex, data.me, data.logs, date); const n = Math.max(ex.sets || 1, (log.sets[keyOf(ex)]?.sets || []).length);
  const [show, setShow] = useState(false); const lbs = isWeighted(ex) || hint.lb > 0 || show || !ex.lib || (log.sets[keyOf(ex)]?.sets || []).some((s) => s.lb); const hold = holdOf(ex); const unit = ex.secs ? 'Seconds' : 'Reps';
  return (
    <div className="space-y-3">
      {(hint.last || hint.lb > 0) && <div className="flex items-center gap-3.5 rounded-3xl bg-soft p-3.5"><Icon name="moves" size={46} /><div className="min-w-0">
        {hint.lb > 0 && <p className="text-[17px] font-semibold">{hint.last ? 'Today, try' : 'Start with'} {hint.lb} lb{hint.last && hint.reps ? ` for ${hint.reps}` : ''} {hold && <span className="font-normal text-dusk-300">{HOLD[hold]}</span>}</p>}
        {hint.last && <p className="text-[15px] tabular-nums text-dusk-200">Last time, {shortDate(hint.last.date)}: <strong className="font-semibold">{setsText(hint.last.sets, ex)}</strong></p>}{hint.why && <p className="text-[14px] leading-snug text-dusk-300">{hint.why}</p>}</div></div>}
      {hint.lb > 0 && <Why why={whyWeight(ex, hint)} label="Why this weight?" />}
      <div className="space-y-1.5"><div className="flex items-center gap-2.5 text-[13px] text-dusk-400"><span className="w-10">Set</span>{lbs && <span className="flex-1 text-center">Weight (lb)</span>}<span className="flex-1 text-center">{unit}</span><span className="w-12 text-center">Done</span></div>
        {Array.from({ length: n }, (_, i) => { const r = setNow(log, ex, i, hint); const touched = !!log.sets[keyOf(ex)]?.sets[i]?.lb || r.ok; return <div key={i} className="flex items-center gap-2.5"><span className={cx('w-10 text-[16px] font-semibold tabular-nums', r.ok ? 'text-mint' : 'text-dusk-300')}>{i + 1}</span>{lbs && <span className="flex-1"><Num wide ghost={!touched} label={`Weight for set ${i + 1}`} value={r.lb} onSave={(lb) => writeSet(date, ex, i, { lb })} /></span>}<span className="flex-1"><Num wide ghost={!r.ok} label={`${unit} for set ${i + 1}`} value={r.reps} onSave={(reps) => writeSet(date, ex, i, { reps })} /></span>
          <button type="button" role="checkbox" aria-checked={r.ok} aria-label={`Set ${i + 1} done`} className="grid size-12 shrink-0 place-items-center" onClick={(e) => { if (!r.ok) { burst(e.currentTarget); buzz(); } r.ok || !onSet ? writeSet(date, ex, i, { ok: !r.ok }, hint) : onSet(i); }}><Tick on={r.ok} /></button></div>; })}</div>
      {!lbs && <button type="button" className="min-h-10 text-[15px] text-glow-300" onClick={() => setShow(true)}>I used a weight</button>}
    </div>
  );
}

export const HurtBtn = ({ date }) => <button type="button" onClick={() => set({ sheet: { kind: 'hurt', date } })} className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-glow-300"><HeartCrack size={17} />This hurts</button>;
const Opt = ({ I, children, on, ...p }) => <button type="button" aria-expanded={on} className="flex min-h-14 w-full items-center gap-3.5 text-left text-[16px] font-medium" {...p}><I size={20} className="shrink-0 text-glow-300" /><span className="flex-1">{children}</span>{on !== undefined ? <ChevronDown size={19} className={cx('shrink-0 text-dusk-500 transition-transform', on && 'rotate-180')} /> : <ChevronRight size={19} className="shrink-0 text-dusk-500" />}</button>;
export function ExSheet({ date, id, ex: given, readOnly, close }) {
  const { data } = useStore(); const day = dayFor(data, date); const ex = given || day.ex.find((e) => e.id === id); const [open, setOpen] = useState(null); if (!ex) return null; const flip = (k) => () => setOpen(open === k ? null : k);
  const done = logFor(data, date, day).done.includes(ex.id); const alts = readOnly ? [] : alternatives(ex, data.me).slice(0, 4); const put = (fn) => editDay(date, (d) => ({ ...d, ex: d.ex.map((y) => (y.id === ex.id ? fn(y) : y)) }));
  return <Sheet title={ex.name} onClose={close} foot={!readOnly && <Btn kind={done ? 'soft' : 'main'} className="w-full" onClick={() => { toggleDone(date, ex.id); if (!done) close(); }}>{done ? 'Mark as not done' : 'Mark as done'}</Btn>}>
    <div className="space-y-5"><Demo ex={ex} />{ex.mins ? <p className="flex items-center gap-2.5 font-head text-[20px] font-semibold"><Clock size={21} className="text-glow-300" />{detail(ex)}</p> : null}<Cues ex={ex} />
      {!readOnly && !ex.mins && <div><h3 className="mb-2.5 font-head text-lg font-semibold">Your sets</h3><SetLog ex={ex} date={date} /></div>}
      {!readOnly && <div className="divide-y divide-edge border-t border-edge">
        {alts.length > 0 && <div><Opt I={Repeat} on={open === 'swap'} onClick={flip('swap')}>Swap for another move</Opt>{open === 'swap' && <div ref={show} className="rise grid grid-cols-2 gap-2 pb-4">{alts.map((a) => <button type="button" key={a.id} className="flex items-center gap-2.5 rounded-2xl bg-soft p-1.5 pr-2 text-left text-[14px] font-medium leading-tight active:bg-dusk-800" onClick={() => { const old = structuredClone(day); put((y) => swapTo(y, a.id)); setOpen(null); toast(`Swapped to ${a.n}`, () => editDay(date, () => old)); }}><Pic ex={{ lib: a.id, name: a.n }} className="size-12 rounded-xl" /><span className="min-w-0 hyphens-auto break-words">{a.n}</span></button>)}</div>}</div>}
        <div><Opt I={SlidersHorizontal} on={open === 'edit'} onClick={flip('edit')}>{ex.mi ? 'Change the distance' : ex.mins ? 'Change the minutes' : 'Change sets and reps'}</Opt>{open === 'edit' && <div ref={show} className="rise pb-4"><DoseEditor ex={ex} onChange={(n) => put(() => n)} /></div>}</div>
        <Opt I={HeartCrack} onClick={() => set({ sheet: { kind: 'hurt', date } })}>This hurts</Opt>
        <Opt I={MessageCircle} onClick={() => set({ sheet: null, player: null, tab: 'coach', coachDraft: `About the ${ex.name}: ` })}>Ask Coach about it</Opt>
        <Opt I={Trash2} onClick={() => { const old = structuredClone(day); editDay(date, (d) => ({ ...d, ex: d.ex.filter((y) => y.id !== ex.id) })); close(); toast(`Removed ${ex.name}`, () => editDay(date, () => old)); }}>Remove from this day</Opt>
        <div className="pt-1.5"><Why why={whyMove(ex, data.me)} label="Why this move?" /></div></div>}
    </div></Sheet>;
}
