// Saved meals: things that get eaten together, logged together.
import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Btn, Chip, Sheet } from './ui.jsx';
import { api, get, save, toast, today, useStore } from './store.js';
import { MEALS, addFood, foodOn, mealNow } from './food.jsx';
import { mealSum, scaled } from '../shared/foods.js';
import { uid } from '../shared/library.js';
const n0 = (v) => Math.round(v).toLocaleString();
export const sumLine = (m) => { const t = mealSum(m); return `${n0(t.cal)} cal, ${n0(t.p)} g protein`; };
export function logMeal(m, date, slot, k = 1) { const { data } = get(); const old = foodOn(data, date); addFood(data, m.items.map((e) => scaled(e, k)), date, slot); return () => save.food(date, old); }
// Names made of two foods and a plus are placeholders. Coach can turn them into something a person would say.
export const unnamed = (l) => (l || []).filter((m) => / \+ /.test(m.name));
export async function nameMeals(l) { const { names } = await api('POST', 'coach/names', { meals: l.map((m) => m.items.map((e) => e.name)) }); return l.map((m, i) => ({ ...m, name: names[i] || m.name })); }
export function MealSheet({ id, from, date = today(), slot, close, onAdd, onBack }) { // log one, change one, or make one from what's in the diary
  const { data } = useStore(); const list = data.meals || []; const had = list.find((m) => m.id === id); const [m, setM] = useState(slot || had?.m || mealNow()); const [k, setK] = useState(1); const [edit, setEdit] = useState(!had); const [name, setName] = useState(had?.name || ''); const [items, setItems] = useState(had?.items || (from ? foodOn(data, date).entries.filter((e) => e.m === from).map(({ id: _, m: __, ...e }) => e) : [])); const hide = data.me.hideNumbers;
  const keep = () => { const n = { id: had?.id || uid(), name: name.trim() || 'My meal', m: had?.m || from, ...(had?.n ? { n: had.n } : {}), items }; save.meals(had ? list.map((x) => (x.id === had.id ? n : x)) : [n, ...list]); toast(had ? 'Saved' : 'Saved to your meals', () => save.meals(list)); if (had) setEdit(false); else close(); };
  if (edit) return <Sheet title={had ? 'Change this meal' : 'Save as a meal'} onClose={close} onBack={had ? () => setEdit(false) : undefined} foot={<Btn kind="main" className="w-full" disabled={!items.length || !name.trim()} onClick={keep}>Save</Btn>}><div className="space-y-4 pt-1"><label className="block text-[14px] text-dusk-300">What do you call it?<input className="field mt-1" value={name} maxLength={60} placeholder="Loaded potato" onChange={(e) => setName(e.target.value)} /></label>
    <div className="divide-y divide-edge">{items.map((e, i) => <div key={i} className="flex items-center gap-2 py-1.5"><span className="min-w-0 flex-1"><span className="block text-[16px] leading-snug">{e.name}</span><span className="block text-[14px] text-dusk-300">{[e.amt, !hide && `${n0(e.cal)} cal`].filter(Boolean).join(', ')}</span></span><button type="button" aria-label={`Take out ${e.name}`} className="grid size-11 shrink-0 place-items-center text-dusk-400" onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 size={18} /></button></div>)}</div>
    {had && <Btn className="w-full" onClick={() => { save.meals(list.filter((x) => x.id !== had.id)); close(); toast(`Deleted ${had.name}`, () => save.meals(list)); }}>Delete this meal</Btn>}</div></Sheet>;
  const t = mealSum({ items: had.items.map((e) => scaled(e, k)) });
  return <Sheet title={had.name} onClose={close} onBack={onBack} foot={<div className="flex gap-2.5"><Btn kind="main" className="flex-1" onClick={() => { if (onAdd) { onAdd(had.items.map((e) => scaled(e, k))); return; } const undo = logMeal(had, date, m, k); close(); toast(`Added ${had.name}`, undo); }}>Add to {MEALS.find(([x]) => x === m)[1].toLowerCase()}</Btn></div>}><div className="space-y-5 pt-1">
    {!hide && <div className="grid grid-cols-4 gap-2 rounded-3xl bg-rest px-3 py-4 text-center text-dusk-950">{[['Calories', n0(t.cal)], ['Protein', `${n0(t.p)} g`], ['Carbs', `${n0(t.c)} g`], ['Fat', `${n0(t.f)} g`]].map(([l, v]) => <div key={l}><p className="font-head text-[20px] font-bold leading-tight tabular-nums">{v}</p><p className="text-[13px] font-medium">{l}</p></div>)}</div>}
    <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="How much?">{[[0.5, 'Half'], [1, 'As is'], [1.5, '1½'], [2, 'Double']].map(([v, l]) => <Chip key={v} on={k === v} className="!px-0" onClick={() => setK(v)}>{l}</Chip>)}</div>
    {!onAdd && <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Which meal?">{MEALS.map(([v, l]) => <Chip key={v} on={m === v} className="!px-0 !text-[14px]" onClick={() => setM(v)}>{l}</Chip>)}</div>}
    <div className="divide-y divide-edge">{had.items.map((e, i) => { const x = scaled(e, k); return <div key={i} className="flex justify-between gap-3 py-2.5"><span className="min-w-0"><span className="block text-[16px] leading-snug">{x.name}</span><span className="block text-[14px] text-dusk-300">{x.amt}</span></span>{!hide && <span className="shrink-0 text-[15px] tabular-nums text-dusk-300">{n0(x.cal)}</span>}</div>; })}</div><Btn className="w-full" onClick={() => setEdit(true)}>Rename or change it</Btn></div></Sheet>;
}
