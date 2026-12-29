import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Btn, Sheet, Toggle, cx } from './ui.jsx';
import { canLoud, canTalk, goCue, setSound, sound } from './sound.js';
export function SoundSheet({ close }) {
  const [p, setP] = useState(sound()); const put = (x) => { setSound(x); setP(sound()); if (sound().kind !== 'off') goCue('Set 2. 10 reps with 15 pounds.'); };
  const opts = [['chime', 'Chime', 'Three soft ticks, then a chime'], ...(canTalk() ? [['voice', 'Chime and voice', 'Also says your next set out loud']] : []), ['off', 'No sound', 'The screen still tells you']];
  return <Sheet title="Workout sounds" onClose={close}><div className="space-y-4 pt-1 text-[16px] leading-relaxed text-dusk-200"><p>So you can put the phone down between sets. Tap one to hear it.</p>
    <div role="radiogroup" aria-label="Sound" className="space-y-2">{opts.map(([k, n, d]) => <button key={k} type="button" role="radio" aria-checked={p.kind === k} onClick={() => put({ kind: k })} className={cx('flex min-h-16 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left', p.kind === k ? 'border-glow-400 bg-glow-400/20' : 'border-dusk-700 bg-soft')}><span className="flex-1"><strong className="block font-semibold text-dusk-100">{n}</strong><span className="text-[15px]">{d}</span></span>{p.kind === k && <Check size={20} className="text-glow-300" />}</button>)}</div>
    {p.kind !== 'off' && (canLoud() ? <div className="flex items-start justify-between gap-4 rounded-2xl bg-soft p-4"><div><p className="font-semibold text-dusk-100">Play even on silent</p><p className="text-[15px] leading-snug">iPhones mute these sounds when the phone is on silent. Turning this on gets around that, but it will pause your music.</p></div><Toggle label="Play even on silent" on={p.loud} onChange={(v) => put({ loud: v })} /></div> : <p className="text-[15px]">Can’t hear it? Turn up your media volume.</p>)}
    <Btn kind="main" className="w-full" onClick={close}>Done</Btn></div></Sheet>;
}
