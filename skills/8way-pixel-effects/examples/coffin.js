import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Coffin: a tall wooden coffin rises out of the ground around the target, its lid slams shut, then it splits into planks.
export const info = { title: 'Coffin', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [.1, 1.35, 0], time: i => .02 + i * .052 };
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
  const R = rng(41), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const P = { A: rgb(.10, .04, .04), B: rgb(.36, .17, .11), C: rgb(.58, .33, .19), D: rgb(.88, .66, .42) };
  const Gd = { A: rgb(.30, .15, .03), B: rgb(.78, .55, .15), C: rgb(.98, .82, .35), D: rgb(1., 1., .75) };
  const sh = new THREE.Shape([[-.36, 0], [.36, 0], [.58, 2.05], [.42, 2.9], [-.42, 2.9], [-.58, 2.05]].map(p => new THREE.Vector2(...p)));
  const ext = d => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }).rotateY(Math.PI / 2);
  const cof = new THREE.Group(); root.add(cof);
  const body = solid(ext(.85).translate(-.5, 0, 0), P); cof.add(body);
  const hinge = new THREE.Group(); hinge.position.set(.35, 0, .58); cof.add(hinge);
  const lid = solid(ext(.12).translate(0, 0, -.58), P, { k: .08 }); hinge.add(lid);
  const cr = [solid(new THREE.BoxGeometry(.06, 1.1, .16), Gd), solid(new THREE.BoxGeometry(.06, .16, .62), Gd)];
  cr[0].position.set(.15, 1.75, -.58); cr[1].position.set(.15, 2.0, -.58); hinge.add(...cr);
  const parts = [body, lid, ...cr];
  const bits = [];
  for (let i = 0; i < 8; i++) { const y = lerp(.3, 2.6, i / 7), z = RR(-.4, .4), v = V(RR(-1.2, 1.6), RR(.4, 1.6), z * 3 + RR(-.5, .5)), s = RR(.10, .14), L = RR(.3, .38), gold = i === 4;
    bits.push(t => { const q = t - .66, n = q / L; if (q < 0 || n > 1) return null; const p = V(RR(-.1, .3) * 0 + .1, y, z).addScaledVector(v, q); p.y = Math.max(.05, p.y - 5 * q * q); return { p, v: V(v.x, .3, v.z + .4), s: s * (1 - n * .6), len: s * (gold ? 1.5 : 3.2) * (1 - n * .3), heat: gold ? .9 : .45 - n * .25 }; }); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, v = V(Math.cos(a) * 2.2, RR(.3, .8), Math.sin(a) * 2.2);
    bits.push(t => { const q = t - .33, n = q / .22; if (q < 0 || n > 1) return null; return { p: V(Math.cos(a) * .6, .08, Math.sin(a) * .6).addScaledVector(v, q), v, s: .07 * (1 - n * .4), len: .16, heat: .7 - n * .4 }; }); }
  const B = new Bits(root, bits, P);
  return t => {
    const rise = easeOut(t / .22, 3); cof.position.y = lerp(-2.95, 0, rise); cof.visible = t < .66;
    parts.forEach(g => g.U.clip.value = 0);
    const s = clamp((t - .22) / .1); hinge.rotation.y = -1.5 * (1 - s * s) + (t > .32 ? .08 * Math.exp(-(t - .32) * 30) * Math.sin((t - .32) * 60) : 0);
    cof.scale.set(1, t > .32 && t < .38 ? .96 : 1, t > .32 && t < .38 ? 1.05 : 1);
    lid.U.k.value = t > .31 && t < .37 ? .25 : .08; body.U.k.value = t > .6 ? .15 : 0;
    B.update(t);
  };
}
