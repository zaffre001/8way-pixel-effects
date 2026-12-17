import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Static field: a crackling ring on the ground with metal posts, arcs jumping from post to post in turn. Loops seamlessly.
export const info = { title: 'Static field', place: 'caster', cell: 128, frames: 16, fps: 16, loop: true, center: [0, .45, 0], time: i => i / 16 };
const V = (...a) => new THREE.Vector3(...a);
// Jagged path from a to b: n segments pushed sideways at random
function jag(R, a, b, n, amp) {
  const d = b.clone().sub(a), u = d.clone().cross(Math.abs(d.y) > .9 * d.length() ? V(1, 0, 0) : V(0, 1, 0)).normalize(), w = d.clone().cross(u).normalize(), p = [a.clone()];
  for (let i = 1; i < n; i++) { const f = i / n, k = amp * Math.sqrt(Math.sin(Math.PI * f)); p.push(a.clone().addScaledVector(d, f).addScaledVector(u, (R() * 2 - 1) * k).addScaledVector(w, (R() * 2 - 1) * k)); }
  p.push(b.clone()); return p;
}
// Each segment is three nested boxes: dark rim, body, white core. MAX blending keeps the hottest.
function bolt(list, pts, s, on) {
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], m = a.clone().add(b).multiplyScalar(.5), v = b.clone().sub(a), L = v.length(), f0 = i / (pts.length - 1);
    for (const [k, h] of [[2.8, .08], [2, .45], [.8, 1]]) list.push(t => { const f = on(t, f0, i); if (!(f > .05)) return null; const w = s * k * f; return { p: m, v, s: w, len: L + w * .7, heat: h }; }); }
}
const MAXB = { blendEquation: THREE.MaxEquation, depthTest: false };
// Solid lit part: one tone per face, light fixed at the top left of the screen, dark back face one dot thicker behind
function solid(geo, C) {
  const m = new THREE.Mesh(geo, layer(C, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .66 : .93), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: C.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .036, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; const g = new THREE.Group(); g.add(o, m); return g;
}

export function create(root) {
  const R = rng(13), C = { A: rgb(.02, .20, .18), B: rgb(.08, .68, .52), C: rgb(.55, 1., .78), D: rgb(.94, 1., .94) }, list = [], RING = 1.45, NP = 5;
  const metal = { A: rgb(.07, .09, .13), B: rgb(.28, .33, .40), C: rgb(.55, .62, .68), D: rgb(.86, .95, .95) }, tops = [];
  for (let p = 0; p < NP; p++) { const a = p / NP * 6.28 + .3, x = Math.cos(a) * RING, z = Math.sin(a) * RING;
    const post = solid(new THREE.CylinderGeometry(.12, .18, .8, 6).translate(0, .4, 0), metal), cap = solid(new THREE.OctahedronGeometry(.19, 0).translate(0, .9, 0), metal);
    post.position.set(x, 0, z); cap.position.set(x, 0, z); root.add(post, cap); tops.push(V(x, .9, z)); }
  // ring: jagged segments on the ground, flickering in a wave
  const N = 22, ring = []; for (let i = 0; i <= N; i++) { const a = i / N * 6.28, r = RING + (i % N ? (R() - .5) * .16 : 0); ring.push(V(Math.cos(a) * r, .03, Math.sin(a) * r)); }
  bolt(list, ring, .06, (t, f) => { const w = (f + t * 2) % 1; return w < .7 ? 1 : .6; });
  // arcs between neighbouring posts, three pairs firing at a time, two shapes flickering
  for (let p = 0; p < NP; p++) { const a = tops[p], b = tops[(p + 1) % NP];
    for (let v = 0; v < 2; v++) { const mid = a.clone().lerp(b, .5); mid.y += .35 + R() * .2; const pts = [...jag(R, a, mid, 3, .14), ...jag(R, mid, b, 3, .14).slice(1)];
      bolt(list, pts, .075, t => { const s = Math.floor(t * 16 + 1e-4); return (s + p * 2) % 5 < 2 && s % 2 === v ? 1 : 0; }); }
    // a short arc from post down to the ring
    const g = tops[p].clone(); g.y = .03; g.multiplyScalar(1).add(V(R() - .5, 0, R() - .5).multiplyScalar(.6)); g.y = .03;
    bolt(list, jag(R, tops[p], g, 3, .12), .045, t => (Math.floor(t * 16 + 1e-4) + p * 3) % 8 === 0 ? 1 : 0); }
  const B = new Bits(root, list, C, new THREE.BoxGeometry(1, 1, 1), MAXB);
  return t => B.update(t);
}
