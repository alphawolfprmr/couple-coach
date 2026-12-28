// Connecting watches and MyFitnessPal. Each one is set up once, and the page turns to "Connected" by itself.
import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { Btn, Dots, Sheet, Toggle, cx } from './ui.jsx';
import { DEMO, api, get, local, refresh, sampleWatch, save, set, toast, today, useStore } from './store.js';
import { Icon } from './clay.jsx';
import { setupLink } from '../shared/health.js';
import { targetBlock } from '../shared/planner.js';

const GARMIN = 'https://connect.garmin.com/app/settings/personalApiToken', HELPER = 'https://apps.apple.com/app/id1115567069', ANDROID = 'https://play.google.com/store/apps/details?id=com.hcwebhook.app';
const url = () => `${location.origin}/api/health-sync`;
export const isPhone = () => /iPhone/.test(navigator.userAgent);
export const ago = (at) => { const m = Math.round((Date.now() - at) / 6e4); return m < 2 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
const copy = async (t) => { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Press and hold to copy'); } };
const Row = ({ l, v }) => <div><p className="mb-1 text-[14px] text-dusk-400">{l}</p><button type="button" onClick={() => copy(v)} className="flex min-h-12 w-full items-center justify-between gap-3 break-all rounded-2xl bg-ink px-4 py-2.5 text-left font-mono text-[14px]">{v}<Copy size={18} className="shrink-0 text-glow-300" /></button></div>;
const List = ({ children }) => <ol className="list-decimal space-y-2.5 pl-5 marker:font-semibold marker:text-glow-300">{children}</ol>;
const Step = ({ n, done, title, children }) => <li className="flex gap-3.5"><span className={cx('grid size-8 shrink-0 place-items-center rounded-full font-semibold', done ? 'bg-rest text-dusk-950' : 'bg-soft text-glow-300')}>{done ? <Check size={18} strokeWidth={3} /> : n}</span><div className="min-w-0 flex-1 space-y-3 pb-1"><h3 className="pt-0.5 text-[17px] font-semibold text-white">{title}</h3>{children}</div></li>;
const Out = ({ href, children, onClick, main, done }) => <a href={href} onClick={onClick} {...(/^http/.test(href) ? { target: '_blank', rel: 'noreferrer' } : {})} className={cx('flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-[16px] font-semibold', main ? 'bg-glow-400 text-dusk-950' : 'bg-soft text-white')}><span>{children}</span>{done ? <Check size={19} className="shrink-0 text-mint" /> : <ArrowUpRight size={19} className="shrink-0" />}</a>;
const Good = ({ title = 'Connected', icon = 'shoe', children }) => { const el = useRef(); useEffect(() => { el.current?.scrollIntoView({ block: 'nearest' }); }, []); return <div ref={el} role="status" className="flex scroll-mt-4 items-center gap-3 rounded-3xl bg-rest p-4 text-dusk-950"><Icon name={icon} size={52} /><div><p className="font-head text-xl font-bold">{title}</p><p>{children}</p></div></div>; };
const More = ({ title, children }) => <details className="rounded-2xl bg-soft px-4"><summary className="min-h-12 cursor-pointer content-center text-[15px] font-medium text-dusk-200">{title}</summary><div className="space-y-4 pb-4">{children}</div></details>;
const Demo = ({ title, close, children }) => <Sheet title={title} onClose={close}><div className="space-y-4 pt-1 text-[16px] leading-relaxed text-dusk-200"><p>{children}</p><Btn kind="main" className="w-full" onClick={async () => { await sampleWatch(); await refresh(); close(); toast('Made-up watch data added to this preview'); }}>Preview it with sample watch data</Btn></div></Sheet>;

// Setting up means hopping between apps, and iPhones often reload a web app on the way back. So where they got to, and the key, are kept on this phone until it works.
function useSetup(way) {
  const [s, setS] = useState(() => { const x = local.get('setup'); return x && Date.now() - x.at < 864e5 ? x : null; }); const [busy, setBusy] = useState(false); const seen = useStore((x) => x.data.seen);
  const put = (v) => { setS(v); local.set('setup', v); };
  useEffect(() => { if (!s) return; const go = () => document.visibilityState === 'visible' && refresh(); const i = setInterval(go, 6000); document.addEventListener('visibilitychange', go); return () => { clearInterval(i); document.removeEventListener('visibilitychange', go); }; }, [!!s]);
  const start = async (more = {}) => { setBusy(true); try { const { key } = await api('POST', 'sync-key', {}); put({ key, at: Date.now(), did: [], way, ...more }); set((x) => ({ data: { ...x.data, me: { ...x.data.me, hasSync: true, hasPhone: true } } })); save.me({ syncVia: way }); } catch (e) { toast(e.message); } setBusy(false); };
  return { s: s?.way === way ? s : null, busy, start, put, did: (k) => put({ ...s, did: [...new Set([...s.did, k])] }), ok: !!s && seen > s.at, finish: () => { local.set('setup', null); setS(null); } };
}
const soFar = (data) => (data.move?.[today()]?.steps ? `${data.move[today()].steps.toLocaleString()} steps so far today.` : 'Your phone just checked in.');

export function WatchSheet({ close }) {
  const { data } = useStore(); const { me } = data; const block = targetBlock(me); const [food, setFood] = useState(!block); const app = useSetup('app'); const { s, did } = app; const [again, setAgain] = useState(false);
  if (DEMO) return <Demo title="Apple Watch and iPhone" close={close}>In the real app, this walks her through connecting her iPhone once. After that, her steps, workouts and MyFitnessPal totals arrive by themselves.</Demo>;
  const link = (k) => setupLink(k, { url: url(), key: s.key, food: s.food }); const tapped = (k) => s.did.includes(k); const on = me.hasPhone && data.seen && !s && !again;
  return <Sheet title="Apple Watch and iPhone" onClose={close}><div className="space-y-5 pt-1 text-[16px] leading-relaxed text-dusk-200">
    {on && <><Good>Last update {ago(data.seen)}. Nothing else to do.</Good><p className="text-[15px] text-dusk-300">Your iPhone can only share health data while it’s unlocked, so numbers may run a little behind.</p><Btn className="w-full" onClick={() => setAgain(true)}>Set it up again</Btn></>}
    {!on && !s && <><p>One setup brings in your steps, your watch workouts{block ? '' : ' and your MyFitnessPal totals'}. After that it runs by itself.</p>
      <p className="text-[15px] text-dusk-300">Apple doesn’t let websites read Health, so an app called Health Auto Export passes it along. Its automatic sending is a paid feature, with a 7-day free trial.</p>
      {!block && <div className="flex items-center justify-between gap-4 rounded-2xl bg-soft p-4"><span><span className="block font-semibold text-white">I use MyFitnessPal</span><span className="block text-[14px] text-dusk-300">Bring in calories and macros too</span></span><Toggle label="I use MyFitnessPal" on={food} onChange={setFood} /></div>}
      <Btn kind="main" className="w-full" busy={app.busy} onClick={() => app.start({ food })}>Start, about 3 minutes</Btn>{again && <p className="text-[14px] text-dusk-400">This replaces your current connection, so delete the old Coach entries in Health Auto Export.</p>}<Btn kind="bare" className="w-full" onClick={() => set({ sheet: { kind: 'shortcut' } })}>I’d rather do it the free way</Btn></>}
    {s && app.ok && <><Good>{soFar(data)} You’re all set.</Good><p>{s.did.includes('workouts') && s.did.includes('week') ? 'It keeps itself up to date from here.' : 'If you skipped a button in step 3, it’s worth going back for it.'}</p><Btn kind="main" className="w-full" onClick={() => { app.finish(); close(); }}>Done</Btn></>}
    {s && <ol className="space-y-6">
      {!isPhone() && <li className="rounded-2xl bg-amber-400/10 px-4 py-3 text-[15px] text-amber-100">These buttons only work on the iPhone itself. Open this page there, or use the steps at the bottom.</li>}
      <Step n="1" done={tapped('app')} title="Get the helper app"><p>Open it once, let it read your Health data, and start the free trial.</p><Out href={HELPER} main={!tapped('app')} done={tapped('app')} onClick={() => did('app')}>Health Auto Export</Out></Step>
      {s.food && <Step n="2" done={tapped('mfp')} title="Turn on one switch in MyFitnessPal"><p>In MyFitnessPal, go to More, then Apps and Devices, then Apple Health. Let it write your nutrition.</p><Btn className="w-full" onClick={() => did('mfp')}>{tapped('mfp') ? 'Done' : 'I did that'}</Btn></Step>}
      <Step n={s.food ? 3 : 2} done={['today', 'workouts', 'week'].every(tapped)} title="Tap these one at a time"><p>Each opens the helper app with everything filled in. Save it there, then come back for the next one.</p>
        {[['today', 'Today’s numbers'], ['workouts', 'Workouts'], ['week', 'Daily catch-up']].map(([k, l], i, a) => <Out key={k} href={link(k)} main={!tapped(k) && a.slice(0, i).every(([x]) => tapped(x))} done={tapped(k)} onClick={() => did(k)}>{l}</Out>)}</Step>
      {!app.ok && <li className="flex items-center gap-3 text-[15px]"><Dots />Waiting to hear from your phone. This changes by itself.</li>}
    </ol>}
    {s && !app.ok && <><More title="Buttons not working? Do it by hand"><Row l="URL" v={url()} /><Row l="Header name" v="Authorization" /><Row l="Header value. It can only send health totals" v={`Bearer ${s.key}`} />
      <List><li>In Health Auto Export, open <strong>Automations</strong>, add one, and choose <strong>REST API</strong>.</li><li>Paste the URL, and add a header with the name and value above.</li><li>Choose <strong>JSON</strong>, the period <strong>Today</strong>, and group by <strong>Day</strong>.</li><li>Pick Step Count, Apple Exercise Time, Active Energy and Walking + Running Distance.{s.food ? ' For food, add Dietary Energy, Protein, Carbohydrates and Total Fat.' : ''}</li><li>Add a second one the same way for <strong>Workouts</strong>.</li><li>Turn both on and run a manual sync.</li></List></More>
      <Btn kind="bare" className="w-full" onClick={() => app.finish()}>Start over</Btn></>}
  </div></Sheet>;
}
export function ShortcutSheet({ close }) {
  const { data } = useStore(); const cut = useSetup('shortcut'); const { s } = cut;
  return <Sheet title="The free way" onClose={close}><div className="space-y-5 pt-1 text-[16px] leading-relaxed text-dusk-200">
    {s && cut.ok && <><Good>{soFar(data)} You’re all set.</Good><Btn kind="main" className="w-full" onClick={() => { cut.finish(); close(); }}>Done</Btn></>}
    {!s ? <><p>You build a small Apple Shortcut on your iPhone. It takes about 10 minutes and is a bit fiddly. It brings in steps, exercise minutes and calories burned, but not workouts or food.</p>{data.me.hasPhone && data.seen && <p className="text-[15px] text-dusk-300">Starting this replaces your current iPhone connection.</p>}<Btn kind="main" className="w-full" busy={cut.busy} disabled={DEMO} onClick={() => cut.start()}>Start</Btn></>
      : <><div className="space-y-3 rounded-3xl bg-soft p-4"><p className="font-semibold text-white">Tap to copy these when asked</p><Row l="URL" v={url()} /><Row l="Header name" v="Authorization" /><Row l="Header value. It can only send health totals" v={`Bearer ${s.key}`} /></div>
        <List><li>Open the <strong>Shortcuts</strong> app and make a new shortcut. Name it exactly <strong>Coach Sync</strong>.</li><li>Add <strong>Find Health Samples</strong>. Set the type to Steps and Start Date to is today. Then add <strong>Calculate Statistics</strong> and choose Sum.</li><li>Do step 2 again for <strong>Exercise Minutes</strong>, and again for <strong>Active Energy</strong>.</li><li>Add <strong>Get Contents of URL</strong> and paste the URL. Tap the arrow, set Method to POST, and add the header above.</li><li>Set Request Body to JSON and add three number fields: <strong>steps</strong>, <strong>exercise_minutes</strong> and <strong>active_calories</strong>. Put the matching sum in each.</li><li>Press play and allow access. This page will say Connected.</li><li>In <strong>Automation</strong>, add <strong>App</strong>, choose an app you open every day, pick Is Opened and Run Immediately, then choose Coach Sync.</li></List>
        {!cut.ok && <p className="flex items-center gap-3 text-[15px]"><Dots />Waiting to hear from your phone…</p>}</>}
  </div></Sheet>;
}
export function GarminSheet({ close }) {
  const { data } = useStore(); const g = data.garmin; const [key, setKey] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(null); const [again, setAgain] = useState(false); const [got, setGot] = useState(null);
  if (DEMO) return <Demo title="Garmin" close={close}>In the real app, you make a key on Garmin’s site and paste it here once. Your steps and activities then arrive on their own, from any phone.</Demo>;
  const connect = async () => { setBusy(true); setErr(null); try { const r = await api('POST', 'garmin', { key }); setKey(''); setAgain(false); setGot(r); await refresh(); } catch (e) { setErr(e.message); } setBusy(false); };
  const off = async () => { try { await api('DELETE', 'garmin'); setGot(null); await refresh(); toast('Garmin disconnected'); } catch (e) { toast(e.message); } }; const bad = g?.err === 'key';
  return <Sheet title="Garmin" onClose={close}><div className="space-y-5 pt-1 text-[16px] leading-relaxed text-dusk-200">
    {g && !bad && !again ? <><Good>{got ? `Brought in ${got.days} ${got.days === 1 ? 'day' : 'days'} of steps and ${got.workouts} ${got.workouts === 1 ? 'activity' : 'activities'}.` : g.at ? `Last update ${ago(g.at)}.` : 'Your first update is on its way.'}</Good>
      <p>{g.err ? 'Garmin isn’t answering right now. I’ll keep trying.' : 'I check Garmin every hour, and again when you open the app. Your watch has to sync with Garmin Connect first.'}</p><p className="text-[15px] text-dusk-300">When your key runs out, I’ll ask you for a new one. Garmin emails you about a week before.</p><div className="grid grid-cols-2 gap-2.5"><Btn onClick={() => setAgain(true)}>Use a new key</Btn><Btn onClick={off}>Disconnect</Btn></div></>
      : <><p>{bad ? 'Your Garmin key has stopped working, most likely because it ran out. Make a new one and you’re back.' : 'Garmin lets you make a private key to your own data. It’s free, and you only do this once a year.'}</p>
        <ol className="space-y-6"><Step n="1" title="Make a key on Garmin’s site"><p>Sign in, agree to their terms, and choose <strong>1 year</strong> so you don’t have to redo it soon. Copy the key before you close the page, because it’s only shown once.</p><Out href={GARMIN} main>Open Garmin</Out></Step>
          <Step n="2" title="Paste it here"><input type="password" autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label="Garmin key" placeholder="Your Garmin key" className="field" value={key} onChange={(e) => { setKey(e.target.value.trim()); setErr(null); }} />{err && <p role="alert" className="text-[15px] text-amber-200">{err}</p>}<Btn kind="main" className="w-full" disabled={!key} busy={busy} onClick={connect}>Connect</Btn></Step></ol>
        <p className="text-[14px] text-dusk-400">The key can read your Garmin data but can’t change it. It’s kept on your own server and never shown again. Don’t paste it into the chat.</p>{g && <Btn kind="bare" className="w-full" onClick={off}>Disconnect Garmin</Btn>}</>}
  </div></Sheet>;
}
export function MfpSheet({ close }) {
  const { data } = useStore(); const { me } = data; const cut = useSetup('hc'); const { s, did } = cut; const android = me.platform === 'android'; const has = Object.values(data.food || {}).some((f) => f?.base?.src);
  return <Sheet title="MyFitnessPal" onClose={close}><div className="space-y-5 pt-1 text-[16px] leading-relaxed text-dusk-200">
    {has && !s && <Good icon="bowl">Today’s totals came in from your phone.</Good>}
    {!s && <p>Keep logging in MyFitnessPal like you always have. Your phone passes the day’s totals to me, and I never need your password.</p>}
    {!android && <Btn kind="main" className="w-full" onClick={() => set({ sheet: { kind: 'watch' } })}>{me.hasPhone && data.seen ? 'Check my iPhone connection' : 'Connect my iPhone'}</Btn>}
    {!android && <p className="text-[15px] text-dusk-300">It’s the same setup as your Apple Watch, so you only do it once.</p>}
    {android && !s && <><p className="text-[15px] text-dusk-300">Websites can’t read Android’s Health Connect, so a small app called HC Webhook passes it along.</p><Btn kind="main" className="w-full" busy={cut.busy} disabled={DEMO} onClick={() => cut.start()}>Start, about 5 minutes</Btn></>}
    {android && s && <>{cut.ok && <><Good>Your phone just checked in.</Good><Btn kind="main" className="w-full" onClick={() => { cut.finish(); close(); }}>Done</Btn></>}<ol className="space-y-6">
      <Step n="1" done={s.did.includes('mfp')} title="Turn on one switch in MyFitnessPal"><p>Go to More, then Apps and Devices, then Health Connect. Let it write your nutrition.</p><Btn className="w-full" onClick={() => did('mfp')}>{s.did.includes('mfp') ? 'Done' : 'I did that'}</Btn></Step>
      <Step n="2" done={s.did.includes('app')} title="Get the helper app"><p>Open it, tap Grant Permissions, and allow <strong>Nutrition</strong> only.</p><Out href={ANDROID} main={!s.did.includes('app')} done={s.did.includes('app')} onClick={() => did('app')}>HC Webhook</Out></Step>
      <Step n="3" title="Tell it where to send"><p>Add a webhook with this URL and header. Choose Nutrition, set the interval to 60 minutes, save, then tap Sync Now.</p><Row l="URL" v={url()} /><Row l="Header name" v="Authorization" /><Row l="Header value. It can only send health totals" v={`Bearer ${s.key}`} /></Step>
      {!cut.ok && <li className="flex items-center gap-3 text-[15px]"><Dots />Waiting to hear from your phone. This changes by itself.</li>}</ol></>}
    <div className="space-y-3 border-t border-edge pt-5"><p>Or skip all that. Tell me what you ate, or copy the day’s totals over in a few seconds.</p><Btn className="w-full" onClick={() => set({ sheet: { kind: 'food', mode: 'day' } })}>Type in today’s totals</Btn></div>
  </div></Sheet>;
}
export function Apps({ close }) {
  const { data } = useStore(); const { me, garmin: g } = data; const state = { watch: me.hasPhone && data.seen && me.syncVia !== 'hc' ? `Connected, updated ${ago(data.seen)}` : null, garmin: g ? (g.err === 'key' ? 'Needs a new key' : 'Connected') : null, sync: data.food?.[today()]?.base?.src ? 'Connected' : null };
  const rows = [me.platform !== 'android' && ['watch', 'Apple Watch', 'Steps and workouts', 'shoe'], ['garmin', 'Garmin', 'Steps and activities', 'bars'], !targetBlock(me) && ['sync', 'MyFitnessPal', 'Calories and macros', 'bowl']].filter(Boolean);
  return <Sheet title="Watch and food apps" onClose={close}><div className="space-y-2.5 pt-1">{rows.map(([k, t, sub, icon]) => <button type="button" key={k} onClick={() => set({ sheet: { kind: k } })} className="flex min-h-[76px] w-full items-center gap-3.5 rounded-3xl bg-soft px-4 py-3 text-left"><Icon name={icon} size={46} /><span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold">{t}</span><span className={cx('block text-[14px] leading-snug', state[k] && g?.err === 'key' && k === 'garmin' ? 'text-amber-200' : state[k] ? 'text-mint' : 'text-dusk-300')}>{state[k] || sub}</span></span>{state[k] ? <Check size={20} className="shrink-0 text-mint" /> : <span className="shrink-0 rounded-full bg-glow-400 px-3.5 py-2 text-[14px] font-semibold text-dusk-950">Connect</span>}</button>)}</div></Sheet>;
}
