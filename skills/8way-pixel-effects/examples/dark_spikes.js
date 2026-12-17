import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Dark spikes: curved black horns burst from the ground in a widening spiral around the caster, hold, then snap into chunks.
export const info = { title: 'Dark spikes', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .6, 0], time: i => .02 + i * .05 };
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
export function create(root) {
  const R = rng(7), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const P = { A: rgb(.07, .02, .10), B: rgb(.27, .08, .36), C: rgb(.56, .22, .70), D: rgb(.93, .72, 1.) };
  const N = 9, horns = [], bits = [];
  for (let i = 0; i < N; i++) { const f = i / (N - 1), a = 2.3 + i * .78, r = lerp(.4, 1.12, f), h = lerp(.8, 1.7, f), w = lerp(.14, .25, f), bend = h * .38;
    const geo = new THREE.CylinderGeometry(0, w, h, 6, 8).translate(0, h / 2, 0), p = geo.attributes.position;
    for (let j = 0; j < p.count; j++) { const y = p.getY(j) / h; p.setX(j, p.getX(j) + bend * y * y); }
    geo.computeVertexNormals();
    const g = solid(geo, P); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.rotation.set(0, -a, -.18); g.scale.setScalar(0); root.add(g);
    const c = { g, b: f * .22, e: .55 + f * .1 }; horns.push(c);
    const out = V(Math.cos(a), 0, Math.sin(a));
    [.2, .5, .8].forEach(y => { const o = g.position.clone().addScaledVector(out, bend * y * y + .18 * y * h).setY(y * h), v = out.clone().multiplyScalar(RR(.6, 1.6)).setY(RR(.4, 1.4)), s = lerp(.17, .10, y) * (w / .2), L = RR(.22, .32);
      bits.push(t => { const q = t - c.e, n = q / L; if (q < 0 || n > 1) return null; const p = o.clone().addScaledVector(v, q); p.y = Math.max(.04, p.y - 4 * q * q); return { p, v, s: s * (1 - n * .6), len: s * 1.8 * (1 - n * .5), heat: .75 - n * .4 }; }); });
    bits.push(t => { const q = t - c.b, n = q / .2; if (q < 0 || n > 1) return null; const v = out.clone().multiplyScalar(1.4).setY(1.6); return { p: g.position.clone().addScaledVector(v, q).setY(.1 + 1.6 * q - 5 * q * q), v, s: .06, len: .12, heat: .9 - n * .5 }; });
  }
  const B = new Bits(root, bits, P);
  return t => {
    horns.forEach(c => { const q = t - c.b, s = q < 0 || t >= c.e ? 0 : easeOut(q / .08, 3) * (1 + .1 * Math.exp(-q * 20) * Math.sin(q * 50));
      c.g.scale.setScalar(Math.max(0, s)); c.g.U.k.value = q < .06 ? .3 : c.e - t < .05 ? .25 : 0; });
    B.update(t);
  };
}
