// Works out what someone actually needs us to be careful with, from however they said it.
// When a sentence is unclear, it stays in: being too careful is the safe mistake.
const BODY = '(?:lower |upper |left |right |both )?(?:knees?|backs?|shoulders?|hips?|wrists?|ankles?|necks?|elbows?|feet|foot)';
const COND = "pregnan\\w*|post\\s?-?partum|c-?sections?|diastasis|breast\\s?-?feeding|nursing|surger\\w+|injur\\w+|asthma|diabet\\w*|(?:high )?blood pressure(?: (?:problems?|issues?))?|hypertension|heart (?:conditions?|disease|problems?|issues?|trouble)|arthritis|hernias?|sciatica|eating disorders?|health (?:issues?|problems?|conditions?|concerns?)|medical (?:issues?|problems?|conditions?)|(?:joint )?pain";
const TROUBLE = 'problems?|issues?|pains?|trouble|injur\\w*|concerns?|complaints?';
const GOOD = 'fine|good|great|ok|okay|healthy|healed|perfect|normal|solid';
const HEDGE = /\b(still|sometimes|most(ly)?|usually|unless|if i|if it|when|except|until|as long as|flares?|acts? up|now and then|once in a while|not sure|might be|may be|could be)\b/i;
const r = (s) => new RegExp(s, 'gi');
const NUMS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, 'a couple of': 2, 'a couple': 2, couple: 2, 'a few': 3, few: 3, eighteen: 18 };
const plain = (t) => ` ${String(t || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ')} `;
// Months since they gave birth, 0 when they said so without a date, null when they didn't mention one.
export function birthMonths(text) {
  const t = plain(text).toLowerCase(); const N = "(\\d{1,2}|a couple of|a couple|a few|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|eighteen|an?)"; const months = (n, u) => { const v = /^\d/.test(n) ? +n : NUMS[n] || 1; return /^w/.test(u) ? v / 4.35 : /^y/.test(u) ? v * 12 : /^d/.test(u) ? 0 : v; };
  if (/\b(dog|cat|puppy|kitten|baby shower)\b/.test(t) && !/\b(gave birth|postpartum|had (a|my|our) baby)\b/.test(t)) return null;
  const ev = '(?:(?:had|having|delivered) (?:a |my |our |an? \\w+ )?(?:first |second |third |fourth |last |\\w+ )?(?:baby|babies|kid|child|son|daughter|twins)|gave birth|giving birth|birth|c-?section|post\\s?-?partum|baby (?:was|is))'; let m;
  if ((m = new RegExp(`${ev}[^.;]{0,30}?\\b${N}[\\s-]*(days?|weeks?|months?|years?|yrs?)\\b`).exec(t)) || (m = new RegExp(`\\b${N}[\\s-]*(days?|weeks?|months?|mos?|years?|yrs?)[\\s-]*(?:post\\s?-?partum|since (?:my|the|having|giving))`).exec(t))) return months(m[1], m[2]);
  if ((m = new RegExp(`\\b${N}[\\s-]*(week|month|mo)s?[\\s-]*old\\b`).exec(t))) return months(m[1], m[2]);
  if (/\b(new\s?born|new baby|new mom|new mum|just had (a|my|our) (\w+ )?baby|recently had (a|my|our) (\w+ )?baby|gave birth|post\s?-?partum|recent birth|diastasis)\b/.test(t) || /\b(had|having|after) (a|my|our) (\w+ )?(baby|babies|twins|c-?section)\b|\bhad twins\b/.test(t) && !/\bthinking|someday|planning|want|before having/.test(t)) return 0;
  return null;
}
// A dad with a newborn didn't give birth. Only count it when that's what they said; otherwise the app asks.
const gaveBirth = (text) => { const t = plain(text).toLowerCase(); return !/\bmy (wife|partner|girlfriend|fianc\w+)\b[^.]*\b(had|gave|having|is)\b/.test(t) && /\b(gave birth|giving birth|recent birth|post\s?-?partum|c-?section|diastasis)\b|\b(i|i've|after|since)( just| recently)? (had|having) (a|an|my|our|twins)\b/.test(t); };
export const babyNearby = (text) => !gaveBirth(text) && (birthMonths(text) ?? 99) <= 12 || /\bbaby weight\b/i.test(text);
// The parts that still matter, in their own words.
export function concernParts(text) {
  const out = []; let t = plain(text).replace(/\bnursing (school|home|degree|job|student|shift|program)\b/gi, 'work').replace(/\b(high|low) impact\b/gi, (x) => x.replace(' ', '-'));
  t = t.replace(/(\b[\w']+ )?\bback (to|in|into|on|at|then|when|from|home|up|there)\b/gi, (x, p) => (/^(my|lower|upper|bad|sore|stiff|the|tight|weak|achy|hurt)\s$/i.test(p || '') ? x : p || '')).replace(/\b(get|getting|got|be|go|going|come|coming|bounce|ease|jump|years|months|while) back\b/gi, '$1');
  for (let s of t.split(/[.!?;\n]+/)) {
    const hedge = HEDGE.test(s);
    if (!hedge) {
      s = s.replace(r(`\\b(?:no|never had(?: any)?|don'?t have(?: any)?|do not have(?: any)?|without)\\s+(?:real |major |current |known |serious |any )*${BODY}(?:(?:\\s*,\\s*(?:or |and )?|\\s+or\\s+|\\s+and\\s+)${BODY})*\\s+(?:${TROUBLE})\\b`), ' ')
        .replace(r(`\\b(?:no|don'?t have(?: any)?|never had(?: any)?)\\s+(?:real |major |current |\\w+ )?(?:${TROUBLE})\\s+(?:with|in)\\s+(?:my |the )?${BODY}(?:(?:\\s*,\\s*(?:or |and )?|\\s+or\\s+|\\s+and\\s+)(?:my )?${BODY})*`), ' ')
        .replace(r(`\\bnothing(?:'?s| is)? (?:wrong|bad|the matter) with (?:my |the )?${BODY}`), ' ')
        .replace(r(`\\b(?:my |the )?${BODY}(?:\\s+and\\s+(?:my )?${BODY})?(?:'?s|'?re)?\\s+(?:(?:is|are|feels?|has|have|been|all|totally|perfectly|completely|fully|now|really|pretty|both|just)\\s+)*(?:${GOOD})\\b(?! enough| if| for)`), (x) => (/\bnot\b/i.test(x) || !/(is|are|'s|'re|feels?|been|all)\b/i.test(x) ? x : ' '))
        .replace(r(`\\b(?:my |the )?${BODY}\\s+(?:don'?t|doesn'?t|do not|does not|never|no longer)\\s+(?:hurts?|bothers?|aches?)(?: me)?(?: at all| anymore)?`), ' ')
        .replace(r(`\\bblood pressure(?:'?s| is| has been)\\s+(?:${GOOD})\\b`), ' ')
        .replace(r(`\\b(?:not|no|don'?t have|do not have|never had|haven'?t had|without)\\s+(?:(?:any|an?|currently|known|yet|really)\\s+)*(?:${COND})(?:(?:\\s*,\\s*(?:or |and )?|\\s+or\\s+|\\s+and\\s+)(?:any )?(?:${COND}))*(?: right now| at the moment)?`), ' ')
        .replace(/\bnot (trying|planning) (to (get|become|conceive|have)|for)[^,]*/gi, ' ');
    }
    const p = s.split(/,|\bbut\b|\bthough\b|\balthough\b|\band (?=(?:my|i|i'm|i've|a|an|no|the|have|high|low|sometimes)\b)/i);
    p.forEach((x, i) => {
      const next = p[i + 1] || ''; if (!x.trim()) return;
      if (!hedge && /\b(used to|had|once)\b/i.test(x) && !/\b(replace|surger|fus|c-?section|baby|birth|eating disorder|anorex|bulim|heart|stroke|cancer)/i.test(x) && new RegExp(`^\\s*(?:it|that|they|he|she|is|are|now|all)?(?:'?s|'?re| is| are| has| have)?\\s*(?:been |all |totally |completely |fully |now )*(?:${GOOD}|gone)\\b`, 'i').test(next)) { p[i + 1] = ''; return; }
      if (/\bmy (mom|mother|dad|father|husband|wife|partner|son|daughter|sister|brother|friend|kid|dog|cat|boss|aunt|uncle|grandm\w+|grandp\w+)('s)?\b/i.test(x) && !/\b(i|i'm|i've|me)\b/i.test(x)) return;
      out.push(x.trim());
    });
  }
  return out;
}
const moved = (s) => s.trim().toLowerCase();
const WISH = /\b(tone\w*|strong\w*|strength\w*|build\w*|nice\w*|sculpt\w*|defin\w+|slim\w*|smaller|bigger|lose|losing|belly|shape\w*|firm\w*|grow|look|like|love|muscle\w*|kids?|laugh\w*)\b/i; const JOINT = new RegExp('\\b(?:knees?|backs?|shoulders?|hips?|wrists?|ankles?|necks?|elbows?)\\b', 'i');
const HURT = new RegExp(`\\b(hurts?|hurting|sore\\w*|pain\\w*|aches?|achy|aching|bad|bum|dodgy|injur\\w+|tight|stiff|surger\\w+|operation|replace\\w*|torn|tore|tear|sprain\\w*|strain\\w*|broke\\w*|weak|trouble|problems?|issues?|careful|acts? up|flares?|twinge\\w*|pinch\\w*|arthrit\\w+|herniat\\w+|bulging|slipped|cranky|funny|click\\w*|gives? out|tendon\\w*|tendin\\w+|bursitis|fracture\\w*|easy on|bother\\w*|kills? me|killing|throbs?|numb|tingl\\w+|swollen|swells?|swelling|messed up|blew out|twisted|rolled)\\b`, 'i');
const MED = /\b(pregnan\w*|expecting (a|our|my|twins|in)\b|trimester|breast\s?-?feed\w*|nursing|c-?section|diastasis|surger\w+|asthma\w*|(pre-?)?diabet\w*|insulin|blood pressure|hypertension|heart (condition|disease|problems?|issues?|trouble|attack|failure|murmur|surgery|valve)|bad heart|afib|arrhythmia|pacemaker|stroke|chest pains?|angina|faint\w*|pass(ed)? out|dizz\w+|vertigo|arthritis|eating disorder|anorexi\w*|bulimi\w*|binge|purg\w+|hernia\w*|sciatica|herniated|slipped disc|bulging disc|epilep\w+|seizures?|osteopor\w+|osteopen\w+|multiple sclerosis|lupus|fibromyalgia|chronic fatigue|long covid|cancer|chemo\w*|kidney|blood clots?|blood thinners?|prolapse\w*|pelvic floor|scoliosis|pots|ozempic|wegovy|mounjaro|zepbound|semaglutide|tirzepatide|glp-?1|trying to (get pregnant|conceive|have a baby)|ttc|concussion)\b/i;
const MOVES = [[/lunges?/i, ['lunge'], 'lunges'], [/squats?/i, ['squat'], 'squats'], [/push\s?-?ups?|press\s?-?ups?/i, ['wall_pushup', 'incline_pushup', 'knee_pushup', 'pushup'], 'push-ups'], [/planks?/i, ['incline_plank', 'plank', 'side_plank'], 'planks'], [/runn?(?:ing)?|jogg?(?:ing)?/i, ['run'], 'running'], [/dead\s?-?lifts?|rdls?/i, ['hinge'], 'deadlifts'], [/pull\s?-?ups?|chin\s?-?ups?/i, ['pull_up'], 'pull-ups'], [/jump(?:ing)?(?: jacks?)?|high-impact/i, ['step_jack', 'run'], 'jumping'], [/overhead(?: press\w*)?|shoulder press\w*/i, ['press'], 'overhead presses'], [/bird\s?-?dogs?/i, ['bird_dog'], 'bird dogs'], [/burpees?/i, [], 'burpees'], [/crunch(?:es)?|sit\s?-?ups?/i, [], 'sit-ups']];
const MOVE = MOVES.map(([x]) => x.source).join('|');
const NOPE = new RegExp(`\\b(?:hate|dislike|despise|can'?t (?:do|stand|handle)|cannot (?:do|stand)|don'?t (?:like|enjoy|want|do)|do not (?:like|enjoy|want|do)|not a fan of|avoid|never|skip|no more|no|without|not)\\s+(?:\\w+\\s+){0,3}?(?:${MOVE})\\b`, 'i'); const OKAY = /\bno (problems?|issues?|trouble)\b|\bdon'?t mind\b|\bnever (done|tried|did)\b|\bnot (just|only|bad)\b|\bno running (shoes|partner)\b/i;
export function dislikes(text) { // moves they've asked not to do
  const hit = []; let on = false; for (const p of plain(text).split(/[.!?;\n,]|\bbut\b/)) { const yes = NOPE.test(p) && !OKAY.test(p); on = yes || (on && p.trim().split(/\s+/).length <= 3); if (on) for (const m of MOVES) if (new RegExp(`\\b(?:${m[0].source})\\b`, 'i').test(p) && !hit.includes(m)) hit.push(m); if (!p.trim()) on = false; } return hit;
}
// For free text such as "tell me what you want": only sentences that really describe a limit.
export function readLimits(text) {
  const bm = gaveBirth(text) ? birthMonths(text) : null; const L = concernParts(text).filter((p) => (new RegExp(`\\b${BODY}\\b`, 'i').test(p) && HURT.test(p)) || (JOINT.test(p) && !WISH.test(p)) || (MED.test(p) && !(birthMonths(p) !== null))).map((p) => p.replace(/^(and|also|so|i have|i've got|i've)\s+/i, '').replace(/^a (?=bad|sore)/i, ''));
  if (bm !== null && bm <= 12) L.unshift(`recent birth${bm >= 1 ? `, about ${Math.round(bm)} month${Math.round(bm) === 1 ? '' : 's'} ago` : ''}`); const d = dislikes(text).map((m) => m[2]); if (d.length) L.push(`no ${d.join(', no ')}`);
  return [...new Set(L.map((x) => x.trim()).filter(Boolean))].join('. ').slice(0, 300);
}
// Everything else in the app asks this one question: what is in play?
export function flags(limits = '') {
  const t = concernParts(limits).map(moved).join('. '); const bm = birthMonths(limits); const has = (x) => x.test(t); const conceive = /\btrying (to (get pregnant|become pregnant|conceive|have a baby)|for a baby)\b|\bttc\b/.test(t); const preg = t.replace(/trying to (get|become) pregnant/g, '');
  return { t, conceive, pregnant: /pregnan|trimester|\bexpecting (a|our|my|twins|in)\b/.test(preg) || /^\s*expecting\s*$/.test(preg), birth: (bm !== null && bm <= 12) || /diastasis|prolaps/.test(t), feeding: has(/breast\s?-?feed|\bnursing\b/), eating: /\beating disorder|anorexi|bulimi|\bbinge|\bpurg/.test(plain(limits).toLowerCase().replace(/\b(no|never had an?|don'?t have an?) eating disorder/g, '')),
    heart: has(/\bheart (condition|disease|problem|issue|trouble|attack|failure|murmur|surgery|valve)|bad heart|afib|arrhythmia|pacemaker|\bstroke\b|angina/), chest: has(/chest pain|faint|pass(ed|ing)? out|blackout/), pressure: /blood pressure|hypertension/.test(t.replace(/low blood pressure/g, '')), sugar: /diabet|insulin/.test(t.replace(/pre-?\s?diabet\w*/g, '')), kidney: has(/kidney/), glp: has(/ozempic|wegovy|mounjaro|zepbound|semaglutide|tirzepatide|glp-?1/),
    asthma: has(/asthma/), surgery: has(/surger/), other: has(/epilep|seizure|osteopor|osteopen|multiple sclerosis|lupus|cancer|chemo|blood clot|blood thinner|dizz|vertigo|pots\b|long covid|chronic fatigue|concussion|prediabet|pre-diabet|low blood pressure|hernia|prolaps/) };
}
export function careNote(limits) { // what they should hear, once, in plain words
  const f = flags(limits); if (f.chest) return 'Chest pain, fainting or passing out needs a doctor before any workout, even a gentle one. Please get that checked first. If it’s happening now, call 911.';
  const n = []; if (f.heart) n.push('With a heart condition, please get your doctor’s okay before your first workout. I’ve left out hard intervals, long holds and heavy barbell work.');
  if (f.pregnant) n.push('Please check with your doctor or midwife before you start. I’ve kept you off your back, off your front and away from heavy or high-impact work.');
  else if (f.birth) n.push('Congratulations on your baby. Please get your doctor or midwife’s okay before you start, especially after a C-section. I’ve left out running, planks and heavy lifting for now.');
  if (f.sugar) n.push('Exercise can bring blood sugar down, sometimes hours later, so talk to your doctor before you start, especially if you take insulin or other diabetes medicine. Keep something sugary nearby when you train.');
  if (f.pressure && !f.heart) n.push('Exercise is usually good for blood pressure, but check with your doctor before you start. I’ve left out hard intervals, long holds and heavy barbell work. Breathe out as you lift, and don’t hold your breath.');
  if ((f.surgery || f.kidney || f.other) && !n.length) n.push('Please check with your doctor before you start, and tell them the kind of workouts you’re planning. I’ll keep things gentle until you say otherwise.');
  if (f.glp) n.push('With that medicine it’s easy to eat too little, so treat your food numbers as something to reach, not a limit. Your prescriber should know you’re starting to train.'); if (f.asthma) n.push('Keep your inhaler within reach when you train, and stop if your breathing doesn’t settle.'); return n.join('\n\n');
}
export const nothing = (t) => /^\s*(no|nope|none|nothing|nah|n\/?a|all good|i'?m (fine|good|healthy))(\s+(really|at all|that i know of|comes to mind|right now|to worry about))?[\s.!]*$/i.test(String(t || '').replace(/[’]/g, "'"));

// Things that can't wait for a clever answer. Read by rule, so the right phone number shows up even if the AI is down.
export function urgent(text) {
  const t = plain(text).toLowerCase(); const hurtSelf = /\b(want(ing|ed)? to|urges? to|thoughts? (of|about)|think(ing)? (of|about)|feel like) (hurt|harm|cut)(ting|ing)? myself\b/.exec(t); // "I don't want to hurt myself lifting" is a careful beginner, not a crisis
  if ((hurtSelf && !/\b(don'?t|do not|didn'?t|not|never|without|scared|afraid|worried|nervous)\b[^.]{0,20}$/.test(t.slice(0, hurtSelf.index)) && !/^ (some slack|a break|lifting|with|doing|at the gym|again)/.test(t.slice(hurtSelf.index + hurtSelf[0].length))) || /\b(suicid\w*|(kill|killing) myself|end(ing)? my (own )?life|(want(ing|ed)?|wish i (was|were)) (to )?(die|be dead|dead)|self[- ]?harm\w*|don'?t want to (be here|live|be alive|wake up)( anymore)?|better off without me)\b(?! laughing| at the gym| with these| on the)/.test(t)) return 'crisis';
  const c = concernParts(text).join('. ').toLowerCase().replace(/\b(no|without|never had|don'?t have|do not have|didn'?t have|not having)( any)? (chest|trouble breathing|fainting|difficulty breathing)( \w+)?/g, ' '); return /\b(chest (pain|pressure|tight\w*|hurts?)|pain in my chest|my chest (hurts|is tight|feels tight)|can'?t (breathe|catch my breath|get my breath)|(trouble|hard time|difficulty) breathing|(just |almost |nearly )?(pass(ed|ing)? out|faint(ed|ing)?|black(ed|ing) out)|(face|arm) (is|feels|went) numb|slurr\w+)\b/.test(c) ? 'heart' : null;
}
