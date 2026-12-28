// Plain reasons, with where they come from. If something is only a rule of thumb, it says so.
import { BY_ID, avoidGroups, matchByName } from './library.js';
import { CAL_FLOOR, isRunner, level, upkeep } from './planner.js';
import { lightLast } from './block.js';
export const SOURCES = {
  acsm26: ['American College of Sports Medicine, 2026 strength training guidance (summary, University of Georgia)', 'https://site.extension.uga.edu/diabetes/2026/04/acsm-releases-updated-guidelines-on-resistance-training-for-healthy-adults/'],
  acsm09: ['American College of Sports Medicine, how to progress strength training (2009)', 'https://pubmed.ncbi.nlm.nih.gov/19204579/'],
  cdc: ['CDC, how much activity adults need', 'https://www.cdc.gov/physical-activity-basics/guidelines/adults.html'],
  start: ['US health.gov, get active', 'https://odphp.health.gov/myhealthfinder/HealthTopics/Category/health-conditions-and-diseases/diabetes/get-active'],
  loss: ['CDC, steps for losing weight', 'https://www.cdc.gov/healthyweight/losing_weight/index.html'],
  protein: ['Review of protein and lean mass, 2020', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7231581'],
  steps: ['Daily steps and health, Lancet Public Health, 2025', 'https://pubmed.ncbi.nlm.nih.gov/40713949/'],
  breaks: ['Taking a break from strength training, 2024 trial', 'https://pubmed.ncbi.nlm.nih.gov/39364857/'],
  deload: ['One-week training break, 2024 trial', 'https://pubmed.ncbi.nlm.nih.gov/38274324/'],
  safe: ['Harvard Health, tips for exercising safely', 'https://www.health.harvard.edu/staying-healthy/10-tips-for-exercising-safely/'],
};
const JOB = { squat: 'Squats train the muscles you use to stand up, climb stairs and lift kids.', lunge: 'One leg at a time builds balance as well as strength.', hinge: 'Hinging teaches you to pick things up with your hips instead of your back.', glutes: 'Strong glutes take work off your lower back and knees.', push: 'This covers your chest, shoulders and the backs of your arms in one move.', press: 'Pressing overhead keeps your shoulders strong for shelves, suitcases and car seats.', pull: 'Pulling balances all the reaching forward we do, and helps your posture.', core: 'A steady middle protects your back in everything else.', arms: 'A small extra for your arms after the big moves are done.', calves: 'Calves help with walking, stairs and ankle stability.', warmup: 'A few easy minutes get your joints and heart ready.', walk: 'Easy cardio counts toward the 150 minutes a week that health guidelines suggest, and it’s gentle to recover from.', run: 'Running builds your heart and legs. Most of it should feel easy.', mobility: 'Gentle movement to finish. It should only ever feel nice.' };
export function whyMove(ex, me) {
  const x = BY_ID[ex.lib] || matchByName(ex.name); if (!x.a) return null; const out = [JOB[x.g]]; const src = [];
  if (!['warmup', 'mobility', 'walk', 'run'].includes(x.g)) { out.push(`Working every major muscle group at least twice a week is the standard advice, and this is part of that. ${ex.sets >= 2 ? `${ex.sets} sets is in the range that works` : 'One set is a light start'}, and you never need to push until you can’t do another rep.`); src.push('acsm26', 'cdc'); if (ex.reps >= 8 && ex.reps <= 12) src.push('acsm09'); } else if (x.g === 'walk' || x.g === 'run') src.push('cdc');
  const mine = []; if (x.e.length) mine.push('you have the equipment'); if (x.lv === 1 && level(me) === 1) mine.push('it’s a friendly version for someone starting out'); if (me.limits && avoidGroups(me.limits).size) mine.push(`it steers clear of what you told me about (${me.limits.toLowerCase().slice(0, 60)})`); if (x.g === 'run' && isRunner(me)) mine.push('running is your goal');
  if (mine.length) out.push(`I picked this one for you because ${mine.join(', and ')}.`); return { text: out, src };
}
export function whyWeight(ex, sug) {
  if (!sug?.last) return { text: ['There’s no research that gives the perfect first weight for one person, so this is a careful rule of thumb from your body weight and experience, rounded down on purpose.', 'Use it to find your real number: you should finish the set feeling you could have done about 3 more. If not, change it. I’ll go by what you type in.'], src: [] };
  return { text: ['I go by what you actually lifted. The guideline is to earn more weight by first doing an extra rep or two with the weight you have, so I add reps before I add weight.', 'When a jump in weight is a big one, I drop the reps for a while so it stays doable.'], src: ['acsm09'] };
}
export function whyFood(me) {
  const t = me.targets; if (!t) return null; const a = me.aim; const burn = Math.round(upkeep(me) / 50) * 50; const out = [`I estimate you burn about ${burn.toLocaleString()} calories a day, from ${[me.weight && 'your weight', me.height && 'height', me.age && 'age'].filter(Boolean).join(', ') || 'a typical adult, since I don’t know your weight'} and how often you train. Estimates like this can be off by a few hundred, which is why I check it against your real weigh-ins.`]; const src = ['protein'];
  if (a?.type === 'lose') { out.push(`You asked to lose ${a.rate === 0.5 ? 'half a pound' : `${a.rate} lb`} a week. A pound is roughly 3,500 calories, so that’s about ${Math.round((a.rate * 500) / 10) * 10} fewer a day. Slow, steady loss is more likely to stay off. I never go under ${CAL_FLOOR.toLocaleString()}.`); src.unshift('loss'); }
  out.push(`${t.protein} g of protein is above the basic minimum. That helps you hold on to muscle${a?.type === 'lose' ? ' while you lose weight' : ' as you train'}.`); return { text: out, src };
}
export const whyPlan = (me) => { const n = (me.trainDays || []).length; const light = lightLast(me); return { text: [`You told me ${n} days and about ${me.minutes || 30} minutes, so everything fits inside that.`, 'Each week adds a little: a rep, a few seconds, or a couple of minutes. Starting slowly and adding bit by bit is the official advice for anyone getting active.', light ? 'Week four is lighter because you train five or more days. The evidence for lighter weeks is mixed, so I only plan one for people training that much.' : 'Week four repeats week three instead of dropping off. Planned easy weeks are popular, but in a 2024 trial a week off didn’t help and slightly slowed strength gains. If you tell me it’s tough, I’ll make the next week lighter.'], src: ['start', 'cdc', 'acsm26', 'deload'] }; };
export const WHY_STEPS = { text: ['Your goal sits just above your own recent average, so it’s always within reach.', 'I stop raising it around 8,000. In a big 2025 review, most of the health benefit had arrived by about 7,000 steps a day.'], src: ['steps'] };
export const WHY_BREAK = { text: ['Time off costs less than people fear. In a 2024 trial, beginners who stopped for ten weeks were back to their old strength within about five weeks of restarting.', 'Coming back a little lighter, with fewer sets, is the usual safe advice.'], src: ['breaks', 'safe'] };
