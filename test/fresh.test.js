import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/fresh.js', import.meta.url), 'utf8').replace(/^import .*$/m, ''); const { clear, filesIn } = await import('data:text/javascript,' + encodeURIComponent(src));
const doc = (fields = [], open = false) => ({ activeElement: null, querySelector: () => (open ? {} : null), querySelectorAll: () => fields }); const ok = { phase: 'app', online: true, localChat: [] };
test('the app only refreshes itself when nothing would be interrupted', () => {
  assert.equal(clear(ok, doc()), true); assert.equal(clear(ok, doc([{ value: '' }])), true);
  for (const s of [{ player: '2026-12-29' }, { sheet: { kind: 'food' } }, { medals: ['x'] }, { toast: { msg: 'x' } }, { localChat: [1] }, { phase: 'onboard' }, { online: false }, { coachSend: 'hi' }]) assert.equal(clear({ ...ok, ...s }, doc()), false, JSON.stringify(s));
  assert.equal(clear(ok, doc([], true)), false); assert.equal(clear(ok, doc([{ value: 'half a mess' }])), false); assert.equal(clear(ok, doc(), { waiting: 1 }), false); assert.equal(clear(ok, doc(), { sending: 1 }), false);
  assert.equal(filesIn('<script src="/assets/index-B.js"></script><link href="/assets/index-A.css"><script src="/theme.js">'), '/assets/index-A.css,/assets/index-B.js');
});
