import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// A short, heavy wedge of an arc slams down ahead with a blunt thick leading edge, stops dead, and throws lit chunks of earth.
export const info = { title: 'Axe chop', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.0, .95, -.2], time: i => .02 + i * .027 };
const rad = Math.PI / 180, A0 = 72, A1 = -8, R = 2.55, R0 = .5, SW = .09;
export function create(root) {
  const U = { head: { value: 0 }, fade: { value: 0 }, A: rgb(.24, .10, .04), B: rgb(.72, .40, .14), C: rgb(.96, .74, .36), D: rgb(1., .96, .80) };
  const NU = 60, NV = 10, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const f = i / NU, a = lerp(A0, A1, f) * rad, r = lerp(R, R0, j / NV);
    p.push(.1 + Math.cos(a) * r * .82, .4 + Math.sin(a) * r, Math.cos(a) * r * .57 - .9); uv.push(f, j / NV); if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float head, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float f = q.x, back = head - f; if (back < 0.) discard;
      float k = clamp(f / max(head, .001), 0., 1.), w = mix(.3, 1., k) * mix(1., .55, fade), x = q.y / w;   // full width right up to a square front
      float n = vn(vec2(f * 4.5, q.y * 2.), vec2(512.));
      float body = 1. - x + (n - .5) * .35 * smoothstep(.3, .9, x) - smoothstep(0., .6, fade * 1.6 - f * .5 - n * .6) * 1.5;
      if (body < 0.) discard;
      float lip = smoothstep(.22, .0, back) * (1. - fade);                  // the thick hot front edge
      float h = clamp(.12 + body * .3 + lip * .7 + smoothstep(.25, 0., q.y) * .35 - fade * .25, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  m.frustumCulled = false; root.add(m);
  // Chunks: lit, faceted lumps with a dark back face, thrown from the stop point
  const Rn = rng(9), V = (...a) => new THREE.Vector3(...a), N = 5, hit = V(2.1, .05, .3);
  const geo = new THREE.DodecahedronGeometry(1, 0).toNonIndexed();
  const solid = new THREE.InstancedMesh(geo, layer({ ...U }, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 v;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      gl_FragColor = vec4(ramp(A, B, C, D, l < .1 ? .15 : l < .5 ? .4 : .66), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), N);
  const back = new THREE.InstancedMesh(geo, layer({ A: U.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position * 1.4, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  back.instanceMatrix = solid.instanceMatrix; for (const x of [solid, back]) { x.frustumCulled = false; root.add(x); } solid.renderOrder = 3; back.renderOrder = 2;
  const ch = Array.from({ length: N }, (_, i) => { const a = (i / N - .5) * 2.6 + (Rn() - .5) * .3; return { v: V(Math.cos(a) * 1.2 + .4, 2.2 + Rn() * 1.2, Math.sin(a) * 1.8), s: .2 + Rn() * .08, spin: V(Rn() * 9, Rn() * 9, Rn() * 9) }; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  return t => { U.head.value = easeOut(t / SW, 1.5); U.fade.value = clamp((t - SW - .05) / .34);
    ch.forEach((c, i) => { const q = t - SW, n = q / .45; let s = 0, pp = hit.clone();
      if (q >= 0 && n <= 1) { pp.addScaledVector(c.v, q); pp.y = Math.max(.04, pp.y - 7 * q * q); s = c.s * (1 - n * .5); }
      E.set(c.spin.x * q, c.spin.y * q, c.spin.z * q); Q.setFromEuler(E); M.compose(pp, Q, V(s, s, s)); solid.setMatrixAt(i, M); });
    solid.instanceMatrix.needsUpdate = true; };
}
