// Steps and workouts from her watch (or phone), and connecting it.
import React, { useState } from 'react';
import { Icon } from './clay.jsx';
import { Watch } from 'lucide-react';
import { Btn, Sheet } from './ui.jsx';
import { ago } from './connect.jsx';
import { api, dayFor, get, refresh, logFor, save, set, toast, today, useStore } from './store.js';
import { countIt } from './recap.jsx';
import { sameKind, say } from '../shared/did.js';
import { targetBlock } from '../shared/planner.js';
import { Why } from './why.jsx';
import { WHY_STEPS } from '../shared/why.js';
import { stepGoal } from '../shared/health.js';


// Workouts the watch recorded that aren't in the app yet.
export function Seen() {
  const { data } = useStore(); const t = today(); const m = data.move?.[t]; const day = dayFor(data, t), log = logFor(data, t, day); const fresh = (m?.workouts || []).filter((w) => !(log.counted || []).includes(w.id) && !(log.finished && log.mins && day.ex.some((e) => log.done.includes(e.id) && sameKind(w, e)))); /* already in there from the app itself */
  return fresh.map((w) => <div key={w.id} className="flex items-center gap-3 rounded-[28px] bg-cardio py-3 pl-5 pr-3 text-dusk-950"><Watch size={22} className="shrink-0" /><p className="min-w-0 flex-1 text-[16px] font-medium leading-snug">Your watch saw a {say(w)}</p><Btn kind="dark" className="!min-h-11 !px-4" onClick={() => countIt(w)}>Count it</Btn></div>);
}
// Steps, on one line. The rest is a tap away.
export function MoveRow() {
  const { data } = useStore(); const t = today(); const m = data.move?.[t]; const { me } = data; if (!me.hasSync && !m) return null; const goal = stepGoal(me, data.move, t), steps = m?.steps || 0;
  return <div className="py-1.5"><button type="button" className="flex min-h-14 w-full items-center gap-3 text-left" onClick={() => set({ sheet: { kind: 'steps' } })}><span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold tabular-nums">{steps.toLocaleString()} steps</span>{(goal || !m) && <span className="block text-[14px] tabular-nums text-dusk-300">{!m ? (data.garmin ? (data.garmin.err && data.garmin.err !== 'key' ? 'Garmin isn’t answering right now' : 'Nothing from Garmin yet today') : 'Waiting for your watch') : steps >= goal ? 'That’s a good day of moving' : `${(goal - steps).toLocaleString()} more to reach ${goal.toLocaleString()}`}</span>}</span><Icon name="shoe" size={32} /></button>
    {data.garmin?.err === 'key' && <button type="button" className="min-h-11 text-left text-[15px] font-semibold text-amber-200 underline underline-offset-4" onClick={() => set({ sheet: { kind: 'garmin' } })}>Your Garmin key ran out. Make a new one</button>}</div>;
}
// Asks Garmin right now, and says plainly what came back.
function CheckGarmin() {
  const [busy, setBusy] = useState(false); const [said, setSaid] = useState(null);
  const ask = async () => { setBusy(true); setSaid(null); try { const r = await api('POST', 'garmin/pull', { now: true }); if (r.fresh) await refresh(); const got = [r.steps > 0 && `${r.steps.toLocaleString()} steps`, r.workouts > 0 && (r.workouts === 1 ? 'one workout' : `${r.workouts} workouts`)].filter(Boolean).join(' and '); setSaid(r.err === 'key' ? ['Garmin turned your key down. It may have run out, or been removed on their site.', 1] : r.err === 'busy' ? ['Garmin asked me to slow down. I’ll try again within a few hours.'] : r.err ? ['Garmin isn’t answering right now. Your key is fine, and I’ll keep trying.'] : got ? [`Garmin has ${got} for today.${r.workouts ? '' : ' It doesn’t have a workout yet. If you did one, open Garmin Connect and let your watch sync, then check again.'}`] : ['I reached Garmin, but it has nothing from today yet. Open the Garmin Connect app and let your watch sync, then check again.']); } catch (e) { setSaid([e.message]); } setBusy(false); };
  return <div className="space-y-2.5"><Btn className="w-full" busy={busy} onClick={ask}>Check Garmin now</Btn>{said && <p role="status" className="text-[16px] leading-relaxed text-dusk-200">{said[0]}{said[1] && <button type="button" className="mt-1 block min-h-11 font-semibold text-amber-200 underline underline-offset-4" onClick={() => set({ sheet: { kind: 'garmin' } })}>Put in a new key</button>}</p>}</div>;
}
export function Steps({ close }) {
  const { data } = useStore(); const t = today(); const [v, setV] = useState(String(data.move?.[t]?.steps || '')); const n = parseInt(v, 10); const { me } = data, m = data.move?.[t], quiet = targetBlock(me) || me.hideNumbers, goal = stepGoal(me, data.move, t); const more = [[m?.exercise, 'Exercise minutes'], [m?.dist, 'Miles moved'], [!quiet && m?.active, 'Active calories']].filter(([x]) => x > 0);
  return <Sheet title="Movement today" onClose={close} foot={<Btn kind="main" className="w-full" disabled={!(n >= 0 && n < 100000)} onClick={() => { save.move(t, n); close(); toast('Saved'); }}>Save</Btn>}><div className="space-y-4 pt-1"><label className="block text-[15px] text-dusk-300">Steps<input inputMode="numeric" className="field mt-1.5 text-center font-head text-3xl font-bold" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, '').slice(0, 5))} /></label>{more.length > 0 && <div className="divide-y divide-edge">{more.map(([x, l]) => <p key={l} className="flex min-h-12 items-center justify-between text-[16px]"><span className="text-dusk-300">{l}</span><strong className="font-semibold tabular-nums">{x.toLocaleString()}</strong></p>)}</div>}{goal && !me.aim?.steps && <Why why={WHY_STEPS} label="Why this step goal?" />}{data.garmin && <CheckGarmin />}{me.hasSync && <p className="text-[14px] text-dusk-400">{data.seen || data.garmin?.at ? `Updated ${ago(Math.max(data.seen || 0, data.garmin?.at || 0))}` : 'Waiting for the first update'}</p>}{!data.me.hasSync && <Btn className="w-full" onClick={() => set({ sheet: { kind: 'apps' } })}><Watch size={18} />Connect my watch instead</Btn>}</div></Sheet>;
}
