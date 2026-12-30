import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ChevronLeft, X, Pause, Play, Minus, Plus } from 'lucide-react';
import { BY_ID, canGoFar, estMiles, fitName, matchByName, detail, kindOfEx } from '../shared/library.js';
import { DAYS } from '../shared/planner.js';
import { Face } from './clay.jsx';
export const cx = (...a) => a.filter(Boolean).join(' ');

const KIND = { main: 'bg-glow-400 text-dusk-950 active:bg-glow-300 font-semibold', dark: 'bg-dusk-950 text-paper active:bg-dusk-950/85 font-semibold', soft: 'bg-soft text-dusk-100 border border-edge active:bg-dusk-800 font-medium', white: 'bg-paper text-dusk-950 active:bg-white font-semibold', bare: 'text-dusk-400 active:text-dusk-100 font-medium', warn: 'bg-soft text-rose-300 border border-edge font-medium' };
export const Btn = ({ kind = 'soft', className, busy, children, disabled, ...p }) => <button type="button" disabled={disabled || busy} className={cx('inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-[15px] leading-tight transition-colors disabled:opacity-45', KIND[kind], className)} {...p}>{busy ? <Dots /> : children}</button>;
export const Card = ({ className, children, ...p }) => <section className={cx('rounded-[28px] bg-card p-4', className)} {...p}>{children}</section>;
export const Chip = ({ on, children, className, ...p }) => <button type="button" aria-pressed={on} className={cx('min-h-11 rounded-full border px-4 py-2 text-[15px] transition-colors', on ? 'border-glow-400 bg-glow-400/15 text-glow-200' : 'border-dusk-700 bg-soft text-dusk-200 active:bg-dusk-800', className)} {...p}>{children}</button>;
export const Dots = () => <span className="inline-flex gap-1 py-1" role="status" aria-label="One moment">{[0, 1, 2].map((i) => <i key={i} className="dot size-1.5 rounded-full bg-current" style={{ animationDelay: `${i * 0.18}s` }} />)}</span>;
export { CoachMark } from './clay.jsx';
export const Text = ({ children }) => String(children || '').split(/\n{2,}/).map((para, i) => <p key={i} className={i ? 'mt-2.5' : ''}>{para.split(/(\*\*[^*]+\*\*)/).map((t, j) => (t.startsWith('**') && t.endsWith('**') ? <strong key={j} className="font-semibold text-dusk-100">{t.slice(2, -2)}</strong> : <span key={j} className="whitespace-pre-line">{t}</span>))}</p>);

