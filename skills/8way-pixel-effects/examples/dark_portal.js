import { THREE, Bits, layer, rgb, clamp, rng, lerp } from '8way-pixel-effects';
// Dark portal: an upright oval of floating stones frames a swirling void that sucks in sparks. Loops.
export const info = { title: 'Dark portal', place: 'caster', cell: 128, frames: 16, fps: 14, loop: true, center: [.95, 1.4, 0], time: i => i / 16 };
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
  const R = rng(53), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const S = { A: rgb(.06, .05, .09), B: rgb(.22, .20, .30), C: rgb(.40, .38, .50), D: rgb(.66, .64, .78) };
  const gate = new THREE.Group(); gate.position.set(.95, 0, 0); const ga = face(root, 1) - .35; gate.rotation.y = ga; root.add(gate);
  const a = 1.0, b = 1.35, cy = 1.45, N = 12, stones = [];
  for (let i = 0; i < N; i++) { const th = i / N * 6.2832, g = solid(new THREE.BoxGeometry(.34, .3, .38), S);
    g.position.set(0, cy + b * Math.sin(th), a * Math.cos(th)); g.rotation.x = -Math.atan2(b * Math.cos(th), -a * Math.sin(th)); g.scale.set(1, RR(.9, 1.25), RR(.9, 1.2)); gate.add(g); stones.push({ g, y: g.position.y, ph: i / N }); }
  const U = { T: { value: 0 }, A: rgb(.05, .01, .10), B: rgb(.25, .05, .42), C: rgb(.55, .20, .85), D: rgb(.92, .75, 1.) };
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateY(Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.zy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float r = length(q), an = atan(q.y, q.x) / 6.2832; if (r > .97) discard;
      float n = vn(vec2(an * 8. + r * 5. - T * 8., r * 3.), vec2(8., 512.)), sw = fract(an * 3. + r * 1.6 - T * 3.);
      float h = .2 + smoothstep(.3, .7, n) * .35 + step(.62, sw) * .2 * (1. - r) + smoothstep(.45, .0, r) * .55 - smoothstep(.75, .97, r) * .2;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`));
  disc.position.y = cy; disc.scale.set(1, b - .12, a - .12); disc.frustumCulled = false; disc.renderOrder = 1; gate.add(disc);
  const bits = Array.from({ length: 9 }, (_, i) => { const ph = i / 9, th = R() * 6.28, s = .05 + .03 * R(), side = i % 2 ? 1 : -1;
    return t => { const n = (ph + t) % 1, r = lerp(1.9, .15, n * n), an = th + n * 2.5; if (n > .92) return null;
      const p = V(side * .25 * (1 - n), cy + Math.sin(an) * r * b / a * .8, Math.cos(an) * r).applyAxisAngle(V(0, 1, 0), ga).add(gate.position);
      return { p, v: V(0, Math.cos(an), -Math.sin(an)).applyAxisAngle(V(0, 1, 0), ga), s, len: s * 2.6, heat: .4 + n * .6 }; }; });
  const B = new Bits(root, bits, U);
  return t => { U.T.value = t; stones.forEach(s => { s.g.position.y = s.y + .06 * Math.sin(6.2832 * (t + s.ph * 2)); }); B.update(t); };
}
