// How the app looks: light, dark or whatever the phone is doing, in one of five colors. Follows the person, not the phone.
import React from 'react';
import { Check } from 'lucide-react';
import { Sheet, cx } from './ui.jsx';
import { get, local, save, useStore } from './store.js';
export const MODES = [['auto', 'Match my phone'], ['light', 'Light'], ['dark', 'Dark']];
export const COLORS = [['plum', 'Plum', 290, 1], ['ocean', 'Ocean', 248, 0.85], ['forest', 'Forest', 168, 0.5], ['berry', 'Berry', 352, 0.8], ['plain', 'Plain', 290, 0.06]];
const light = matchMedia('(prefers-color-scheme: light)');
export const split = (t) => { const [m, c] = String(t || '').split(' '); return [MODES.some((x) => x[0] === m) ? m : 'dark', COLORS.some((x) => x[0] === c) ? c : 'plum']; };
const real = (m) => (m === 'auto' ? (light.matches ? 'light' : 'dark') : m);
export function wear(t) { const [m, c] = split(t); const d = document.documentElement.dataset; if (d.mode !== real(m)) d.mode = real(m); if (d.color !== c) d.color = c; document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).backgroundColor); if (local.get('theme') !== `${m} ${c}`) local.set('theme', `${m} ${c}`); }
light.addEventListener?.('change', () => { const t = get().data?.me.theme; if (split(t)[0] === 'auto') wear(t); });
export const themeName = (t) => { const [m, c] = split(t); return `${MODES.find((x) => x[0] === m)[1]}, ${COLORS.find((x) => x[0] === c)[1].toLowerCase()}`; };
function Mini({ mode, hue, tint, plain }) { // a tiny Today screen in that color
  const k = (l, c) => `oklch(${l} ${c * tint} ${hue})`; const d = mode === 'dark'; const bg = d ? (plain ? '#000' : k(0.225, 0.051)) : k(0.962, 0.013), card = d ? (plain ? '#17171a' : k(0.269, 0.062)) : k(0.995, 0.003), top = d ? '#f6f3fd' : k(0.915, 0.045), ink = d ? k(0.84, 0.045) : k(0.4, 0.06);
  return <span aria-hidden="true" className="flex h-[104px] w-full flex-col gap-1.5 overflow-hidden rounded-2xl border border-edge p-2" style={{ background: bg }}><i className="block h-7 rounded-lg" style={{ background: top }} /><i className="block h-7 rounded-lg" style={{ background: d ? '#8fcdff' : '#7fc3ff' }} /><i className="flex flex-1 items-center rounded-lg px-1.5" style={{ background: card }}><b className="h-1 w-3/5 rounded-full" style={{ background: ink }} /></i></span>;
}
export function ThemeSheet({ close }) {
  const [m, c] = split(useStore((s) => s.data.me.theme)); const pick = (a, b) => { wear(`${a} ${b}`); save.me({ theme: `${a} ${b}` }); };
  return <Sheet title="Theme" onClose={close}><div className="space-y-5 pt-1"><div className="grid grid-cols-3 gap-1 rounded-2xl bg-ink p-1" role="group" aria-label="Light or dark">{MODES.map(([k, l]) => <button type="button" key={k} aria-pressed={m === k} onClick={() => pick(k, c)} className={cx('min-h-12 rounded-xl px-1 text-[15px] font-medium leading-tight', m === k ? 'bg-dusk-700 text-dusk-100' : 'text-dusk-300')}>{l}</button>)}</div>
    <div className="grid grid-cols-3 gap-3" role="group" aria-label="Color">{COLORS.map(([k, l, hue, tint]) => <button type="button" key={k} aria-pressed={c === k} onClick={() => pick(m, k)} className={cx('rounded-3xl border-2 p-1.5 pb-2 text-[15px] font-medium', c === k ? 'border-glow-400' : 'border-transparent')}><Mini mode={real(m)} hue={hue} tint={tint} plain={k === 'plain'} /><span className="mt-1.5 flex items-center justify-center gap-1">{c === k && <Check size={15} strokeWidth={3} className="text-glow-300" />}{l}</span></button>)}</div>
    <p className="text-[15px] leading-relaxed text-dusk-300">This is just for you. Your partner picks their own.</p></div></Sheet>;
}
