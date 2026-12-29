// Food search. The phone only ever talks to this server, so neither database learns who is asking.
import { bareCode, fromOff, fromUsda, fullCode, rank, unmet } from '../shared/foods.js';
const USDA = 'https://api.nal.usda.gov/fdc/v1', OFF = 'https://world.openfoodfacts.org'; const UA = 'CoupleCoach/1.0 (private family app)';
export class FoodDown extends Error { constructor(why) { super(why); this.why = why; } }
const FIELDS = 'code,product_name,product_name_en,brands,serving_size,serving_quantity,serving_quantity_unit,nutriments';
export function foodSource(env, key) {
  const go = async (url, o) => { let r; try { r = await (env.foodFetch || fetch)(url, { ...o, signal: AbortSignal.timeout(12000) }); } catch { throw new FoodDown('down'); } if (r.status === 404) return null; if (r.status === 429) throw new FoodDown('busy'); if (r.status === 401 || r.status === 403) throw new FoodDown('key'); if (!r.ok) throw new FoodDown('down'); try { return await r.json(); } catch { throw new FoodDown('down'); } };
  const usda = async (query, dataType, pageSize, all = true) => (await go(`${env.USDA_BASE || USDA}/foods/search`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key }, body: JSON.stringify({ query, dataType, pageSize, requireAllWords: all }) }))?.foods || [];
  const off = async (path) => go((env.OFF_BASE || OFF) + path, { headers: { 'user-agent': UA, accept: 'application/json' } });
  const offSearch = async (q) => { try { return ((await off(`/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&sort_by=unique_scans_n&page_size=40&fields=${FIELDS}`))?.products || []).map(fromOff); } catch (e) { if (e.why === 'busy') throw e; const r = await go(`${env.OFF_FIND || env.OFF_BASE || 'https://search.openfoodfacts.org'}/search?q=${encodeURIComponent(q)}&page_size=40&fields=${FIELDS}`, { headers: { 'user-agent': UA, accept: 'application/json' } }); return (r?.hits || []).map(fromOff); } };
  return {
    async search(q) { // the USDA first, because it's quick and official. "weak" means a word like the brand wasn't found there
      const [b, p] = await Promise.all([usda(q, ['Branded'], 50), usda(q, ['Foundation', 'SR Legacy', 'Survey (FNDDS)'], 25)]); let l = rank([...p, ...b].map(fromUsda), q); if (l.length < 3) l = rank([...p, ...b, ...(await usda(q, ['Branded', 'Survey (FNDDS)', 'SR Legacy'], 30, false))].map(fromUsda), q); return { foods: l, weak: unmet(l, q).length > 0 };
    },
    async wide(q, missing) { // then the public one, which has more brands and is slower
      let l = (await offSearch(q)).filter(Boolean); if (!rank(l, q).length && missing.length && missing.join(' ') !== q) l = (await offSearch(missing.join(' '))).filter(Boolean); return l;
    },
    async code(raw) {
      const full = fullCode(raw), c = bareCode(full); let hit = null; if (key) try { for (const q of [c.padStart(12, '0'), c.padStart(14, '0'), c.padStart(13, '0')]) { hit = (await usda(q, ['Branded'], 5, false)).map(fromUsda).find((x) => x && x.code === c); if (hit) break; } } catch (e) { if (e.why === 'key') throw e; }
      if (hit) return hit; const r = await off(`/api/v2/product/${full.length === 8 ? full : c.padStart(13, '0')}.json?fields=${FIELDS}`); return r?.product ? fromOff({ code: full, ...r.product }) : null;
    },
    check: async () => { await usda('oats', ['Branded'], 1); },
  };
}
