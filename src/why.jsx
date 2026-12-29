import React, { useState } from 'react';
import { Check, ChevronDown, ExternalLink, HelpCircle, ShieldCheck } from 'lucide-react';
import { Sheet, cx } from './ui.jsx';
import { SOURCES } from '../shared/why.js';
import { strengths } from '../shared/vet.js';
const Links = ({ src }) => (src.length ? <ul className="space-y-1.5">{src.map((k) => <li key={k}><a href={SOURCES[k][1]} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-start gap-1.5 text-[14px] leading-snug underline decoration-1 underline-offset-4"><ExternalLink size={14} className="mt-0.5 shrink-0" />{SOURCES[k][0]}</a></li>)}</ul> : null);
export function Why({ why, label = 'Why this?', dark }) {
  const [on, setOn] = useState(false); if (!why) return null;
  return <div><button type="button" aria-expanded={on} onClick={() => setOn(!on)} className={cx('inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium', dark ? 'text-dusk-950' : 'text-glow-300')}><HelpCircle size={17} />{label}</button>
    {on && <div className={cx('rise space-y-2.5 rounded-3xl p-4 text-[15px] leading-relaxed', dark ? 'bg-dusk-950/10' : 'bg-soft text-dusk-100')}>{why.text.map((t, i) => <p key={i}>{t}</p>)}<Links src={why.src} /></div>}</div>;
}
export function Sources({ close }) {
  const H = ({ children }) => <h3 className="pt-2 font-head text-lg font-semibold text-dusk-100">{children}</h3>;
  return <Sheet title="Where my advice comes from" onClose={close}><div className="space-y-3 pt-1 text-[16px] leading-relaxed text-dusk-200">
    <H>From published guidance</H><p>Strength work twice a week or more, two to three sets, no need to push to your limit. Around 150 minutes of easy cardio a week, built up slowly. Earning extra weight by first doing extra reps. Slow, steady weight loss. Coming back lighter after a break.</p>
    <H>Rules of thumb</H><p>Your first weights, your calorie estimate, and the exact size of each weekly step. No study can give those numbers for one person, so I start low and follow what you log.</p>
    <H>What I left out</H><p>An automatic easy week for beginners. It’s popular, but the trial I found didn’t support it, so I only lighten a week when you tell me it’s tough or you train five or more days.</p>
    <H>What I can’t do</H><p>I’m an AI coach. No doctor or trainer has reviewed your plan, and in chat I can get things wrong. I can’t see your form, so a session or two with a real trainer is money well spent. For pain, a health condition or pregnancy, a professional comes first.</p>
    <H>Read it yourself</H><Links src={Object.keys(SOURCES)} /></div></Sheet>;
}

// Why this plan deserves some trust, made only from what's really in it.
export function PlanFacts({ plan, me, open: open0 = false }) {
  const [open, setOpen] = useState(open0); const facts = strengths(plan, me); if (!facts.length || plan.long) return null;
  return <section className="rounded-3xl bg-rest p-4 text-dusk-950"><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-3 text-left"><ShieldCheck size={24} className="shrink-0" /><span className="flex-1 font-head text-[19px] font-bold leading-tight">Why you can trust this plan</span><ChevronDown size={20} className={cx('shrink-0 transition-transform', open && 'rotate-180')} /></button>
    {open && <div className="rise space-y-3 pt-3"><ul className="space-y-3">{facts.map(([t, d]) => <li key={t} className="flex gap-3"><Check size={19} strokeWidth={3} className="mt-0.5 shrink-0" /><span><span className="block text-[16px] font-semibold leading-snug">{t}</span><span className="block text-[15px] leading-snug">{d}</span></span></li>)}</ul>
      <p className="border-t border-dusk-950/15 pt-3 text-[14px] leading-relaxed">Every plan I write goes through a fixed set of checks before you see it, so it never rests on AI alone. I’m still an AI coach, and no doctor or trainer has looked at yours. If you have a health condition, ask your doctor first.</p><Links src={['acsm26', 'cdc']} /></div>}</section>;
}
