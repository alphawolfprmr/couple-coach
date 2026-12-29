import React, { useState } from 'react';
import { Check, Undo2 } from 'lucide-react';
import { Btn } from './ui.jsx';
import { save, toast, today, useStore } from './store.js';
import { CAL_FLOOR, shapeTargets } from '../shared/planner.js';
import { aimCheck, aimDate, aimText, longDate } from '../shared/goal.js';
export function DidIt({ d }) { const [off, setOff] = useState(false); if (d.note) return <p className="mt-2 rounded-2xl bg-soft px-3.5 py-2.5 text-[15px] leading-snug text-dusk-200">{d.text}</p>; return <div className="mt-2 flex min-h-11 w-fit max-w-full items-center gap-2 rounded-2xl bg-rest py-1 pl-3.5 pr-3.5 text-[15px] font-medium text-dusk-950"><Check size={17} strokeWidth={3} className="shrink-0" /><span className="min-w-0">{off ? 'Undone' : d.text}</span>{d.undo && !off && <button type="button" className="-mr-2 flex min-h-11 items-center gap-1 px-2 underline underline-offset-4" onClick={() => { d.undo(); setOff(true); }}><Undo2 size={16} />Undo</button>}</div>; }
export function AimCard({ m, data }) {
  const [used, setUsed] = useState(false); const { note, ...a } = m.aim; const t = m.targets; const when = aimDate(a, a.start?.lb, today());
  return <div className="mt-3 space-y-3 rounded-[28px] bg-stretch p-5 text-dusk-950"><h3 className="text-2xl font-bold leading-tight">{aimText(a)}</h3><div className="space-y-1 text-[16px] leading-relaxed">{note && <p>{note}</p>}{when && <p>At that pace you’d be there around <strong>{longDate(when)}</strong>.</p>}{t && !data.me.hideNumbers && <p>To get there: about <strong>{t.calories.toLocaleString()} calories</strong> a day, with <strong>{t.protein} g</strong> of protein.</p>}{t?.rationale && !data.me.hideNumbers && <p className="text-[15px]">{t.rationale}</p>}</div>
    <Btn kind="dark" className="w-full" disabled={used} onClick={() => { const { aim, targets } = data.me; save.me({ aim: a, aimTweak: today(), ...(t ? { targets: t } : {}) }); setUsed(true); toast('That’s your goal now', () => { save.me({ aim: aim || null, targets }); setUsed(false); }); }}>{used ? 'This is your goal' : 'Make this my goal'}</Btn></div>;
}
// The goal in her words, with an honest read on how it's going.
export function GoalCard({ onTalk }) {
  const { data } = useStore(); const { me } = data; const line = aimText(me.aim); const c = !me.hideWeight && aimCheck(me, data.weights, data.foodDays, today());
  if (!line) return <button type="button" onClick={onTalk} className="w-full rounded-[28px] bg-stretch p-5 text-left text-dusk-950"><span className="block font-head text-xl font-bold">What would you love to change?</span><span className="mt-1 block text-[15px] leading-snug">Just say it, like “lose half a pound a week” or “keep up with my kids”. I’ll work out the rest.</span></button>;
  return <div className="space-y-3 rounded-[28px] bg-stretch p-5 text-dusk-950"><div><p className="text-[14px] font-medium">Your goal</p><h2 className="text-2xl font-bold leading-tight">{line}</h2>{c && <p className="mt-1.5 text-[16px] leading-relaxed">{c.text}</p>}</div>
    {c?.calories && !me.hideNumbers && me.targets ? <Btn kind="dark" className="w-full" onClick={() => { const old = me.targets, tw = me.aimTweak; save.me({ targets: shapeTargets({ calories: c.calories, protein: old.protein }), aimTweak: today() }); toast('Adjusted', () => save.me({ targets: old, aimTweak: tw || '' })); }}>Adjust to {Math.max(CAL_FLOOR, c.calories).toLocaleString()} calories a day</Btn> : null}
    <button type="button" onClick={onTalk} className="min-h-11 text-[15px] font-semibold underline underline-offset-4">Talk about my goal</button></div>;
}
