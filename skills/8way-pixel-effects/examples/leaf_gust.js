import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Leaf gust: nine big two-tone leaves chase each other along one corkscrew forward, two thin wind lines whip past, and the leaves scatter at the end.
export const info = { title: 'Leaf gust', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.5, .95, 0], time: i => .02 + i * .04 };
const LEN = 2.9, RAD = .72, TURNS = 1.5, Y0 = .95, N = 9;
const path = f => { const a = f * TURNS * 6.2832; return new THREE.Vector3(.15 + f * LEN, Y0 + Math.cos(a) * RAD * .85, Math.sin(a) * RAD); };
export function create(root) {
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const L = { A: rgb(.10, .24, .08), B: rgb(.30, .58, .16), C: rgb(.62, .84, .28), D: rgb(.92, .98, .62) };
  // Leaf: two halves folded slightly along the midrib; tone tells the halves apart, cz is 0 on the rib and 1 on the edge
  const pos = [], tone = [], cz = [], ix = [], NX = 8, LL = .56, W = .15;
  for (const sg of [1, -1]) for (let k = 0; k <= NX; k++) { const x = -LL / 2 + LL * k / NX, w = W * Math.sin(Math.PI * k / NX) ** .75, b = pos.length / 3;
    pos.push(x, 0, 0, x, .06, sg * w); tone.push(sg > 0 ? 1 : 0, sg > 0 ? 1 : 0); cz.push(0, 1);
    if (k < NX) ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 1)); geo.setAttribute('cz', new THREE.Float32BufferAttribute(cz, 1)); geo.setIndex(ix);
  const fill = layer(L, `attribute float tone, cz; varying float tn, c; void main(){ tn = tone; c = cz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float tn, c; void main(){ float h = c < .24 ? .12 : tn > .5 ? .7 : .42; if (tn > .5 && c > .55 && c < .75) h = .86; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthTest: false });
  const edge = layer(L, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position * vec3(1.16, 1., 1.42), 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthTest: false });
  const leaves = Array.from({ length: N }, (_, i) => { const g = new THREE.Group(), o = new THREE.Mesh(geo, edge), m = new THREE.Mesh(geo, fill);
    o.renderOrder = 10 + i * 2; m.renderOrder = 11 + i * 2; g.add(o, m); root.add(g);
    return { g, lag: i * .065, sc: RR(.95, 1.15), roll: RR(-.5, .5), fl: RR(9, 14) * (i % 2 ? 1 : -1), v: V(RR(.4, 1.2), RR(-.3, .9), RR(-1.1, 1.1)), sp: RR(-12, 12) }; });
  // Two short wind lines: thin tubes that taper at both ends, riding just outside the corkscrew
  const W2 = { A: rgb(.30, .50, .46), B: rgb(.62, .86, .78), C: rgb(.86, .98, .92), D: rgb(1., 1., 1.), h1: { value: 0 }, h2: { value: 0 } };
  const lines = [[.12, .42, 1.35], [.5, .8, 1.3]].map(([a, b, out], j) => { const NR = 40, SG = 6, p = [], q = [], id = [];
    for (let i = 0; i <= NR; i++) { const u = i / NR, f = a + (b - a) * u, c = path(f), ax = V(c.x, Y0, 0), rad = c.clone().sub(ax).multiplyScalar(out - 1), ctr = c.clone().add(rad);
      const tg = path(f + .002).sub(path(f - .002)).normalize(), n1 = V(0, 1, 0).cross(tg).normalize(), n2 = tg.clone().cross(n1), r = .055 * Math.sin(Math.PI * u) ** .8;
      for (let s = 0; s <= SG; s++) { const an = s / SG * 6.2832; p.push(...ctr.clone().addScaledVector(n1, Math.cos(an) * r).addScaledVector(n2, Math.sin(an) * r).toArray()); q.push(u);
        if (i < NR && s < SG) { const k = i * (SG + 1) + s; id.push(k, k + SG + 1, k + 1, k + SG + 1, k + SG + 2, k + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('u', new THREE.Float32BufferAttribute(q, 1)); g.setIndex(id);
    const m = new THREE.Mesh(g, layer(W2, `attribute float u; varying float k; void main(){ k = u; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      `uniform vec3 A, B, C, D; uniform float h${j + 1}; varying float k; void main(){ float b = h${j + 1} - k; if (b < 0. || b > .75) discard; gl_FragColor = vec4(ramp(A, B, C, D, .85 - b * .6), 1.); }`, { depthTest: false }));
    m.renderOrder = 5; m.frustumCulled = false; root.add(m); return m; });
  const Q = new THREE.Quaternion(), M = new THREE.Matrix4(), X = V(1, 0, 0);
  return t => {
    W2.h1.value = (t + .06) * 5; W2.h2.value = (t - .1) * 5;
    leaves.forEach(l => { const f = t * 2.6 + .06 - l.lag, ff = clamp(f, 0, 1), c = path(ff), tg = path(ff + .01).sub(path(ff - .01)).normalize();
      const radial = c.clone().sub(V(c.x, Y0, 0)).normalize(), nrm = radial.multiplyScalar(.45).add(V(0, 1, 0)).normalize(), side = nrm.clone().cross(tg).normalize(), up = tg.clone().cross(side);
      M.makeBasis(tg, up, side); Q.setFromRotationMatrix(M); l.g.quaternion.copy(Q); l.g.rotateX(l.roll + Math.sin(t * l.fl) * .35);
      let s = l.sc * clamp(f * 10 + .5); const q = Math.max(0, f - 1) / 2.6;
      l.g.position.copy(c).addScaledVector(l.v, q); l.g.position.y -= 1.5 * q * q;
      if (q > 0) { l.g.rotateZ(q * l.sp); s *= 1 - q * 4.5; }
      l.g.scale.setScalar(Math.max(0, s)); l.g.visible = f > 0 && s > .5; });
  };
}
