// Moves the app to the newest version by itself, but only when nobody would notice: never in a workout,
// with a menu open, with something typed, or while anything is still being sent.
import { get, pending, set, working } from './store.js';
const IDLE = 60000, EVERY = 15 * 60000;
export const filesIn = (html) => [...new Set(html.match(/\/assets\/index-[\w-]+\.(?:js|css)/g) || [])].sort().join();
export function clear(s, doc, { waiting = 0, sending = 0 } = {}) {
  if (s.phase !== 'app' || s.player || s.sheet || s.medals || s.toast || s.localChat?.length || s.coachSend || s.coachDraft || !s.online || waiting || sending) return false;
  if (doc.querySelector('[role=dialog],[role=alertdialog],img[alt="Attached"]')) return false;
  return ![...doc.querySelectorAll('input:not([type=file]):not([type=checkbox]):not([type=radio]):not([type=range]),textarea')].some((e) => e === doc.activeElement || e.value !== '');
}
const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); return true; } catch { return false; } } };
export function keepFresh() {
  const mine = filesIn([...document.querySelectorAll('script[src],link[rel=stylesheet][href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).join(' '));
  const tab = store.get('coach-tab'); store.set('coach-tab', null); if (['today', 'week', 'coach', 'food', 'progress', 'settings'].includes(tab)) set({ tab });
  if (!mine) return () => {};
  let next = '', looked = Date.now(), touched = Date.now(), back = 0, off = false;
  const look = async () => { if (next) return; looked = Date.now(); try { const r = await fetch('/', { cache: 'no-store' }); const n = r.ok ? filesIn(await r.text()) : ''; if (n && n !== mine && store.get('coach-new') !== n) next = n; } catch { /* no signal, try later */ } };
  const move = () => {
    if (off || !next || document.hidden || !clear(get(), document, { waiting: pending(), sending: working() })) return;
    if (!(back && touched < back && Date.now() - back < 8000) && Date.now() - touched < IDLE) return; // just came back and hasn't tapped anything, or it has been sitting untouched
    if (!store.set('coach-new', next)) return; // remembered, so it can never go round in circles
    store.set('coach-tab', get().tab); off = true; location.reload();
  };
  const touch = () => { touched = Date.now(); };
  const seen = async () => { if (document.hidden) return; back = Date.now(); await look(); move(); if (next) setTimeout(move, 2500); };
  const beat = setInterval(async () => { if (document.hidden) return; if (Date.now() - looked > EVERY) await look(); move(); }, 20000);
  const on = ['pointerdown', 'keydown', 'scroll', 'touchmove']; on.forEach((e) => addEventListener(e, touch, { passive: true, capture: true })); document.addEventListener('visibilitychange', seen);
  return () => { off = true; clearInterval(beat); on.forEach((e) => removeEventListener(e, touch, { capture: true })); document.removeEventListener('visibilitychange', seen); };
}
