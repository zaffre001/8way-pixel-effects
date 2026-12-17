import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Shadow scythe: a giant scythe appears over the target and reaps one full turn, leaving a broad violet arc that breaks into chunky segments as the blade shatters.
export const info = { title: 'Shadow scythe', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [0, .95, 0], time: i => .02 + i * .036 };
const TURN = .38, LIFE = .68;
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
  const R = rng(23), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const P = { A: rgb(.05, .03, .09), B: rgb(.24, .19, .34), C: rgb(.54, .57, .70), D: rgb(.90, 1., .93) };
  const W = { A: rgb(.10, .04, .06), B: rgb(.28, .14, .12), C: rgb(.42, .24, .18), D: rgb(.6, .4, .3) };
  const spin = new THREE.Group(); spin.position.y = 1.15; spin.rotation.x = .38; root.add(spin);
  const sc = new THREE.Group(); spin.add(sc);
  sc.add(solid(new THREE.CylinderGeometry(.1, .1, 2.5, 6).rotateZ(Math.PI / 2), W));
  const pts = [], NB = 14;
  for (let i = 0; i <= NB; i++) { const th = -i / NB * 2.3; pts.push(new THREE.Vector2(.45 + .82 * Math.cos(th), .82 * Math.sin(th))); }
  for (let i = NB; i >= 0; i--) { const s = i / NB, th = -s * 2.3, r = .82 - (.36 * (1 - s) ** .7 + .02); pts.push(new THREE.Vector2(.45 + r * Math.cos(th) + .02, r * Math.sin(th))); }
  const blade = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: .1, bevelEnabled: false }).translate(0, 0, -.05).rotateX(Math.PI / 2);
  const bl = solid(blade, P); sc.add(bl);
  const U = { ...P, head: { value: 0 }, fade: { value: 0 } };
  const trail = new THREE.Mesh(new THREE.RingGeometry(.4, 1.42, 120, 6).rotateX(-Math.PI / 2), layer({ ...U, A: rgb(.07, .02, .11), B: rgb(.27, .09, .40), C: rgb(.55, .30, .78), D: rgb(.90, .80, 1.) }, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float head, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float r = length(q), a = atan(q.y, q.x), back = mod(a + head + .3, 6.2832); if (head < .05 || back > min(head, 3.4)) discard;
      float k = back / 3.4, n = vn(vec2(a * 2., r * 2.), vec2(512.)), w = mix(.8, .32, k) * (1. - fade * .55), x = (1.42 - r) / w;
      float seg = fract(back / .7), gap = fade * .38; if (seg < gap || seg > 1. - gap) discard;
      float f = 1. - x + (n - .5) * .3; if (f < 0.) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, f < .22 ? .12 : clamp(.35 + (1. - k) * .5 + step(.75, f) * .25 - fade * .2, 0., 1.)), 1.); }`, { depthTest: false }));
  trail.frustumCulled = false; trail.renderOrder = 1; spin.add(trail);
  const ch = Array.from({ length: 7 }, (_, i) => { const x = lerp(-1.1, 1.2, i / 6), v = V(RR(-1, 1), RR(.3, 1.4), RR(-1, 1)), s = RR(.14, .19), L = RR(.25, .32);
    return t => { const q = t - TURN - .04, n = q / L; if (q < 0 || n > 1) return null; const p = V(x, 0, i > 4 ? -.5 : 0).applyMatrix4(sc.matrix).applyMatrix4(spin.matrix).addScaledVector(v, q); p.y -= 3 * q * q; return { p, v, s: s * (1 - n * .6), len: s * 2 * (1 - n * .4), heat: i > 4 ? .8 - n * .4 : .4 - n * .2 }; }; });
  const B = new Bits(root, ch, P);
  return t => {
    const th = 6.2832 * easeOut(t / TURN, 2) + .4; sc.rotation.y = th; sc.visible = t < TURN + .04; sc.scale.setScalar(lerp(.6, 1, easeOut(t / .06)));
    bl.U.k.value = t < .08 ? .25 : 0; U.head.value = th - .4; trail.material.uniforms.head.value = th; trail.material.uniforms.fade.value = clamp((t - TURN) / (LIFE - TURN));
    sc.updateMatrix(); spin.updateMatrix(); B.update(t);
  };
}