// The phone's own Back button closes what's on top, one step at a time, instead of leaving the app.
const backs = []; let guard = false; const arm = () => { if (!guard) { guard = true; history.pushState({ coach: 1 }, ''); } };
export function useBack(fn, on = true) { const f = useRef(fn); f.current = fn; useEffect(() => { if (!on) return; const me = () => f.current(); backs.push(me); arm(); return () => { backs.splice(backs.indexOf(me), 1); }; }, [on]); }
if (typeof window !== 'undefined') window.addEventListener('popstate', () => { guard = false; const top = backs.at(-1); if (!top) { history.back(); return; } top(); setTimeout(() => { if (backs.length) arm(); }, 60); });
export const BackTo = createContext(null); // set when one menu was opened from another
// Brings something that just opened into view, clear of the tab bar.
export const show = (el) => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
export function Sheet({ title, onClose, children, foot, head, tall, onBack }) {
  const ref = useRef(); const close = useRef(onClose); close.current = onClose; const from = useContext(BackTo); const back = onBack || from; useBack(back || onClose);
  useEffect(() => {
    const was = document.activeElement; ref.current?.focus({ preventScroll: true }); const k = (e) => { if (e.key === 'Escape') close.current(); };
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; was?.focus?.({ preventScroll: true }); };
  }, []);
  return (
    <div className="fade fixed inset-0 z-[55] flex items-end justify-center bg-[#0d0920]/75 lg:items-center lg:p-6" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={cx('sheet flex max-h-[92dvh] w-full max-w-[480px] flex-col rounded-t-[28px] bg-card outline-none sm:max-w-[600px] lg:max-h-[88dvh] lg:rounded-[28px]', tall && 'h-[92dvh] lg:h-[min(88dvh,740px)]')}>
        <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4"><div className="flex min-w-0 flex-1 items-center gap-1">{back && <button type="button" aria-label="Back" onClick={() => back()} className="-ml-3 grid size-11 shrink-0 place-items-center rounded-full text-dusk-200 active:bg-soft"><ChevronLeft size={24} /></button>}{head || <h2 className="min-w-0 text-lg font-semibold leading-snug">{title}</h2>}</div><button type="button" aria-label="Close" onClick={onClose} className="-mr-2 grid size-11 place-items-center rounded-full text-dusk-400 active:bg-soft"><X size={22} /></button></div>
        <div className="flex-1 overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">{children}</div>
        {foot && <div className="border-t border-edge px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">{foot}</div>}
      </div>
    </div>
  );
}
export const Stepper = ({ label, value, onChange, step = 1, min = 1, max = 300, unit = '' }) => (
  <div className="flex min-w-0 flex-1 flex-col items-center gap-1"><span className="text-[13px] text-dusk-400">{label}</span>
    <div className="flex w-full items-center justify-between rounded-2xl border border-edge bg-ink">
      <button type="button" aria-label={`Less ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} className="grid size-11 place-items-center text-dusk-300 disabled:opacity-30"><Minus size={18} /></button>
      <span className="text-[15px] font-semibold tabular-nums">{value}{unit}</span>
      <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))} className="grid size-11 place-items-center text-dusk-300 disabled:opacity-30"><Plus size={18} /></button>
    </div></div>
);
export function DoseEditor({ ex, onChange }) {
  const put = (k) => (v) => onChange({ ...ex, [k]: v });
  if (ex.mins) { const far = canGoFar(ex); const miles = (mi) => { const n = { ...ex, mi }; onChange({ ...n, mins: estMiles(n) }); };
    return <div className="flex items-end gap-2.5">{ex.mi ? <Stepper label="Miles" value={ex.mi} step={0.5} min={0.5} max={100} onChange={miles} /> : <Stepper label="Minutes" value={ex.mins} step={ex.mins >= 10 ? 5 : 1} max={300} onChange={put('mins')} />}{(far || ex.mi) && <Btn className="!min-h-11 shrink-0 !px-3.5" onClick={() => (ex.mi ? onChange({ ...ex, mi: undefined }) : miles(Math.max(0.5, Math.round((ex.mins / estMiles({ ...ex, mi: 1 })) * 2) / 2)))}>{ex.mi ? 'Use minutes' : 'Use miles'}</Btn>}</div>; }
  return <div className="flex gap-2.5"><Stepper label="Sets" value={ex.sets} max={8} onChange={put('sets')} />{ex.secs ? <Stepper label="Seconds" value={ex.secs} step={5} min={5} onChange={put('secs')} /> : <Stepper label="Reps" value={ex.reps} max={50} onChange={put('reps')} />}</div>;
}

// The 3D coach. The renderer loads only when someone first opens a move.
const PICS = import.meta.glob('./thumbs/*.webp', { eager: true, query: '?url', import: 'default' });
export const FIELD = { strength: 'bg-strength', cardio: 'bg-cardio', stretch: 'bg-stretch', rest: 'bg-rest' };
export function Pic({ ex, className = 'size-16 rounded-2xl' }) { const x = BY_ID[ex.lib] || matchByName(ex.name); return <span className={cx('grid shrink-0 place-items-center overflow-hidden text-dusk-950', FIELD[kindOfEx(ex)], className)}>{x.a ? <img src={PICS[`./thumbs/${x.a}.webp`]} alt="" className="size-full" /> : <span className="font-head text-2xl font-bold">{ex.name[0]}</span>}</span>; }
// A quiet, moving figure for the front page.
export function Figure({ ex, kind, className }) {
  const c = useRef(); const [on, setOn] = useState(false); const x = BY_ID[ex.lib];
  useEffect(() => { let f, dead; const still = matchMedia('(prefers-reduced-motion: reduce)').matches; import('./figure.js').then(({ mountFigure }) => { if (!dead) try { f = mountFigure(c.current, x.a, { kind, still, touch: false, zoom: 1.2 }); setOn(true); } catch { /* the picture stays */ } }).catch(() => {}); return () => { dead = true; f?.destroy(); }; }, [x.a, kind]);
  return <div className={className} aria-hidden="true">{!on && <img src={PICS[`./thumbs/${x.a}.webp`]} alt="" className="absolute inset-0 m-auto max-h-full" />}<canvas key={x.a + kind} ref={c} className="size-full" /></div>;
}
export function Demo({ ex, height = 230 }) {
  const c = useRef(); const fig = useRef(); const [paused, setPaused] = useState(false); const [ok, setOk] = useState(null);
  const x = BY_ID[ex.lib] || matchByName(ex.name); const kind = kindOfEx(ex);
  useEffect(() => {
    if (!x.a) return; let dead; const still = matchMedia('(prefers-reduced-motion: reduce)').matches; setPaused(still); setOk(null);
    import('./figure.js').then(({ mountFigure }) => { if (dead) return; try { fig.current = mountFigure(c.current, x.a, { still, kind }); setOk(true); } catch { setOk(false); } }).catch(() => setOk(false));
    return () => { dead = true; fig.current?.destroy(); fig.current = null; };
  }, [x.a]);
  if (!x.a) return null;
  return (
    <div className={`relative overflow-hidden rounded-3xl text-dusk-950 ${FIELD[kind]}`} style={{ height }}>
      <canvas key={x.a} ref={c} className="size-full touch-pan-y" role="img" aria-label={`Animated demo of ${x.n}`} onClick={() => fig.current && setPaused(fig.current.toggle())} />
      {ok === null && <div className="absolute inset-0 grid place-items-center"><Dots /></div>}
      {ok === false && <p className="absolute inset-0 grid place-items-center px-8 text-center text-[15px]">The animation can’t play on this device. The steps below have you covered.</p>}
      {ok && <span className="pointer-events-none absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-[13px] font-medium text-dusk-950/75"><span>Drag to look around</span>{paused ? <Play size={16} /> : <Pause size={16} />}</span>}
    </div>
  );
}
export function Cues({ ex, open }) {
  const x = BY_ID[ex.lib] || matchByName(ex.name); if (!x.a) return <p className="text-[15px] leading-relaxed text-dusk-400">This one’s your own, so I don’t have a demo for it. Ask me in Coach how to do it well.</p>;
  const own = !ex.lib && x.n.toLowerCase() !== ex.name.toLowerCase();
  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-dusk-300">
      {own && <p className="text-[13px] text-dusk-400">Closest match in the library: {x.n}</p>}
      {ex.note && <p className="flex gap-2.5 rounded-2xl bg-soft px-3.5 py-2.5 text-dusk-100"><Face size={26} />{ex.note}</p>}
      <ol className="space-y-1.5">{x.cue.map((t, i) => <li key={i} className="flex gap-3"><span className="w-3 shrink-0 font-semibold tabular-nums text-glow-300">{i + 1}</span>{t}</li>)}</ol>
      {open !== false && <p className="text-dusk-400"><span className="font-medium text-dusk-200">You’ll feel it in:</span> {x.feel.toLowerCase()}. {x.watch}</p>}
    </div>
  );
}
export const PlanDays = ({ plan }) => (
  <div className="divide-y divide-edge">{DAYS.map((d) => { const day = fitName(plan.days[d]); return (
    <div key={d} className="flex gap-3 py-2.5"><span className={cx('w-9 shrink-0 text-[15px] font-semibold', day.rest ? 'text-dusk-600' : 'text-glow-300')}>{d}</span>
      <div className="min-w-0">{day.rest ? <p className="text-[15px] text-dusk-500">Rest</p> : <><p className="text-[15px] font-medium text-dusk-100">{day.title}</p><p className="text-[13px] leading-relaxed text-dusk-400">{day.ex.map((e) => `${e.name} ${detail(e)}`).join(', ')}</p></>}</div></div>); })}</div>
);
export const Bar = ({ label, now, goal, unit = 'g', color = 'bg-mint' }) => (
  <div><div className="mb-1.5 flex items-baseline justify-between gap-2 text-[15px]"><span className="text-dusk-300">{label}</span><span className="tabular-nums text-dusk-400">{goal ? <><span className="font-semibold text-dusk-100">{Math.round(now).toLocaleString()}</span> of {goal.toLocaleString()}{unit}</> : <span className="font-semibold text-dusk-100">{now}{unit}</span>}</span></div>
    {goal ? <div className="h-2 overflow-hidden rounded-full bg-dusk-800" role="progressbar" aria-label={label} aria-valuenow={now} aria-valuemax={goal}><div className={cx('h-full rounded-full transition-[width] duration-500', color)} style={{ width: `${Math.min(100, (now / goal) * 100)}%` }} /></div> : null}
    {goal ? <p className="mt-1 text-[13px] tabular-nums text-dusk-500">{now < goal ? `${Math.round(goal - now).toLocaleString()}${unit} left` : 'All set for today'}</p> : null}</div>
);
export const Toggle = ({ on, onChange, label }) => <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx('relative h-8 w-[52px] before:absolute before:-inset-2 shrink-0 rounded-full transition-colors', on ? 'bg-mint' : 'bg-dusk-700')}><span className={cx('absolute left-1 top-1 size-6 rounded-full bg-white transition-transform', on && 'translate-x-5')} /></button>;
export async function shrink(file, max = 1024) {
  const url = URL.createObjectURL(file); try { const img = new Image(); img.src = url; await img.decode(); const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); } finally { URL.revokeObjectURL(url); }
}
