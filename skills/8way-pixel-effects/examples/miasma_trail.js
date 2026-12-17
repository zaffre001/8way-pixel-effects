import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Miasma trail: three clumps of low, ragged smoke tongues creep forward along the ground, each tongue leaning ahead with its pointed tip curling up. Loops.
export const info = { title: 'Miasma trail', place: 'caster', cell: 128, frames: 16, fps: 14, loop: true, center: [1.55, .3, 0], time: i => i / 16 };
// A tongue swept along a curve: wide flat base, leaning forward, tapering to a point that curls up
function tongue(len, tipH, rad, side) {
  const NU = 16, NV = 10, p = [], o = [], uv = [], ix = [];
  const at = f => { const c = Math.max(0, (f - .45) / .55) ** 1.6; return [len * (f - .18 * c * c), tipH * c, side * .12 * f * f]; };
  for (let i = 0; i <= NU; i++) { const f = i / NU, c = at(f), d = at(Math.min(1, f + .02)), e = at(Math.max(0, f - .02));
    const tx = d[0] - e[0], ty = d[1] - e[1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, r = rad * (1 - f) ** .75 * (1 + .35 * Math.sin(Math.PI * f));
    for (let j = 0; j <= NV; j++) { const a = j / NV * Math.PI * 2, cy = Math.sin(a) * r * .5, cz = Math.cos(a) * r * 1.2, base = r * .55;
      p.push(c[0] + nx * cy, c[1] + base + ny * cy, c[2] + cz); o.push(c[0] + nx * (cy + Math.sign(cy) * .035), c[1] + base + ny * (cy + Math.sign(cy) * .035), c[2] + cz + Math.sign(cz) * .035); uv.push(f, j / NV);
      if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } } }
  const mk = pos => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
  return [mk(p), mk(o)];
}
export function create(root) {
  const R = rng(23), C = { A: rgb(.14, .05, .17), B: rgb(.30, .30, .12), C: rgb(.55, .72, .20), D: rgb(.86, .98, .52) };
  const clumps = [0, 1, 2].map(k => {
    const U = { ...C, T: { value: 0 }, age: { value: 0 }, seed: { value: k * 5.1 } }, grp = new THREE.Group(); root.add(grp);
    const smoke = layer(U, `varying vec2 q; varying vec3 v; void main(){ q = uv; vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
      uniform vec3 A, B, C, D; uniform float T, age, seed; varying vec2 q; varying vec3 v;
      void main(){ float n = mix(vn(vec2(q.x * 4. - T * 8. + seed, q.y * 6.), vec2(512., 6.)), vn(vec2(q.x * 5. - T * 8. + seed, .5), vec2(512.)), q.x);   // along the tip, holes depend on length only, so it looks the same from either side
        float gone = max(smoothstep(.75, 1., age), smoothstep(.2, 0., age));
        if (n < .2 + q.x * .12 + gone * .8) discard;                     // ragged holes, the tip goes first
        vec3 nn = normalize(cross(dFdx(v), dFdy(v))); float e = abs(nn.z);
        float h = e > .75 ? .2 : e > .45 ? .34 : .62;                     // dark body, light rim
        h += q.x * .22 + (n - .5) * .2; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., .95)), 1.); }`, { depthWrite: true, side: THREE.DoubleSide });
    const parts = [[0, 0, 1.0, .78, .24], [-.2, .3, .8, .62, .19], [-.14, -.3, .85, .9, .2], [-.36, .06, .62, .5, .15]].map(([x, z, len, tip, rad], j) => {
      const [g] = tongue(len * (.9 + .2 * R()), tip, rad, z > 0 ? 1 : -1), a = new THREE.Mesh(g, smoke), t = new THREE.Group();
      a.renderOrder = 4; a.frustumCulled = false; t.add(a); t.position.set(x, 0, z); t.rotation.y = -z * .5; grp.add(t); return { t, ph: R() }; });
    return { U, grp, parts, k };
  });
  // Dark stain left along the path
  const SU = { ...C, T: { value: 0 } };
  const stain = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.4).rotateX(-Math.PI / 2).translate(1.6, .01, 0), layer(SU, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B; uniform float T; varying vec2 q;
    void main(){ float n = vn(vec2(q.x * 2.5 - T * 8., q.y * 3.), vec2(8., 512.)), w = .3 + .25 * smoothstep(0., 2.8, q.x);
      float f = 1. - abs(q.y) / w + (n - .5) * 1.2; f = min(f, (q.x - .05) * 4.); f = min(f, (3.2 - q.x) * 2.); if (f < .25) discard; gl_FragColor = vec4(f > .7 && n > .6 ? B * .8 : A * 1.3, 1.); }`));
  stain.renderOrder = 1; root.add(stain);
  return t => { SU.T.value = t;
    clumps.forEach(c => { const n = (c.k / 3 + t) % 1, s = Math.min(1, Math.sin(Math.PI * n) * 2.4);
      c.U.T.value = t; c.U.age.value = n; c.grp.position.set(.1 + 2.5 * n, 0, [-.3, .3, 0][c.k]); c.grp.scale.setScalar(.8 * (.45 + .55 * s));
      c.parts.forEach(p => { const w = Math.sin((2 * t + p.ph) * Math.PI * 2); p.t.scale.set(1 + .08 * w, 1 + .18 * w, 1); }); });
  };
}
