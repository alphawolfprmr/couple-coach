// What to say to the coach, chosen for the moment, so nobody has to face an empty box.
import { PlanFacts } from './why.jsx';
import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Btn, Sheet } from './ui.jsx';
import { coachOn, dayFor, isDone, logFor, set, today, useStore } from './store.js';
import { DAY_FULL, addDays, dayKey, targetBlock } from '../shared/planner.js';
import { raceLeft, weekMiles } from '../shared/race.js';
import { NAMES, clampWeek, isOver, weekIndex, weekName } from '../shared/block.js';
import { dayMinutes, leftOut } from '../shared/library.js';
import { aimText } from '../shared/goal.js';
const say = (label, text = label) => ({ label, text }), start = (label, draft) => ({ label, draft }), open = (label, kind) => ({ label, sheet: { kind, date: today() } });
export function prompts(s) {
  const { data } = s; const t = today(), day = dayFor(data, t), log = logFor(data, t, day), done = isDone(log, day), eats = !targetBlock(data.me); const evening = new Date().getHours() >= 15; const hurt = open('Something hurts', 'hurt');
  if (!coachOn(s)) return [...(!day.rest && !done ? [say('I’m short on time', 'I’m short on time today, only have 15 minutes')] : []), hurt, say('Give me a new plan')]; // only what works without Gemini
  const meal = say(evening ? 'What’s for dinner?' : 'What should I eat?', eats && data.me.targets ? `Suggest ${evening ? 'a dinner' : 'something to eat'} that fits what I have left today.` : `Suggest an easy, healthy ${evening ? 'dinner' : 'meal'} for today.`);
  if (done) return [say('How did I do?', 'I finished today’s workout. How did I do?'), meal, say('What’s next?', 'What’s coming up next in my plan?')];
  if (day.rest) return [say('Can I do something today?', 'It’s a rest day. Is there something light I could do today?'), meal, start('Change something', 'I’d like to change something this week. ')];
  if (!Object.keys(data.logs).length) return [say('I’m a bit nervous', 'I’m a bit nervous about starting. What should I expect today?'), say('Why this workout?', 'Why did you pick today’s workout for me?'), say('What do sets and reps mean?', 'What do sets and reps mean? Explain it like I’m brand new.'), hurt];
  return [meal, say('I’m short on time', 'I’m short on time today, only have 15 minutes'), say('I’m not feeling it', 'I’m really not feeling it today. What should I do?'), hurt];
}
export const openers = (s) => [say('How does my plan work?', `Walk me through my ${s.data.plan?.long ? '' : 'four-week '}plan. How does it get me to my goal?`), ...prompts(s).filter((p) => p.text && p.label !== 'Why this workout?').slice(0, 2), start('There’s something you should know about me', 'Something you should know about me: ')];
export const ask = (p) => (p.sheet ? set({ sheet: p.sheet }) : set({ tab: 'coach', ...(p.draft ? { coachDraft: p.draft } : { coachSend: p.text }) }));
export function nextUp(data) { const t = today(); for (let i = 0; i < 7; i++) { const d = addDays(t, i), day = dayFor(data, d); if (!day.rest && !(i === 0 && isDone(logFor(data, d, day), day))) return { day, when: i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAY_FULL[dayKey(d)] }; } return null; }
export const weekLine = (data) => (data.plan?.long ? (isOver(data.plan, today()) ? 'Plan finished' : raceLeft(data.plan, today()) || `${weekMiles(data.plan.weeks[clampWeek(data.plan, today())])} miles this week`) : weekIndex(data.plan, today()) > 3 ? 'Four weeks done' : `Week ${clampWeek(data.plan, today()) + 1} of 4`);
export function GamePlan({ close }) { // everything the coach is working from, in one place
  const { data } = useStore(); const { me } = data; const n = nextUp(data); const go = (p) => () => set({ sheet: null, ...p }); const out = leftOut(me.limits);
  const rows = [['What you want', aimText(me.aim) || me.goal || 'Feel good and stay active', '', { sheet: { kind: 'about', open: 'goal' } }], ['Where you are', data.plan?.long ? `${weekName(data.plan, me, clampWeek(data.plan, today()))}. ${weekLine(data)}` : `${weekLine(data)}${weekIndex(data.plan, today()) > 3 ? '' : `: ${NAMES(me)[clampWeek(data.plan, today())].toLowerCase()}`}`, data.plan?.long ? 'See every week to come' : 'It builds a little each week. See the whole month.', { tab: 'week', viewing: false, month: true }], ...(n ? [['What’s next', `${n.day.title}, ${n.when}`, `About ${dayMinutes(n.day)} minutes`, { tab: 'week', viewing: false }]] : []), ...(!targetBlock(me) && !me.hideNumbers && me.targets ? [['What you eat', `${me.targets.calories.toLocaleString()} calories, ${me.targets.protein} g protein`, data.plan?.base ? 'Your average day. Long runs get more' : 'Your target for each day', { tab: 'food' }]] : []), ['Careful with', (me.limits || 'Nothing right now').replace(/^\w/, (c) => c.toUpperCase()), out && `I’m leaving out ${out}.`, { sheet: { kind: 'about', open: 'care' } }], ['What I remember', 'Things you’ve told me', 'See it, or make me forget', { sheet: { kind: 'memory' } }]];
  return <Sheet title="Your plan with Coach" onClose={close} foot={<Btn kind="main" className="w-full" onClick={go({ tab: 'coach', coachDraft: 'I’d like to change something. ' })}>Tell me what to change</Btn>}><PlanFacts plan={data.plan} me={me} /><div className="mt-2 divide-y divide-edge">{rows.map(([l, v, sub, p]) => <button type="button" key={l} onClick={go(p)} className="flex min-h-16 w-full items-center gap-3 py-3 text-left"><span className="min-w-0 flex-1"><span className="block text-[14px] text-dusk-400">{l}</span><span className="line-clamp-3 text-[17px] font-semibold leading-snug">{v}</span>{sub && <span className="block text-[14px] text-dusk-300">{sub}</span>}</span><ChevronRight size={19} className="shrink-0 text-dusk-500" /></button>)}</div></Sheet>;
}
