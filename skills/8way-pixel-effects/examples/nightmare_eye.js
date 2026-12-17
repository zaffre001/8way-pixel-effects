import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Nightmare eye: a floating eyeball opens its lids, glances around, glares forward and fires a crimson ring, then bursts.
export const info = { title: 'Nightmare eye', place: 'caster', cell: 128, frames: 16, fps: 16, loop: false, center: [.9, 1.05, 0], time: i => .02 + i * .056 };
// Flat-toned solid with a dark back face one dot thicker behind it. Light fixed at the top left of the screen.
const solid = (geo, P, o = {}) => {
  const sm = geo.clone(), p = sm.attributes.position, n = sm.attributes.normal, acc = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(3)).join();
  for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(key(i), a); }
  sm.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => { const a = acc.get(key(i)), l = Math.hypot(...a) || 1; return a.map(x => x / l); }).flat(), 3));
  const U = { ...P, k: { value: o.k || 0 }, clip: { value: -9 } };
  const VS = w => `varying vec3 v; varying float wy; void main(){ vec4 m = modelMatrix * vec4(position + normal * ${w}, 1.); wy = m.y; v = (viewMatrix * m).xyz; gl_Position = projectionMatrix * viewMatrix * m; }`;
  const body = new THREE.Mesh(geo, layer(U, VS('0.'), `uniform vec3 A, B, C, D; uniform float k, clip; varying vec3 v; varying float wy;
    void main(){ if (wy < clip) discard; vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      gl_FragColor = vec4(ramp(A, B, C, D, clamp((l < .12 ? .14 : l < .45 ? .38 : l < .8 ? .62 : .86) + k, 0., 1.)), 1.); }`, { depthWrite: true, side: o.side ?? THREE.FrontSide }));
  const line = new THREE.Mesh(sm, layer(U, VS((o.ow ?? .04).toFixed(3)), `uniform vec3 A; uniform float clip; varying float wy; varying vec3 v; void main(){ if (wy < clip) discard; gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  body.renderOrder = 3; line.renderOrder = 2; body.frustumCulled = line.frustumCulled = false;
  const g = new THREE.Group(); g.add(line, body); g.U = U; return g;
};
const face = (root, k) => { root.updateMatrixWorld(); const e = new THREE.Euler().setFromQuaternion(root.getWorldQuaternion(new THREE.Quaternion()), "YXZ"); let d = -Math.PI / 2 - e.y; d = Math.atan2(Math.sin(d), Math.cos(d)); return d * k; };
export function create(root) {
  const R = rng(31), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const W = { A: rgb(.25, .07, .12), B: rgb(.80, .70, .60), C: rgb(.93, .88, .77), D: rgb(1., 1., .94) };
  const I = { A: rgb(.25, .02, .06), B: rgb(.70, .06, .12), C: rgb(1., .30, .20), D: rgb(1., .85, .55) };
  const K = { A: rgb(.02, .01, .03), B: rgb(.05, .02, .06), C: rgb(.09, .04, .10), D: rgb(.14, .06, .14) };
  const L = { A: rgb(.07, .03, .11), B: rgb(.28, .12, .36), C: rgb(.48, .25, .58), D: rgb(.75, .55, .85) };
  const eye = new THREE.Group(); eye.position.set(.9, 1.35, 0); eye.rotation.y = face(root, .8); root.add(eye);
  const ball = new THREE.Group(); eye.add(ball);
  ball.add(solid(new THREE.IcosahedronGeometry(.72, 2), W));
  const iris = solid(new THREE.CylinderGeometry(.36, .36, .1, 16).rotateZ(Math.PI / 2), I); iris.position.x = .66; ball.add(iris);
  const pup = solid(new THREE.CylinderGeometry(.15, .15, .1, 10).rotateZ(Math.PI / 2), K); pup.position.x = .72; ball.add(pup);
  const lid = new THREE.SphereGeometry(.8, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const up = solid(lid, L, { side: THREE.DoubleSide }), lo = solid(lid.clone().rotateX(Math.PI), L, { side: THREE.DoubleSide }); eye.add(up, lo);
  const U = { r: { value: 0 }, fade: { value: 0 }, A: I.A, B: I.B, C: I.C, D: I.D };
  const ring = new THREE.Mesh(new THREE.CircleGeometry(2.1, 96).rotateX(-Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float r, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float d = length(q), a = atan(q.y, q.x), n = vn(vec2(a * 4., d * 2.), vec2(512.)), w = mix(.26, .1, fade);
      float f = 1. - abs(d - r) / w + (n - .5) * .5 - fade * (1.4 - n) * 1.2; if (r < .05 || f < 0.) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(f * .8 + (1. - fade) * .25, 0., 1.)), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }));
  ring.position.copy(eye.position); ring.frustumCulled = false; ring.renderOrder = 5; root.add(ring);
  const ch = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.28, v = V(Math.cos(a) * RR(3.2, 4.2), RR(.5, 2.5), Math.sin(a) * RR(3.2, 4.2)), s = RR(.22, .28), Lf = RR(.24, .32), pal = i % 3;
    return t => { const q = t - .7, n = q / Lf; if (q < 0 || n > 1) return null; const p = eye.position.clone().addScaledVector(v, q); p.y -= 3 * q * q; return { p, v, s: s * (1 - n * .6), len: s * 1.8, heat: [.75, .5, .3][pal] - n * .3 }; }; });
  const B = new Bits(root, ch, L);
  return t => {
    const open = easeOut((t - .1) / .12, 2) * (1 - easeOut((t - .6) / .08, 2)); up.rotation.z = open * 1.7; lo.rotation.z = -open * 1.2;
    ball.rotation.y = t < .42 ? Math.sin(clamp((t - .18) / .24) * 6.28) * .55 : 0; ball.rotation.z = t < .42 ? Math.sin(clamp((t - .18) / .24) * 3.14) * .25 : 0;
    eye.visible = t < .7; eye.scale.setScalar(lerp(.4, 1, easeOut(t / .1)) * (t > .42 && t < .48 ? 1.08 : 1));
    iris.U.k.value = pup.U.k.value = t > .4 && t < .5 ? .3 : 0;
    U.r.value = t < .42 ? 0 : lerp(.6, 2.0, easeOut((t - .42) / .3, 2)); U.fade.value = clamp((t - .55) / .3);
    B.update(t);
  };
}
