import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, ChevronRight, CornerDownLeft, Lock, Plus, X } from 'lucide-react';
import { Btn, Card, CoachMark, Dots, PlanDays, Sheet, Text, shrink } from './ui.jsx';
import { Bubble, Composer } from './onboarding.jsx';
import { addFood } from './food.jsx';
import { api, coachOn, dayFor, get, local, DEMO, save, set, targetsFor, toast, today, useStore } from './store.js';
import { uid } from '../shared/library.js';
import { Weeks } from './month.jsx';
import { adjust, buildWeeks, clampWeek, isOver, nextBlock } from '../shared/block.js';
import { Coachy } from './clay.jsx';
import { carryOut } from './doit.js';
import { nextUp, openers, prompts, weekLine } from './prompts.jsx';
import { careNote, readLimits } from '../shared/limits.js';
import { AimCard, DidIt } from './goalcard.jsx';
import { hear } from '../shared/listen.js';
import { readMoves, readSwap, screen } from '../shared/moves.js';
import { aimCheck, aimText, settleAim } from '../shared/goal.js';
import { buildPlan, dayKey, daysBetween, foodTotals, remaining, suggestTargets, targetBlock, tweakTargets } from '../shared/planner.js';

export const loadPlan = (plan) => { const { data } = get(); const old = data.plan; const day = dayFor(data, today()); if (data.logs[today()]?.done.length && !day.rest) save.over(today(), day); /* today's started workout stays put */ save.plan(plan.keep ? { ...plan, keep: undefined } : { ...plan, startedOn: today(), weeks: plan.weeks || buildWeeks(plan.days, data.me) }); set({ tab: 'week', sheet: null, viewing: false, month: true }); toast('Your plan is updated', () => save.plan(old)); };
export const offlineWhy = (s) => (DEMO ? 'This preview isn’t connected to Gemini. Plain requests still work: a goal, your weight, “only have 15 minutes”, “move this to Thursday”.' : !s.online ? 'You’re offline, so I can’t reach Gemini. Everything else works, and your changes are saved on this phone.' : (s.coachDown || s.data.coach) === 'nokey' ? 'Live chat is off because the server has no Gemini key yet. I can still build plans and targets.' : (s.coachDown || s.data.coach) === 'badkey' ? 'Live chat is off because Google didn’t accept the Gemini key on the server.' : 'Gemini isn’t answering right now. I can still build plans and targets.');

