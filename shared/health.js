// Reads what an iPhone sends us: either a simple Apple Shortcut, or the Health Auto Export app.
const n = (v) => { const x = parseFloat(String(v?.qty ?? v ?? '').replace(/,/g, '')); return Number.isFinite(x) && x > 0 ? x : 0; };
const DAY = /^\d{4}-\d\d-\d\d/; const day = (s) => (DAY.test(String(s)) ? String(s).slice(0, 10) : null);
const KEYS = { step_count: 'steps', steps: 'steps', active_energy: 'active', active_calories: 'active', activeenergy: 'active', apple_exercise_time: 'exercise', exercise_minutes: 'exercise', walking_running_distance: 'dist', distance: 'dist', weight_body_mass: 'weight', body_mass: 'weight', weight: 'weight', dietary_energy: 'cal', dietary_energy_consumed: 'cal', calories: 'cal', protein: 'p', carbohydrates: 'c', carbs: 'c', total_fat: 'f', fat: 'f' };
const LAST = new Set(['weight']);
export function readHealth(body, todayLocal) {
  const days = {}; const put = (d, k, v) => { if (!d || !v) return; const o = (days[d] ||= {}); o[k] = LAST.has(k) ? v : (o[k] || 0) + v; }; const out = { days, workouts: [] };
  const conv = (k, v, u = '') => { u = String(u).toLowerCase(); if ((k === 'active' || k === 'cal') && /kj/.test(u)) return v / 4.184; if (k === 'weight' && /kg/.test(u)) return v * 2.2046; if (k === 'dist' && /km/.test(u)) return v * 0.6214; if (k === 'exercise' && /^(s|sec)/.test(u)) return v / 60; return v; };
  const list = body?.data?.metrics || body?.metrics;
  if (Array.isArray(list)) for (const m of list.slice(0, 60)) { const k = KEYS[String(m.name || '').toLowerCase().replace(/[ -&]+/g, '_')]; if (k) for (const p of (m.data || []).slice(0, 5000)) put(day(p.date), k, conv(k, n(p.qty), m.units)); }
  else for (const [name, v] of Object.entries(body || {})) { const k = KEYS[name.toLowerCase().replace(/[ -]+/g, '_')]; if (k) put(day(body.date) || todayLocal, k, conv(k, n(v), String(v).replace(/[\d.,\s]/g, ''))); }
  for (const w of (body?.data?.workouts || body?.workouts || []).slice(0, 60)) { const d = day(w.start); if (!d) continue; const a = Date.parse(String(w.start).replace(/^(\S+) (\S+) ([+-]\d\d):?(\d\d)$/, '$1T$2$3:$4')), b = Date.parse(String(w.end).replace(/^(\S+) (\S+) ([+-]\d\d):?(\d\d)$/, '$1T$2$3:$4')); const mins = Math.round(b > a ? (b - a) / 6e4 : n(w.duration) / 60); if (mins >= 3) out.workouts.push({ date: d, id: String(w.id || w.start).slice(0, 40), name: String(w.name || 'Workout').slice(0, 40), mins: Math.min(600, mins) }); }
  return out;
}
export const stepGoal = (me, move, today) => { if (me.aim?.steps) return me.aim.steps; const v = Object.entries(move || {}).filter(([d, m]) => d < today && m.steps > 300).sort().slice(-14).map(([, m]) => m.steps); if (v.length < 3) return null; return ((avg) => Math.max(3000, avg >= 8000 ? Math.round(avg / 500) * 500 : Math.min(8000, Math.ceil((avg * 1.08) / 500) * 500)))(v.reduce((a, b) => a + b, 0) / v.length); };
export function libOf(name = '') { const t = name.toLowerCase(); return /walk|hik/.test(t) ? 'brisk_walk' : /run|jog/.test(t) ? 'easy_run' : /cycl|bik|spin/.test(t) ? 'bike' : /ellip/.test(t) ? 'elliptical' : /row/.test(t) ? 'rowing_machine' : /yoga|stretch|flex|pilates|cooldown/.test(t) ? 'full_stretch' : /strength|functional|core|hiit|cross/.test(t) ? 'strength' : null; }
// Android: the HC Webhook app sends food that MyFitnessPal saved to Health Connect. It only sends what's new or changed, so each item is kept by its own id.
export const isHC = (b) => !!b && typeof b === 'object' && 'app_version' in b && 'timestamp' in b;
export function readFoodRecords(b, tz) {
  const local = (t) => { const d = new Date(t); if (isNaN(d)) return null; try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'America/New_York' }).format(d); } catch { return null; } }; const cap = (v, hi) => Math.min(hi, Math.round(n(v)));
  const items = (Array.isArray(b.nutrition) ? b.nutrition : []).slice(0, 400).map((r) => ({ id: String(r.metadata?.id || `${r.start_time}|${r.name || ''}|${r.meal_type || ''}`).slice(0, 80), date: local(r.start_time), v: { cal: cap(r.calories, 9999), p: cap(r.protein_grams, 999), c: cap(r.carbs_grams, 999), f: cap(r.fat_grams, 999) } })).filter((x) => x.date && (x.v.cal || x.v.p || x.v.c || x.v.f));
  return { items, gone: (Array.isArray(b.deleted) ? b.deleted : []).filter((x) => x?.type === 'nutrition' && x.id).slice(0, 400).map((x) => String(x.id).slice(0, 80)) };
}
// Health Auto Export can be set up by opening a link: help.healthyapps.dev/en/health-auto-export/automations/deep-link
export function setupLink(kind, { url, key, food }) { // "previous7days" leaves out today, so it takes one link for each
  const list = (a) => a.map(encodeURIComponent).join(','); const w = kind === 'workouts'; const metrics = ['Step Count', 'Apple Exercise Time', 'Active Energy', 'Walking + Running Distance', ...(food ? ['Dietary Energy', 'Protein', 'Carbohydrates', 'Total Fat'] : [])];
  const p = [['url', encodeURIComponent(url)], ['name', encodeURIComponent({ today: 'Coach today', week: 'Coach catch-up', workouts: 'Coach workouts' }[kind])], ['enabled', 'true'], ['datatype', w ? 'workouts' : 'healthMetrics'], ['format', 'json'], ['exportversion', 'v2'], ['period', kind === 'week' ? 'previous7days' : 'today'], ['headers', list(['Authorization', `Bearer ${key}`])], ...(w ? [['includeroutes', 'false'], ['includeworkoutmetadata', 'false']] : [['metrics', list(metrics)], ['aggregatedata', 'true'], ['interval', 'days']]), ['syncinterval', kind === 'week' ? 'days' : 'hours'], ['syncquantity', '1'], ['notifyonupdate', 'false'], ['notifywhenrun', 'false']];
  return `com.HealthExport://automation?${p.map(([k, v]) => `${k}=${v}`).join('&')}`;
}
