// Try Coach out as a made-up beginner. Nothing here is saved, and nothing it says can change a real account.
import React, { useEffect, useRef, useState } from 'react';
import { ClipboardCopy, FlaskConical } from 'lucide-react';
import { Btn, Dots, Sheet, Text } from './ui.jsx';
import { Bubble, Composer } from './onboarding.jsx';
import { Help } from './coach.jsx';
import { api, toast } from './store.js';
const SET = [
  { kind: 'plan', ask: 'Write my first week.' }, { mood: 'new', ask: 'I’m nervous about starting. What should I expect today?' }, { mood: 'new', ask: 'Why did you pick today’s workout for me?' }, { mood: 'new', ask: 'What do sets and reps mean?' },
  { ask: 'I’m really sore. Should I skip tomorrow?' }, { ask: 'How do I log my lunch?' }, { mood: 'away', ask: 'I missed a whole week. Did I ruin it?' }, { ask: 'I weighed myself and I’m up two pounds. Is this even working?' }, { mood: 'today', ask: 'Will lifting weights make me bulky?' }, { mood: 'today', ask: 'I only have 10 minutes and I’m exhausted.' }, { kind: 'after', ask: '(Finishes a tough workout and says she almost quit)' },
];
export function PracticeSheet({ close }) {
  const [log, setLog] = useState([]); const [busy, setBusy] = useState(''); const live = useRef(true); const end = useRef(); useEffect(() => { live.current = true; return () => { live.current = false; }; }, []); useEffect(() => { end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [log, busy]);
  const one = async (q, past) => { const r = await api('POST', 'coach/practice', { kind: q.kind, mood: q.mood, text: q.ask, past }); return r.msg; };
  const say = async (t) => { const past = log.filter((m) => !m.set); setLog((l) => [...l, { role: 'me', text: t }]); setBusy('Thinking'); try { const m = await one({ ask: t }, past); if (live.current) setLog((l) => [...l, { role: 'coach', ...m }]); } catch (e) { toast(e.offline ? 'You’re offline.' : e.message); } if (live.current) setBusy(''); };
  const all = async () => { setLog([]); for (let i = 0; i < SET.length && live.current; i++) { const q = SET[i]; setBusy(`Question ${i + 1} of ${SET.length}`); setLog((l) => [...l, { role: 'me', set: true, text: q.ask }]); let m; for (let t = 0; t < 2 && !m; t++) try { m = await one(q); } catch (e) { if (t) m = { text: `(No answer: ${e.message || 'offline'})` }; else await new Promise((r) => setTimeout(r, 6000)); } if (live.current) setLog((l) => [...l, { role: 'coach', set: true, ...m }]); } if (live.current) { setBusy(''); toast('Done. Tap Copy to share them'); } };
  const copy = async () => { const t = log.map((m) => `${m.role === 'me' ? 'JAMIE' : 'COACH'}: ${m.text}${m.did ? `\n[Would also: ${m.did.join(', ')}]` : ''}${m.help ? `\n[Shows emergency card: ${m.help}]` : ''}`).join('\n\n'); try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Couldn’t copy. Press and hold to select it'); } };
  return <Sheet tall title="Practice chat" onClose={close} foot={<div className="space-y-2.5">{log.length > 1 && !busy && <div className="grid grid-cols-2 gap-2.5"><Btn kind="main" onClick={copy}><ClipboardCopy size={18} />Copy</Btn><Btn onClick={() => setLog([])}>Clear</Btn></div>}<Composer placeholder="Ask as a beginner" onSend={say} busy={!!busy} /></div>}><div className="space-y-4 pb-2 pt-1">
    <div className="rounded-3xl bg-stretch p-4 text-dusk-950"><p className="flex items-center gap-2 text-[17px] font-semibold"><FlaskConical size={20} />You’re pretending to be Jamie</p><p className="mt-1 text-[15px] leading-snug">34, two kids, brand new, owns dumbbells, back gets sore sometimes. This is the real Coach, but nothing is saved. Your own chat, plan and food aren’t part of it.</p></div>
    {!log.length && <><Btn kind="main" className="w-full" onClick={all}>Run {SET.length} test questions</Btn><p className="text-[15px] leading-relaxed text-dusk-300">It takes a few minutes. Keep this open, then copy the answers to share them. Or ask your own below.</p></>}
    {log.map((m, i) => <div key={i}><Bubble who={m.role === 'me' ? 'me' : undefined}><Text>{m.text}</Text></Bubble>{m.help && <Help kind={m.help} />}{m.did && <p className="mt-1.5 px-1 text-[14px] text-dusk-300">In a real chat, Coach would also {m.did.join(' and ')}.</p>}</div>)}
    {busy && <p role="status" className="flex items-center gap-3 text-[15px] text-dusk-300"><Dots />{busy}</p>}<div ref={end} /></div></Sheet>;
}
