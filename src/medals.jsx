import React, { useEffect, useRef, useState } from 'react';
import { Btn, Card, useBack } from './ui.jsx';
import { Coachy, Medal } from './clay.jsx';
import { burst, buzz } from './joy.js';
import { get, save, set, today, useStore } from './store.js';
import { MEDALS, earned, upNext } from '../shared/medals.js';
export function checkMedals() { // runs when nothing else is on screen
  const { data } = get(); const have = data.me.medals; const now = earned(data); const give = (ids, d) => save.me({ medals: { ...have, ...Object.fromEntries(ids.map((k) => [k, d])) } });
  if (!have) return give(now, ''); /* already earned before medals existed: put them on the shelf quietly */ const fresh = now.filter((k) => !(k in have)); if (fresh.length) { give(fresh, today()); set({ medals: fresh }); }
}
export function MedalShow() {
  const ids = useStore((s) => s.medals); const id = ids?.[0]; const ref = useRef(); const m = MEDALS.find((x) => x.id === id);
  useEffect(() => { if (!m) return; buzz([40, 60, 40, 60, 120]); const t = setTimeout(() => burst(ref.current, { n: 34, far: 170, big: true }), 520); const k = (e) => { if (e.key === 'Escape') next(); }; document.addEventListener('keydown', k); return () => { clearTimeout(t); document.removeEventListener('keydown', k); }; }, [id]);
  const next = () => set((s) => ({ medals: s.medals.slice(1).length ? s.medals.slice(1) : null })); useBack(next, !!m); if (!m) return null;
  return <div key={id} role="dialog" aria-modal="true" aria-label={`Medal: ${m.name}`} className="fade fixed inset-0 z-[70] mx-auto flex max-w-[480px] flex-col items-center justify-center gap-4 overflow-y-auto bg-ink lg:max-w-[600px] lg:shadow-[0_0_0_100vmax_var(--color-backdrop)] px-8 py-8 text-center"><div ref={ref} className="medal-in"><Medal id={id} className="size-[min(56vw,240px)]" /></div><h1 className="rise text-[34px] font-bold leading-tight" style={{ animationDelay: '.45s' }}>{m.name}</h1><p className="rise max-w-[30ch] text-[17px] leading-relaxed text-dusk-200" style={{ animationDelay: '.55s' }}>{m.text}</p><div className="rise" style={{ animationDelay: '.65s' }}><Coachy mood="cheer" size={120} /></div><Btn kind="main" className="!min-h-14 w-full text-[17px]" autoFocus onClick={next}>Put it on my shelf</Btn></div>;
}
export function Shelf() {
  const { data } = useStore(); const have = data.me.medals || {}; const [all, setAll] = useState(false); const got = MEDALS.filter((m) => m.id in have).reverse().sort((a, b) => (have[b.id] || '').localeCompare(have[a.id] || '')); const next = upNext(data); const N = ({ m, dim }) => <div className="text-center"><Medal id={m.id} className={`mx-auto w-full max-w-[84px] ${dim ? 'opacity-25 grayscale' : ''}`} /><p className="mt-1 text-[14px] font-semibold leading-tight">{m.name}</p>{dim && <p className="text-[13px] tabular-nums text-dusk-300">{m.of === 'minutes' ? `${Math.floor(m.at / 60)} of ${m.need / 60} hours` : `${Math.min(m.at, m.need).toLocaleString()} of ${m.need.toLocaleString()}`}</p>}</div>;
  return <Card className="space-y-4"><div><h2 className="text-xl font-semibold">Your shelf</h2><p className="text-[15px] text-dusk-300">{got.length ? 'Yours for good, days off or not.' : 'Your first medal comes with your first workout.'}</p></div>{got.length > 0 && <div className="grid grid-cols-3 gap-x-2 gap-y-4">{(all ? got : got.slice(0, 3)).map((m) => <N key={m.id} m={m} />)}</div>}{(all || !got.length) && next.length > 0 && <><h3 className="text-[15px] font-semibold text-dusk-300">Coming up</h3><div className="grid grid-cols-3 gap-2">{next.map((m) => <N key={m.id} m={m} dim />)}</div></>}{got.length > 0 && <Btn kind="bare" className="!mt-2 w-full" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show less' : got.length > 3 ? `See all ${got.length}, and what’s next` : 'See what’s next'}</Btn>}</Card>;
}
