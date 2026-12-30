import * as T from 'three';
import { POSES, frame } from './poses.js';

const V = (a) => new T.Vector3(a[0], a[1], a[2] || 0);
const UP = new T.Vector3(0, 1, 0);
// A rounded limb with a muscle-like taper: radii from top to bottom, unit length.
function limbGeo(rs, len) {
  const pts = [new T.Vector2(0, -rs[rs.length - 1])]; const r1 = rs[rs.length - 1], r0 = rs[0];
  for (let i = 1; i <= 6; i++) { const a = (-90 + i * 15) * Math.PI / 180; pts.push(new T.Vector2(r1 * Math.cos(a), r1 * Math.sin(a))); }
  const curve = new T.SplineCurve(rs.slice().reverse().map((r, i) => new T.Vector2(r, (i / (rs.length - 1)) * len)));
  curve.getPoints(14).slice(1).forEach((p) => pts.push(p));
  for (let i = 1; i <= 6; i++) { const a = i * 15 * Math.PI / 180; pts.push(new T.Vector2(Math.max(0, r0 * Math.cos(a)), len + r0 * Math.sin(a))); }
  return new T.LatheGeometry(pts, 24);
}

// Colors follow the kind of session, so a color always means the same thing.
export const LOOK = { strength: { bg: '#ffb084', hl: 0xe0431f }, cardio: { bg: '#8fcdff', hl: 0x1f63e0 }, stretch: { bg: '#cdb8ff', hl: 0x6d38d6 }, rest: { bg: '#98e3c3', hl: 0x0f7f58 } };

