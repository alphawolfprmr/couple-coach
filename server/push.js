// Web Push without a library: signs with our own key (VAPID) and encrypts so only her phone can read it (RFC 8291).
import { b64, unb64 } from './secrets.js';
const enc = new TextEncoder(); const P256 = { name: 'ECDH', namedCurve: 'P-256' }; const join = (...a) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
export async function keys(store) {
  let k = await store.get('vapid'); if (k) return k; const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  k = { pub: b64(await crypto.subtle.exportKey('raw', pair.publicKey)), jwk: await crypto.subtle.exportKey('jwk', pair.privateKey) }; return (await store.add('vapid', k)) ? k : store.get('vapid');
}
const hkdf = async (salt, ikm, info, len) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));
export async function encrypt(sub, text) {
  const ua = unb64(sub.keys.p256dh), auth = unb64(sub.keys.auth); const me = await crypto.subtle.generateKey(P256, true, ['deriveBits']); const as = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey));
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, P256, false, []) }, me.privateKey, 256)); const ikm = await hkdf(auth, secret, join(enc.encode('WebPush: info\0'), ua, as), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16)); const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), join(enc.encode(text), new Uint8Array([2])))); return join(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, body);
}
const j = (o) => b64(enc.encode(JSON.stringify(o)));
export async function send(store, env, sub, msg) { // returns false when the phone is no longer listening
  const k = await keys(store); const head = `${j({ typ: 'JWT', alg: 'ES256' })}.${j({ aud: new URL(sub.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: env.PUSH_CONTACT || 'mailto:coach@example.com' })}`;
  const sig = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('jwk', k.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), enc.encode(head)));
  const r = await (env.pushFetch || fetch)(sub.endpoint, { method: 'POST', headers: { authorization: `vapid t=${head}.${sig}, k=${k.pub}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '14400', urgency: 'normal' }, body: await encrypt(sub, JSON.stringify(msg)) });
  if (r.status === 404 || r.status === 410) return false; if (!r.ok) console.warn('push', r.status, (await r.text()).slice(0, 200)); return true;
}
// Only the real push services, so nobody can point our server somewhere else.
export const okEndpoint = (u) => { try { const h = new URL(u); return h.protocol === 'https:' && /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|notify\.windows\.com)$/.test(h.hostname); } catch { return false; } };
