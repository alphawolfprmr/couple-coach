// The little payoffs: bursts, buzzes and numbers that count up. All of it stays still for people who ask for less motion.
import { useEffect, useRef, useState } from 'react';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches; const INK = ['#ffb084', '#5fd6a8', '#8fcdff', '#cdb8ff', '#ffc53d', '#f0563a'];
export const buzz = (p = 18) => { try { navigator.vibrate?.(p); } catch { /* iPhones can't */ } };
export function burst(at, { n = 14, far = 74, big = false } = {}) {
  if (calm()) return; const r = at?.getBoundingClientRect ? at.getBoundingClientRect() : null; const x = r ? r.left + r.width / 2 : at?.x ?? innerWidth / 2, y = r ? r.top + r.height / 2 : at?.y ?? innerHeight / 2;
  const box = document.createElement('div'); box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:90'; document.body.append(box);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = far * (0.55 + Math.random() * 0.6), s = (big ? 11 : 7) * (0.7 + Math.random() * 0.8), round = i % 3 !== 0; const e = document.createElement('i'); e.style.cssText = `position:absolute;left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${round ? s : s * 1.7}px;border-radius:${round ? '50%' : '3px'};background:${INK[i % 6]}`; box.append(e);
    const dx = Math.cos(a) * d, dy = Math.sin(a) * d; e.animate([{ transform: 'translate(0,0) scale(.2)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(1) rotate(${a * 90}deg)`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(.3,0,.9,.6)' }, { transform: `translate(${dx * 1.15}px,${dy + (big ? 190 : 60)}px) scale(.5) rotate(${a * 260}deg)`, opacity: 0 }], { duration: big ? 1500 : 800, delay: big ? Math.random() * 120 : 0, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'both' });
  }
  setTimeout(() => box.remove(), big ? 1800 : 1000);
}
export function useCount(to, { from = 0, ms = 900, wait = 200 } = {}) {
  const [v, setV] = useState(() => (calm() ? to : from)); const was = useRef(from);
  useEffect(() => { if (calm()) { setV(to); return; } const a = was.current; let f; const t0 = performance.now() + wait; const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); setV(Math.round(a + (to - a) * (1 - (1 - k) ** 3))); if (k < 1) f = requestAnimationFrame(step); else was.current = to; }; f = requestAnimationFrame(step); return () => cancelAnimationFrame(f); }, [to]);
  return v;
}
