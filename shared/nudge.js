// When the coach speaks first, and when it stays quiet. Never more than 4 messages in any 7 days,
// one a day at most, nothing private on the lock screen, and silence if someone is taking a break.
import { DAY_FULL, addDays, dayKey, daysBetween } from './planner.js';
import { isOver, planDay } from './block.js';
import { fitName, dayMinutes } from './library.js';
export const localNow = (tz, at = new Date()) => { let p; try { p = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(at); } catch { return localNow('America/New_York', at); } const g = (t) => p.find((x) => x.type === t).value; return { date: `${g('year')}-${g('month')}-${g('day')}`, hour: +g('hour') }; };
const pick = (a, seed) => a[[...seed].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7) % a.length];
export function nudge({ me, plan, over = {}, logs = {}, opened, sent = [] }, today) {
  if (!me?.onboarded || !me.nudge?.on || !plan?.startedOn || sent.some((s) => s.date === today)) return null; if (sent.filter((s) => s.date > addDays(today, -7)).length >= 4) return null;
  const last = (d) => logs[d] && (logs[d].finished || logs[d].done?.length > 0); const active = [...Object.keys(logs).filter(last), opened || plan.startedOn, plan.startedOn].sort().at(-1); const quiet = daysBetween(active, today); const say = (kind, title, body, go = 'today') => ({ kind, title, body, go });
  if (quiet >= 4) { if (sent.some((s) => s.kind === 'quiet' && s.date > active)) return null; return say('quiet', `Hi ${me.name}`, pick(['No catching up needed. When you’re ready, we’ll start with something small.', 'Life happens. Your plan is right where you left it, and I’ll ease you back in.', 'Thinking of you. Even five minutes counts, whenever you fancy it.'], today)); }
  const y = addDays(today, -1); if (logs[y]?.feel === 'tough') return say('after', 'How are you feeling?', 'Yesterday was a tough one. Tell me if anything’s sore and I’ll adjust.', 'coach');
  if (last(y) && Object.keys(logs).filter(last).length === 1) return say('first', `You did it, ${me.name}`, 'Your first workout is in the books. A bit of soreness today is normal. A gentle walk helps.');
  if (daysBetween(me.lastCheckin || plan.startedOn, today) >= 7 && !sent.some((s) => s.kind === 'checkin' && s.date > addDays(today, -5))) return say('checkin', isOver(plan, today) ? (plan.long ? 'You finished your plan' : 'You finished four weeks') : 'How did the week feel?', isOver(plan, today) ? 'Ready for the next four? Tell me how it went and I’ll build them.' : 'One quick check-in and I’ll shape the week ahead.');
  const day = fitName(over[today]) || planDay(plan, today); if (day.rest || last(today) || opened === today) return null; const m = dayMinutes(day);
  return say('today', pick(['Ready when you are', `${DAY_FULL[dayKey(today)]}’s workout`, 'A little something for today'], today), pick([`${day.title}, about ${m} minutes. Short on time? There’s a 15-minute version.`, `About ${m} minutes today. I’ll walk you through every move.`, `${day.title} is ready. If today isn’t the day, just move it.`], today + 'b'));
}
