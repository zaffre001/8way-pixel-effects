import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Shadow hands: a dark pool spreads ahead, three splayed shadow hands claw up round its rim out of it, clench shut, then crumble back into the pool.
export const info = { title: 'Shadow hands', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.3, .72, 0], time: i => .02 + i * .055 };
const P = new THREE.Vector3(1.35, 0, 0);
const solid = U => layer(U, `varying vec3 v; varying float wy; void main(){ wy = (modelMatrix * vec4(position, 1.)).y; vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
  `uniform vec3 A, B, C, D; varying vec3 v; varying float wy; void main(){ if (wy < 0.) discard; vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
   float l = dot(n, normalize(vec3(-.55, .62, .5))), h = l < .12 ? .12 : l < .45 ? .36 : l < .8 ? .6 : .86; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
const line = A => layer({ A }, `varying float wy; void main(){ wy = (modelMatrix * vec4(position, 1.)).y; vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .036; gl_Position = projectionMatrix * m; }`,
  `uniform vec3 A; varying float wy; void main(){ if (wy < 0.) discard; gl_FragColor = vec4(A * .5, 1.); }`, { depthWrite: true, side: THREE.BackSide });
export function create(root) {
  const C = { A: rgb(.07, .03, .13), B: rgb(.22, .12, .36), C: rgb(.46, .30, .68), D: rgb(.80, .64, .98) };
  const S = solid(C), L = line(C.A), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(.12, .17, 1, 6).translate(0, .5, 0);
  const add = (par, geo, p, s) => { for (const [m, o] of [[S, 5], [L, 4]]) { const x = new THREE.Mesh(geo, m); x.position.set(...p); x.scale.set(...s); x.renderOrder = o; par.add(x); } };
  const hands = [[-.45, -.8, 0], [.6, 0, .1], [-.45, .8, .2]].map(([dx, dz, b], i) => {
    const g = new THREE.Group(); g.position.set(P.x + dx, 0, dz); g.scale.setScalar(1.25); root.add(g);
    const arm = new THREE.Group(); g.add(arm); add(arm, cyl, [0, 0, 0], [1.1, .7, 1.1]);
    const palm = new THREE.Group(); palm.position.y = .7; arm.add(palm); add(palm, box, [0, .17, 0], [.18, .36, .46]);
    const fingers = [-.17, -.06, .06, .17].map((z, j) => { const f = new THREE.Group(); f.position.set(0, .33, z); f.rotation.x = z * 2.2; palm.add(f); add(f, box, [0, .22 - (j % 3 ? 0 : .04), 0], [.11, .46, .1]); return f; });
    const th = new THREE.Group(); th.position.set(.04, .1, -.24); th.rotation.x = -1.0; palm.add(th); add(th, box, [0, .15, 0], [.11, .3, .11]);
    // lean out from the pool centre, palm facing the middle
    g.rotation.y = Math.atan2(dz, -dx - .001) + Math.PI; return { g, arm, fingers, th, b, lean: -.3 - .05 * i, dz };
  });
  const U = { ...C, R: { value: 0 }, fade: { value: 0 } };
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2).translate(P.x, .01, 0), layer(U,
    `varying vec2 q; void main(){ q = position.xz - vec2(${P.x.toFixed(2)}, 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float R, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float n = fbm(q * 2.6 + 4.), d = R - length(q) + (n - .5) * .45; d -= fade * (1.2 - n) * 1.4;
      if (d < 0.) discard; gl_FragColor = vec4(d < .1 ? C : d < .24 ? B : A * .8, 1.); }`));
  pool.renderOrder = 1; root.add(pool);
  const Rn = rng(3), V = (...a) => new THREE.Vector3(...a), bits = [];
  hands.forEach(h => { for (let i = 0; i < 4; i++) { const y = .5 + .35 * i, v = V(Rn() - .5, .6 + Rn(), Rn() - .5), s = .07 + .04 * Rn();
    bits.push(t => { const q = t - .6 - h.b * .3, n = q / .26; if (q < 0 || n > 1) return null; const p = V(h.g.position.x, y * (1 - .4 * n), h.dz).addScaledVector(v, q); p.y -= 3 * q * q; return { p, v, s: s * (1 - .5 * n), len: s * 2, heat: .55 - n * .3 }; }); } });
  const B = new Bits(root, bits, C);
  return t => {
    U.R.value = 1.25 * easeOut(t / .14, 2); U.fade.value = clamp((t - .66) / .2);
    hands.forEach(h => { const q = t - .06 - h.b, up = clamp(easeOut(q / .14, 3)), sink = clamp((t - .6 - h.b * .3) / .14);
      h.arm.position.y = lerp(-1.6, 0, up) - sink * 1.2; h.arm.scale.setScalar(1 - .45 * sink); h.arm.rotation.z = h.lean * up;
      const grab = clamp((t - .4 - h.b * .3) / .08); h.fingers.forEach((f, j) => { f.rotation.z = lerp(-.3, 1.6, grab) + j * .05; }); h.th.rotation.z = lerp(-.3, 1.2, grab); });
    B.update(t);
  };
}
