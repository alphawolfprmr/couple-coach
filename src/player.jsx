import React, { useEffect, useRef, useState } from 'react';
import { level } from '../shared/planner.js';
import { X, Check, ChevronLeft, SkipForward, ArrowDown, ArrowUp, HeartCrack, Volume2, VolumeX } from 'lucide-react';
import { Btn, Chip, CoachMark, Cues, Demo, Pic, cx, useBack } from './ui.jsx';
import { dayFor, editDay, logFor, save, set, setNow, toast, toggleDone, useStore, writeSet, afterword, today } from './store.js';
import { SetLog } from './exercise.jsx';
import { Why } from './why.jsx';
import { Coachy } from './clay.jsx';
import { burst, buzz, useCount } from './joy.js';
import { doneCue, fanfare, goCue, hit, hush, sound, tick, unlock } from './sound.js';
import { whyMove } from '../shared/why.js';
import { HOLD, holdOf, isWeighted, keyOf, suggestWeight, volume } from '../shared/weights.js';
import { lifts } from './progress.jsx';
import { BY_ID, alternatives, detail, farOf, matchByName, stepLevel, swapTo, said } from '../shared/library.js';

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function useCountdown(onEnd) { // counts from a wall-clock time, so a locked phone doesn't lose time
  const [end, setEnd] = useState(null); const [left, setLeft] = useState(0); const cb = useRef(), last = useRef(); cb.current = onEnd;
  useEffect(() => { if (!end) return; last.current = null; const step = () => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setLeft(s); if (s !== last.current) { if (last.current !== null && s > 0 && s <= 3) tick(); last.current = s; } if (!s) { setEnd(null); cb.current?.(Date.now() - end > 4000); } }; step(); const i = setInterval(step, 200); return () => clearInterval(i); }, [end]);
  return { left, on: !!end, start: (s) => { setLeft(s); setEnd(Date.now() + s * 1000); }, stop: () => setEnd(null) };
}

