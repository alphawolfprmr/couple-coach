// Workout sounds. The choice lives on this phone only. Nothing here may ever break a workout, so failures are silent.
const read = () => { try { return JSON.parse(localStorage.getItem('coach-sound')) || {}; } catch { return {}; } };
let pref = { kind: 'chime', loud: false, ...read() }; let ctx;
export const sound = () => pref;
export const canLoud = () => 'audioSession' in navigator; // iPhone and iPad: lets sound through the silent switch, but pauses other audio
export const canTalk = () => 'speechSynthesis' in window;
const session = () => { try { if (canLoud()) navigator.audioSession.type = pref.loud && pref.kind !== 'off' ? 'playback' : 'ambient'; } catch { /* fine */ } };
export function setSound(p) { pref = { ...pref, ...p }; try { localStorage.setItem('coach-sound', JSON.stringify(pref)); } catch { /* fine */ } session(); if (pref.kind !== 'voice') hush(); }
let talkReady = false;
export function unlock() { // phones only allow sound after a touch, so every touch in a workout keeps it ready
  if (pref.kind === 'off') return;
  try { if (!ctx) { session(); ctx = new (window.AudioContext || window.webkitAudioContext)(); } if (ctx.state !== 'running') ctx.resume(); } catch { /* fine */ }
  if (pref.kind === 'voice' && !talkReady && canTalk()) { talkReady = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
}
function note(freq, at, len, vol) {
  const t = ctx.currentTime + at, g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(ctx.destination);
  for (const [m, v] of [[1, 1], [2, 0.35], [3, 0.12]]) { const o = ctx.createOscillator(), q = ctx.createGain(); o.frequency.value = freq * m; q.gain.value = v; o.connect(q).connect(g); o.start(t); o.stop(t + len + 0.05); }
}
const play = (notes) => { if (pref.kind === 'off') return; try { unlock(); notes.forEach((n) => note(...n)); } catch { /* fine */ } };
export const hush = () => { try { speechSynthesis.cancel(); } catch { /* fine */ } };
export function say(text) { if (pref.kind !== 'voice' || !canTalk() || !text) return; hush(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 1; setTimeout(() => speechSynthesis.speak(u), 550); }
export const hit = (n = 0) => { const f = [523, 587, 659, 784, 880][Math.min(4, n)]; play([[f, 0, 0.16, 0.26], [f * 1.5, 0.07, 0.3, 0.2]]); }; // a set done: a little higher each time
export const fanfare = () => play([[523, 0, 0.25, 0.3], [659, 0.12, 0.25, 0.3], [784, 0.24, 0.25, 0.32], [1047, 0.38, 0.9, 0.38]]);
export const beep = (ok = true) => play(ok ? [[880, 0, 0.12, 0.3]] : [[392, 0, 0.12, 0.24], [330, 0.13, 0.2, 0.24]]); // scanned: one high note, or two low ones when it isn't known
export const tick = () => play([[523, 0, 0.12, 0.16]]);
export const goCue = (text) => { play([[659, 0, 0.3, 0.35], [988, 0.16, 0.65, 0.4]]); navigator.vibrate?.([120, 80, 200]); say(text); }; // rises: time to move
export const doneCue = (text) => { play([[784, 0, 0.3, 0.35], [523, 0.18, 0.65, 0.4]]); navigator.vibrate?.(250); say(text); }; // falls: you can stop
