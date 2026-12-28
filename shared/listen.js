// Reads the useful facts out of however someone happens to say them.
// Gemini does this better; this is the safety net, and it works with no connection.
import { noGear, readGear, readWeights } from './gear.js';
import { babyNearby, readLimits } from './limits.js';
import { DAYS } from './planner.js';
import { readAim, toNum } from './goal.js';
export const SPREAD = { 1: ['Wed'], 2: ['Mon', 'Thu'], 3: ['Mon', 'Wed', 'Fri'], 4: ['Mon', 'Tue', 'Thu', 'Sat'], 5: ['Mon', 'Tue', 'Wed', 'Fri', 'Sat'], 6: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
const FULL = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
export const readDays = (t) => [...new Set([...t.toLowerCase().matchAll(/\b(mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?s?\b/g)].map((m) => FULL[m[1].slice(0, 3)]))].sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b));
const D = '(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?s?'; const pick = (n, off) => { const ok = DAYS.filter((d) => !off.includes(d)); const k = Math.min(n, ok.length); if (SPREAD[k]?.every((d) => ok.includes(d))) return SPREAD[k]; let best = ok.slice(0, k), score = -1; const go = (from, got) => { if (got.length === k) { const ix = got.map((d) => DAYS.indexOf(d)); const gaps = ix.map((x, i) => (i + 1 < k ? ix[i + 1] - x : ix[0] + 7 - x)); const v = Math.min(...gaps); if (v > score) { score = v; best = got; } return; } for (let i = from; i < ok.length; i++) go(i + 1, [...got, ok[i]]); }; go(0, []); return best; };
// "Any day but Friday", "I work Monday to Friday", "not Sundays": which days are on, and which are off?
export function readSchedule(text = '') {
  let t = ` ${text.toLowerCase().replace(/[’]/g, "'")} `.replace(/\b(before|after|around) work\b/g, ' ').replace(/\bin the sun\b/g, ' ').replace(/\bsat\b(?! ?(and|,|or|\/|&|\.|$|works?|is|mornings?))/g, ' ').replace(/\b(don'?t work|no work|not working|have) (?=(on )?(mon|tue|wed|thu|fri|sat|sun))/g, ' free ').replace(/\bi'?m off\b/g, ' free ');
  t = t.replace(new RegExp(`\\b(${D})\\s*(?:-|–|to|through|thru|till|until)\\s*(${D})\\b`, 'g'), (x, a, b) => { const i = DAYS.indexOf(readDays(a)[0]), j = DAYS.indexOf(readDays(b)[0]); const l = []; for (let k = i; ; k = (k + 1) % 7) { l.push(DAYS[k]); if (k === j) break; } return l.join(' and '); }).replace(/\bweekdays\b/g, 'mon and tue and wed and thu and fri').replace(/\b(?:a|one|either) weekend day\b/g, 'sat').replace(/\b(?:the )?weekends?\b/g, 'sat and sun');
  const on = [], off = []; let flexible = /\b(any ?day|whenever|flexible|days? don'?t matter|doesn'?t matter|you (pick|choose|decide)|every ?day (but|except)|all days (but|except)|every ?day except)\b/.test(t), was = null;
  for (const p of t.split(/[.;,\n]|\bso\b|(?=\bbut\b|\bexcept\b|\bapart from\b|\bbesides\b|\bother than\b)|\band (?=i\b|i'm|not|never|no\b)|\b(?=not |never |can'?t |cannot )/)) {
    const d = readDays(p); if (!d.length) { was = null; continue; } const only = !p.replace(new RegExp(`\\b(?:or|and|also|on|${D})\\b`, 'g'), '').trim(); const no = only && was !== null ? was : /\b(not|never|no|can'?t|cannot|won'?t|don'?t|busy|slammed|crazy|hectic|bad|i work(?! ?-?out)|working(?! ?-?out)|at work|shifts?|church|rest|except|apart from|besides|other than)\b/.test(p) || (/^\s*but\b/.test(p) && flexible && !/works?|good|fine|free|ok/.test(p)); (no ? off : on).push(...d); was = no;
  }
  const days = [...new Set(on)].filter((d) => !off.includes(d)); return { days: DAYS.filter((d) => days.includes(d)), off: DAYS.filter((d) => off.includes(d)), flexible };
}
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70 }, ONES = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
const digits = (t) => t.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy)[\s-]+(one|two|three|four|five|six|seven|eight|nine)\b/g, (x, a, b) => TENS[a] + ONES[b]).replace(/\b(i'?m|i am|turning) (thirty|forty|fifty|sixty|seventy)\b/g, (x, a, b) => `${a} ${TENS[b]}`);
export function listen(text = '', today) {
  const t = digits(` ${text.toLowerCase().replace(/[’]/g, "'")} `); const f = {}; let m;
  if ((m = /\b(?:i'?m|i am|im|age)\s+(1[3-9]|[2-8]\d)\b(?!\s*(?:lb|pound|kg|week|month|min|%|days|and a half|'|ft|feet|foot|steps))/.exec(t) || /\b(1[3-9]|[2-8]\d)[\s-]*(?:years?[\s-]old|yrs?|y\/?o)\b/.exec(t)) && !/\b(son|daughter|kid|husband|baby|toddler)[^.,]{0,16}$/.test(t.slice(0, m.index))) f.age = m[1];
  if ((m = /\b([4-6])\s*(?:'|ft|foot|feet)\s*(\d{1,2})?/.exec(t))) f.height = `${m[1]}'${m[2] || 0}`;
  for (const w of [...t.matchAll(/\b(?:(weigh(?:ing)?(?: in at)?|weight(?: is)?|i'?m(?: at)?|currently|right now|and|at)\s+(?:about |around |now |currently |at )*)(\d{2,3}(?:\.\d)?)\s*(lbs?|pounds?|kgs?|kilos?)?/g)]) if (!f.weight && (w[3] || /weigh/.test(w[1])) && !/(want|like|goal|get|down|lose|to|dumb+b?ells?|lift)\b[^.,]{0,14}$/.test(t.slice(0, w.index)) && !/^\s*(dumb|a week|per|kettle)/.test(t.slice(w.index + w[0].length))) { const v = /^k/.test(w[3] || '') ? Math.round(+w[2] * 2.2046) : +w[2]; if (v >= 80 && v < 600) f.weight = String(v); }
  if (/\b(never (really )?(worked|exercised)|beginner|just starting|start(ing)? (out|over|from scratch)|new to (this|working|exercise)|out of shape|haven'?t (worked|exercised)|couch|first time)\b/.test(t)) f.experience = 'Just starting out';
  else if (/\b(\d|four|five|six) (days|times) a week (already|right now|currently)|train regularly|experienced|been (lifting|running|training) for|marathoner\b/.test(t)) f.experience = 'Experienced / train regularly'; else if (/\b(used to (work ?out|lift|run|go|play)|on and off|some experience|here and there|off and on)\b/.test(t)) f.experience = 'Some experience';
  if (!f.weight && (m = /\b[4-6]\s*(?:'|ft|foot|feet)\s*\d{0,2}"?(?: tall)?[\s,]*(?:and |at |about |around )*(\d{3})(?:ish)?\b(?! (?:steps|cal))/.exec(t)) && +m[1] >= 80 && +m[1] < 600) f.weight = m[1];
  const sc = readSchedule(t); m = /\b(two|three|four|five|six|[2-6]|a couple|a few)(?:\s*(?:-|to|or)\s*(\d|two|three|four|five|six))?\s*(?:days?|times|x|workouts|sessions)\s*(?:a|per|each|\/)\s*week/.exec(t); const count = m ? toNum(m[1]) : 0;
  if (sc.days.length) f.trainDays = sc.days; else if (sc.off.length && sc.off.length < 6 || sc.flexible || count) f.trainDays = pick(count || 3, sc.off);
  if ((m = /\b(\d{2})(?:\s*(?:-|to)\s*(\d{2}))?[\s-]*(?:min(?:ute)?s?)\b(?! (?:away|from|drive|commute|walk to|walk from|car))/.exec(t))) f.minutes = Math.min(120, Math.max(10, +m[1])); else if (/\bhalf (?:an |a )?hour\b/.test(t)) f.minutes = 30; else if (/\b(an|one|1) hour\b/.test(t)) f.minutes = 60;
  const gear = readGear(t); if (gear.length) f.equipment = gear; else if (noGear(t)) f.equipment = [];
  if ((m = /((?:\d{1,2}(?:\.5)?\s*(?:,|and|&|\/|-|to)?\s*)+)(?:lbs?|pounds?|pounders?)?\s*(?:dumb+b?ells|weights)/.exec(t)) || (m = /dumb+b?ells?\s*(?:in|of|are|:|\()?\s*((?:\d{1,2}(?:\.5)?\s*(?:,|and|&|\/)?\s*)+)\s*(?:lbs?|pounds?)/.exec(t))) { const w = readWeights(m[1]); if (w.length) { f.dumbbells = w.join(', '); f.equipment = [...new Set([...(f.equipment || []), 'dumbbells'])]; } }
  const lim = readLimits(text); if (lim) f.limits = lim; else if (/\b(no (injuries|issues|health|knee|back|problems|limitations|medical)|nothing (hurts|wrong)|totally healthy|(knees?|back) (is|are) (fine|good|ok))\b/.test(t) && !/\b(most|usually|sometimes|unless|if|when)\b/.test(t)) f.limits = '';
  if (babyNearby(text)) { f.baby = true; if (f.limits === '') delete f.limits; }
  const aim = readAim(text, today); if (aim) f.aim = aim; return f;
}
// Things people say to a coach in the middle of a normal day.
export function hear(text = '', today) {
  const t = ` ${text.toLowerCase().replace(/[’]/g, "'")} `; const a = {}; let m; const DAYWORD = /\b(?:(?:to|on|for|until|till)\s+)?(tomorrow|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\b/;
  if ((m = /\b(?:i )?(?:weigh(?:ed)?(?: in)?(?: at)?|scale (?:said|says)|weight (?:is|was|today))[^\d]{0,14}(\d{2,3}(?:\.\d)?)\b/.exec(t)) && +m[1] >= 80 && +m[1] < 600 && !/goal|want|get to|like to/.test(t)) a.log_weight = +m[1];
  if ((m = /(\d{1,2}[,.]?\d{3}|\d{1,2}(?:\.\d)?k)\s*steps/.exec(t)) && /\b(walked|did|got|had|hit)\b/.test(t)) a.log_steps = /k$/.test(m[1]) ? parseFloat(m[1]) * 1000 : +m[1].replace(/[,.]/g, '');
  if (/\b(move|do|push|reschedule|switch|swap)\b[^.]{0,30}\b(workout|today|it|this|session)\b/.test(t) && (m = DAYWORD.exec(t))) a.move_to = m[1] === 'tomorrow' ? 'tomorrow' : FULL[m[1].slice(0, 3)];
  else if (/\b(short on time|no time|only have (?:10|15|ten|fifteen)|super busy|quick (?:one|workout|version)|shorter|15[- ]min|exhausted|so tired|low energy|wiped)\b/.test(t) && !/every|always|week/.test(t)) a.today = 'short'; else if (/\b(skip today|can'?t (?:work ?out|do it|make it) today|day off today|rest today|(?:i'?m|feeling) sick)\b/.test(t)) a.today = 'rest';
  const aim = /\b(goal|want|aim|like to|trying|hoping|lose|gain|instead)\b/.test(t) && !a.log_weight ? readAim(text, today) : null; if (aim) a.aim = aim; return a;
}
