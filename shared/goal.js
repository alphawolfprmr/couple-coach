// Turns "lose half a pound a week" into a real, safe plan, and keeps it honest over time.
import { addDays, daysBetween, fromIso } from './planner.js';
const NUM = { half: 0.5, 'a half': 0.5, 'half a': 0.5, 'a quarter': 0.25, quarter: 0.25, a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, 'a couple': 2, 'a few': 3 };
const N = '(\\d+\\s+1\\/2|\\d*\\.?\\d+|1\\/2|½|half an?|a half|half|a quarter|quarter|a couple|a few|one|two|three|four|five|six|seven|eight|ten|twelve|fifteen|twenty|thirty|an?)';
export const toNum = (s) => { s = String(s).toLowerCase().trim(); if (s === '1/2' || s === '½' || /^half/.test(s)) return 0.5; const m = /^(\d+)\s+1\/2$/.exec(s); if (m) return +m[1] + 0.5; return NUM[s] ?? (s === 'an' ? 1 : parseFloat(s)); };
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const LB = '(?:of )?(?:a )?(lbs?|pounds?|kgs?|kilos?)';
export function readBy(t, today) {
  const rel = new RegExp(`\\b(?:in|over|within)\\s+(?:the next\\s+)?${N}\\s+(weeks?|months?)`).exec(t); if (rel) return addDays(today, Math.round(toNum(rel[1]) * (/month/.test(rel[2]) ? 30.4 : 7)));
  const m = new RegExp(`\\b(?:by|before|for|in|on)\\s+(?:the end of\\s+|my [a-z ]{3,20} in\\s+)?(${MONTHS.map((x) => x.slice(0, 3) + `(?:${x.slice(3)})?`).join('|')})\\b(?:\\s+(\\d{1,2})(?!\\d))?`).exec(t);
  if (!m) { const s = /\b(?:by|before|for|in time for)\s+(?:the |next |this )?(spring|summer|fall|autumn|winter|christmas|the holidays|new year)/.exec(t); if (!s) return null; const md = { spring: '03-31', summer: '06-21', fall: '09-22', autumn: '09-22', winter: '12-15', christmas: '12-24', 'the holidays': '12-24', 'new year': '12-31' }[s[1]]; const yy = +today.slice(0, 4); return `${yy}-${md}` <= addDays(today, 14) ? `${yy + 1}-${md}` : `${yy}-${md}`; }
  const mo = MONTHS.findIndex((x) => x.startsWith(m[1].slice(0, 3))); const now = fromIso(today); let y = now.getFullYear(); const d = +m[2] || 1; const f = (yy) => `${yy}-${String(mo + 1).padStart(2, '0')}-${String(Math.min(28, d)).padStart(2, '0')}`; return f(y) <= today ? f(y + 1) : f(y);
}
export function readAim(text = '', today) {
  const t = ` ${text.toLowerCase().replace(/[’]/g, "'")} `; const a = {}; let m;
  const against = /\b(?:don'?t|do not|not|no|never)\s+(?:\w+\s+){0,3}?(?:lose|losing|weight loss|slim)/.test(t); const lose = !against && /\b(lose|losing|lost?|drop(ping)?|shed|slim|cut|lean(er)? (out|down)|weight loss|take off|get down|(?:drop|down)[a-z ]{0,12} sizes?)\b/.test(t), gain = /\b(gain|put on|bulk|add)\b[^.]{0,24}\b(weight|lbs?|pounds?|kg|muscle|mass)\b/.test(t);
  m = new RegExp(`${N}\\s*(?:${LB})\\s*(?:a|per|each|every|\\/)\\s*(week|wk|month)`).exec(t);
  if (m) { a.rate = toNum(m[1]) * (/^k/.test(m[2]) ? 2.2 : 1) / (/month/.test(m[3]) ? 4.35 : 1); a.type = gain && !lose ? 'gain' : 'lose'; }
  else if ((m = new RegExp(`\\b(?:lose|losing|drop|shed|take off|gain|put on)\\s+(?:about |around |maybe |like |another |the last |my last )*${N}\\s*(?:-\\s*\\d+\\s*)?(?:more |extra |or so )?${LB}`).exec(t)) && toNum(m[1]) >= 2) { a.total = toNum(m[1]) * (/^k/.test(m[2]) ? 2.2 : 1); a.type = gain && !lose ? 'gain' : 'lose'; }
  if ((m = /\b(?:down to|get to|back to|reach|goal weight(?: is| of)?|(?:want to|like to|to) weigh|goal (?:of|is|was)|(?:want|like|love|hope|hoping|trying|need|goal is|aim) to be(?: back)?(?: at| to| under| down to)?|from \d{3} to|under|hit)\s+(?:about |around )?(\d{2,3})(?:\.\d)?\b(?!\s*(?:%|steps|k\b|min|cal|days|reps))/.exec(t)) && +m[1] >= 85 && +m[1] < 400 && !/\b(?:i|currently|now) weigh\s+(?:about |around )?\d/.test(t.slice(Math.max(0, m.index - 10), m.index + 20))) { a.target = +m[1]; a.type ||= gain && !lose ? 'gain' : 'lose'; }
  if (!a.type && (lose && /weight|fat|belly|inches|lean|slim|size|\blbs?\b|pounds/.test(t) || /\b(slim|lean|tone) ?(er|down|out|up)?\b/.test(t) && lose)) a.type = 'lose'; if (!a.type && gain) a.type = 'gain'; if (!a.type && /\bmaintain|stay (at|where)|keep (my|the) weight/.test(t)) a.type = 'maintain';
  if ((m = /(\d{1,2}(?:[.,]\d{3}|\.\d)?)\s*(k|thousand)?\s*steps/.exec(t))) { const n = parseFloat(m[1].replace(/,/g, '')) * (m[2] ? 1000 : 1); if (n >= 1000 && n <= 40000) a.steps = Math.round(n); }
  if ((m = /\b(5k|10k|half[- ]marathon|marathon|triathlon|wedding|vacation|reunion|race)\b/.exec(t))) a.event = m[1];
  const by = readBy(t, today); if (by && (a.type || a.event)) a.by = by;
  return Object.keys(a).length ? a : null;
}
const inches = (h) => { const m = /(\d)'(\d+)/.exec(h || ''); return m ? +m[1] * 12 + +m[2] : 0; };
export const bmi = (lb, h) => (inches(h) && lb ? (lb * 703) / inches(h) ** 2 : 0);
export const maxRate = (lb) => Math.round(Math.min(2, Math.max(0.5, (lb || 150) * 0.0075)) * 4) / 4;
const r1 = (x) => Math.round(x * 100) / 100;

// Fills in the gaps, keeps the pace safe, and explains any change.
export function settleAim(raw, me, today) {
  if (!raw) return null; const lb = parseFloat(me.weight) || 0; const a = { ...raw }; let note = '';
  if (a.type === 'lose' || a.type === 'gain') {
    const s = a.type === 'lose' ? -1 : 1; if (lb && a.total && !a.target) a.target = Math.round(lb + s * a.total); if (lb && a.target && (a.target - lb) * s <= 0) { delete a.target; delete a.total; }
    if (a.type === 'lose' && lb && inches(me.height)) { const low = Math.ceil((18.5 * inches(me.height) ** 2) / 703); if (bmi(lb, me.height) < 19) return { type: 'maintain', note: 'You’re already at the lighter end of the healthy range, so I’d rather help you feel strong and energized than lose weight. If weight is on your mind, your doctor is a good person to ask.' }; if (a.target && a.target < low) { a.target = low; note = `I set ${low} lb as the lowest point, because that’s the bottom of the healthy range for your height. `; } }
    const weeks = a.by ? daysBetween(today, a.by) / 7 : 0; if (!a.rate) a.rate = weeks > 1 && lb && a.target ? Math.abs(a.target - lb) / weeks : a.type === 'gain' ? 0.25 : 0.5;
    const cap = a.type === 'gain' ? 0.5 : maxRate(lb); if (a.rate > cap + 0.01) { note += `That pace is faster than I’d go. ${cap} lb a week is as quick as I’d want for you, and it’s far easier to keep off.`; a.rate = cap; delete a.by; } a.rate = Math.max(0.1, r1(a.rate));
    if (lb) a.start = { lb, date: today };
  }
  delete a.total; return { ...a, ...(note ? { note: note.trim() } : {}) };
}
const paceWords = (r) => ({ 0.25: 'a quarter pound', 0.5: 'half a pound', 0.75: 'three quarters of a pound', 1: 'a pound', 1.5: 'a pound and a half', 2: 'two pounds' })[r] || `${Math.round(r * 10) / 10} lb`;
export const longDate = (d) => fromIso(d).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
export function aimText(a) {
  if (!a) return ''; const by = a.by ? ` by ${longDate(a.by)}` : '';
  if (a.type === 'lose') return a.target ? `Reach ${a.target} lb, ${paceWords(a.rate)} a week` : `Lose ${paceWords(a.rate)} a week`; if (a.type === 'gain') return `Gain ${paceWords(a.rate)} a week${a.target ? `, up to ${a.target} lb` : ''}`;
  if (a.event) return `Ready for my ${a.event}${by}`; if (a.steps) return `${a.steps.toLocaleString()} steps a day`; if (a.type === 'maintain') return 'Stay steady and feel strong'; return '';
}
export const aimDate = (a, lbNow, today) => { if (!a?.target || !a.rate || !lbNow) return null; const w = Math.abs(lbNow - a.target) / a.rate; return w > 0 && w < 150 ? addDays(today, Math.ceil(w * 7)) : null; };

// ---- is it working? ----
export function pace(me, weights, today) { // lb per week, from a straight line through the last 4 weeks
  const since = me.aim?.start?.date || '0'; const pts = Object.entries(weights || {}).filter(([d]) => d >= addDays(today, -28) && d >= since && d <= today).sort(); if (pts.length < 3 || daysBetween(pts[0][0], pts.at(-1)[0]) < 13) return null;
  const xs = pts.map(([d]) => daysBetween(pts[0][0], d) / 7), ys = pts.map((p) => p[1]); const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length; return r1(xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0));
}
export function aimCheck(me, weights, foodDays, today, floor = 1400) {
  const a = me.aim; if (!a || !['lose', 'gain'].includes(a.type)) return null; const p = pace(me, weights, today); if (p === null) return { status: 'early', text: 'Weigh in about once a week and after two weeks I’ll tell you how it’s going.' };
  const want = a.type === 'lose' ? -a.rate : a.rate; const off = p - want; const now = Object.entries(weights).sort().at(-1)[1]; if (a.target && (a.type === 'lose' ? now <= a.target : now >= a.target)) return { status: 'done', text: `You’re there. ${now} lb. Let’s talk about keeping it.` };
  const say = Math.abs(p) < 0.08 ? 'holding steady' : `${p < 0 ? 'down' : 'up'} about ${Math.round(Math.abs(p) * 10) / 10} lb a week`; if (Math.abs(off) <= 0.3) return { status: 'on', p, text: `You’re ${say}. Right on pace.` };
  const t = me.targets; const slow = a.type === 'lose' ? off > 0 : off < 0; const sinceTweak = me.aimTweak ? daysBetween(me.aimTweak, today) : 99;
  if (!slow) return { status: 'fast', p, text: `You’re ${say}, faster than we planned. A little more food will help you keep your energy and your muscle.`, ...(t && sinceTweak >= 14 ? { calories: t.calories + (a.type === 'lose' ? 150 : -100) } : {}) };
  const days = Object.entries(foodDays || {}).filter(([d, f]) => d >= addDays(today, -14) && d < today && f.cal > 600); const avg = days.length >= 5 ? days.reduce((s, [, f]) => s + f.cal, 0) / days.length : 0;
  if (t && avg && a.type === 'lose' && avg > t.calories + 120) return { status: 'slow', p, text: `You’re ${say}. Your logged days average about ${Math.round(avg / 50) * 50} calories, a bit over your ${t.calories}. No need to eat less than that. Getting closer to it is plenty.` };
  if (t && a.type === 'lose' && t.calories <= floor) return { status: 'slow', p, text: `You’re ${say}. I won’t take your food any lower. A couple of extra walks a week is the better lever.` };
  return { status: 'slow', p, text: `You’re ${say}. That’s normal, bodies aren’t calculators. ${t && sinceTweak >= 14 ? 'One small nudge should do it.' : 'Let’s give it another week or two.'}`, ...(t && sinceTweak >= 14 ? { calories: t.calories + (a.type === 'lose' ? -100 : 100) } : {}) };
}