export function mountFigure(canvas, animName, { still = false, kind = 'strength', zoom = 1, touch = true, turn = null } = {}) {
  const look = LOOK[kind];
  const A = POSES[animName] || POSES.stretch;
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
  const scene = new T.Scene(); const cam = new T.PerspectiveCamera(26, 1, 0.1, 30);
  scene.add(new T.HemisphereLight(0xffffff, 0x8d7fb0, 2.1));
  const key = new T.DirectionalLight(0xffffff, 2.3); key.position.set(1.6, 4, 2.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2.6, bottom: -1, near: 0.5, far: 9 }); scene.add(key);
  const rim = new T.DirectionalLight(0xffffff, 0.9); rim.position.set(-2.4, 2, -3); scene.add(rim);
  const floor = new T.Mesh(new T.CircleGeometry(1.7, 64), new T.ShadowMaterial({ opacity: 0.22, color: 0x1c1436 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ring = new T.Mesh(new T.RingGeometry(1.28, 1.29, 90), new T.MeshBasicMaterial({ color: 0x2a1f4d, transparent: true, opacity: 0.16 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; scene.add(ring);

  const skin = new T.MeshStandardMaterial({ color: 0xfdf7f0, roughness: 0.6 });
  const work = new T.MeshStandardMaterial({ color: look.hl, roughness: 0.5 });
  const dark = new T.MeshStandardMaterial({ color: 0x2c2347, roughness: 0.6 });
  const steel = new T.MeshStandardMaterial({ color: 0x7d7698, roughness: 0.4 });
  const furn = new T.MeshStandardMaterial({ color: 0x5b4f82, roughness: 0.85 });
  const hl = new Set(A.hl); const mat = (n) => (hl.has(n) ? work : skin);
  const add = (geo, m) => { const x = new T.Mesh(geo, m); x.castShadow = true; x.receiveShadow = true; scene.add(x); return x; };
  const ball = (r, m) => add(new T.SphereGeometry(r, 28, 20), m);
  const between = (mesh, a, b) => { a = V(a); b = V(b); mesh.position.copy(b); mesh.quaternion.setFromUnitVectors(UP, a.sub(b).normalize()); };

  const head = ball(0.105, skin); head.scale.set(0.95, 1.18, 0.86);
  const neck = add(limbGeo([0.045, 0.05], 0.12), skin);
  const chest = ball(0.175, mat(hl.has('chest') ? 'chest' : 'back')); const belly = ball(0.15, mat('core')); const pelvis = ball(0.152, mat('glute'));
  const sides = [0, 1].map(() => ({
    thigh: add(limbGeo([0.082, 0.088, 0.07, 0.054], 0.44), mat('thigh')), shin: add(limbGeo([0.05, 0.062, 0.048, 0.034], 0.44), mat('calf')),
    uarm: add(limbGeo([0.05, 0.052, 0.046, 0.038], 0.29), mat('uarm')), farm: add(limbGeo([0.038, 0.042, 0.033, 0.026], 0.27), skin),
    sh: ball(0.06, mat('shoulder')), hand: ball(0.042, skin), foot: add(limbGeo([0.036, 0.042, 0.032], 0.17), dark),
  }));

  // ---- equipment ----
  const movers = [];
  const box = (c, s) => { const b = add(new T.BoxGeometry(s[0], s[1], s[2]), furn); b.position.set(c[0], c[1], 0); };
  const cyl = (r, l, m = steel) => new T.Mesh(new T.CylinderGeometry(r, r, l, 28), m);
  const dumbbell = () => { const g = new T.Group(); g.add(cyl(0.014, 0.16)); for (const s of [-1, 1]) { const w = cyl(0.05, 0.07, dark); w.position.y = s * 0.095; w.castShadow = true; g.add(w); const c = cyl(0.036, 0.012, work); c.position.y = s * 0.135; g.add(c); } g.traverse((x) => { x.castShadow = true; }); scene.add(g); return g; };
  const rod = (r, m) => { const c = new T.Mesh(new T.CylinderGeometry(r, r, 1, 12), m); c.castShadow = true; scene.add(c); return (a, b) => { const A1 = V(a), B1 = V(b), d = B1.clone().sub(A1); c.position.copy(A1).add(B1).multiplyScalar(0.5); c.scale.y = d.length(); c.quaternion.setFromUnitVectors(UP, d.normalize()); }; };
  for (const [kind, a, b] of A.props || []) {
    if (kind === 'box') box(a, b);
    if (kind === 'db') { const which = a === 'r' ? [0] : [0, 1]; which.forEach((i) => { const d = dumbbell(); movers.push((o) => { d.position.copy(V(o.sides[i].hand)); d.rotation.set(a === 'z' ? Math.PI / 2 : 0, 0, a === 'z' ? 0 : Math.PI / 2); }); }); }
    if (kind === 'dbv') { const d = dumbbell(); movers.push((o) => { const h = o.sides.map((s) => V(s.hand)); d.position.copy(h[0]).add(h[1]).multiplyScalar(0.5); }); }
    if (kind === 'bar') { const g = new T.Group(); const r = cyl(0.014, a ? 1.7 : 1.1); r.castShadow = true; g.add(r); if (a) for (const s of [-1, 1]) { const w = cyl(0.21, 0.045, dark); w.position.y = s * 0.72; w.castShadow = true; g.add(w); const c = cyl(0.075, 0.05, work); c.position.y = s * 0.722; g.add(c); } g.rotation.x = Math.PI / 2; scene.add(g); movers.push((o) => { const h = o.sides.map((s) => s.hand); g.position.set((h[0][0] + h[1][0]) / 2, (h[0][1] + h[1][1]) / 2, 0); }); if (!a) { const cable = rod(0.006, steel); movers.push((o) => cable([o.sides[0].hand[0], o.sides[0].hand[1], 0], [0.1, 2.1, 0])); } }
    if (kind === 'rail') { const r = cyl(0.018, 1.3); r.rotation.x = Math.PI / 2; r.position.set(a[0], a[1], 0); r.castShadow = true; scene.add(r); for (const s of [-1, 1]) rod(0.022, furn)([a[0], 0, s * 0.65], [a[0], a[1], s * 0.65]); }
    if (kind === 'band') { const bandMat = new T.MeshStandardMaterial({ color: 0x2c2347, roughness: 0.6 }); if (a === 'hands') { const r = rod(0.011, bandMat); movers.push((o) => r(o.sides[0].hand, o.sides[1].hand)); } else [0, 1].forEach((i) => { const r = rod(0.01, bandMat); movers.push((o) => { const f = o.sides[i].foot; r(o.sides[i].hand, [f[0] + 0.07, f[1] - 0.01, f[2]]); }); }); }
    if (kind === 'treadmill') { box([0, 0.012], [1.35, 0.024, 0.56]); for (const s of [-1, 1]) rod(0.022, furn)([0.55, 0, s * 0.27], [0.68, 1.1, s * 0.27]); rod(0.02, furn)([0.68, 1.1, -0.27], [0.68, 1.1, 0.27]); const c = add(new T.BoxGeometry(0.05, 0.24, 0.42), dark); c.position.set(0.71, 1.2, 0); c.rotation.z = -0.3; for (const s of [-1, 1]) rod(0.016, steel)([0.68, 1.02, s * 0.27], [0.32, 0.96, s * 0.27]); }
    if (kind === 'glider') { rod(0.03, furn)([-0.5, 0.03, 0], [0.75, 0.03, 0]); rod(0.03, furn)([0.6, 0.03, 0], [0.6, 1.2, 0]); [0, 1].forEach((i) => { const z = i ? -0.22 : 0.22; const r = rod(0.018, steel), q = rod(0.026, dark); movers.push((o) => { const h = o.sides[i].hand, f = o.sides[i].foot; r([h[0], h[1] + 0.08, z], [0.6, 0.55, z]); q([f[0] - 0.12, f[1] - 0.06, f[2]], [f[0] + 0.3, f[1] - 0.05, f[2]]); }); }); }
    if (kind === 'rower') { box([0.12, 0.24], [1.5, 0.05, 0.09]); box([-0.58, 0.11], [0.06, 0.22, 0.34]); const w = add(new T.CylinderGeometry(0.24, 0.24, 0.1, 36), dark); w.rotation.x = Math.PI / 2; w.position.set(0.98, 0.34, 0); const seat = add(new T.BoxGeometry(0.24, 0.05, 0.26), dark); const bar = rod(0.016, steel), cord = rod(0.006, steel); movers.push((o) => { seat.position.set(o.p[0], 0.295, 0); const h = o.sides[0].hand; bar([h[0], h[1], -0.24], [h[0], h[1], 0.24]); cord([h[0], h[1], 0], [0.98, 0.46, 0]); }); }
    if (kind === 'sled') { const back = add(new T.BoxGeometry(0.09, 0.95, 0.42), furn); back.position.set(-0.44, 0.62, 0); back.rotation.z = 0.84; box([-0.14, 0.27], [0.34, 0.1, 0.42]); box([-0.2, 0.11], [0.5, 0.22, 0.2]); const pl = add(new T.BoxGeometry(0.06, 0.46, 0.56), dark); rod(0.025, furn)([-0.1, 0.05, 0.3], [0.85, 1.2, 0.3]); rod(0.025, furn)([-0.1, 0.05, -0.3], [0.85, 1.2, -0.3]); movers.push((o) => { const f = o.sides[0].foot; pl.position.set(f[0] + 0.09, f[1] + 0.05, 0); pl.rotation.z = 0.86; }); }
    if (kind === 'kb') { const g = new T.Group(); const bell = new T.Mesh(new T.SphereGeometry(0.095, 28, 20), work); bell.position.y = -0.13; const hd = new T.Mesh(new T.TorusGeometry(0.055, 0.014, 12, 28), dark); hd.position.y = -0.02; g.add(bell, hd); g.traverse((x) => { x.castShadow = true; }); scene.add(g); movers.push((o) => { const h = o.sides.map((s) => V(s.hand)), e = o.sides.map((s) => V(s.elbow)); g.position.copy(h[0]).add(h[1]).multiplyScalar(0.5); const d = e[0].add(e[1]).multiplyScalar(0.5).sub(g.position).normalize(); g.quaternion.setFromUnitVectors(UP, d); }); }
    if (kind === 'bike') { const L = (p, q, r = 0.02) => rod(r, furn)(p, q); L([-0.18, 0.9, 0], [0.2, 0.4, 0]); L([0.2, 0.4, 0], [0.5, 0.95, 0]); L([-0.4, 0.03, 0], [0.75, 0.03, 0], 0.025); L([0.2, 0.4, 0], [0.2, 0.03, 0], 0.03); L([0.56, 1.05, -0.24], [0.56, 1.05, 0.24], 0.015); L([0.5, 0.95, 0], [0.56, 1.05, 0]); const seat = add(new T.SphereGeometry(0.1, 20, 14), dark); seat.scale.set(1.3, 0.35, 0.8); seat.position.set(-0.18, 0.9, 0); const wheel = add(new T.CylinderGeometry(0.2, 0.2, 0.04, 40), dark); wheel.rotation.x = Math.PI / 2; wheel.position.set(0.2, 0.4, 0); [0, 1].forEach((i) => { const c = rod(0.012, steel); movers.push((o) => { const f = o.sides[i].foot; const z = i ? -0.05 : 0.05; c([0.2, 0.4, z], [f[0] + 0.02, f[1] - 0.05, z]); }); }); }
  }

  const basis = new T.Matrix4();
  function pose(u) {
    const o = frame(A, u);
    const up = V(o.chest).sub(V(o.p)).normalize(); const lt = V(o.sides[0].sh).sub(V(o.sides[1].sh)).normalize(); const fw = up.clone().cross(lt).normalize();
    basis.makeBasis(fw, up, lt); const q = new T.Quaternion().setFromRotationMatrix(basis);
    chest.position.copy(V(o.chest)).addScaledVector(up, -0.15).lerp(V(o.mid), 0.1); chest.quaternion.copy(q); chest.scale.set(0.7, 1.12, 1.04);
    belly.position.copy(V(o.mid)).addScaledVector(up, -0.04); belly.quaternion.copy(q); belly.scale.set(0.72, 1.35, 0.95);
    pelvis.position.copy(V(o.p)).addScaledVector(up, 0.03); pelvis.quaternion.copy(q); pelvis.scale.set(0.8, 0.82, 1.06);
    head.position.copy(V(o.head)); const hu = V(o.head).sub(V(o.chest)).normalize(); const hf = hu.clone().cross(lt).normalize(); basis.makeBasis(hf, hf.clone().cross(lt).negate(), lt); head.quaternion.setFromRotationMatrix(basis);
    between(neck, o.head, o.chest);
    o.sides.forEach((s, i) => {
      const m = sides[i]; between(m.thigh, s.hip, s.knee); between(m.shin, s.knee, s.foot); between(m.uarm, s.sh, s.elbow); between(m.farm, s.elbow, s.hand); m.sh.position.copy(V(s.sh)); m.hand.position.copy(V(s.hand));
      // feet: flat on the ground when they can be, otherwise at a right angle to the shin
      const k = V(s.foot).sub(V(s.knee)).normalize(); const toe = new T.Vector3(0.17, -0.045, 0);
      const pr = V(s.kd).addScaledVector(k, -V(s.kd).dot(k)); const kneeFw = V(s.knee).sub(V(s.hip).add(V(s.foot)).multiplyScalar(0.5));
      const back = A.tuck && s.foot[0] < o.p[0] - 0.12; // the back foot of a lunge stays on its toes
      if (A.side) toe.set(0.02, 0, 0.17);
      else if (back) { toe.y = -Math.max(0.045, Math.min(0.14, s.foot[1] - 0.025)); toe.x = Math.sqrt(0.175 ** 2 - toe.y ** 2); }
      else if (k.y > -0.35) { const n = kneeFw.length() > 0.03 ? kneeFw : pr; n.addScaledVector(k, -n.dot(k)).normalize(); toe.copy(n).multiplyScalar(0.15).addScaledVector(k, 0.05); if (s.foot[1] < 0.14 && k.y > -0.35 && Math.abs(o.p[1] - 0.12) > 0.03) toe.set(k.x < 0 && o.p[0] > s.foot[0] ? (s.foot[1] < 0.1 ? -0.17 : 0.05) : 0.17, s.foot[1] < 0.1 && k.x < 0 ? 0 : -s.foot[1] + 0.03, 0); }
      else if (s.foot[1] > 0.085) { toe.y = -Math.min(0.13, s.foot[1] - 0.025); toe.x = Math.sqrt(0.175 ** 2 - toe.y ** 2); }
      const heel = V(s.foot).addScaledVector(toe, -0.22); m.foot.position.copy(heel).add(toe); m.foot.quaternion.setFromUnitVectors(UP, heel.clone().sub(m.foot.position).normalize());
    });
    movers.forEach((f) => f(o)); return o;
  }

  // ---- frame the whole movement once, then keep the camera steady ----
  const lo = new T.Vector3(9, 9, 9), hi = lo.clone().negate();
  for (let i = 0; i < 12; i++) { const o = pose(i / 12); for (const p of [o.head, o.p, ...o.sides.flatMap((s) => [s.hand, s.foot, s.knee, s.elbow])]) { lo.min(V(p)); hi.max(V(p)); } }
  for (const [k, c, s] of A.props || []) if (k === 'box') { hi.y = Math.max(hi.y, Math.min(1.6, c[1] + s[1] / 2)); }
  lo.y = 0; hi.y += 0.12; const mid = lo.clone().add(hi).multiplyScalar(0.5); const size = hi.clone().sub(lo);
  floor.position.x = ring.position.x = mid.x; let yaw = A.front ? 1.15 : (A.view || 1) * 0.62; let user = turn === null ? 0 : turn - yaw;
  let W = 0, H = 0;
  const fit = () => {
    const w = canvas.clientWidth || 320, h = canvas.clientHeight || 220; if (w !== W || h !== H) { W = w; H = h; gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); gl.setSize(w, h, false); cam.aspect = w / h; }
    const half = Math.tan((cam.fov / 2) * Math.PI / 180) * zoom; const wide = Math.max(size.x, 0.9) * 0.9 + 0.75; const tall = size.y + 0.3; const dist = Math.max(tall / 2 / half, wide / 2 / half / cam.aspect) + 0.5; const y = yaw + user; const pitch = A.high ? 0.6 : 0.2;
    cam.position.set(mid.x + Math.sin(y) * dist * Math.cos(pitch), mid.y + Math.sin(pitch) * dist, mid.z + Math.cos(y) * dist * Math.cos(pitch)); cam.lookAt(mid.x, mid.y, 0); cam.updateProjectionMatrix();
  };
  const secs = A.sec || (A.k.length > 2 ? 3.6 : 3); let raf, t0 = performance.now(), paused = still, held = 0.3 * secs * 1000, visible = true;
  const draw = (now) => { const ms = paused ? held : Math.max(0, now - t0); pose((ms / 1000 / secs) % 1); fit(); gl.render(scene, cam); };
  const loop = (now) => { raf = requestAnimationFrame(loop); if (visible && !document.hidden) draw(now); };
  raf = requestAnimationFrame(loop);
  const io = window.IntersectionObserver && new IntersectionObserver((e) => { visible = e[0].isIntersecting; }); io?.observe(canvas);
  let sx = null, moved = 0;
  const dn = (e) => { sx = e.clientX; moved = 0; canvas.setPointerCapture?.(e.pointerId); }, mv = (e) => { if (sx === null) return; user -= (e.clientX - sx) * 0.011; moved += Math.abs(e.clientX - sx); sx = e.clientX; }, uph = () => { sx = null; };
  if (touch) { canvas.addEventListener('pointerdown', dn); canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerup', uph); canvas.addEventListener('pointercancel', uph); }
  return {
    toggle() { if (moved > 6) return paused; if (paused) t0 = performance.now() - held; else held = performance.now() - t0; paused = !paused; return paused; },
    show(u) { cancelAnimationFrame(raf); pose(u); fit(); gl.render(scene, cam); },
    destroy() { cancelAnimationFrame(raf); io?.disconnect(); scene.traverse((x) => { x.geometry?.dispose(); x.material?.dispose?.(); }); gl.dispose(); gl.forceContextLoss(); },
  };
}
