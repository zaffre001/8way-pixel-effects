import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Mirror image: two glass copies of the body slide out to either side, hold with a moving glint, then shatter into falling pieces.
export const info = { title: 'Mirror image', place: 'caster', cell: 128, frames: 16, fps: 16, loop: false, center: [0, .95, 0], time: i => .02 + i * .05 };
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const LIT = `uniform vec3 A, B, C, D; uniform float K; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .12 : l < .45 ? .36 : l < .80 ? .64 : .92; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + K, 0., 1.)), 1.); }`;
const OVS = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize((modelViewMatrix * vec4(normal, 0.)).xyz) * .036; gl_Position = projectionMatrix * m; }`;
// One lit mesh plus a dark back face one dot thicker behind it
const solid = (geo, C, k = 0) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.computeVertexNormals(); const g = new THREE.Group(); g.U = { ...C, K: { value: k } };
  const m = new THREE.Mesh(geo, layer(g.U, VS, LIT, { depthWrite: true, side: THREE.FrontSide })), o = new THREE.Mesh(geo, layer({ A: C.A }, OVS, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 4; o.renderOrder = 3; m.frustumCulled = o.frustumCulled = false; g.add(o, m); return g; };
export function create(root) {
  const C = { A: rgb(.04, .18, .32), B: rgb(.28, .62, .84), C: rgb(.64, .92, 1.), D: rgb(1., 1., 1.) };
  const R = rng(4), V = (...a) => new THREE.Vector3(...a), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 2, 6);
  const parts = [[new THREE.IcosahedronGeometry(.21, 0), V(0, 1.68, 0), 0], [cap(.27, .5), V(0, 1.15, 0), 0], [cap(.12, .6), V(0, .42, -.15), .05], [cap(.12, .6), V(0, .42, .15), -.05], [cap(.09, .55), V(0, 1.12, -.4), .25], [cap(.09, .55), V(0, 1.12, .4), -.25]];
  const copies = [-1, 1].map(s => { const body = new THREE.Group(); root.add(body);
    return { s, body, ps: parts.map(([geo, p, tilt]) => { const g = solid(geo.clone(), C); g.position.copy(p); g.rotation.x = tilt; body.add(g); return { g, p, tilt, v: V(R() * 1.2 - .6, .6 + R() * 1.2, s * (.4 + R() * .9)), spin: R() * 8 - 4 }; }) }; });
  return t => { const out = easeOut(t / .26, 3), brk = clamp((t - .5) / .4), glint = clamp((t - .3) / .2);
    copies.forEach(c => { c.body.position.set(c.s * .75 * out, 0, c.s * 1.15 * out); c.body.scale.setScalar(1.15);
      c.ps.forEach(p => { const q = brk * .32, sc = brk >= 1 ? 0 : (1 - brk * .75) * (t < .02 ? 0 : 1); p.g.visible = sc > .15;
        p.g.position.copy(p.p).addScaledVector(p.v, q); p.g.position.y = Math.max(.08, p.g.position.y - 6 * q * q); p.g.scale.setScalar(Math.max(sc, .01)); p.g.rotation.set(p.tilt + p.spin * q, p.spin * q, 0);
        p.g.U.K.value = Math.abs(p.p.y - 1.9 * glint) < .3 ? .3 : (out < 1 ? -.05 : 0); }); }); };
}
