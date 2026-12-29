// One small key/value table is all two people need. Same interface for D1 and for tests.
export function d1Store(db) {
  let ready;
  const init = () => (ready ||= db.prepare('CREATE TABLE IF NOT EXISTS docs (k TEXT PRIMARY KEY, v TEXT NOT NULL)').run().catch((e) => { ready = null; throw e; }));
  return {
    async get(k) { await init(); const r = await db.prepare('SELECT v FROM docs WHERE k = ?').bind(k).first(); return r ? JSON.parse(r.v) : null; },
    async put(k, v) { await init(); await db.prepare('INSERT INTO docs (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = ?2').bind(k, JSON.stringify(v)).run(); },
    async add(k, v) { await init(); const r = await db.prepare('INSERT INTO docs (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO NOTHING').bind(k, JSON.stringify(v)).run(); return r.meta.changes > 0; },
    async putMany(list) { await init(); if (list.length) await db.prepare("INSERT INTO docs (k, v) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?1) WHERE true ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(JSON.stringify(list.map(([k, v]) => [k, JSON.stringify(v)]))).run(); }, // one query however many there are
    async del(k) { await init(); const r = await db.prepare('DELETE FROM docs WHERE k = ?').bind(k).run(); return r.meta.changes > 0; },
    async list(prefix, from = '') { await init(); const r = await db.prepare('SELECT k, v FROM docs WHERE k >= ? AND k < ? ORDER BY k').bind(prefix + from, prefix + '\uffff').all(); return r.results.map((x) => ({ k: x.k.slice(prefix.length), v: JSON.parse(x.v) })); },
  };
}
export function memoryStore(m = new Map()) {
  return {
    map: m,
    async get(k) { return m.has(k) ? JSON.parse(m.get(k)) : null; },
    async put(k, v) { m.set(k, JSON.stringify(v)); },
    async putMany(list) { for (const [k, v] of list) m.set(k, JSON.stringify(v)); },
    async add(k, v) { if (m.has(k)) return false; m.set(k, JSON.stringify(v)); return true; },
    async del(k) { return m.delete(k); },
    async list(prefix, from = '') { return [...m.keys()].filter((k) => k.startsWith(prefix) && k >= prefix + from).sort().map((k) => ({ k: k.slice(prefix.length), v: JSON.parse(m.get(k)) })); },
  };
}
