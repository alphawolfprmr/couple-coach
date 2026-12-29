// Turns "easy_run | 5 miles" or "Kettlebell clean | 4x8 each side | light" into a move. Used for what Coach sends and for plain typing.
import { BY_ID, LIBRARY, avoidGroups, estMiles, make, matchByName, uid } from './library.js';
import { flags } from './limits.js';
const norm = (t) => String(t || '').toLowerCase().replace(/[’']/g, '').replace(/[-–_]/g, ' ').replace(/\s+/g, ' ').trim();
const cap = (t) => t.replace(/^./, (c) => c.toUpperCase());
const DOSE = /(\d+(?:\.\d+)?)\s*-?\s*(miles?|mi\b|kilomet\w+|km\b|k\b|minutes?|mins?\b|hours?|hrs?\b)|(\d+)\s*(?:x|×|sets? of)\s*(\d+)\s*(seconds?|secs?|s\b)?/gi;
export function readMove(line) {
  const [head, ...rest] = String(line || '').split('|').map((x) => x.trim()); if (!head) return null; const all = rest.length ? rest.slice(0, 1).join(' ') : head; const d = {}; let m; DOSE.lastIndex = 0;
  while ((m = DOSE.exec(all))) { const n = parseFloat(m[1]), u = (m[2] || '').toLowerCase(); if (m[3]) { d.sets = +m[3]; d[m[5] ? 'secs' : 'reps'] = +m[4]; } else if (/^mi(les?)?$/.test(u)) d.mi = n; else if (/^k/.test(u)) d.mi = n * 0.62137; else d.mins = /^h/.test(u) ? n * 60 : n; }
  const bare = norm(rest.length ? head : head.replace(DOSE, ' ').replace(/\beach side\b|\b(an?|the|my|of|some|go for)\b/gi, ' ')); if (!bare) return null;
  const hit = BY_ID[head] || LIBRARY.find((x) => norm(x.id) === bare || norm(x.n) === bare); const near = hit || matchByName(bare); const named = near.a ? near : null; const timed = d.mins || d.mi;
  let ex; if (named && (hit || ['run', 'walk', 'mobility', 'warmup'].includes(named.g))) { ex = make(named.id); if (!hit && !/^(easy )?(run|jog|walk|bike|cycling)$/.test(bare)) ex.name = cap(bare).slice(0, 60); } else ex = { id: uid(), lib: null, name: cap(rest.length ? head.replace(/_/g, ' ') : bare).slice(0, 60), sets: 3, reps: 10 };
  const t = named?.m === 'time'; if (timed && (t || !d.sets)) { delete ex.sets; delete ex.reps; delete ex.secs; delete ex.side; if (d.mi) { ex.mi = Math.min(100, Math.max(0.1, Math.round(d.mi * 10) / 10)); ex.mins = Math.round(d.mins || estMiles(ex)); } else ex.mins = Math.round(d.mins); }
  else if (!t && (d.sets || d.reps || d.secs)) { ex.sets = d.sets || ex.sets; if (d.secs) { ex.secs = d.secs; delete ex.reps; } else if (d.reps) { ex.reps = d.reps; delete ex.secs; } }
  if (!ex.mins && /each (side|arm|leg|hand)|per side/i.test(all)) ex.side = true; if (rest[1]) ex.note = rest[1].slice(0, 160); return ex;
}
const key = (t) => norm(t).replace(/\b(my|the|a|routine|workout|session|usual)\b/g, ' ').replace(/\s+/g, ' ').trim();
export const findRoutine = (list, name) => { const k = key(name); if (!k) return null; return (list || []).find((r) => key(r.name) === k) || (list || []).find((r) => key(r.name).includes(k) || k.includes(key(r.name) || '\u0000')) || null; };
export const freshCopy = (ex) => ex.map((e) => { const { was, ...x } = e; return { ...x, id: uid() }; });
// "routine: Name" drops the whole saved routine in at that spot.
export function readMoves(lines, routines) {
  const ex = [], missing = []; for (const l of (Array.isArray(lines) ? lines : []).slice(0, 20)) { const r = /^\s*routine\s*:\s*(.+)$/i.exec(String(l)); if (r) { const f = findRoutine(routines, r[1].split('|')[0]); if (f) ex.push(...freshCopy(f.ex)); else missing.push(r[1].trim().slice(0, 60)); } else { const e = readMove(String(l).slice(0, 200)); if (e) ex.push(e); } }
  return { ex: ex.slice(0, 20), missing };
}
// Joints and dislikes are their call when they ask outright. Pregnancy, recent birth, heart and chest are not left to a chat.
export function screen(ex, limits) { const av = avoidGroups(limits || ''), f = flags(limits || ''); const risky = (e) => { const x = BY_ID[e.lib]; return !!x && (av.has(x.id) || av.has(x.g)); }; const strict = !!(f.pregnant || f.birth || f.heart || f.pressure || f.chest || f.surgery || f.other); return { ex: strict ? ex.filter((e) => !risky(e)) : ex, out: strict ? ex.filter(risky).map((e) => e.name) : [], care: strict ? [] : ex.filter(risky).map((e) => e.name) }; }
// The simplest requests, understood without Gemini.
export function readSwap(text, routines) {
  const m = /\b(?:change|make|switch|swap|set)\s+(?:today|tonight|todays?|tomorrow|tomorrows?)(?:['’]?s)?(?:\s+(?:workout|session|plan))?\s+(?:to|into|for|with)?\s*(.+)$/i.exec(String(text).trim()); if (!m) return null; const lines = m[1].replace(/[.!]+$/, '').split(/\s*(?:,|\+|&|\band then\b|\bthen\b|\band\b|\bplus\b)\s*/i).filter(Boolean); const moves = [];
  for (const l of lines) { if (/routine|workout/i.test(l) || findRoutine(routines, l)) { if (!findRoutine(routines, l)) return null; moves.push(`routine: ${l}`); } else { const e = readMove(l); if (!e || (!e.lib && !/\d/.test(l))) return null; moves.push(l); } }
  return moves.length ? { when: /tomorrow/i.test(m[0].slice(0, 24)) ? 'tomorrow' : 'today', mode: 'replace', moves } : null;
}
