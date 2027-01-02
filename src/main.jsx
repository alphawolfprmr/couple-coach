import React, { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { WifiOff } from 'lucide-react';
import './app.css';
import { Btn, CoachMark, Dots, Sheet, cx, BackTo, useBack } from './ui.jsx';
import { pullGarmin, DEMO, api, boot, flush, local, pending, refresh, set, toast, today, useStore } from './store.js';
import Onboarding from './onboarding.jsx'; import Today from './today.jsx'; import Week, { AddSheet, DaySheet } from './week.jsx'; import Coach, { CheckIn, loadPlan } from './coach.jsx'; import Player from './player.jsx'; import Food from './food.jsx'; import Progress, { Weigh } from './progress.jsx'; import { ExSheet } from './exercise.jsx'; import { Steps } from './movement.jsx'; import { Hurt } from './hurt.jsx'; import { Icon } from './clay.jsx'; import { MedalShow, checkMedals } from './medals.jsx'; import { keepSafe } from './protect.js'; import { GamePlan } from './prompts.jsx'; import { SoundSheet } from './soundsheet.jsx';
import { Hello } from './hello.jsx'; import { Sources } from './why.jsx'; import { Weeks } from './month.jsx'; import { buildWeeks } from '../shared/block.js';
import { PracticeSheet } from './practice.jsx';
import { ThemeSheet, wear } from './theme.jsx';
import { MealSheet } from './meals.jsx';
import { MoveSheet } from './mfp.jsx';
import { KeySheet } from './find.jsx';
import { AheadSheet } from './ahead.jsx'; import { CalendarSheet } from './calendar.jsx'; import { setUnits } from '../shared/library.js';
import { ExtrasSheet } from './extras.jsx';
import { PantrySheet } from './pantry.jsx';
import FoodTab, { EntrySheet } from './foodtab.jsx';
import { BringSheet } from './bring.jsx';
import { CountSheet, FixSheet, RecapSheet } from './recap.jsx';
import { RoutineSheet } from './routines.jsx';
import { Apps, GarminSheet, MfpSheet, PaidSheet, WatchSheet } from './connect.jsx';
import Settings, { About, Help, Privacy, Confirm, Device, Install, Invite, Memory, Targets, installed } from './settings.jsx';
import { buildPlan } from '../shared/planner.js'; import { keepFresh } from './fresh.js';

const TABS = [['today', 'Today', 'home'], ['week', 'Workouts', 'moves'], ['coach', 'Coach'], ['food', 'Food', 'bowl'], ['progress', 'Progress', 'bars']];
function SignIn() {
  const [c, setC] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e) => { e.preventDefault(); setBusy(true); try { await api('POST', 'use-code', { code: c }); await boot(); } catch (x) { toast(x.message); } setBusy(false); };
  return <form onSubmit={go} className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center gap-5 bg-ink px-6"><CoachMark size={52} /><div><h1 className="text-[32px] font-bold leading-tight">Welcome back</h1><p className="mt-2 text-[16px] leading-relaxed text-dusk-400">Enter a sign-in code or your backup key. To get a code, open Coach where you’re already signed in, then tap the gear on Today and choose Another phone and backup.</p></div><input className="field text-center text-xl uppercase tracking-widest" autoCapitalize="characters" autoComplete="off" autoCorrect="off" aria-label="Sign-in code" placeholder="ABC DEF" value={c} onChange={(e) => setC(e.target.value)} /><Btn type="submit" kind="main" busy={busy} disabled={c.replace(/\W/g, '').length < 6}>Continue</Btn><p className="text-[15px] text-dusk-500">New here? Ask your partner to send you an invite link.</p></form>;
}
function Rebuild({ close }) {
  const { data } = useStore(); const [plan, setPlan] = useState(null); const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); await flush(); try { setPlan((await api('POST', 'coach/plan', { mode: 'revise', text: 'My details just changed. Rebuild my week around them.' })).plan); } catch { setPlan(buildPlan(data.me)); } setBusy(false); };
  return <Sheet title={plan ? 'Your updated plan' : 'Saved. Rebuild your plan too?'} onClose={close} foot={<div className="flex gap-2.5"><Btn onClick={close}>Keep my current plan</Btn><Btn kind="main" className="flex-1" busy={busy} onClick={plan ? () => loadPlan(plan) : go}>{plan ? 'Load it' : 'Rebuild it'}</Btn></div>}>{plan ? <><p className="pb-2 text-[16px] text-dusk-300">{plan.why}</p><Weeks preview plan={{ ...plan, startedOn: today(), weeks: buildWeeks(plan.days, data.me) }} /></> : <p className="pb-3 pt-1 text-[16px] text-dusk-300">Those changes affect your workouts. I can fit a new plan around them, and you’ll see it before anything changes.</p>}</Sheet>;
}
const HUBS = ['help', 'apps', 'gameplan', 'sync', 'routine', 'food', 'calendar', 'ahead']; // menus that lead to other menus
function Sheets() {
  const sh = useStore((s) => s.sheet); const past = useRef({ now: null, up: [] }); const h = past.current;
  if (sh !== h.now) { if (!sh) h.up = []; else if (h.up.at(-1) === sh) h.up = h.up.slice(0, -1); else h.up = h.now && HUBS.includes(h.now.kind) && h.now.kind !== sh.kind ? [...h.up, h.now] : []; h.now = sh; }
  const up = h.up.at(-1); if (!sh) return null; const close = () => set({ sheet: null }); const M = { ahead: AheadSheet, extras: ExtrasSheet, calendar: CalendarSheet, pantry: PantrySheet, food: Food, entry: EntrySheet, meal: MealSheet, move: MoveSheet, foodkey: KeySheet, ex: ExSheet, weigh: Weigh, steps: Steps, hurt: Hurt, hello: Hello, sound: SoundSheet, gameplan: GamePlan, sources: Sources, watch: WatchSheet, garmin: GarminSheet, routine: RoutineSheet, recap: RecapSheet, count: CountSheet, bring: BringSheet, fix: FixSheet, paidsync: PaidSheet, checkin: CheckIn, add: AddSheet, day: DaySheet, about: About, privacy: Privacy, theme: ThemeSheet, practice: PracticeSheet, apps: Apps, help: Help, targets: Targets, memory: Memory, invite: Invite, install: Install, device: Device, sync: MfpSheet, rebuild: Rebuild }[sh.kind];
  if (sh.kind === 'install' && sh.first && (installed() || DEMO)) return null;
  return <BackTo.Provider value={up ? () => set({ sheet: up }) : null}>{M ? <M key={sh.kind} {...sh} close={close} /> : <Confirm kind={sh.kind} close={close} />}</BackTo.Provider>;
}
// Minutes a mile, from their own recent runs when a watch has recorded some.
function myPace(move) { const l = Object.values(move || {}).flatMap((m) => m.workouts || []).filter((w) => /run|jog/i.test(w.name || '') && w.mi >= 1 && w.mins > 0).map((w) => w.mins / w.mi).filter((p) => p > 5 && p < 18).sort((a, b) => a - b); return l.length > 2 ? l[l.length >> 1] : 10; }
function App() {
  const s = useStore(); const [, tick] = useState(0);
  useEffect(() => { const go = (g) => { if (['today', 'coach', 'week'].includes(g)) set({ tab: g }); }; if (/^#(today|coach|week)$/.test(location.hash)) { go(location.hash.slice(1)); history.replaceState(null, '', '/'); } navigator.serviceWorker?.addEventListener?.('message', (e) => go(e.data?.go)); boot(); let day = today(); const wake = () => { if (document.hidden) return; if (today() !== day) { day = today(); tick((n) => n + 1); } if (['app'].includes(useStoreNow().phase)) refresh(); }; const back = () => { wake(); if (!document.hidden) setTimeout(pullGarmin, 1200); }; /* coming back counts as opening the app */ document.addEventListener('visibilitychange', back); window.addEventListener('online', back); const i = setInterval(wake, 90000); return () => { document.removeEventListener('visibilitychange', back); window.removeEventListener('online', back); clearInterval(i); }; }, []);
  useEffect(() => (DEMO || !import.meta.env.PROD ? undefined : keepFresh()), []);
  setUnits({ runs: s.data?.me?.runIn || null, pace: myPace(s.data?.move) }); // before anything below is drawn
  useEffect(() => { if (s.phase === 'loading') return; const b = document.getElementById('boot'); if (!b) return; const i = setTimeout(() => { b.classList.add('gone'); setTimeout(() => b.remove(), 300); }, Math.max(0, 600 - performance.now())); /* long enough to be seen, never a flicker */ return () => clearTimeout(i); }, [s.phase === 'loading']); // the opening screen lifts as soon as there is something behind it
  const theme = s.phase === 'app' ? s.data?.me.theme || 'dark plum' : null; useEffect(() => { if (theme) wear(theme); }, [theme]);
  useEffect(() => { window.scrollTo(0, 0); }, [s.tab]); useBack(() => set({ tab: 'today' }), s.phase === 'app' && s.tab !== 'today' && !s.sheet && !s.player);
  useEffect(() => { if (s.phase === 'app' && !s.sheet && !s.player) { const r = keepSafe(); if (r) set({ kept: r }); } }, [s.phase, !!s.sheet, !!s.player, s.data?.me.limits]);
  useEffect(() => { if (s.phase === 'app' && !s.sheet && !s.player) checkMedals(); }, [s.phase, !!s.sheet, !!s.player, s.data?.logs, s.data?.foodDays]);
  const Tab = { today: Today, week: Week, coach: Coach, food: FoodTab, progress: Progress, settings: Settings }[s.tab];
  return <>
    {s.phase === 'offline' && <div className="mx-auto grid min-h-dvh max-w-[480px] content-center gap-4 px-6 text-center"><WifiOff size={30} className="mx-auto text-dusk-500" /><h1 className="text-2xl font-bold">Can’t reach Coach</h1><p className="text-[16px] text-dusk-400">Check your connection and try again. The first setup needs to be online.</p><Btn kind="main" onClick={() => { set({ phase: 'loading' }); boot(); }}>Try again</Btn></div>}
    {s.phase === 'signin' && <SignIn />}
    {s.phase === 'onboard' && <Onboarding />}
    {s.phase === 'app' && s.data && <div className="mx-auto min-h-dvh max-w-[480px] bg-ink pt-[env(safe-area-inset-top)] sm:max-w-[600px] lg:max-w-none lg:pl-[232px]">
      <main className={cx('px-4 lg:mx-auto lg:max-w-[1120px] lg:px-8', s.tab !== 'coach' && 'pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-12 lg:pt-4')}>{!s.online && s.tab !== 'coach' && <p role="status" className="flex items-center gap-2 pt-3 text-[14px] text-amber-200"><WifiOff size={16} />Offline. {pending() ? 'Your changes are saved here and will sync.' : 'You can keep going.'}</p>}<Tab /></main>
      <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto grid max-w-[480px] grid-cols-5 sm:max-w-[600px] lg:hidden bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">{TABS.map(([id, l, I]) => <button type="button" key={id} aria-current={s.tab === id ? 'page' : undefined} onClick={() => set({ tab: id, ...(id === 'week' && s.tab !== 'week' ? { viewing: false, weekDay: null } : {}), ...(id === 'food' && s.tab !== 'food' ? { foodDay: null } : {}) })} className={cx('flex h-[68px] flex-col items-center justify-center gap-1 text-[12px] font-medium', s.tab === id ? 'text-glow-300' : 'text-dusk-400')}>{id === 'coach' ? <span className={cx('grid place-items-center rounded-full', s.tab === id ? 'navpop' : '-mt-8 ring-[5px] ring-ink')}><CoachMark size={s.tab === id ? 42 : 64} /></span> : <Icon key={s.tab === id} name={I} size={29} className={s.tab === id ? 'navpop' : 'opacity-80 saturate-[.7]'} />}{l}</button>)}</nav>
      <nav aria-label="Main" className="fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col gap-1 border-r border-edge bg-card px-3 py-6 lg:flex">{[...TABS, ['settings', 'Settings', 'gear']].map(([id, l, I]) => <button type="button" key={id} aria-current={s.tab === id ? 'page' : undefined} onClick={() => set({ tab: id, ...(id === 'week' && s.tab !== 'week' ? { viewing: false, weekDay: null } : {}), ...(id === 'food' && s.tab !== 'food' ? { foodDay: null } : {}) })} className={cx('flex min-h-14 items-center gap-3.5 rounded-2xl px-3.5 text-left text-[17px] font-medium', id === 'settings' && 'mt-auto', s.tab === id ? 'bg-soft text-glow-300' : 'text-dusk-300 hover:bg-soft/60')}><span className="grid size-9 shrink-0 place-items-center">{id === 'coach' ? <CoachMark size={38} /> : <Icon name={I} size={30} />}</span>{l}</button>)}</nav>
      {s.player && <Player date={s.player} />}
    </div>}
    <Sheets />
    {s.phase === 'app' && !s.sheet && !s.player && <MedalShow />}
    {s.toast && <div role="status" className="rise pointer-events-none fixed inset-x-0 top-[calc(0.75rem+env(safe-area-inset-top))] z-[60] flex justify-center px-4"><div className="pointer-events-auto flex min-h-12 items-center gap-1 rounded-2xl bg-paper px-4 text-[15px] font-medium text-dusk-950 shadow-xl">{s.toast.msg}{s.toast.undo && <button type="button" className="-mr-2 min-h-12 px-3 font-semibold text-glow-800" onClick={() => { s.toast.undo(); set({ toast: null }); }}>Undo</button>}</div></div>}
  </>;
}
import { get as useStoreNow } from './store.js';
createRoot(document.getElementById('root')).render(<App />);
if (!DEMO && 'serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
if (!DEMO) navigator.storage?.persist?.();
