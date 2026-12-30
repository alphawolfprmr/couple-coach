import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/fresh.js', import.meta.url), 'utf8').replace(/^import .*$/m, ''); const { clear, filesIn } = await import('data:text/javascript,' + encodeURIComponent(src));
const doc = (fields = [], open = false) => ({ activeElement: null, querySelector: () => (open ? {} : null), querySelectorAll: () => fields }); const ok = { phase: 'app', online: true, localChat: [] };
test('the app only refreshes itself when nothing would be interrupted', () => {
  assert.equal(clear(ok, doc()), true); assert.equal(clear(ok, doc([{ value: '' }])), true);
  for (const s of [{ player: '2026-12-29' }, { sheet: { kind: 'food' } }, { medals: ['x'] }, { toast: { msg: 'x' } }, { localChat: [1] }, { phase: 'onboard' }, { online: false }, { coachSend: 'hi' }]) assert.equal(clear({ ...ok, ...s }, doc()), false, JSON.stringify(s));
  assert.equal(clear(ok, doc([], true)), false); assert.equal(clear(ok, doc([{ value: 'half a mess' }])), false); assert.equal(clear(ok, doc(), { waiting: 1 }), false); assert.equal(clear(ok, doc(), { sending: 1 }), false);
  assert.equal(filesIn('<script src="/assets/index-B.js"></script><link href="/assets/index-A.css"><script src="/theme.js">'), '/assets/index-A.css,/assets/index-B.js');
});
test('nothing on screen uses a name that does not exist', async () => {
  const { transform } = await import('esbuild'); const { readdirSync } = await import('node:fs'); const known = new Set(Object.getOwnPropertyNames(globalThis));
  for (const k of 'ResizeObserver window document navigator location history localStorage sessionStorage innerWidth innerHeight matchMedia Notification IntersectionObserver SpeechSynthesisUtterance speechSynthesis DOMParser Image FileReader addEventListener removeEventListener requestAnimationFrame cancelAnimationFrame arguments undefined createImageBitmap getComputedStyle MediaRecorder scrollTo'.split(' ')) known.add(k);
  const { parse } = await import('acorn'); const dir = new URL('../src/', import.meta.url);
  for (const f of readdirSync(dir).filter((x) => /\.jsx?$/.test(x))) {
    const { code } = await transform(readFileSync(new URL(f, dir), 'utf8'), { loader: 'jsx', jsx: 'transform', format: 'esm' }); const tree = parse(code, { ecmaVersion: 'latest', sourceType: 'module' }); const names = new Set(), used = new Map();
    const bind = (n) => { if (!n) return; if (n.type === 'Identifier') names.add(n.name); else if (n.type === 'ObjectPattern') n.properties.forEach((p) => bind(p.value || p.argument)); else if (n.type === 'ArrayPattern') n.elements.forEach(bind); else if (n.type === 'AssignmentPattern') bind(n.left); else if (n.type === 'RestElement') bind(n.argument); };
    const walk = (n, up, key) => { if (!n || typeof n.type !== 'string') return; if (n.type === 'VariableDeclarator') bind(n.id); if (/Function/.test(n.type)) { bind(n.id); n.params.forEach(bind); } if (n.type === 'ClassDeclaration') bind(n.id); if (n.type === 'CatchClause') bind(n.param); if (/^Import.*Specifier$/.test(n.type)) names.add(n.local.name);
      if (n.type === 'Identifier' && !(up.type === 'MemberExpression' && key === 'property' && !up.computed) && !(/Property|MethodDefinition/.test(up.type) && key === 'key' && !up.computed) && !/Specifier|LabeledStatement|BreakStatement|ContinueStatement|MetaProperty/.test(up.type)) used.set(n.name, 1);
      for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach((x) => walk(x, n, k)); else if (v && typeof v === 'object') walk(v, n, k); } };
    walk(tree, {}, ''); assert.deepEqual([...used.keys()].filter((k) => !names.has(k) && !known.has(k)), [], f);
  }
});
