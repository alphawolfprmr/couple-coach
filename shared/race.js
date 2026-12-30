// A plan someone brings with them. What's written is kept exactly: same dates, distances and words.
// Weeks nobody wrote out are filled from the roadmap by fixed rules, so the mileage is never an AI's guess.
import { estMiles, make, uid } from './library.js';
import { DAYS, REST, addDays, dayKey, daysBetween, fromIso, iso, weekStart } from './planner.js';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const p2 = (n) => String(n).padStart(2, '0'); const n1 = (x) => Math.round(x * 10) / 10;
const real = (y, m, d) => { const s = `${y}-${p2(m)}-${p2(d)}`; return m >= 1 && m <= 12 && d >= 1 && d <= 31 && iso(fromIso(s)) === s ? s : null; };
const monthOf = (t) => MONTHS.indexOf(String(t).slice(0, 3).toLowerCase()) + 1;
const nearYear = (m, d, near) => { const y = +near.slice(0, 4); return [y - 1, y, y + 1].map((v) => real(v, m, d)).filter(Boolean).sort((a, b) => Math.abs(daysBetween(near, a)) - Math.abs(daysBetween(near, b)))[0] || null; };
const bare = (t) => { let s = String(t), was; do { was = s; s = s.replace(/\([^()]*\)/g, (m) => ' '.repeat(m.length)); } while (s !== was); return s; }; // same length, so positions still line up
const tidy = (t) => String(t).replace(/\s+/g, ' ').replace(/^[\s,;|:.\-–—]+|[\s,;|:\-–—(]+$/g, '').trim();
const PACE = /(\d{1,2}:\d\d)\s*(?:(?:-|–|—|to)\s*(\d{1,2}:\d\d))?\s*(?:\/|per )\s*mi(?:le)?\b/i;
const secs = (t) => { const [m, s] = t.split(':').map(Number); return m * 60 + s; };
const mid = (pace, dflt) => { const m = /(\d{1,2}:\d\d)(?:–(\d{1,2}:\d\d))?/.exec(pace || ''); return m ? (secs(m[1]) + secs(m[2] || m[1])) / 120 : dflt; }; // minutes a mile
const paceOf = (t) => { const m = PACE.exec(t); return m ? `${m[1]}${m[2] ? `–${m[2]}` : ''}/mi` : null; };
export const RACE_MI = (t) => (/half/i.test(t) ? 13.1 : /marathon/i.test(t) ? 26.2 : /\b10\s?k/i.test(t) ? 6.2 : /\b5\s?k/i.test(t) ? 3.1 : 0);
const tempoNote = (mi, pace, easy) => (mi >= 3 ? `1 mile warm-up, ${n1(mi - 2)} ${n1(mi - 2) === 1 ? 'mile' : 'miles'}${pace ? ` at ${pace}` : ' at tempo'}, 1 mile cool-down` : `Easy${easy ? `, ${easy}` : ''}`);
const FUEL = /\(?\s*~?([\d,]{4,6})\s*(?:kcal|cals?|calories)\b((?:\s*[/,|]\s*\d+\s*g\s*(?:P|C|F|protein|carbs?|fat)\b[a-z]*)*)\s*\)?/i;
export function fuelOf(t) {
  const m = FUEL.exec(t); if (!m) return null; const f = { calories: parseInt(m[1].replace(/,/g, ''), 10) }; for (const [k, r] of [['protein', /(\d+)\s*g\s*P/i], ['carbs', /(\d+)\s*g\s*C/i], ['fat', /(\d+)\s*g\s*F/i]]) { const x = r.exec(m[2] || ''); if (x) f[k] = +x[1]; } return f.calories >= 1000 ? f : null;
}
// One planned session from words: "Easy Aerobic Run + Kettlebell Flow (15 min)", 5 miles, a pace and a note.
export function session({ title, mi, pace, note, mins, detail: extra }) {
  const words = String(title || ''); const flat = bare(words); const t = flat.toLowerCase(); if (!mi && !mins && (/\brest\b|\boff\b/.test(t) || !t.trim())) return { ...REST, ex: [] };
  const ex = []; const notes = []; const cut = []; let from = 0; for (let i = 0; i <= flat.length; i++) if (i === flat.length || flat[i] === '+') { cut.push(words.slice(from, i)); from = i + 1; }
  const main = tidy(cut[0]); const segs = /\(([^()]*\bWU\b[^()]*|[^()]*warm[^()]*)\)/i.exec(cut[0])?.[1]; const kind = /tempo|threshold/i.test(t) ? 'tempo_run' : /interval|repeat|\d\s*x\s*\d{3,4}\s*m\b/i.test(t) ? 'intervals' : /\blong\b/i.test(t) ? 'long_run' : 'easy_run';
  const other = /\b(walk|bike|cycl|ride|swim|row|ellip|yoga|strength|lift|push|pull|full.body|kettlebell|mobility|stretch|hike)/i.test(main) && !/\brun|jog|shakeout|aerobic|tempo|stride/i.test(main);
  if (mi) { const x = make(kind, { name: tidy(main.replace(/\([^()]*\)/g, ' ')).slice(0, 60) || 'Run', mi: n1(mi) }); if (other) x.lib = /walk|hike/i.test(main) ? 'brisk_walk' : /bike|cycl|ride/i.test(main) ? 'bike' : null;
    if (kind === 'tempo_run') { notes.push(segs ? tidy(segs).replace(/\s*\+\s*/g, ', ').replace(/\bmi\b/g, 'mile').replace(/(\d+(?:\.\d+)?) mile\b/g, (m, n) => `${n} ${+n === 1 ? 'mile' : 'miles'}`).replace(/\bWU\b/g, 'warm-up').replace(/\bCD\b/g, 'cool-down').replace(/\btempo\b/i, pace ? `at ${pace}` : 'at tempo') : tempoNote(x.mi, pace)); x.mins = Math.round(Math.max(0, x.mi - 2) * mid(pace, 8.5) + Math.min(2, x.mi) * 9.5); }
    else { if (pace) x.pace = pace; x.mins = Math.max(1, other ? estMiles(x) : Math.round(x.mi * mid(pace, 9.5))); } ex.push(x); }
  else if (mins || other) ex.push({ id: uid(), lib: null, name: tidy(main.replace(/\([^()]*\)/g, ' ')).slice(0, 60) || 'Workout', mins: mins || +(/(\d+)\s*min/i.exec(cut[0])?.[1] || 30) });
  for (const c of cut.slice(1)) { const m = /(\d+)\s*(?:min|minutes)\b/i.exec(c), name = tidy(c.replace(/\([^()]*\)/g, ' ')); if (m) ex.push({ id: uid(), lib: null, name: name.slice(0, 60), mins: +m[1] }); else if (name) notes.push(name.replace(/^(\d+)\s*x\s*/i, '$1 × ').replace(/(\d)-sec\b/, '$1 second').replace(/\bStrides\b/, 'strides').replace(/^./, (q) => q.toUpperCase())); }
  if (extra) notes.push(extra); if (note) notes.push(note); const seen = []; for (const n of notes.map(tidy).filter(Boolean)) if (!seen.some((s) => s.toLowerCase() === n.toLowerCase())) seen.push(n); if (ex[0] && seen.length) ex[0].note = seen.join('. ').slice(0, 160);
  if (!ex.length) return { ...REST, ex: [] }; return { title: cut.map((c) => tidy(c.replace(/\([^()]*\)/g, ' '))).filter(Boolean).join(' + ').slice(0, 60), rest: false, ex };
}

// ---- reading it ----
const DATED = /(?:\b(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,?\s*)?(?:(?<![\d/])(\d{1,2})\/(\d{1,2})\/(20\d\d|\d\d)(?!\d)|(?<!\d)(20\d\d)-(\d\d)-(\d\d)(?!\d))/gi;
// A table is copied cell by cell, by its headings. Nothing in it is interpreted, so the numbers are exactly the ones written.
const cellsOf = (line, cut) => { if (cut !== ',') return line.replace(cut === '|' ? /^\s*\||\|\s*$/g : /$^/, '').split(cut).map((c) => c.replace(/^\s*"([\s\S]*)"\s*$/, '$1').trim()); const out = []; let c = '', q = false; for (let i = 0; i < line.length; i++) { const x = line[i]; if (x === '"') { if (q && line[i + 1] === '"') { c += '"'; i++; } else q = !q; } else if (x === ',' && !q) { out.push(c.trim()); c = ''; } else c += x; } return [...out, c.trim()]; };
const COLS = [['date', /^dates?$/], ['day', /^(week)?days?( of (the )?week)?$/], ['mi', /^(run |running )?(mi|miles?|mileage|distance( mi(les)?)?)$/], ['km', /^(distance )?(km|kms|kilomet\w+)$/], ['calories', /^(cals?|kcals?|calories|energy)$/], ['protein', /^(p|pro|prot|protein)$/], ['carbs', /^(c|carbs?|carbohydrates?)$/], ['fat', /^(f|fats?)$/], ['pace', /^pace( min)?( mi(le)?)?$/], ['mins', /^(mins?|minutes|duration|time)( min(ute)?s?)?$/], ['week', /^(week|wk|phase|block)( \w+)?$/], ['note', /\b(notes?|comments?|details?|focus|instructions?|description)\b/], ['title', /\b(session|workout|run|activity|training|exercise|type|plan|am|morning)\b/]];
const heading = (c) => { const t = c.toLowerCase().replace(/[*_`"]/g, '').replace(/[()/:.]/g, ' ').replace(/\b(target|goal|daily|total|planned|actual|est|estimated|grams?|g)\b/g, ' ').replace(/\s+/g, ' ').trim(); return COLS.find(([, r]) => r.test(t))?.[0] || (/\bplanned\b/i.test(c) ? 'title' : null); };
const dateIn = (t, near) => { let m = /(20\d\d)-(\d\d?)-(\d\d?)/.exec(t); if (m) return real(+m[1], +m[2], +m[3]); m = /(?<!\d)(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?!\d)/.exec(t); if (m) return m[3] ? real(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[1], +m[2]) : nearYear(+m[1], +m[2], near); m = /\b([A-Z][a-z]{2,8})\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(20\d\d))?/.exec(t); const mo = m && monthOf(m[1]); return mo ? (m[3] ? real(+m[3], mo, +m[2]) : nearYear(mo, +m[2], near)) : null; };
const WD = /^(mon|tue|wed|thu|fri|sat|sun)/i;
function readTable(src, today) {
  let cols = null, cut = '', near = today, last = null; const days = []; const num = (t) => { const m = /\d[\d,]*(?:\.\d+)?/.exec(t || ''); return m ? parseFloat(m[0].replace(/,/g, '')) : null; };
  for (const line of src.split('\n')) {
    if (!line.trim()) continue; const c0 = line.includes('\t') ? '\t' : line.includes('|') ? '|' : ','; let cells = cellsOf(line, c0); const h = cells.map(heading);
    if (cells.length > 2 && !dateIn(cells.join(' '), today) && (h.includes('date') || h.includes('day')) && (h.includes('mi') || h.includes('km') || h.includes('title'))) { cols = h.map((k, i) => (h.indexOf(k) === i ? k : null)); cut = c0; continue; } // two columns of the same kind: the first one counts
    if (!cols || c0 !== cut || cells.length < 2 || /^[\s|:\-–—]+$/.test(line)) continue;
    const ci = cols.indexOf('calories'); while (cells.length > cols.length && ci >= 0 && /^\d{1,2}$/.test(cells[ci]) && /^\d{3}$/.test(cells[ci + 1])) cells.splice(ci, 2, cells[ci] + cells[ci + 1]); /* 2,750 without its quotes */ if (cells.length > cols.length) cells = [...cells.slice(0, cols.length - 1), cells.slice(cols.length - 1).join(', ')];
    const v = {}; cols.forEach((k, i) => { if (k) v[k] = cells[i] || ''; }); let date = dateIn(v.date || '', near) || dateIn(v.day || '', near); const wd = WD.exec(v.day || v.date || '');
    if (!date && wd) { date = addDays(weekStart(last || today), DAYS.findIndex((d) => d.toLowerCase() === wd[1].toLowerCase())); if (last && date <= last) date = addDays(date, 7); } if (!date) continue; near = last = date;
    const said = v.title || ''; const mi = v.mi !== undefined && num(v.mi) !== null ? num(v.mi) * (/km/i.test(v.mi) ? 0.62137 : 1) : v.km !== undefined && num(v.km) !== null ? num(v.km) * 0.62137 : num(/(\d+(?:\.\d+)?)\s*-?\s*mi(?:les?|ler)?\b/i.exec(bare(said))?.[1]) || 0;
    const title = tidy(said.replace(/^\s*\d+(?:\.\d+)?\s*-?\s*(?:mi|miles?|miler|km)\b\s*/i, '')); const text = `${v.pace || ''} ${v.note || ''} ${said}`; const pace = paceOf(/^\s*\d{1,2}:\d\d(\s*[-–—]\s*\d{1,2}:\d\d)?\s*$/.test(v.pace || '') ? `${v.pace.trim()}/mi` : text);
    const note = tidy((v.note || '').replace(/\(\s*(?=\d{1,2}:\d\d)[^()]*\/\s*mi(?:le)?\s*\)/gi, '').replace(PACE, '').replace(/\s+([;,.])/g, '$1')); const rest = !mi && (/\brest\b|\boff\b/i.test(title) || !title); let s = rest ? { ...REST, ex: [] } : session({ title, mi: mi || undefined, pace, note, mins: mi ? undefined : num(v.mins) || undefined });
    if (!rest && s.rest) s = session({ title, note, mins: 30 }); const fuel = num(v.calories) >= 1000 ? { calories: Math.round(num(v.calories)), ...Object.fromEntries(['protein', 'carbs', 'fat'].filter((k) => num(v[k]) > 0).map((k) => [k, Math.round(num(v[k]))])) } : null;
    days.push({ date, week: tidy(v.week || ''), mi: n1(mi), ...s, ...(fuel ? { fuel } : {}) });
  }
  return days;
}
export function readPlanText(text, today) {
  const src = String(text || '').replace(/\u00a0/g, ' ').replace(/\r/g, '').replace(/\b(?:target |planned |total )?(?:miles|distance)\s*[:=]\s*(\d+(?:\.\d+)?)\b(?![.:/]\d|[ \t]*(?:km|k\b|mi))/gi, '$1 mi'); const out = { days: [], phases: [], race: null, rate: 0, easeWeeks: 0, avg: 0 };
  const hits = [...src.matchAll(new RegExp(DATED.source, 'gi'))].map((m) => ({ at: m.index, end: m.index + m[0].length, date: m[4] ? real(+m[4], +m[5], +m[6]) : real(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[1], +m[2]) }));
  const label = (t) => { const m = /(week\s*\d+[^\t\n|,]{0,30})[\s,|]*$/i.exec(t); return m ? { text: m[1], at: m.index } : null; };
  let name = null; hits.forEach((h, i) => {
    const before = label(src.slice(Math.max(0, h.at - 45), h.at)); if (before) name = before.text; if (!h.date) return; let row = src.slice(h.end, hits[i + 1]?.at ?? Math.min(src.length, h.end + 400)); const next = label(row); if (next) row = row.slice(0, next.at); if (i === hits.length - 1) row = row.split('\n').slice(0, row.startsWith('\n') ? 2 : 1).join('\n');
    row = row.replace(/[\t|]+/g, ' ').replace(/\s*\n\s*/g, ' ').trim().replace(/^(?:mon|tue|wed|thu|fri|sat|sun)(?:day|s|sday|nesday|rs|rsday|r|urday)?\b[\s:,.–-]*(?=\w)/i, ''); if (!row) return; const flat = bare(row); const m = /(\d+(?:\.\d+)?)\s*(mi(?:les?)?|km)\b/i.exec(flat.replace(/(\d+(?:\.\d+)?)\s*(mi)(?=[A-Z0-9])/g, (q, a, b) => q)) || /(\d+(?:\.\d+)?)\s*(mi|km)(?=[A-Z0-9])/.exec(flat); const rest0 = /^\W*(?:total\s+)?(?:full\s+)?rest\b|^\W*off\b/i.test(flat); if (!m && !rest0 && !/\b(run|tempo|walk|bike|swim|strength|yoga|kettlebell|mobility|race|long|easy)\b/i.test(flat)) return;
    const title = m ? row.slice(0, m.index) : row.replace(FUEL, '').split(/[.;]|\d:\d\d/)[0]; let more = m ? row.slice(m.index + m[0].length) : ''; const fuel = fuelOf(row), pace = paceOf(more); let note = more.replace(FUEL, ' ').replace(PACE, ' ').replace(/^\s*rest(?=[A-Z\d\s,(]|$)/i, ' ').replace(/\((?:zone\s*\d|tempo|easy)\)/gi, ' '); note = tidy(note.replace(/\s*\(\s*\)/g, '')).replace(/^\((.*)\)$/, '$1');
    const mi = m ? parseFloat(m[1]) * (/km/i.test(m[2]) ? 0.62137 : 1) : 0; const tick = /^(easy \+ [a-z ]*strides)(?=[A-Z]|$)/i.exec(note); if (tick) note = tidy(note.slice(tick[0].length)); note = note.replace(/\((\d[\d,]*) ?kcal\)/, '').trim();
    if (!m && !rest0 && !/\brest\b/i.test(flat) && !/\b(?:walk|bike|swim|strength|yoga|kettlebell|mobility)\b/i.test(flat)) out.unsure = true; // a run with no distance I can see: better to ask Coach than to guess
    out.days.push({ date: h.date, week: name ? /\(([^)]+)\)/.exec(name)?.[1] || tidy(name) : '', mi: n1(mi), ...session({ title, mi, pace, note }), ...(fuel ? { fuel } : {}) });
  });
  const table = readTable(src, today); if (table.length > 2 && table.length >= out.days.length * 0.6 || (table.length && !out.days.length)) { out.days = table; out.table = true; delete out.unsure; }
  { const by = new Map(); for (const d of out.days) by.set(d.date, d); out.days = [...by.values()].sort((a, b) => a.date.localeCompare(b.date)); }
  const near = out.days[0]?.date || today; let last = addDays(near, -45);
  for (const m of src.matchAll(/([A-Z][A-Za-z &/'’-]{2,40}?)\s*\(\s*([A-Z][a-z]{2,8})\.?\s+(\d{1,2})\s*(?:-|–|—|to)\s*(?:([A-Z][a-z]{2,8})\.?\s+)?(\d{1,2})\s*\)\s*:?\s*(\d{1,3})(?:\s*(-|–|—|to|→|->)\s*(\d{1,3}))?\s*(?:mi|miles)\b[^|\n]{0,12}(?:\|?\s*[Ll]ong [Rr]uns?\s*:?\s*(\d{1,2})(?:\s*(?:-|–|—|to)\s*(\d{1,2}))?\s*mi)?/g)) {
    const a = monthOf(m[2]), b = monthOf(m[4] || m[2]); if (!a || !b) continue; let from = real(+last.slice(0, 4), a, +m[3]); if (!from) continue; if (from < last) from = real(+last.slice(0, 4) + 1, a, +m[3]); let to = real(+from.slice(0, 4), b, +m[5]); if (to && to < from) to = real(+from.slice(0, 4) + 1, b, +m[5]); if (!from || !to || daysBetween(from, to) > 400) continue; last = from;
    out.phases.push({ name: tidy(m[1]), from, to, miles: [+m[6], +(m[8] || m[6])], long: m[9] ? [+m[9], +(m[10] || m[9])] : null, down: /→|->/.test(m[7] || '') || +m[8] < +m[6] || /taper/i.test(m[1]) });
  }
  const r = /race[^:\n]{0,20}:\s*([^\n]{3,90}?)\s*(?:-|–|—|,|on)\s*([A-Z][a-z]{2,8})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)/i.exec(src); if (r && monthOf(r[2])) { const date = real(+r[4], monthOf(r[2]), +r[3]); const nm = tidy(r[1].replace(/\([^()]*\)/g, ' ')); if (date && date > today) out.race = { name: nm.slice(0, 60), date, mi: RACE_MI(nm) }; }
  const lb = /lose\b[^\n]{0,90}?(\d?\.\d+)(?:\s*(?:-|–|—|to)\s*(\d?\.\d+))?\s*(?:lbs?|pounds?)\s*(?:\/|per|a)\s*w/i.exec(src); if (lb) out.rate = Math.round(((+lb[1] + +(lb[2] || lb[1])) / 2) * 100) / 100;
  const em = /maintenance[^.\n]{0,40}(?:final|last)\s*(\d+)(?:\s*(?:-|–|—|to)\s*(\d+))?\s*weeks/i.exec(src); if (em) out.easeWeeks = Math.round((+em[1] + +(em[2] || em[1])) / 2);
  const av = /averag\w*\s*~?\s*([\d,]{4,6})\s*kcal/i.exec(src); if (av) out.avg = +av[1].replace(/,/g, ''); return out;
}

// ---- building it ----
export const milesOf = (day) => (day?.rest ? 0 : (day?.ex || []).reduce((s, e) => s + (e.mi || 0), 0));
export const weekMiles = (w) => n1(DAYS.reduce((s, d) => s + milesOf(w?.[d]), 0));
const again = (day) => ({ ...day, ex: (day.ex || []).map((e) => ({ ...e, id: uid() })) });
const isTempo = (e) => ['tempo_run', 'intervals'].includes(e.lib); const runOf = (d) => d?.ex?.find((e) => e.mi);
function setMiles(day, mi, paces) { const d = again(day); const e = runOf(d); if (!e || e.mi === mi) return d; const was = e.mi; e.mi = mi; if (isTempo(e)) { e.note = tempoNote(mi, paces.tempo, paces.easy); e.mins = Math.round(Math.max(0, mi - 2) * mid(paces.tempo, 8.5) + Math.min(2, mi) * mid(paces.easy, 9.5)); } else e.mins = Math.max(1, Math.round((e.mins / was) * mi)); return d; }
const shape = (f, avg) => { if (!f) return null; const calories = f.calories, protein = f.protein || avg.protein; let fat = f.fat, carbs = f.carbs; if (!fat && carbs) fat = Math.round((calories - protein * 4 - carbs * 4) / 9); if (!fat) fat = avg.fat || Math.round((calories * 0.25) / 9); if (!carbs) carbs = Math.round((calories - protein * 4 - fat * 9) / 20) * 5; return { calories, protein, carbs: Math.max(0, carbs), fat: Math.max(20, fat) }; };
export function buildLong(got, { today, old } = {}) {
  const start = weekStart(today); const by = Object.fromEntries((got.days || []).map((d) => [d.date, d])); const dates = Object.keys(by).sort(); const race = got.race || old?.race || null; const phases = got.phases || [];
  const f1 = (got.days || []).filter((d) => d.fuel); const pick = (k) => { const l = f1.map((d) => d.fuel[k]).filter(Boolean).sort((a, b) => a - b); return l[Math.floor(l.length / 2)] || 0; }; const avg = { protein: pick('protein'), fat: pick('fat') };
  const day = (d) => { const { date, week, mi, fuel, ...x } = d; const f = shape(fuel, avg); return { ...x, ...(f ? { fuel: f } : {}) }; };
  const last = [dates.at(-1), phases.at(-1)?.to, race && phases.length ? race.date : null, old ? addDays(old.startedOn, old.weeks.length * 7 - 1) : null].filter(Boolean).sort().at(-1); if (!last || last < start) return null; const n = Math.min(60, Math.floor(daysBetween(start, last) / 7) + 1);
  const monday = (i) => addDays(start, i * 7); const writtenIn = (i) => DAYS.map((_, k) => by[addDays(monday(i), k)]).filter(Boolean);
  let base = null; for (let i = 0; i < n; i++) if (writtenIn(i).length >= 6) base = i; // the last week written out in full is the pattern for the rest
  const pattern = base === null ? null : Object.fromEntries(DAYS.map((d, k) => { const x = by[addDays(monday(base), k)]; return [d, x ? day(x) : { ...REST, ex: [] }]; }));
  const pace = (f) => dates.map((d) => by[d]).flatMap((d) => d.ex || []).filter(f); const paces = { easy: pace((e) => e.pace && !isTempo(e)).at(-1)?.pace, tempo: (/at (\d[^,]*\/mi)/.exec(pace(isTempo).at(-1)?.note || '') || [])[1] };
  const longDay = pattern && DAYS.reduce((a, d) => (milesOf(pattern[d]) > milesOf(pattern[a]) ? d : a), 'Mon'); const plain = pattern && DAYS.map((d) => pattern[d]).find((x) => milesOf(x) && x.ex[0].lib === 'easy_run' && !/stride/i.test(`${x.title} ${x.ex[0].note}`));
  const weekdays = pattern ? DAYS.filter((d) => d !== longDay && milesOf(pattern[d]) > 0) : []; const cap = Math.max(0, ...weekdays.map((d) => milesOf(pattern[d]))); const fuels = pattern && Object.fromEntries(DAYS.map((d) => [d, pattern[d].fuel])); const isRaceWeek = (i) => race && weekStart(race.date) === monday(i);
  const raceDay = (fuel) => ({ title: 'Race day', rest: false, race: true, ex: [{ ...make('easy_run'), name: race.name, mi: race.mi || undefined, mins: race.mi ? Math.round(race.mi * mid(paces.easy, 9.5)) : 60, note: 'Start easier than you want to. Finish strong.' }], ...(fuel ? { fuel } : {}) });
  const phaseAt = (i) => phases.find((p) => p.from <= addDays(monday(i), 6) && p.to >= monday(i) && (daysBetween(monday(i), p.from) <= 3)) || phases.find((p) => p.from <= monday(i) && p.to >= monday(i)); const filled = {}; for (let i = base === null ? n : base + 1; i < n; i++) if (writtenIn(i).length < 4) { const p = phaseAt(i); if (p) (filled[phases.indexOf(p)] ||= []).push(i); }
  const fill = (i, p) => {
    const list = filled[phases.indexOf(p)], k = list.indexOf(i), f = list.length > 1 ? k / (list.length - 1) : 1; let total, long; const grow = p === phaseAt(base); const at = ([a, b], had = 0) => { const lo = grow ? Math.max(a, Math.min(b, had)) : a; return Math.round(lo + (b - lo) * f); }; /* carry on from the last written week */ const w = {};
    if (p.down) { total = at(p.miles); long = Math.round(total / 3); } else { const light = (i - base) % 4 === 3; total = light ? p.miles[0] : at(p.miles, weekMiles(pattern)); long = p.long ? (light ? p.long[0] : at(p.long, milesOf(pattern[longDay]))) : Math.round(total * 0.35); }
    if (isRaceWeek(i)) { for (const d of DAYS) w[d] = { ...REST, ex: [], ...(fuels[d] ? { fuel: fuels[d] } : {}) }; const rk = DAYS.indexOf(dayKey(race.date)); const left = Math.max(2, Math.round(total - (race.mi || 0))); const a = Math.min(cap, Math.ceil(left / 2)), b = Math.min(cap, left - a); const spots = weekdays.filter((d) => DAYS.indexOf(d) <= rk - 2); const two = spots.length > 2 ? [spots[0], spots[2]] : spots.slice(0, 2); [a, b].forEach((mi, j) => { if (two[j] && mi && plain) { const x = setMiles(plain, mi, paces); x.title = 'Easy run'; x.ex = x.ex.filter((e) => e.mi).map((e) => ({ ...e, name: 'Easy run', note: 'Loose and light. The work is done' })); w[two[j]] = { ...x, fuel: fuels[two[j]] }; } }); const big = fuels[longDay]; if (rk > 0) w[DAYS[rk - 1]].fuel = big || w[DAYS[rk - 1]].fuel; w[DAYS[rk]] = raceDay(big); for (const d of DAYS) if (!w[d].fuel) delete w[d].fuel; return w; }
    const each = weekdays.length ? (total - long) / weekdays.length : 0; let extra = 0; if (p.down) { long = total - Math.min(cap, Math.floor(each)) * weekdays.length; if (long > Math.round(total / 3) + 3) long = Math.round(total / 3) + 3; } else { extra = Math.min(cap, total - long - weekdays.reduce((s, d) => s + milesOf(pattern[d]), 0)); if (extra === 1) extra = 2; } // nobody laces up for one mile
    for (const d of DAYS) w[d] = d === longDay ? setMiles(pattern[d], long, paces) : weekdays.includes(d) ? (p.down ? setMiles(pattern[d], Math.min(milesOf(pattern[d]), Math.max(2, Math.floor(each))), paces) : again(pattern[d])) : again(pattern[d]);
    if (extra >= 2 && plain) { const free = [DAYS[(DAYS.indexOf(longDay) + 1) % 7], ...DAYS].find((d) => d !== longDay && w[d].rest); if (free) { const x = setMiles(plain, extra, paces); w[free] = { title: 'Easy run', rest: false, ex: x.ex.filter((e) => e.mi).map((e) => ({ ...e, name: 'Easy run', note: 'Truly easy, the day after your long run. Skip it if anything feels off' })), ...(fuels[free] ? { fuel: fuels[free] } : {}) }; } } return w;
  };
  const weeks = [], meta = []; const rest = () => ({ ...REST, ex: [] }); const oldAt = old ? (m) => old.weeks[Math.round(daysBetween(old.startedOn, m) / 7)] : () => null; const oldMeta = (m) => (old ? old.meta?.[Math.round(daysBetween(old.startedOn, m) / 7)] : null);
  for (let i = 0; i < n; i++) { const wr = writtenIn(i), p = phaseAt(i), was = oldAt(monday(i)); let w; const made = !wr.length || wr.length < 4;
    if (made && p && pattern && i > base) w = fill(i, p); else if (was) w = Object.fromEntries(DAYS.map((d) => [d, was[d] || rest()])); else w = Object.fromEntries(DAYS.map((d) => [d, rest()]));
    DAYS.forEach((d, k) => { const x = by[addDays(monday(i), k)]; if (x) w[d] = day(x); }); if (isRaceWeek(i) && !w[dayKey(race.date)].race && !by[race.date]) w[dayKey(race.date)] = raceDay(w[dayKey(race.date)].fuel);
    if (race && got.easeWeeks && got.rate && pattern) { const left = daysBetween(monday(i), weekStart(race.date)) / 7; if (left < got.easeWeeks) { const up = Math.round((got.rate * 500) / 50) * 50; for (const d of DAYS) if (w[d].fuel && !by[addDays(monday(i), DAYS.indexOf(d))]) w[d].fuel = { ...w[d].fuel, calories: w[d].fuel.calories + up, carbs: w[d].fuel.carbs + Math.round(up / 20) * 5 }; } }
    weeks.push(w); const keep = !wr.length && !(p && pattern && i > base) ? oldMeta(monday(i)) : null; meta.push(keep || { name: (p?.name || oldMeta(monday(i))?.name || wr.find((x) => x.week)?.week || 'Your plan').slice(0, 40), written: wr.length >= 4 }); }
  if (old) weeks.forEach((w, i) => { const m = oldMeta(monday(i)); if (m && !writtenIn(i).length) meta[i] = m; });
  const fl = pattern ? DAYS.map((d) => pattern[d].fuel).filter(Boolean) : f1.map((d) => shape(d.fuel, avg)); const mean = (k) => fl.reduce((s, f) => s + f[k], 0) / fl.length; const baseFuel = old?.base || (fl.length ? { calories: Math.round(mean('calories') / 50) * 50, protein: Math.round(mean('protein') / 5) * 5, carbs: Math.round(mean('carbs') / 5) * 5, fat: Math.round(mean('fat') / 5) * 5 } : null);
  return { label: race ? race.name : 'Your plan', why: 'This is the plan you brought. I’ve kept what was written exactly as it was, and filled the weeks after it from your roadmap.', days: weeks[0], startedOn: start, weeks, long: true, meta, ...(race ? { race } : {}), ...(baseFuel ? { base: baseFuel } : {}) };
}
// ---- everyday readings of a long plan ----
export const raceLeft = (plan, today) => { const r = plan?.race; if (!r || r.date < today) return ''; const d = daysBetween(today, r.date), w = Math.floor(d / 7); return d === 0 ? 'Race day is today' : d === 1 ? 'Race day is tomorrow' : d < 14 ? `${d} days to ${r.name}` : `${w} weeks to ${r.name}`; };

// Food for one day. A plan can ask for more on long-run days and less on rest days. Changing the everyday target shifts every day by the same amount.
export function targetsOn(me, plan, over, date) {
  const t = me?.targets; if (!t || !plan?.long || !plan.base) return t || null; const i = Math.floor(daysBetween(plan.startedOn, date) / 7); const f = over?.[date]?.fuel || plan.weeks[i]?.[dayKey(date)]?.fuel; if (!f) return t;
  const o = { rationale: t.rationale || '' }; for (const k of ['calories', 'protein', 'carbs', 'fat']) o[k] = Math.max(k === 'calories' ? 1400 : 20, f[k] + (t[k] - plan.base[k])); return o;
}
