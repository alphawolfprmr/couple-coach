// Connecting watches and MyFitnessPal. Each one is set up once, and the page turns to "Connected" by itself.
import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, ChevronRight, Copy } from 'lucide-react';
import { Btn, Chip, Dots, Sheet, Toggle, cx } from './ui.jsx';
import { DEMO, api, get, local, refresh, sampleWatch, save, set, toast, today, useStore } from './store.js';
import { Icon } from './clay.jsx';
import { setupLink } from '../shared/health.js';
import { targetBlock } from '../shared/planner.js';

const GARMIN = 'https://connect.garmin.com/app/settings/personalApiToken', HELPER = 'https://apps.apple.com/app/id1115567069', FREE = 'https://apps.apple.com/us/app/healthysync/id6776575569', ANDROID = 'https://github.com/mcnaveen/health-connect-webhook/releases/latest', PLAY = 'https://play.google.com/store/apps/details?id=com.hcwebhook.app';
const url = () => `${location.origin}/api/health-sync`;
const isPhone = () => /iPhone/.test(navigator.userAgent);
export const ago = (at) => { const m = Math.round((Date.now() - at) / 6e4); return m < 2 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
const copy = async (t) => { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Press and hold to copy'); } };
const Row = ({ l, v, hide }) => <div><p className="mb-1 text-[14px] text-dusk-400">{l}</p><button type="button" onClick={() => copy(v)} className="flex min-h-12 w-full items-center justify-between gap-3 break-all rounded-2xl bg-ink px-4 py-2.5 text-left font-mono text-[14px]">{hide ? <span>{'•'.repeat(12)}<span className="font-sans"> Tap to copy</span></span> : v}<Copy size={18} className="shrink-0 text-glow-300" /></button></div>;
const Step = ({ n, done, title, children }) => <li className="flex gap-3.5"><span className={cx('grid size-8 shrink-0 place-items-center rounded-full font-semibold', done ? 'bg-rest text-dusk-950' : 'bg-dusk-800 text-glow-300')}>{done ? <Check size={18} strokeWidth={3} /> : n}</span><div className="min-w-0 flex-1 space-y-3 pb-1"><h3 className="pt-0.5 text-[17px] font-semibold text-dusk-100">{title}</h3>{children}</div></li>;
const Out = ({ href, children, onClick, main, done }) => <a href={href} onClick={onClick} {...(/^http/.test(href) ? { target: '_blank', rel: 'noreferrer' } : {})} className={cx('flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-[16px] font-semibold', main ? 'bg-glow-400 text-dusk-950' : 'bg-soft text-dusk-100')}><span>{children}</span>{done ? <Check size={19} className="shrink-0 text-mint" /> : <ArrowUpRight size={19} className="shrink-0" />}</a>;
const Good = ({ title = 'Connected', icon = 'shoe', children }) => { const el = useRef(); useEffect(() => { el.current?.scrollIntoView({ block: 'nearest' }); }, []); return <div ref={el} role="status" className="flex scroll-mt-4 items-center gap-3 rounded-3xl bg-rest p-4 text-dusk-950"><Icon name={icon} size={52} /><div><p className="font-head text-xl font-bold">{title}</p><p>{children}</p></div></div>; };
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
  const { data } = useStore(); const { me } = data; const block = targetBlock(me); const [food, setFood] = useState(!block); const app = useSetup('free'); const { s, did } = app; const [again, setAgain] = useState(false);
  if (DEMO) return <Demo title="Apple Watch and iPhone" close={close}>In the real app, this walks her through connecting her iPhone once. After that, her steps, workouts and MyFitnessPal totals arrive by themselves, for free.</Demo>;
  const tapped = (k) => s.did.includes(k); const on = me.hasPhone && data.seen && !s && !again;
  return <Sheet title="Apple Watch and iPhone" onClose={close}><div className="space-y-5 pt-1 text-[16px] leading-relaxed text-dusk-200">
    {on && <><Good>Last update {ago(data.seen)}. Nothing else to do.</Good><p className="text-[15px] text-dusk-300">Your iPhone can only share health data while it’s unlocked, and it picks its own moments, so numbers may run a little behind. Opening the helper app updates them right away.</p><Btn className="w-full" onClick={() => setAgain(true)}>Set it up again</Btn></>}
    {!on && !s && <><p>One setup brings in your steps, your watch workouts{block ? '' : ' and what you log in MyFitnessPal'}. It’s free, and after that it runs by itself.</p>
      <p className="text-[15px] text-dusk-300">Apple doesn’t let websites read Health, so a small free app called HealthySync passes it along to your own server.</p>
      {!block && <div className="flex items-center justify-between gap-4 rounded-2xl bg-soft p-4"><span><span className="block font-semibold text-dusk-100">I use MyFitnessPal</span><span className="block text-[14px] text-dusk-300">Bring in calories and macros too</span></span><Toggle label="I use MyFitnessPal" on={food} onChange={setFood} /></div>}
      <Btn kind="main" className="w-full" busy={app.busy} onClick={() => app.start({ food })}>Start, about 5 minutes</Btn>{again && <p className="text-[14px] text-dusk-400">This replaces your current connection.</p>}<Btn kind="bare" className="w-full" onClick={() => set({ sheet: { kind: 'paidsync' } })}>Use Health Auto Export instead (paid)</Btn></>}
    {s && app.ok && <><Good>{soFar(data)}</Good><p>If HealthySync is still working, let it finish. Then you’re all set.</p>{s.food && !fed(data) && <p>No food has come in yet. It shows up after your next meal in MyFitnessPal.</p>}<Btn kind="main" className="w-full" onClick={() => { app.finish(); close(); }}>Done</Btn></>}
    {s && <ol className="space-y-6">
      {s.food && <Step n="1" done={tapped('mfp')} title="Turn on one switch in MyFitnessPal"><p>In MyFitnessPal, go to More, then Apps and Devices, then Apple Health. Let it write your nutrition.</p><Btn className="w-full" onClick={() => did('mfp')}>{tapped('mfp') ? 'Done' : 'I did that'}</Btn></Step>}
      <Step n={s.food ? 2 : 1} done={tapped('app')} title="Get the free helper app"><Out href={FREE} main={!tapped('app')} done={tapped('app')} onClick={() => did('app')}>HealthySync</Out></Step>
      <Step n={s.food ? 3 : 2} title="Paste these two in"><p>In HealthySync, tap Continue and choose <strong>My own backend</strong>. Paste these, then tap Save and Test.</p><Row l="Backend URL" v={location.origin} /><Row l="Auth token. It can only send health data" v={s.key} hide /></Step>
      <Step n={s.food ? 4 : 3} title="Pick what to send"><p>Under Activity, turn on <strong>Steps</strong> and <strong>Workouts</strong>.{s.food && <> Under Nutrition, turn on <strong>Dietary energy</strong>, <strong>protein</strong>, <strong>carbohydrates</strong> and <strong>fat</strong>.</>}</p><p>Turn everything else off, including heart rate, sleep and weight. It makes the first sync much faster.</p></Step>
      <Step n={s.food ? 5 : 4} title="Send it the first time"><p>Tap Allow Health Access and turn everything on. Then tap <strong>Keep Screen On & Sync</strong> and leave it open until it finishes.</p></Step>
      {!app.ok && <li className="flex items-center gap-3 text-[15px]"><Dots />Waiting to hear from your phone. This changes by itself.</li>}
    </ol>}
    {s && !app.ok && <Btn kind="bare" className="w-full" onClick={() => app.finish()}>Start over</Btn>}
  </div></Sheet>;
}
const fed = (data) => !!data.food?.[today()]?.base?.src;
export function PaidSheet({ close }) {
  const { data } = useStore(); const { me } = data; const block = targetBlock(me); const app = useSetup('app'); const { s, did } = app; const link = (k) => setupLink(k, { url: url(), key: s.key, food: !block }); const tapped = (k) => s.did.includes(k);
  return <Sheet title="Health Auto Export" onClose={close}><div className="space-y-5 pt-1 text-[16px] leading-relaxed text-dusk-200">
    {!s && <><p>Another app that does the same job, with less to type in. Its automatic sending is a paid feature after a 7-day trial.</p>{me.hasPhone && data.seen && <p className="text-[15px] text-dusk-300">Starting this replaces your current iPhone connection.</p>}<Btn kind="main" className="w-full" busy={app.busy} disabled={DEMO} onClick={() => app.start()}>Start</Btn><Btn kind="bare" className="w-full" onClick={() => set({ sheet: { kind: 'watch' } })}>Back to the free way</Btn></>}
    {s && app.ok && <><Good>{soFar(data)} You’re all set.</Good><Btn kind="main" className="w-full" onClick={() => { app.finish(); close(); }}>Done</Btn></>}
    {s && <ol className="space-y-6">
      <Step n="1" done={tapped('app')} title="Get the app"><p>Open it once, let it read your Health data, and start the free trial.</p><Out href={HELPER} main={!tapped('app')} done={tapped('app')} onClick={() => did('app')}>Health Auto Export</Out></Step>
      <Step n="2" done={['today', 'workouts', 'week'].every(tapped)} title="Tap these one at a time"><p>Do this on your iPhone. Each opens the app with everything filled in. Save it there, then come back for the next one.</p>
        {[['today', 'Today’s numbers'], ['workouts', 'Workouts'], ['week', 'Daily catch-up']].map(([k, l], i, a) => <Out key={k} href={link(k)} main={!tapped(k) && a.slice(0, i).every(([x]) => tapped(x))} done={tapped(k)} onClick={() => did(k)}>{l}</Out>)}</Step>
      {!block && <Step n="3" title="Using MyFitnessPal?"><p>In MyFitnessPal, go to More, then Apps and Devices, then Apple Health. Let it write your nutrition.</p></Step>}
      {!app.ok && <li className="flex items-center gap-3 text-[15px]"><Dots />Waiting to hear from your phone. This changes by itself.</li>}
    </ol>}
    {s && !app.ok && <Btn kind="bare" className="w-full" onClick={() => app.finish()}>Start over</Btn>}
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
const More = ({ title, open, children }) => <details open={open} className="rounded-3xl bg-soft px-4"><summary className="min-h-14 cursor-pointer content-center text-[16px] font-semibold text-dusk-100">{title}</summary><div className="space-y-5 pb-5 pt-1">{children}</div></details>;
export function MfpSheet({ close }) {
  const { data } = useStore(); const { me, garmin: g } = data; const cut = useSetup('hc'); const { s, did } = cut; const [phone, setPhone] = useState(me.platform || (/Android/.test(navigator.userAgent) ? 'android' : isPhone() ? 'ios' : '')); const [busy, setBusy] = useState(false); const [said, setSaid] = useState(null);
  const src = data.food?.[today()]?.base?.src; const viaGarmin = src === 'Garmin'; const pick = (p) => { setPhone(p); if (p !== me.platform) save.me({ platform: p }); };
  const check = async () => { setBusy(true); setSaid(null); try { await api('POST', 'garmin/pull', { now: true }); await refresh(); setSaid(get().data.food?.[today()]?.base?.src === 'Garmin' ? null : 'Nothing from MyFitnessPal in Garmin yet today. The link can take a while the first time, and there has to be some food logged.'); } catch (e) { setSaid(e.message); } setBusy(false); };
  return <Sheet title="MyFitnessPal" onClose={close}><div className="space-y-5 pt-1 text-[16px] leading-relaxed text-dusk-200">
    {src && !s && <Good icon="bowl">{viaGarmin ? 'Today’s calories came in through Garmin.' : 'Today’s totals came in from your phone.'}</Good>}
    <button type="button" onClick={() => set({ sheet: { kind: 'move' } })} className="flex w-full items-center gap-3 rounded-3xl bg-stretch px-4 py-3.5 text-left text-dusk-950"><span className="flex-1"><span className="block text-[17px] font-semibold">Leaving MyFitnessPal?</span><span className="block text-[15px] leading-snug">Bring your foods, meals and history over to here</span></span><ChevronRight size={20} className="shrink-0" /></button>
    <p>Or keep logging in MyFitnessPal like you always have. The totals come to me on their own, and I never need your password.</p>
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Which phone do you use?">{[['ios', 'iPhone'], ['android', 'Android']].map(([k, l]) => <Chip key={k} on={phone === k} onClick={() => pick(k)}>{l}</Chip>)}</div>
    {!phone && <p className="text-[15px] text-dusk-300">Which phone do you use?</p>}
    {phone === 'ios' && <><Btn kind="main" className="w-full" onClick={() => set({ sheet: { kind: 'watch' } })}>{me.hasPhone && data.seen ? 'Check my iPhone connection' : 'Connect my iPhone'}</Btn><p className="text-[15px] text-dusk-300">It’s free, and it’s the same setup as your Apple Watch, so you only do it once.</p></>}
    {phone === 'android' && <>
      <More title="Through Garmin: calories" open={!!g && !s}>{!g ? <><p>If you have a Garmin, this is the easy one. Connect Garmin here first, then link MyFitnessPal to it.</p><Btn kind="main" className="w-full" onClick={() => set({ sheet: { kind: 'garmin' } })}>Connect Garmin</Btn></>
        : <><p>Garmin is already connected, so there’s nothing to install. In MyFitnessPal, go to <strong>More</strong>, then <strong>Apps and Devices</strong>, choose <strong>Garmin Connect</strong>, and allow it.</p><p className="text-[15px] text-dusk-300">Garmin usually passes along calories only, without protein, carbs or fat.</p><Btn kind="main" className="w-full" busy={busy} onClick={check}>Check now</Btn>{said && <p role="status" className="text-[15px] text-dusk-300">{said}</p>}</>}</More>
      <More title="Through Android: calories and macros" open={!!s}>{!s ? <><p>A small app called HC Webhook reads what MyFitnessPal saves to Android’s Health Connect and passes it along.</p><p className="text-[15px] text-dusk-300">It’s free from its maker’s GitHub page, where you install it yourself. The Google Play version is the same thing but costs money.</p><Btn className="w-full" busy={cut.busy} disabled={DEMO} onClick={() => cut.start()}>Start, about 5 minutes</Btn></>
        : <>{cut.ok && <><Good icon="bowl">Your phone just checked in.</Good><Btn kind="main" className="w-full" onClick={() => { cut.finish(); close(); }}>Done</Btn></>}<ol className="space-y-6">
          <Step n="1" done={s.did.includes('mfp')} title="Turn on one switch in MyFitnessPal"><p>Go to More, then Apps and Devices, then Health Connect. Let it write your nutrition.</p><Btn className="w-full" onClick={() => did('mfp')}>{s.did.includes('mfp') ? 'Done' : 'I did that'}</Btn></Step>
          <Step n="2" done={s.did.includes('app')} title="Get the helper app"><p>On that page, tap the file ending in <strong>.apk</strong>. Your phone will ask if you trust installing from your browser.</p><Out href={ANDROID} main={!s.did.includes('app')} done={s.did.includes('app')} onClick={() => did('app')}>HC Webhook, free</Out><a href={PLAY} target="_blank" rel="noreferrer" className="block min-h-11 content-center text-[15px] text-dusk-300 underline underline-offset-4">Or buy it on Google Play</a></Step>
          <Step n="3" title="Tell it where to send"><p>Open it, tap Grant Permissions, and allow <strong>Nutrition</strong> only. Add a webhook with this URL and header, choose Nutrition, set the interval to 60 minutes, save, then tap Sync Now.</p><Row l="URL" v={url()} /><Row l="Header name" v="Authorization" /><Row l="Header value. It can only send health data" v={`Bearer ${s.key}`} hide /></Step>
          {!cut.ok && <li className="flex items-center gap-3 text-[15px]"><Dots />Waiting to hear from your phone. This changes by itself.</li>}</ol>{!cut.ok && <Btn kind="bare" className="w-full" onClick={() => cut.finish()}>Start over</Btn>}</>}</More></>}
    <div className="space-y-3 border-t border-edge pt-5"><p>Or skip all that. Tell me what you ate, or copy the day’s totals over in a few seconds.</p><Btn className="w-full" onClick={() => set({ sheet: { kind: 'food', mode: 'day' } })}>Type in today’s totals</Btn></div>
  </div></Sheet>;
}
export function Apps({ close }) {
  const { data } = useStore(); const { me, garmin: g } = data; const state = { watch: me.hasPhone && data.seen && me.syncVia !== 'hc' ? `Connected, updated ${ago(data.seen)}` : null, garmin: g ? (g.err === 'key' ? 'Needs a new key' : 'Connected') : null, sync: data.food?.[today()]?.base?.src ? 'Connected' : null };
  const rows = [me.platform !== 'android' && ['watch', 'Apple Watch', 'Steps and workouts', 'shoe'], ['garmin', 'Garmin', 'Steps and activities', 'bars'], !targetBlock(me) && ['sync', 'MyFitnessPal', 'Calories and macros', 'bowl']].filter(Boolean);
  return <Sheet title="Watch and food apps" onClose={close}><div className="space-y-2.5 pt-1">{rows.map(([k, t, sub, icon]) => <button type="button" key={k} onClick={() => set({ sheet: { kind: k } })} className="flex min-h-[76px] w-full items-center gap-3.5 rounded-3xl bg-soft px-4 py-3 text-left"><Icon name={icon} size={46} /><span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold">{t}</span><span className={cx('block text-[14px] leading-snug', state[k] && g?.err === 'key' && k === 'garmin' ? 'text-amber-200' : state[k] ? 'text-mint' : 'text-dusk-300')}>{state[k] || sub}</span></span>{state[k] ? <Check size={20} className="shrink-0 text-mint" /> : <span className="shrink-0 rounded-full bg-glow-400 px-3.5 py-2 text-[14px] font-semibold text-dusk-950">Connect</span>}</button>)}</div></Sheet>;
}
