import React from 'react';
import { Chip } from './ui.jsx';
import { GEAR, GEAR_LABEL, readGear } from '../shared/gear.js';
export default function GearPicker({ v, onChange }) {
  const eq = v.equipment || []; const flip = (k) => onChange({ equipment: eq.includes(k) ? eq.filter((x) => x !== k) : [...eq, k] });
  return <div className="space-y-3"><label className="block text-[14px] text-dusk-300">Type what you have<input className="field mt-1" placeholder="Dumbbells, a treadmill, yoga mat…" value={v.gear || ''} onChange={(e) => onChange({ gear: e.target.value.slice(0, 300) })} onBlur={(e) => { const more = readGear(e.target.value).filter((k) => !eq.includes(k)); if (more.length) onChange({ equipment: [...eq, ...more] }); }} /></label>{eq.includes('dumbbells') && <label className="block text-[14px] text-dusk-300">Which dumbbell weights do you have? (optional)<input inputMode="text" className="field mt-1" placeholder="5, 10 and 15 lb" value={v.dumbbells || ''} onChange={(e) => onChange({ dumbbells: e.target.value.slice(0, 80) })} /></label>}<p className="text-[14px] text-dusk-300">Or tap everything that fits</p>{['Weights', 'Cardio', 'Everything'].map((g) => <div key={g} className="flex flex-wrap gap-2">{GEAR.filter((x) => x[2] === g).map(([k, l]) => <Chip key={k} on={eq.includes(k)} onClick={() => flip(k)}>{l}</Chip>)}</div>)}</div>;
}
export const gearText = (d) => { const read = readGear(d.gear); return [d.gear?.trim(), ...(d.equipment || []).filter((k) => !read.includes(k)).map((k) => GEAR_LABEL[k])].filter(Boolean).join(', ') || 'Just me'; };
