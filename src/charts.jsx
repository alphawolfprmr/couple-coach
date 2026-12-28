// Two small charts: bars for amounts per week, a line for something changing over time.
import React, { useEffect, useRef, useState } from 'react';
const cap = (t) => String(t).replace(/^a day, /, '').replace(/^\p{Ll}/u, (c) => c.toUpperCase()); // these start a line of their own
const H = 168, TOP = 26, BOT = 24;
function useWidth() { const ref = useRef(); const [w, setW] = useState(0); useEffect(() => { const ro = new ResizeObserver(() => setW(ref.current?.clientWidth || 0)); ro.observe(ref.current); return () => ro.disconnect(); }, []); return [ref, w]; }
const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v || 1)); return [1, 2, 2.5, 5, 10].map((k) => k * p).find((x) => x >= v) || v; };
function Table({ rows, head }) { return <details className="mt-1 text-[14px] text-dusk-400"><summary className="min-h-10 cursor-pointer content-center">See as a list</summary><table className="w-full tabular-nums"><thead><tr className="text-left"><th className="py-1 font-medium">{head[0]}</th><th className="text-right font-medium">{head[1]}</th></tr></thead><tbody>{rows.map(([a, b], i) => <tr key={i} className="border-t border-edge"><td className="py-1.5">{a}</td><td className="text-right text-dusk-100">{b}</td></tr>)}</tbody></table></details>; }
const pick = (n, w, set) => (e) => { const r = e.currentTarget.getBoundingClientRect(); set(Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)))); };
const Axis = ({ w, y, label }) => <g><line x1="0" x2={w} y1={y} y2={y} stroke="var(--color-edge)" /><text x="0" y={y - 5} fontSize="12" fill="var(--color-dusk-400)">{label}</text></g>;

export function Bars({ data, color, fmt, unit, head, label }) { // data: [{ label, tip, v }]
  const [ref, w] = useWidth(); const [at, setAt] = useState(null); const top = Math.max(...data.map((d) => d.v), unit); const max = unit === 30 ? [30, 60, 90, 120, 180, 240, 300, 360, 480, 600, 900].find((k) => k >= top) || top : nice(top); const y = (v) => TOP + (H - TOP - BOT) * (1 - v / max); const step = w / data.length; const bw = Math.min(24, step - 3); const d = at !== null && data[at]; const every = Math.ceil(data.length / Math.max(1, Math.floor(w / 52)));
  return <div><div ref={ref} className="relative" style={{ height: H }}>{w > 0 && <svg width={w} height={H} role="img" aria-label={label} className="touch-pan-y" onPointerMove={pick(data.length, w, setAt)} onPointerDown={pick(data.length, w, setAt)} onPointerLeave={() => setAt(null)}>
    <Axis w={w} y={y(max)} label={fmt(max)} /><line x1="0" x2={w} y1={y(0)} y2={y(0)} stroke="var(--color-dusk-600)" />
    {data.map((b, i) => { const x = i * step + (step - bw) / 2, h = y(0) - y(b.v), r = Math.min(4, h, bw / 2); return <g key={i}>{h > 0 && <path d={`M${x},${y(0)}v${-(h - r)}q0,${-r} ${r},${-r}h${bw - 2 * r}q${r},0 ${r},${r}v${h - r}z`} fill={color} opacity={d && at !== i ? 0.45 : 1} />}{(data.length - 1 - i) % every === 0 && <text x={i * step + step / 2} y={H - 6} textAnchor={i === data.length - 1 && every > 1 ? 'end' : 'middle'} dx={i === data.length - 1 && every > 1 ? step / 2 : 0} fontSize="12" fill="var(--color-dusk-400)">{b.label}</text>}</g>; })}</svg>}
    {d && <Tip x={at * step + step / 2} w={w}><strong>{fmt(d.v)}</strong> {d.tip}</Tip>}</div><Table head={head} rows={data.filter((b) => b.v).reverse().map((b) => [cap(b.tip), fmt(b.v)])} /></div>;
}
const Tip = ({ x, w, children }) => <div className="pointer-events-none absolute top-0 whitespace-nowrap rounded-lg bg-dusk-100 px-2.5 py-1 text-[13px] text-dusk-950" style={{ left: x, transform: `translateX(${x < 70 ? '-10%' : x > w - 70 ? '-90%' : '-50%'})` }}>{children}</div>;

export function Line({ data, color, fmt, head, label, guide }) { // data: [{ t (day number), tip, v }]
  const [ref, w] = useWidth(); const [at, setAt] = useState(null); const vs = [...data, ...(guide || [])].map((d) => d.v); let lo = Math.min(...vs), hi = Math.max(...vs); const pad = Math.max((hi - lo) * 0.2, hi * 0.012, 1); lo = Math.floor(lo - pad); hi = Math.ceil(hi + pad);
  const t0 = Math.min(data[0].t, guide?.[0].t ?? 1e9), t1 = data.at(-1).t; const x = (t) => 46 + ((w - 56) * (t - t0)) / Math.max(1, t1 - t0); const y = (v) => TOP + (H - TOP - BOT) * (1 - (v - lo) / (hi - lo)); const d = data[at];
  const near = (e) => { const px = e.clientX - e.currentTarget.getBoundingClientRect().left; let b = 0; data.forEach((q, i) => { if (Math.abs(x(q.t) - px) < Math.abs(x(data[b].t) - px)) b = i; }); setAt(b); }; const end = data.at(-1);
  return <div><div ref={ref} className="relative" style={{ height: H }}>{w > 0 && <svg width={w} height={H} role="img" aria-label={label} className="touch-pan-y" onPointerMove={near} onPointerDown={near} onPointerLeave={() => setAt(null)}>
    <Axis w={w} y={y(hi)} label={fmt(hi)} /><Axis w={w} y={y(lo)} label={fmt(lo)} />
    {guide && <line x1={x(guide[0].t)} y1={y(guide[0].v)} x2={x(guide[1].t)} y2={y(guide[1].v)} stroke="var(--color-stretch)" strokeWidth="2" strokeDasharray="5 5" />}
    {data.length > 1 && <path d={data.map((q, i) => `${i ? 'L' : 'M'}${x(q.t)},${y(q.v)}`).join('')} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
    {(data.length < 16 ? data : [end]).map((q) => <circle key={q.t} cx={x(q.t)} cy={y(q.v)} r="4.5" fill={color} stroke="var(--color-card)" strokeWidth="2" />)}
    {d && <g><line x1={x(d.t)} x2={x(d.t)} y1={TOP} y2={H - BOT} stroke="var(--color-dusk-500)" /><circle cx={x(d.t)} cy={y(d.v)} r="6" fill={color} stroke="var(--color-card)" strokeWidth="2" /></g>}
    <text x="46" y={H - 6} fontSize="12" fill="var(--color-dusk-400)">{cap(data[0].tip)}</text>{data.length > 1 && <text x={w - 8} y={H - 6} textAnchor="end" fontSize="12" fill="var(--color-dusk-400)">{cap(end.tip)}</text>}</svg>}
    {d && <Tip x={x(d.t)} w={w}><strong>{fmt(d.v)}</strong> {d.tip}</Tip>}</div><Table head={head} rows={[...data].reverse().map((q) => [cap(q.tip), fmt(q.v)])} /></div>;
}
