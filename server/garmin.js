// Reads one person's own Garmin data with the personal API key they made on Garmin's site. Read-only: it can't change anything there.
// Paths follow Garmin's official client: github.com/garmin/connect-personal-api-python
import { readActivities, readFood, readSteps } from '../shared/garmin.js';
import { addDays } from '../shared/planner.js';
const HOST = 'https://personal.connectapi.garmin.com'; const HOUR = 36e5;
const expOf = (jwt) => { try { return JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000 || 0; } catch { return 0; } };
class Refused extends Error { constructor(why, wait) { super(why); this.why = why; this.wait = wait; } }
export async function pull(store, env, uid, local, days = 3, now = false) { // days ≤ 28, the most Garmin allows for steps
  const id = 'garmin:' + uid; const g = await store.get(id); if (!g) return null; if (g.wait > Date.now() && !(now && g.err !== 'busy')) return { err: g.err || null, got: null };
  const go = async (path, headers, method = 'GET') => { let r; try { r = await (env.garminFetch || fetch)((env.GARMIN_BASE || HOST) + path, { method, headers, signal: AbortSignal.timeout(20000) }); } catch { throw new Refused('down'); } if (r.status === 401 || r.status === 403) throw new Refused('key'); if (r.status === 429) throw new Refused('busy', Math.min(6 * HOUR, Math.max(HOUR, (parseInt(r.headers.get('retry-after'), 10) || 0) * 1000))); if (!r.ok) throw new Refused('down'); return r; };
  const token = async () => { const t = (await (await go('/personalapitoken-service/personal-api/personal-api-key/token', { authorization: `ApiKey ${g.key}` }, 'POST')).text()).trim(); let v = t; try { const j = JSON.parse(t); v = typeof j === 'string' ? j : j.access_token || j.accessToken || j.token || ''; } catch { /* Garmin sends the bare token */ } if (!v) throw new Refused('down'); g.tok = v; g.exp = expOf(v) || Date.now() + 20 * HOUR; };
  try {
    if (!g.tok || g.exp < Date.now() + HOUR) await token();
    const read = async (path) => { const r = await go(path, { authorization: `Bearer ${g.tok}`, accept: 'application/json' }); const t = await r.text(); return t ? JSON.parse(t) : null; };
    const from = addDays(local, -(days - 1)); const both = async () => [await read(`/usersummary-service/stats/steps/daily/${from}/${local}`), await read(`/activitylist-service/activities/search/activities?start=0&limit=${days > 5 ? 60 : 20}&startDate=${from}&endDate=${local}`)];
    let res; try { res = await both(); } catch (e) { if (e.why !== 'key') throw e; await token(); res = await both(); } // a token can be cancelled early
    const got = { days: readSteps(res[0]), workouts: readActivities(res[1]) };
    try { for (const d of [local, addDays(local, -1)]) { const extra = async (p) => { try { return await read(p); } catch (e) { if (e.why === 'busy') throw e; return null; } }; const log = await extra(`/nutrition-service/food/logs/${d}?includeGoals=false&includeMedia=false`); const f = readFood(log, log?.dailyNutritionContent?.calories ? null : await extra(`/usersummary-service/usersummary/daily?calendarDate=${d}`)); if (Object.keys(f).length) got.days[d] = { ...got.days[d], ...f }; } } catch { /* food is a bonus: steps and workouts still count */ } Object.assign(g, { at: Date.now(), err: null, wait: 0 }); await put(store, id, g); return { err: null, got };
  } catch (e) { const why = e.why || 'down'; if (why === 'key') { delete g.tok; delete g.exp; } Object.assign(g, { err: why, wait: Date.now() + (e.wait || (why === 'key' ? 12 * HOUR : HOUR / 4)) }); await put(store, id, g); return { err: why, got: null }; }
}
const put = async (store, id, g) => { const now = await store.get(id); if (now && now.key === g.key) await store.put(id, g); }; // don't bring back a connection that was removed meanwhile
