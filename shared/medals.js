// Things worth marking. They only ever count up: no streaks, nothing about weight or eating less, and nothing earned is taken away.
import { minutesOf, volume } from './weights.js';
import { daysBetween, targetBlock } from './planner.js';
export const MEDALS = [
  ['w1', 'First one done', 'You finished your first workout. Starting is the hardest part, and you’ve done it.', 1, 'workouts'], ['w5', 'Five in', 'Five workouts. This is starting to be something you do.', 5, 'workouts'], ['w10', 'Ten strong', 'Ten workouts. Your body has noticed.', 10, 'workouts'], ['w25', 'Twenty-five', 'Twenty-five workouts. Remember how the first one felt?', 25, 'workouts'], ['w50', 'Fifty', 'Fifty workouts. You’re someone who trains.', 50, 'workouts'], ['w100', 'One hundred', 'One hundred workouts. Truly remarkable.', 100, 'workouts'],
  ['lift1', 'Half a ton', 'You’ve lifted 1,000 pounds in total. That’s about the weight of a concert grand piano.', 1000, 'pounds'], ['lift10', 'Five tons', 'You’ve lifted 10,000 pounds in total. That’s about two full-size pickup trucks.', 10000, 'pounds'],
  ['food1', 'First bite', 'You logged food for the first time. Knowing beats guessing.', 1, 'food'], ['food10', 'Ten tasty days', 'Ten days of logging food, on your own schedule.', 10, 'food'], ['time10', 'Ten hours', 'Ten hours of moving, all told. That’s time you gave yourself.', 600, 'minutes'], ['back', 'Welcome back', 'You took a break and came back. That matters more than never stopping.', 1, 'back'],
].map(([id, name, text, need, of]) => ({ id, name, text, need, of }));
export function tally(data) {
  const ds = Object.entries(data.logs || {}).filter(([, l]) => l.finished || l.done?.length > 0).sort(([a], [b]) => (a < b ? -1 : 1)); const sum = (f) => ds.reduce((s, [, l]) => s + f(l), 0);
  return { workouts: ds.filter(([, l]) => l.finished).length, pounds: sum(volume), minutes: sum(minutesOf), food: Object.keys(data.foodDays || {}).length, back: ds.some(([d], i) => i && daysBetween(ds[i - 1][0], d) >= 10) ? 1 : 0 };
}
export const shownMedals = (me) => MEDALS.filter((m) => m.of !== 'food' || !(targetBlock(me) || me.hideNumbers));
export const earned = (data) => { const t = tally(data); return shownMedals(data.me).filter((m) => t[m.of] >= m.need).map((m) => m.id); };
export function upNext(data) { const t = tally(data), have = data.me.medals || {}; const seen = new Set(); return shownMedals(data.me).filter((m) => !(m.id in have) && m.of !== 'back' && !seen.has(m.of) && seen.add(m.of)).map((m) => ({ ...m, at: t[m.of] })).sort((a, b) => b.at / b.need - a.at / a.need).slice(0, 3); }
