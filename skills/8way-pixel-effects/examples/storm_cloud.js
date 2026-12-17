import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Storm cloud: a flat dark cloud hangs overhead and bobs while thick yellow bolts strike the ground below it at a new spot every few frames. Loops.
export const info = { title: 'Storm cloud', place: 'target', cell: 128, frames: 16, fps: 12, loop: true, center: [0, 1.25, 0], time: i => i / 16 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BASE = 1.55;
// Bolt boxes in three passes (rim, body, core), each drawn over the cloud, so every joint stays clean.
function bolt(root, n, U) {
  const geo = new THREE.BoxGeometry(1, 1, 1), passes = [[.10, 5], [.42, 6], [.92, 7]].map(([h, o]) => {
    const m = new THREE.InstancedMesh(geo, layer({ ...U, h: { value: h } }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      `uniform vec3 A, B, C, D; uniform float h; void main(){ gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthTest: false }), n);
    m.frustumCulled = false; m.renderOrder = o; root.add(m); return m; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = V(1, 0, 0), d = V(), m = V(), s = V(), Z = new THREE.Matrix4().makeScale(0, 0, 0); let k = 0;
  return { begin() { k = 0; },
    seg(a, b, w) { if (k >= n) return; d.subVectors(b, a); const L = d.length(); Q.setFromUnitVectors(X, d.divideScalar(L)); m.addVectors(a, b).multiplyScalar(.5);
      [w + .07, w, Math.max(.05, w * .42)].forEach((ww, j) => { M.compose(m, Q, s.set(L + ww * .9, ww, ww)); passes[j].setMatrixAt(k, M); }); k++; },
    end() { for (const p of passes) { for (let i = k; i < n; i++) p.setMatrixAt(i, Z); p.instanceMatrix.needsUpdate = true; } } };
}
const lit = U => layer(U, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
  uniform vec3 A, B, C, D; uniform float k; varying vec3 v;
  void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
    float h = l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .62 : .86; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
const rim = A => layer({ A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide });
export function create(root) {
  const R = rng(19), CL = { A: rgb(.05, .05, .13), B: rgb(.19, .20, .32), C: rgb(.36, .38, .53), D: rgb(.60, .62, .78), k: { value: 0 } };
  const U = { A: rgb(.40, .22, .02), B: rgb(.98, .80, .12), C: rgb(1., .96, .52), D: rgb(1., 1., .95) };
  // Cloud: a ring of squat lumps round a big middle one, flat underneath
  const mat = lit(CL), line = rim(CL.A), puffs = [];
  const spots = [[0, .22, 0, .56], [-.7, 0, -.3, .44], [.7, .02, .28, .46], [-.25, .05, .62, .42], [.3, .04, -.62, .42], [-.98, -.06, .38, .34], [.98, -.04, -.36, .36], [.15, .42, .18, .38], [-.38, .36, -.12, .32]];
  spots.forEach(([x, y, z, r], i) => { const g = new THREE.Group(); g.position.set(x * 1.25, 2.05 + y, z * 1.25); g.scale.set(1.35, .85, 1.35);
    const a = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat), b = new THREE.Mesh(new THREE.IcosahedronGeometry(r + .045, 1), line);
    a.rotation.set(R() * 3, R() * 3, 0); b.rotation.copy(a.rotation); a.renderOrder = 3; b.renderOrder = 2; g.add(a, b); root.add(g); puffs.push({ g, y: 2.05 + y, ph: i / 9 }); });
  // Five strikes, two frames each, at a new spot each time: 10 of 16 frames have a bolt
  // The cloud is the same from every side, so the bolts are kept on the viewer's side of it: this group turns back to face the camera (+X toward the viewer)
  const front = new THREE.Group(); front.rotation.y = -Math.PI / 2 - root.rotation.y; root.add(front);
  const g = bolt(front, 24, U);
  const strikes = [[.4, -.8], [.5, .5], [.25, -.2], [.45, .85], [.6, .1]].map(([x, z], i) => { const top = V(x, BASE, z * .8), bot = V(x + .1, 0, z), sd = i % 2 ? 1 : -1;
    const pts = [0, .32, .6, .82, 1].map((u, j) => V().lerpVectors(top, bot, u).add(V(0, 0, j % 4 ? (j % 2 ? .22 : -.2) * sd : 0)));
    return { f: [0, 3, 6, 9, 12][i], pts, fork: [pts[2], V().copy(pts[2]).add(V(.1, -.42, -.3 * sd))] }; });
  return t => { const fi = Math.round(t * 16) % 16;
    puffs.forEach(p => { p.g.position.y = p.y + .05 * Math.sin((t + p.ph) * Math.PI * 2); });
    g.begin(); let flash = 0;
    strikes.forEach(s => { const age = (fi - s.f + 16) % 16; if (age > 1) return; const w = age ? .17 : .25; if (!age) flash = .12;
      for (let i = 1; i < s.pts.length; i++) g.seg(s.pts[i - 1], s.pts[i], w);
      g.seg(s.fork[0], s.fork[1], w * .75); });
    CL.k.value = flash; g.end(); };
}