function builtIn(text, s) { // what the coach can do with no Gemini at all
  const { data } = s; const t = text.toLowerCase(); const m = { id: uid(), role: 'coach', at: Date.now() }; const h = hear(text, today()); const sw = readSwap(text, data.routines); if (sw) { const r = readMoves(sw.moves, data.routines); const sc = screen(r.ex, data.me.limits); if (sc.ex.length) return { ...m, text: sc.out.length ? `Done, but I left out ${sc.out.join(', ')} because of what you’ve told me about your health.` : 'Done.', do: { workout: { when: sw.when, mode: 'replace', title: '', ex: sc.ex } } }; }
  if (h.aim) { const aim = settleAim(h.aim, data.me, today()); const b = targetBlock(data.me); if (b && aim?.type) return { ...m, text: b }; if (aim && aimText(aim)) return { ...m, text: aim.type === 'lose' && !aim.note ? 'I like that. Steady is what lasts. Here’s how I’d set it up.' : 'Here’s how I’d set it up.', aim, ...(['lose', 'gain'].includes(aim.type) ? { targets: suggestTargets({ ...data.me, aim }) } : {}) }; }
  if (h.log_weight || h.log_steps || h.today || h.move_to) return { ...m, text: h.today === 'rest' ? 'Of course. Rest is training too.' : h.today === 'short' ? 'Totally fine. Fifteen minutes counts in full.' : h.move_to ? 'Done. No harm in moving things around.' : 'Got it, thank you.', do: h };
  const sore = /\b(hurt|sore|pain|ache|achy|injur|sprain|strain|pull|faint|dizz)/.test(t) && !/\b(better|gone|no longer|fine now)\b/.test(t) && readLimits(text);
  if (sore) return { ...m, text: careNote(sore) || 'Sorry to hear that. Don’t push through joint pain. I’ve planned around it. If it’s sharp, swollen, or no better in about a week, have a doctor or physical therapist look at it.', do: { ...h, limits: sore } };
  if (/workout|plan|week|revise/.test(t)) { const plan = buildPlan(data.me, 1 + get().localChat.length); return { ...m, text: `Here’s a fresh plan from my built-in planner. ${plan.why}`, plan }; }
  if (/target|macro|calorie|protein/.test(t) && !/meal|recipe|remaining/.test(t)) { const b = targetBlock(data.me); if (b) return { ...m, text: b }; const r = data.me.targets && /more|less|high|low|cut|bump/.test(t) ? tweakTargets(data.me.targets, t) : { targets: suggestTargets(data.me) }; return { ...m, text: r.note || r.targets.rationale, targets: r.targets }; }
  const left = remaining(targetsFor(data, today()), data.food[today()]);
  if (/meal|recipe|dinner|eat/.test(t) && left && !targetBlock(data.me)) return { ...m, text: `You have about ${left.calories} calories and ${left.protein} g of protein left. A simple shape that works: a palm or two of protein, a fist of rice or potatoes, and as many vegetables as you like. I can suggest real recipes once Gemini is back.` };
  return { ...m, text: 'I can’t answer that one until I’m connected to Gemini. Right now I can still build you a new week or work out calorie targets.' };
}
const isoOf = (at) => new Intl.DateTimeFormat('en-CA').format(new Date(at));
const AGREE = /^((oh |ok(ay)? |yes |yep |yeah )?(yes|yep|yeah|ok(ay)?|sure|perfect|love it|load it|accept( it)?|do it|let.?s do it|(that |this |it )?(looks|sounds) (great|good|perfect)|use (it|this|that)))( to me| please| thanks| thank you)?$/i; // only a plain yes loads a suggested plan. "Yes, but..." goes to Coach
function Extras({ m, data }) {
  const [used, setUsed] = useState(false); const [open, setOpen] = useState(false);
  return <>
    {m.plan && <Card className="mt-3 space-y-2 !p-4"><h3 className="text-[16px] font-semibold">{m.plan.label}</h3><PlanDays plan={m.plan} />{data.plan?.long && <p className="text-[14px] leading-snug text-amber-200">Loading this would replace the plan you brought in.</p>}{isoOf(m.at) !== today() ? <Btn className="w-full" onClick={() => loadPlan(m.plan)}>Load this older plan</Btn> : <Btn kind="main" className="w-full" disabled={used} onClick={() => { setUsed(true); loadPlan(m.plan); }}>{used ? 'Loaded' : 'Accept & load into Workouts'}</Btn>}</Card>}
    {m.done?.map((d, i) => <DidIt key={i} d={d} />)}
    {m.aim && <AimCard m={m} data={data} />}
    {m.targets && !m.aim && <Card className="mt-3 space-y-3 !p-4"><div className="grid grid-cols-4 text-center">{[['Calories', m.targets.calories], ['Protein', `${m.targets.protein}g`], ['Carbs', `${m.targets.carbs}g`], ['Fat', `${m.targets.fat}g`]].map(([l, v]) => <div key={l}><p className="text-[18px] font-semibold tabular-nums">{v}</p><p className="text-[13px] text-dusk-400">{l}</p></div>)}</div><Btn kind="main" className="w-full" disabled={used} onClick={() => { const old = data.me.targets; save.me({ targets: m.targets }); setUsed(true); toast('Targets saved', () => { save.me({ targets: old }); setUsed(false); }); }}>{used ? 'Saved' : 'Accept & save targets'}</Btn></Card>}
    {m.meal && <Card className="mt-3 space-y-3 !p-4"><div><h3 className="text-[16px] font-semibold">{m.meal.name}</h3>{!data.me.hideNumbers && <p className="text-[14px] tabular-nums text-dusk-400">About {m.meal.cal} calories, {m.meal.p} g protein, {m.meal.c} g carbs, {m.meal.f} g fat</p>}</div>
      {open && <div className="space-y-3 text-[15px] text-dusk-300"><ul className="list-disc space-y-0.5 pl-5">{m.meal.ingredients.map((x, i) => <li key={i}>{x}</li>)}</ul><ol className="list-decimal space-y-1.5 pl-5">{m.meal.steps.map((x, i) => <li key={i}>{x}</li>)}</ol></div>}
      <div className="flex gap-2">{(m.meal.steps?.length > 0 || m.meal.ingredients?.length > 0) && <Btn className="flex-1" onClick={() => setOpen(!open)}>{open ? 'Hide recipe' : 'See recipe'}</Btn>}<Btn className="flex-1" disabled={used} onClick={() => { addFood(data, [m.meal]); setUsed(true); toast('Added to today'); }}>{used ? 'Logged' : 'I ate this'}</Btn></div>
      <Btn kind="bare" className="!min-h-10 w-full" onClick={() => { save.favs([{ ...m.meal, id: uid() }, ...data.favs]); toast('Saved to favorites'); }}>Save to favorites</Btn></Card>}
  </>;
}
export default function Coach() {
  const s = useStore(); const { data } = s; const on = coachOn(s); const [chat, setChat] = useState(null); const [busy, setBusy] = useState(false); const [photo, setPhoto] = useState(null); const [ideas, setIdeas] = useState(false); const [draft, setDraft] = useState(s.coachDraft || ''); useEffect(() => { if (s.coachDraft) { setDraft(s.coachDraft); set({ coachDraft: null }); } }, [s.coachDraft]); useEffect(() => { if (chat && s.coachSend) { const q = s.coachSend; set({ coachSend: null }); send(q); } }, [chat, s.coachSend]); const end = useRef(), lastSaid = useRef(); const pick = useRef();
  useEffect(() => { api('GET', 'coach/history').then((r) => setChat(r.chat)).catch(() => setChat([])); }, []);
  const all = [...(chat || []), ...s.localChat].sort((a, b) => a.at - b.at);
  useEffect(() => { const l = lastSaid.current; if (l && !busy && all.at(-1)?.role !== 'me') l.scrollIntoView({ block: 'start' }); else end.current?.scrollIntoView({ block: 'end' }); }, [chat, busy, s.localChat]); // land on the start of a new reply, not the bottom of a long one
  async function send(text) {
    const prev = all.at(-1); if (prev?.plan && isoOf(prev.at) === today() && !data.plan?.long && AGREE.test(text.replace(/[.,!]/g, '').trim())) { loadPlan(prev.plan); return; }
    local.set('hi', 1); set({ saidHi: true }); const img = photo; const mine = { id: uid(), role: 'me', text, at: Date.now(), photo: !!img }; setPhoto(null);
    if (!on) { const st = get(); const b = builtIn(text, st); const done = carryOut(b.do); set((z) => ({ localChat: [...z.localChat, mine, { ...b, done, at: Date.now() + 1 }] })); return; }
    setBusy(true); setChat((c) => [...(c || []), mine]);
    try { const r = await api('POST', 'coach/chat', { text, image: img }); const done = carryOut(r.msg.do); setChat((c) => [...c.filter((x) => x.id !== mine.id), r.mine, { ...r.msg, done }]); } catch (e) {
      setChat((c) => c.filter((x) => x.id !== mine.id)); const st = get();
      if (e.coach || e.offline) { const b = builtIn(text, st); const done = carryOut(b.do); set((z) => ({ localChat: [...z.localChat, mine, { ...b, done, at: Date.now() + 1 }] })); } else { setDraft(text); toast(e.message); }
    } setBusy(false);
  }
  const share = data.partner?.sharing && data.me.sharing; const fresh = chat && !all.length; const up = nextUp(data);
  const chips = [...prompts(s), ...(on && share ? [{ label: 'Dinner for both of us', text: `Suggest one dinner for me and ${data.partner.name} together, with a portion for each of us.` }] : [])]; const tap = (p) => (p.sheet ? set({ sheet: p.sheet }) : p.draft ? setDraft(p.draft) : send(p.text));
  const last = all.at(-1); const next = busy || draft.trim() || photo || !last || last.role === 'me' ? [] : last.replies?.length ? last.replies.map((t) => ({ label: t, text: t })) : chips.slice(0, 2); // sits on your side of the chat, where your next message would go
  return (
    <div className="flex h-[calc(100dvh-5.25rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col">
      <header className="space-y-3 pb-3 pt-3"><div className="flex items-center gap-3.5"><Coachy mood={busy ? 'think' : 'idle'} size={78} className="-my-2 -ml-1" /><div className="min-w-0 flex-1"><h1 className="text-[26px] font-bold leading-tight">Coach</h1><p className="flex items-center gap-1.5 text-[14px] text-dusk-300"><Lock size={13} />Only you can see this chat</p></div>{!on && <span className="flex items-center gap-1.5 text-[14px] text-dusk-300"><i className="size-2 rounded-full bg-amber-300" />Offline</span>}</div>
        <button type="button" onClick={() => set({ sheet: { kind: 'gameplan' } })} className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-paper px-4 py-2 text-left text-dusk-950"><span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{weekLine(data)}</span><span className="block truncate text-[14px] text-dusk-950/75">{up ? `Next: ${up.day.title}, ${up.when}` : 'Nothing left this week. Nice.'}</span></span><ChevronRight size={20} className="shrink-0" /></button></header>
      {!on && <p role="status" className="mb-2 rounded-2xl bg-amber-400/10 px-4 py-3 text-[15px] leading-relaxed text-amber-100">{offlineWhy(s)}</p>}
      <div className="-mx-4 flex-1 space-y-5 overflow-y-auto px-4 py-2" aria-live="polite">
        <Bubble><Text>{`Hi ${data.me.name}. Just talk to me like a person. “I weighed 160 today.” “I had tacos for lunch.” “Can we do this tomorrow?” I’ll take care of it.`}</Text></Bubble>
        {fresh && <div className="space-y-2">{(on ? openers(s) : chips).map((p) => <button type="button" key={p.label} disabled={busy} onClick={() => tap(p)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-edge px-4 py-2 text-left text-[16px] font-medium active:bg-soft"><span className="flex-1">{p.label}</span><ChevronRight size={19} className="shrink-0 text-glow-300" /></button>)}</div>}
        {all.map((m) => (m.role === 'me' ? <Bubble key={m.id} who="me">{m.photo && <span className="mb-0.5 flex items-center gap-1.5 text-[13px] text-dusk-500"><Camera size={14} />Photo</span>}{m.text}</Bubble> : <div key={m.id} ref={m === all.at(-1) ? lastSaid : null} className="scroll-mt-3"><Bubble><Text>{m.text}</Text></Bubble><Extras m={m} data={data} /></div>))}
        {busy && <div className="flex items-end gap-2 text-dusk-300"><CoachMark size={34} /><span className="rounded-3xl rounded-bl-md bg-card px-4 py-2.5"><Dots /></span></div>}{next.length > 0 && <div className="flex flex-col items-end" aria-label="Quick replies" role="group">{next.map((p) => <button type="button" key={p.label} onClick={() => tap(p)} className="flex min-h-11 max-w-[88%] items-center gap-2 py-1.5 text-right text-[16px] font-semibold leading-snug text-glow-300 active:text-dusk-100">{p.label}<CornerDownLeft size={17} className="shrink-0 opacity-70" /></button>)}</div>}<div ref={end} />
      </div>
      <div className="space-y-2.5 pt-2">
        {photo && <div className="flex items-center gap-2"><img src={photo} alt="Attached" className="size-14 rounded-xl object-cover" /><button type="button" aria-label="Remove photo" className="grid size-11 place-items-center text-dusk-400" onClick={() => setPhoto(null)}><X size={18} /></button></div>}
        <Composer placeholder="Type a message" value={draft} onValue={setDraft} onSend={send} busy={busy} left={<><input ref={pick} type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) try { setPhoto(await shrink(f)); } catch { toast('That photo didn’t open.'); } }} /><button type="button" aria-label="Ideas and photos" aria-expanded={ideas} onClick={() => setIdeas(true)} className="grid size-12 shrink-0 place-items-center rounded-full bg-soft text-glow-300"><Plus size={23} /></button></>} /></div>
      {ideas && <Sheet title="What can I help with?" onClose={() => setIdeas(false)}><div className="divide-y divide-edge">{on && <Idea I={Camera} onClick={() => { setIdeas(false); pick.current.click(); }}>Show me a photo of a meal</Idea>}{chips.map((p) => <Idea key={p.label} onClick={() => { setIdeas(false); tap(p); }}>{p.label}</Idea>)}{on && <Idea onClick={() => { setIdeas(false); setDraft('For dinner I have '); }}>What can I make with what I have?</Idea>}</div></Sheet>}
    </div>
  );
}
const Idea = ({ I, children, onClick }) => <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-3 py-2 text-left text-[17px] font-medium">{I && <I size={21} className="shrink-0 text-glow-300" />}<span className="flex-1">{children}</span><ChevronRight size={19} className="shrink-0 text-dusk-500" /></button>;

export function CheckIn({ close }) {
  const s = useStore(); const { data } = s; const [feel, setFeel] = useState(null); const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [plan, setPlan] = useState(null);
  const me0 = data.me; const t = today(); const idx = clampWeek(data.plan, t); const early = ['Mon', 'Tue', 'Wed'].includes(dayKey(t)); const at = early && idx > 0 ? idx - 1 : idx; const lg = !!data.plan?.long; const over = isOver(data.plan, t) || (idx === data.plan.weeks.length - 1 && !early); // which week they're talking about, and whether the block is done
  async function build() {
    if (lg && !over) { const old = data.plan, lc = me0.lastCheckin || ''; const next = adjust(old, at, feel); if (feel === 'tough') save.plan(next); save.me({ lastCheckin: t }); const said = text.trim(); close(); toast(next.why, feel === 'tough' ? () => { save.plan(old); save.me({ lastCheckin: lc }); } : undefined); if (said) set({ tab: 'coach', coachSend: `About my week: ${said}` }); return; }
    setBusy(true); let p = null; const note = text.trim(); const ask = async (mode, current) => (await api('POST', 'coach/plan', { mode, feel, text: note, current })).plan;
    if (over) { try { const g = await ask('block', nextBlock(data.plan, data.me, feel)); p = { ...g, weeks: buildWeeks(g.days, data.me) }; } catch { p = nextBlock(data.plan, data.me, feel); } } else {
      p = { ...adjust(data.plan, at, feel), keep: true };
      if (note) try { const g = await ask('revise', { days: p.weeks[Math.min(3, at + 1)] }); const fresh = buildWeeks(g.days, data.me); p = { ...p, weeks: p.weeks.map((w, k) => (k <= at ? w : fresh[Math.min(3, k - at - 1)])), why: g.why }; } catch { p.missed = true; }
    } setPlan(p); setBusy(false);
  }
  async function change(q) { setBusy(true); try { const g = (await api('POST', 'coach/plan', { mode: 'revise', text: q, current: { days: over ? plan.weeks[0] : plan.weeks[Math.min(3, at + 1)] } })).plan; const fresh = buildWeeks(g.days, data.me); setPlan(over ? { ...g, weeks: fresh } : { ...plan, weeks: plan.weeks.map((w, k) => (k <= at ? w : fresh[Math.min(3, k - at - 1)])), why: g.why }); } catch { toast('I can’t rework it right now, but you can edit any day yourself.'); } setBusy(false); }
  const accept = () => { save.me({ lastCheckin: today() }); const { missed, ...p } = plan; loadPlan(p); };
  if (plan) return <Sheet title={over ? 'Your next four weeks' : 'The weeks ahead'} onClose={close} foot={<div className="space-y-2.5"><Btn kind="main" className="w-full" disabled={busy} onClick={accept}>{over ? 'Start my next four weeks' : 'Sounds good'}</Btn>{coachOn(s) && <Composer placeholder="Or tell me what to change…" onSend={change} busy={busy} />}</div>}><p className="pb-3 text-[16px] leading-relaxed text-dusk-200">{plan.why}{plan.missed ? ' I couldn’t work your note in, because Gemini isn’t answering. You can still swap or move anything yourself.' : ''}</p><Weeks plan={over ? { ...plan, startedOn: t } : plan} preview={over} /></Sheet>;
  return <Sheet title={over ? (lg ? 'You finished your plan. How was it?' : 'You finished four weeks. How was it?') : 'How did the week feel?'} onClose={close}><div className="space-y-4 pt-1"><p className="text-[15px] text-dusk-300">There’s no wrong answer. If you did less than planned, that’s useful to know too.</p>{(() => { const c = !data.me.hideWeight && aimCheck(data.me, data.weights, data.foodDays, today()); return c && c.status !== 'early' ? <p className="rounded-2xl bg-soft px-4 py-3 text-[15px] leading-relaxed">{c.text}</p> : null; })()}
    {(() => { const ds = Object.entries(data.foodDays || {}).filter(([d, f]) => d < t && daysBetween(d, t) <= 7 && f.cal > 0); const ps = ds.filter(([, f]) => f.p > 0); const mean = (l, k) => Math.round(l.reduce((n, [, f]) => n + f[k], 0) / l.length); return ds.length > 1 && !targetBlock(data.me) && !data.me.hideNumbers ? <p className="rounded-2xl bg-soft px-4 py-3 text-[15px] leading-relaxed">You logged food on {ds.length} of the last 7 days, about {mean(ds, 'cal').toLocaleString()} calories{ps.length ? ` and ${mean(ps, 'p')} g of protein` : ''} a day.</p> : null; })()}
    <div className="grid gap-2">{[['easy', 'Easy. I’m ready for a bit more'], ['right', 'About right'], ['tough', 'Too much. Ease it back']].map(([k, l]) => <Btn key={k} aria-pressed={feel === k} className={`justify-between ${feel === k ? '!border-glow-400 !bg-glow-400/15' : ''}`} onClick={() => setFeel(k)}>{l}{feel === k && <Check size={18} className="text-glow-300" />}</Btn>)}</div>
    <textarea rows={3} className="field" placeholder="Anything different next week? Travel, soreness, how eating is going…" aria-label="Anything different next week?" value={text} onChange={(e) => setText(e.target.value)} />
    <Btn kind="main" className="w-full" disabled={!feel} busy={busy} onClick={build}>{over ? 'Build my next four weeks' : lg ? 'Send it' : 'Shape the weeks ahead'}</Btn>{busy && <p className="text-center text-[14px] text-dusk-400">Give me up to half a minute.</p>}<Btn kind="bare" className="w-full" onClick={() => { save.me({ lastCheckin: today() }); close(); toast('Carrying on as planned'); }}>Skip it, carry on as planned</Btn></div></Sheet>;
}
