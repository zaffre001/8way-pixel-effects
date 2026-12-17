import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Defense up: hexagonal shield plates fly in from all sides and lock into a shell round the body, flash, then burst apart.
export const info = { title: 'Defense up', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, split: .95, center: [0, .95, 0], time: i => .02 + i * .052 };
const LOCK = .24, HOLD = .58;
function solid(geo, col, out = .036) {
  const U = { ...col, k: { value: 0 } }, g = new THREE.Group();
  const f = new THREE.Mesh(geo, layer(U, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
     float h = l < .12 ? .14 : l < .45 ? .4 : l < .8 ? .66 : .9; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: col.A }, `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * ${out}; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .62, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  f.renderOrder = 3; o.renderOrder = 2; f.frustumCulled = o.frustumCulled = false; g.add(o, f); g.U = U; return g;
}
export function create(root) {
  const C = { A: rgb(.07, .12, .32), B: rgb(.22, .46, .86), C: rgb(.56, .82, 1.), D: rgb(1., .96, .78) };
  const R = rng(3), V = (...a) => new THREE.Vector3(...a);
  // A thick hex plate whose flat face points outward (local +Z)
  const geo = new THREE.CylinderGeometry(.27, .27, .09, 6).rotateX(Math.PI / 2).rotateZ(Math.PI / 6);
  const plates = [];
  [.42, .88, 1.34].forEach((y, row) => { for (let i = 0; i < 7; i++) { const a = (i + row * .5) / 7 * Math.PI * 2, m = solid(geo, C); root.add(m);
    plates.push({ m, a, y, b: R() * .12, out: V(Math.cos(a), lerp(-.2, .5, R()), Math.sin(a)), spin: lerp(-3, 3, R()), e: HOLD + R() * .08 }); } });
  const r0 = .86;
  return t => {
    plates.forEach(p => { const q = (t - p.b) / (LOCK - p.b), inn = easeOut(clamp(q), 2), br = clamp((t - p.e) / .3);
      const r = lerp(1.65, r0, inn) + br * .9, y = lerp(p.y + .6, p.y, inn) + p.out.y * br * .8;
      p.m.visible = q > 0 && br < 1; p.m.position.set(Math.cos(p.a) * r, y, Math.sin(p.a) * r);
      p.m.rotation.set(0, Math.PI / 2 - p.a, 0); p.m.rotateZ((1 - inn) * p.spin + br * p.spin);
      const s = Math.min(1, .5 + inn * .5) * (1 - br * .75); p.m.scale.setScalar(s);
      p.m.U.k.value = Math.abs(t - LOCK - .02) < .04 ? .35 : (p.e - t < .05 && p.e > t ? .2 : 0); });
  };
}
