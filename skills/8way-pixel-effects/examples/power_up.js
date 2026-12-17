import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Attack up: four thick faceted arrows shoot up round the body in turn, hold, then each splits into three tumbling solid chunks.
export const info = { title: 'Attack up', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.05, 0], time: i => .02 + i * .052 };
const HOLD = .52;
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
  const C = { A: rgb(.36, .04, .06), B: rgb(.88, .22, .10), C: rgb(1., .58, .18), D: rgb(1., .95, .70) };
  const R = rng(7), V = (...a) => new THREE.Vector3(...a);
  // A 3D arrow turned on a lathe with few sides, so each face gets one flat tone
  const geo = new THREE.LatheGeometry([[0, 0], [.16, 0], [.16, .78], [.36, .74], [0, 1.30]].map(([x, y]) => new THREE.Vector2(x, y)), 5);
  const arrows = [0, 1, 2, 3].map(i => { const a = (i + .5) * Math.PI / 2 + .3, m = solid(geo, C); root.add(m);
    return { m, a, r: .98, b: i * .055, big: i % 2 ? 1.05 : 1.3, y0: i % 2 ? .55 : .25 }; });
  // At the break each arrow splits into its head and two shaft blocks, which tumble outward and shrink
  const head = new THREE.LatheGeometry([[0, -.2], [.36, -.2], [0, .36]].map(([x, y]) => new THREE.Vector2(x, y)), 5), shaft = new THREE.CylinderGeometry(.17, .17, .4, 5);
  const chunks = []; arrows.forEach(w => [[head, 1.0, .9], [shaft, .55, .6], [shaft, .15, .35]].forEach(([g, dy, up], j) => { const m = solid(g, C); m.visible = false; root.add(m);
    chunks.push({ m, w, dy, v: V(Math.cos(w.a + (j - 1) * .5) * lerp(.9, 1.4, R()), up + R() * .5, Math.sin(w.a + (j - 1) * .5) * lerp(.9, 1.4, R())), spin: lerp(5, 9, R()) * (j % 2 ? 1 : -1) }); }));
  return t => {
    arrows.forEach(w => { const q = t - w.b, up = q < 0 ? 0 : easeOut(q / .14, 3), gone = t >= HOLD + w.b * .5;
      w.m.visible = up > 0 && !gone; w.m.position.set(Math.cos(w.a) * w.r, lerp(-.4, w.y0, up) + Math.max(0, q - .14) * .5, Math.sin(w.a) * w.r);
      w.m.scale.set(w.big * Math.min(1, up * 1.4), w.big * up, w.big * Math.min(1, up * 1.4));
      w.m.U.k.value = (q < .07 ? .3 : 0) + (HOLD + w.b * .5 - t < .06 ? .25 : 0); });
    chunks.forEach(c => { const w = c.w, q = t - HOLD - w.b * .5, s = w.big * (1 - clamp(q / .32) * .5); c.m.visible = q >= 0;
      c.m.position.set(Math.cos(w.a) * w.r, w.y0 + .14 * .5 + c.dy * w.big, Math.sin(w.a) * w.r).addScaledVector(c.v, q); c.m.position.y -= 3 * q * q;
      c.m.rotation.set(c.spin * q, 0, c.spin * q * .7); c.m.scale.setScalar(s); c.m.U.k.value = q < .05 ? .25 : 0; });
  };
}
