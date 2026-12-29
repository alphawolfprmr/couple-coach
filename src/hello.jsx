// Letting the coach speak first.
import React, { useEffect, useState } from 'react';
import { CoachMark } from './clay.jsx';
import { Btn, Chip, Sheet, Toggle } from './ui.jsx';
import { DEMO, api, save, set, toast, useStore } from './store.js';
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const hour = (h) => new Date(2020, 0, 1, h).toLocaleTimeString(undefined, { hour: 'numeric' });
export async function subscribe() { // must start from a tap
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are off for Coach. You can turn them on in your phone’s settings.');
  const reg = await navigator.serviceWorker.ready; const { key } = await api('GET', 'push'); let sub = await reg.pushManager.getSubscription(); const same = sub && btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey || []))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') === key; if (sub && !same) { await sub.unsubscribe(); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }); await api('POST', 'push', { sub: sub.toJSON() });
}
export function Hello({ close }) {
  const { me } = useStore().data; const n = me.nudge || { on: false, hour: 17, cheers: true }; const [h, setH] = useState(n.hour); const [busy, setBusy] = useState(false); const ios = /iPhone|iPad/.test(navigator.userAgent); const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone; const ok = canPush();
  const on = async () => { setBusy(true); try { if (!DEMO) await subscribe(); save.me({ nudge: { ...n, on: true, hour: h } }); toast(DEMO ? 'On, in the real app' : 'I’ll be in touch'); } catch (e) { toast(e.message || 'That didn’t work on this phone.'); } setBusy(false); };
  return <Sheet title="Let your coach check in" onClose={close}><div className="space-y-5 pt-1 text-[16px] leading-relaxed text-dusk-200">
    <div className="space-y-2">{[['Ready when you are', 'Full body is ready. If today isn’t the day, just move it.'], ['How did the week feel?', 'One quick check-in and I’ll shape the week ahead.'], [`Hi ${me.name}`, 'No catching up needed. When you’re ready, we’ll start with something small.']].map(([a, b]) => <div key={a} className="flex gap-3 rounded-2xl bg-soft p-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-glow-400 text-dusk-950"><CoachMark size={36} /></span><p className="text-[15px] leading-snug"><strong className="block text-dusk-100">{a}</strong>{b}</p></div>)}</div>
    <p>A few friendly messages a week, never more than one a day or four a week. If you go quiet, I’ll say hello once, then leave you be until you’re back. Your weight, food and health never appear on your lock screen.</p>
    {!DEMO && ios && !app ? <><p className="rounded-2xl bg-soft p-4">iPhones only allow this once Coach is on your home screen. Add it there, open it from the icon, and come back here.</p><Btn kind="main" className="w-full" onClick={() => set({ sheet: { kind: 'install' } })}>Show me how</Btn></> : !DEMO && !ok ? <p className="rounded-2xl bg-soft p-4">This browser can’t receive messages. Try it on your phone, with Coach added to the home screen.</p> : <>
      <div><p className="mb-2 font-semibold text-dusk-100">What time suits you?</p><div className="grid grid-cols-4 gap-2">{[6, 7, 9, 12, 15, 17, 19, 20].map((x) => <Chip key={x} on={h === x} className="!px-1" onClick={() => { setH(x); if (n.on) save.me({ nudge: { ...n, hour: x } }); }}>{hour(x)}</Chip>)}</div></div>
      {n.on ? <><div className="flex items-center justify-between gap-3"><span>Tell me when my partner sends a cheer</span><Toggle label="Cheer notifications" on={n.cheers !== false} onChange={(v) => save.me({ nudge: { ...n, cheers: v } })} /></div>{!DEMO && <Btn className="w-full" onClick={() => api('POST', 'push/test', {}).then((r) => toast(r.sent ? 'Sent. It should arrive in a moment' : 'Nothing to send to. Turn it off and on again.')).catch((e) => toast(e.message))}>Send me a test</Btn>}<Btn kind="bare" className="w-full" onClick={() => { save.me({ nudge: { ...n, on: false } }); if (!DEMO) api('DELETE', 'push').catch(() => {}); toast('Turned off'); }}>Turn off</Btn></> : <Btn kind="main" className="w-full" busy={busy} onClick={on}>Yes, check in on me</Btn>}</>}</div></Sheet>;
}
