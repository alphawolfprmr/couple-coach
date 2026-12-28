// Sign-in tokens are random and stored only as hashes. Coach chats are encrypted with a
// per-person key, and that key is itself locked with the sign-in token on their phone.
const enc = new TextEncoder(); const dec = new TextDecoder();
export const b64 = (u) => { let s = ''; for (const b of new Uint8Array(u)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const random = (n = 32) => b64(crypto.getRandomValues(new Uint8Array(n)));
const sha = (s) => crypto.subtle.digest('SHA-256', enc.encode(s));
export const idOf = async (token) => b64(await sha('id:' + token));
const keyFrom = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function seal(raw, text) { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(raw), enc.encode(text))); }
async function open(raw, box) { const [iv, ct] = box.split('.'); return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await keyFrom(raw), unb64(ct))); }
export const wrapKey = async (token, dk) => seal(await sha('wrap:' + token), dk);
export const unwrapKey = async (token, box) => open(await sha('wrap:' + token), box);
export const sealJson = (dk, v) => seal(unb64(dk), JSON.stringify(v));
export const openJson = async (dk, box) => JSON.parse(await open(unb64(dk), box));
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const code = (n) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => ALPHA[x % ALPHA.length]).join('');
export const tidy = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
