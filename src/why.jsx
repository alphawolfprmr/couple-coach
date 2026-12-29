import React, { useState } from 'react';
import { ExternalLink, HelpCircle } from 'lucide-react';
import { Sheet, cx } from './ui.jsx';
import { SOURCES } from '../shared/why.js';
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
