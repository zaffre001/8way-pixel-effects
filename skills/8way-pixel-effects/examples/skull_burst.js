import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Skull burst: a giant bone skull rises from the target with glowing green eyes, drops its jaw in a scream, then breaks into chunks.
export const info = { title: 'Skull burst', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.35, 0], time: i => .02 + i * .052 };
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
  const R = rng(3), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const P = { A: rgb(.16, .10, .18), B: rgb(.70, .64, .55), C: rgb(.88, .85, .74), D: rgb(1., .98, .90) };
  const H = { A: rgb(.04, .03, .06), B: rgb(.10, .07, .12), C: rgb(.18, .12, .20), D: rgb(.28, .20, .30) };
  const G = { A: rgb(.05, .25, .10), B: rgb(.25, .85, .30), C: rgb(.65, 1., .45), D: rgb(.95, 1., .85) };
  const sk = new THREE.Group(); sk.rotation.y = face(root, .75); root.add(sk);
  const add = (geo, pal, pos, sc, parent = sk, k = 0) => { const g = solid(geo, pal, { k }); g.position.set(...pos); g.scale.set(...sc); parent.add(g); return g; };
  add(new THREE.IcosahedronGeometry(1, 1), P, [0, .25, 0], [.95, .85, .9]);
  add(new THREE.IcosahedronGeometry(.7, 1), P, [.42, -.22, 0], [.75, .6, 1.05]);
  for (const z of [-.33, .33]) { add(new THREE.IcosahedronGeometry(.3, 1), H, [.74, .04, z], [.7, 1, 1]); add(new THREE.IcosahedronGeometry(.12, 0), G, [.9, .04, z], [1, 1, 1], sk, .3); }
  add(new THREE.TetrahedronGeometry(.13), H, [.9, -.24, 0], [1, 1, 1]);
  const jaw = new THREE.Group(); jaw.position.set(.05, -.5, 0); sk.add(jaw);
  add(new THREE.BoxGeometry(.85, .22, .95), P, [.38, -.08, 0], [1, 1, 1], jaw);
  for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(.1, .14, .1), P, [.74, .08, -.27 + i * .18], [1, 1, 1], jaw, .15);
  const cx = [];
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + RR(-.3, .3), v = V(Math.cos(a) * RR(1.2, 2.2), RR(.6, 2.2), Math.sin(a) * RR(1.2, 2.2)), o = V(RR(-.3, .5), RR(.9, 1.9), RR(-.4, .4)), s = RR(.2, .28), L = RR(.32, .42);
    cx.push(t => { const q = t - .58, n = q / L; if (q < 0 || n > 1) return null; const p = o.clone().addScaledVector(v, q); p.y -= 4 * q * q; return { p, v, s: s * (1 - n * .6), len: s * 1.7 * (1 - n * .4), heat: .7 - n * .3 }; }); }
  const B = new Bits(root, cx, P);
  const gb = Array.from({ length: 6 }, (_, i) => { const z = i % 2 ? .33 : -.33, v = V(RR(.5, 1.2), RR(1., 2.), z * RR(2, 4)), s = RR(.06, .09);
    return t => { const q = t - .56, n = q / .3; if (q < 0 || n > 1) return null; return { p: V(1.1, 1.5, z * 1.3).addScaledVector(v, q), v, s: s * (1 - n * .5), len: .16, heat: .9 - n * .5 }; }; });
  const GB = new Bits(root, gb, G);
  return t => {
    const up = easeOut(t / .22, 3), on = t < .58;
    sk.visible = on; sk.position.set(0, lerp(.2, 1.45, up), 0); sk.scale.setScalar(1.3 * lerp(.45, 1, up) * (1 + .06 * Math.exp(-(t - .22) * 12) * (t > .22)));
    jaw.rotation.z = -1.25 * easeOut((t - .24) / .12, 2) * (1 - .25 * clamp((t - .45) / .1));
    B.update(t); GB.update(t);
  };
}