const Count = ({ n }) => <>{useCount(n, { wait: 500, ms: 1100 }).toLocaleString()}</>;
export default function Player({ date }) {
  const data = useStore((s) => s.data); const day = dayFor(data, date); const log = logFor(data, date, day);
  const [i, setI] = useState(() => Math.max(0, day.ex.findIndex((e) => !log.done.includes(e.id)))); const [phase, setPhase] = useState('go'); const [swap, setSwap] = useState(false); const [note, setNote] = useState('');
  const t0 = useRef(Date.now()); const top = useRef(); const ex = day.ex[i];
  const x = ex && (BY_ID[ex.lib] || matchByName(ex.name)); const total = ex?.mins ? 1 : (ex?.sets || 1); const rows = ex && !ex.mins ? log.sets[keyOf(ex)]?.sets || [] : []; const sets = rows.filter((r) => r.ok).length; const hint = ex ? suggestWeight(ex, data.me, data.logs, date) : null; const upNext = rows.findIndex((r) => !r.ok) >= 0 ? rows.findIndex((r) => !r.ok) : rows.length;
  const [flash, setFlash] = useState(false); const [won, setWon] = useState(null); const foot = useRef(); const wonT = useRef();
  const cheerMove = (left) => { clearTimeout(wonT.current); setWon({ name: ex.name, left, k: Date.now() }); wonT.current = setTimeout(() => setWon(null), 1500); };
  const nextSet = () => { const n = setNow(log, ex, upNext, hint), hold = holdOf(ex); const w = isWeighted(ex) && n.lb ? ` with ${n.lb} pounds${hold ? ` ${HOLD[hold] || ''}` : ''}` : ''; return `Set ${Math.min(total, sets + 1)}. ${ex.secs ? `${ex.secs} seconds` : `${n.reps} reps`}${ex.side ? ' each side' : ''}${w}.`.replace(/ +\./, '.'); };
  const rest = useCountdown((late) => { if (!late) goCue(nextSet()); setPhase('go'); setFlash(true); setTimeout(() => setFlash(false), 1600); }); const work = useCountdown((late) => { if (!late) doneCue(ex.mins ? 'And that’s time. Well done.' : sets + 1 >= total ? 'And relax. That’s this move done.' : 'And relax.'); oneMore(); });
  useEffect(() => { unlock(); addEventListener('pointerdown', unlock); return () => { removeEventListener('pointerdown', unlock); hush(); }; }, []);
  useEffect(() => { let w; const on = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then((l) => { w = l; }).catch(() => {}); }; on(); document.addEventListener('visibilitychange', on); return () => { document.removeEventListener('visibilitychange', on); w?.release?.(); }; }, []);
  const go = (n) => { rest.stop(); work.stop(); setSwap(false); setPhase('go'); setI(n); top.current?.scrollTo(0, 0); };
  const next = () => { if (i + 1 < day.ex.length) go(i + 1); else { rest.stop(); work.stop(); setPhase('end'); } };
  function oneMore(i2) { const at = Number.isInteger(i2) ? i2 : upNext; if (ex.mins) { toggleDone(date, ex.id, true); burst(foot.current); buzz(40); hit(4); if (i + 1 < day.ex.length) cheerMove(day.ex.length - i - 1); next(); return; } if (sets >= total && !Number.isInteger(i2)) { next(); return; } const whole = writeSet(date, ex, at, { ok: true }, hint); if (!Number.isInteger(i2)) burst(foot.current, whole ? { n: 22, far: 110 } : {}); buzz(whole ? 40 : 18); if (!ex.secs) hit(whole ? 4 : sets); if (whole) { if (i + 1 < day.ex.length) cheerMove(day.ex.length - i - 1); setTimeout(next, 350); } else { setPhase('rest'); rest.start(x.lv === 3 ? 90 : 45); } }
  const change = (id) => { const n = swapTo(ex, id); editDay(date, (d) => ({ ...d, ex: d.ex.map((e) => (e.id === ex.id ? n : e)) })); work.stop(); rest.stop(); setPhase('go'); setSwap(false); toast(`Swapped to ${n.name}`); };
  const easier = ex && stepLevel(ex, data.me, -1), harder = ex && stepLevel(ex, data.me, 1);
  const timed = Math.min(240, Math.round((Date.now() - t0.current) / 6e4)); const [mins, setMins] = useState(null); const est = Math.max(1, log.est || 0); const shownMins = mins ?? Math.max(log.mins || 0, timed >= est * 0.5 ? timed : est);
  const finish = (feel) => { save.log(date, { ...logFor(data, date, day), title: day.title, total: day.ex.length, finished: true, feel, note: note.trim(), mins: shownMins }); set({ player: null }); afterword(date, feel); if (date !== today()) toast({ easy: 'Noted. We’ll build from here.', right: 'Perfect. That’s the sweet spot.', tough: 'Thanks for telling me. I’ll keep that in mind.' }[feel] || 'Saved. Well done.'); };

  const fresh = level(data.me) === 1 && Object.values(data.logs).filter((l) => l.finished).length < 2; // still learning the words
  const leave = () => { set({ player: null }); if (log.done.length && !log.finished) toast('Saved. Pick it up any time today.'); }; useBack(leave);
  if (phase === 'end') {
    const lb = volume(log); const best = lifts(data.logs).filter((l) => l.pts.length > 1 && l.pts.at(-1).d === date && l.pts.at(-1).top > Math.max(...l.pts.slice(0, -1).map((q) => q.top))); const bits = ['#e0431f', '#1f63e0', '#6d38d6', '#ffb084', '#fdf7f0'];
    return (
      <div ref={(n) => { if (n && !n.dataset.lit) { n.dataset.lit = 1; if (log.done.length) { fanfare(); buzz([30, 50, 30, 50, 90]); setTimeout(() => burst({ x: innerWidth / 2, y: innerHeight * 0.25 }, { n: 40, far: 190, big: true }), 350); } } }} className="fade fixed inset-0 z-50 mx-auto max-w-[480px] overflow-y-auto bg-rest lg:max-w-[600px] lg:shadow-[0_0_0_100vmax_var(--color-backdrop)] text-dusk-950"><div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">{Array.from({ length: 26 }, (_, n) => <i key={n} className="bit block rounded-[3px]" style={{ left: `${(n * 37) % 100}%`, width: 9, height: 14, background: bits[n % 5], animationDelay: `${(n % 9) * 0.12}s` }} />)}</div>
        <div className="relative flex min-h-dvh flex-col justify-center gap-5 px-6 py-10"><div className="popin -mb-3 text-center"><Coachy mood={log.done.length ? 'cheer' : 'idle'} size={190} /></div><h1 className="text-[42px] font-bold leading-[1.02]">{log.done.length ? `You did it, ${data.me.name}.` : 'Showing up counts.'}</h1><p className="text-[17px] leading-relaxed">{log.done.length < day.ex.length ? 'You did what you could today, and that counts in full.' : 'Every bit of it. Go drink some water.'}</p>
          <div className="grid grid-cols-2 gap-2.5"><div className="rounded-3xl bg-dusk-950/10 p-4"><p className="text-[14px] font-medium">Minutes</p><div className="mt-1 flex items-center justify-between"><button type="button" aria-label="Fewer minutes" className="-ml-2 grid size-11 place-items-center text-2xl" onClick={() => setMins(Math.max(1, shownMins - 1))}>−</button><span className="font-head text-3xl font-bold tabular-nums">{shownMins}</span><button type="button" aria-label="More minutes" className="-mr-2 grid size-11 place-items-center text-2xl" onClick={() => setMins(shownMins + 1)}>+</button></div></div><div className="rounded-3xl bg-dusk-950/10 p-4"><p className="text-[14px] font-medium">{lb ? 'Pounds lifted' : 'Moves done'}</p><p className="mt-2 font-head text-3xl font-bold tabular-nums"><Count n={lb || log.done.length} /></p></div></div>
          {best.length > 0 && <p className="rounded-3xl bg-dusk-950 px-4 py-3 text-[16px] font-medium text-rest">New best: {best.map((l) => `${l.name}, ${l.pts.at(-1).top} lb`).join('. ')}</p>}
          <div><h2 className="mb-2.5 text-xl font-bold">How did it feel?</h2><div className="grid gap-2">{[['easy', 'Easy, I had more in me'], ['right', 'Just right'], ['tough', 'Tough today']].map(([k, l]) => <Btn key={k} kind="dark" className="!min-h-14 justify-start text-[16px]" onClick={() => finish(k)}>{l}</Btn>)}</div></div>
          <textarea rows={2} className="w-full rounded-2xl border border-dusk-950/25 bg-transparent px-4 py-3 placeholder:text-dusk-950/60 focus:outline-dusk-950" placeholder="Anything to tell Coach? (optional)" aria-label="Note for your coach" value={note} onChange={(e) => setNote(e.target.value)} /><button type="button" className="min-h-11 text-[15px] font-medium" onClick={() => finish(null)}>Finish without rating</button></div>
      </div>);
  }
  const byFar = !!ex?.mi && farOf(ex) > 0; // a distance is done when they say so, a time gets a timer
  if (!ex) { if (phase !== 'end') setTimeout(() => (day.ex.length ? go(Math.min(i, day.ex.length - 1)) : set({ player: null })), 0); return null; }
  return (
    <div className="fade fixed inset-0 z-50 mx-auto flex max-w-[480px] flex-col bg-ink lg:max-w-[600px] lg:shadow-[0_0_0_100vmax_var(--color-backdrop)] pt-[env(safe-area-inset-top)]">
      <header className="flex items-center gap-3 px-3 py-2.5"><button type="button" aria-label="Close workout. Your progress is saved." onClick={leave} className="grid size-11 place-items-center rounded-full text-dusk-300 active:bg-soft"><X size={24} /></button>
        <div className="flex flex-1 gap-1">{day.ex.map((e, n) => <button type="button" key={e.id} aria-label={`Go to ${e.name}`} onClick={() => go(n)} className="flex h-11 flex-1 items-center"><span className={cx('h-2 w-full rounded-full', log.done.includes(e.id) ? 'pop bg-mint' : n === i ? 'bg-glow-400' : 'bg-dusk-700')} /></button>)}</div><button type="button" onClick={() => { rest.stop(); work.stop(); setPhase('go'); set({ sheet: { kind: 'hurt', date } }); }} className="flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-soft px-3 text-[14px] font-semibold text-glow-300"><HeartCrack size={16} />This hurts</button></header>
      <div ref={top} className="flex-1 space-y-4 overflow-y-auto px-5 pb-6">
        <Demo key={ex.id + ex.lib} ex={ex} height={Math.min(window.innerWidth >= 1024 ? 380 : 300, window.innerHeight * 0.34)} />
        <div><h1 className="text-[28px] font-bold leading-tight">{ex.name}</h1><p className="mt-0.5 text-[17px] text-dusk-300">{said(ex)}</p>{fresh && !ex.mins && ex.sets > 1 && <p className="mt-2 rounded-2xl bg-soft px-3.5 py-2.5 text-[15px] leading-snug text-dusk-200">{ex.secs ? `Hold for ${ex.secs} seconds, rest, then ${ex.sets === 2 ? 'do it once more' : `do it ${ex.sets - 1} more times`}. I’ll time it.` : `Do ${ex.reps}, rest, then ${ex.sets === 2 ? 'do' : `do ${ex.sets - 1} more rounds of`} ${ex.reps}${ex.sets === 2 ? ' more' : ''}. I’ll tell you when.`}</p>}</div>
        {!ex.mins && <SetLog ex={ex} date={date} onSet={(n) => oneMore(n)} />}
        <Cues ex={ex} />
        <div className="flex flex-wrap gap-2">{easier && <Chip onClick={() => change(easier.id)}><ArrowDown size={16} className="mr-1.5 inline" />Make it easier</Chip>}{harder && <Chip onClick={() => change(harder.id)}><ArrowUp size={16} className="mr-1.5 inline" />Make it harder</Chip>}<Chip on={swap} onClick={() => setSwap(!swap)}>Swap this move</Chip></div>
        <Why why={whyMove(ex, data.me)} label="Why this move?" />
        {swap && <div className="rise grid gap-2" ref={(n) => n?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })}>{alternatives(ex, data.me).map((a) => <Btn key={a.id} className="!justify-start !p-1.5" onClick={() => change(a.id)}><Pic ex={{ lib: a.id, name: a.n }} className="size-12 rounded-xl" />{a.n}</Btn>)}</div>}
      </div>
      <footer ref={foot} className={cx("relative space-y-2.5 bg-card px-5 pt-3.5 pb-[calc(0.9rem+env(safe-area-inset-bottom))]", flash && "timesup")}>
        {won && <div key={won.k} role="status" className="pointer-events-none absolute inset-x-0 bottom-full overflow-hidden px-3 pb-2"><div className="movedone flex items-center gap-3 rounded-[28px] bg-paper py-1 pl-3 pr-5 text-dusk-950"><Coachy mood="cheer" size={84} /><p className="text-[18px] font-bold leading-tight">{won.name}, done!<span className="block text-[15px] font-medium text-dusk-950/75">{won.left === 1 ? 'Just one more' : `${won.left} to go`}</span></p></div></div>}
        {phase === 'rest' && !won && <p className="rise flex items-center gap-2 text-[15px] text-dusk-200"><CoachMark size={34} />{sets >= total - 1 ? 'Last one next. You’ve got this.' : ['That’s one. Shake it out.', 'Nice and steady.', 'Look at you go.', 'Good work. Breathe.'][(sets - 1 + i) % 4]}</p>}
        {phase === 'rest' && <div className="h-1.5 overflow-hidden rounded-full bg-dusk-800"><div className="h-full rounded-full bg-glow-400 transition-[width] duration-1000 ease-linear" style={{ width: `${Math.min(100, (rest.left / Math.max(rest.left, x.lv === 3 ? 90 : 45)) * 100)}%` }} /></div>}
        {phase === 'rest' ? <div className="flex items-center gap-4 max-[359px]:gap-2"><button type="button" aria-label="Workout sounds" className="flex-1 text-left" onClick={() => set({ sheet: { kind: 'sound' } })}><span className="flex items-center gap-1.5 text-[15px] text-dusk-300">{sound().kind === 'off' ? <VolumeX size={17} /> : <Volume2 size={17} />}<span className="whitespace-nowrap"><span className="max-[359px]:hidden">Rest, then set </span><span className="hidden max-[359px]:inline">Set </span>{Math.min(total, sets + 1)}</span></span><span className="block text-4xl font-bold tabular-nums">{clock(rest.left)}</span></button><Btn className="whitespace-nowrap" onClick={() => rest.start(rest.left + 20)}>+20 sec</Btn><Btn kind="white" className="whitespace-nowrap" onClick={() => { rest.stop(); setPhase('go'); }}>I’m ready</Btn></div>
          : work.on ? <div className="flex items-center gap-4"><p className="flex-1 text-5xl font-bold tabular-nums text-glow-300">{clock(work.left)}</p><Btn onClick={work.stop}>Pause</Btn><Btn kind="main" onClick={() => { work.stop(); oneMore(); }}>Done</Btn></div>
            : <div className="flex items-center gap-2.5"><button type="button" aria-label="Previous move" disabled={!i} onClick={() => go(i - 1)} className="grid size-14 place-items-center rounded-2xl bg-soft text-dusk-300 disabled:opacity-30"><ChevronLeft size={24} /></button>
              {byFar ? <Btn kind="main" className="!min-h-14 flex-1 text-[17px]" onClick={() => oneMore()}>I did my {detail(ex).replace(/ at .*|about /g, '')}</Btn> : ex.mins || ex.secs ? <Btn kind="main" className="!min-h-14 flex-1 text-[17px]" onClick={() => { if (!ex.mins && sets >= total) return next(); work.start(work.left > 0 && sets === 0 && work.left < (ex.secs || ex.mins * 60) ? work.left : ex.secs || ex.mins * 60); }}>{ex.mins ? `Start ${ex.mins} min` : sets >= total ? 'Next move' : `Start set ${sets + 1}`}</Btn> : <Btn kind="main" className="!min-h-14 flex-1 text-[17px]" onClick={() => oneMore()}>{sets >= total ? 'Next move' : `Finished set ${sets + 1}`}</Btn>}
              <button type="button" aria-label={ex.mins && !byFar ? 'Mark done and go on' : 'Skip to the next move'} onClick={() => (ex.mins && !byFar ? oneMore() : next())} className="grid size-14 place-items-center rounded-2xl bg-soft text-dusk-300">{ex.mins && !byFar ? <Check size={24} /> : <SkipForward size={22} />}</button></div>}
      </footer>
    </div>
  );
}
