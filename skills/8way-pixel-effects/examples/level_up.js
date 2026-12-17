import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Level up: golden rings climb the body one after another, then three chevrons burst upward above the head and break apart.
export const info = { title: 'Level up', place: 'caster', split: .9, cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.05, 0], time: i => .02 + i * .055 };
const NR = 4;
export function create(root) {
  const G = { A: rgb(.36, .14, .04), B: rgb(.92, .58, .10), C: rgb(1., .86, .32), D: rgb(1., 1., .84) };
  const V = (...a) => new THREE.Vector3(...a), R = rng(17);
  const lit = (o = {}) => layer({ ...G, cut: { value: 0 } }, `varying vec3 v; varying vec2 q; void main(){ q = uv; vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float cut; varying vec3 v; varying vec2 q;
    void main(){ if (vn(vec2(q.x * 14., q.y * 2.), vec2(512.)) < cut) discard;
      vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      float h = l < .1 ? .38 : l < .5 ? .62 : .92; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { side: THREE.FrontSide, depthWrite: true, ...o });
  const dark = layer({ A: G.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { side: THREE.BackSide, depthWrite: true });
  // Rings: thick tori that rise from the feet to stacked heights
  const rings = Array.from({ length: NR }, (_, k) => { const m = new THREE.Mesh(new THREE.TorusGeometry(.66 - k * .05, .06, 6, 28).rotateX(Math.PI / 2), lit());
    const o = new THREE.Mesh(new THREE.TorusGeometry(.66 - k * .05, .095, 6, 28).rotateX(Math.PI / 2), dark); m.add(o); m.userData.o = o; m.frustumCulled = o.frustumCulled = false; root.add(m);
    return { m, b: k * .07, y: .25 + k * .42, e: .45 + k * .04 }; });
  // Chevrons: two crossed extruded ^ shapes, so they read from every direction
  const sh = new THREE.Shape([[-.42, 0], [0, .34], [.42, 0], [.42, -.16], [0, .18], [-.42, -.16]].map(([x, y]) => new THREE.Vector2(x, y)));
  const cg = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }).translate(0, 0, -.06);
  const chev = Array.from({ length: 3 }, (_, k) => { const g = new THREE.Group(), mt = lit();
    for (const ry of [0, Math.PI / 2]) { const a = new THREE.Mesh(cg, mt), b = new THREE.Mesh(cg, dark); a.rotation.y = b.rotation.y = ry; b.scale.set(1.12, 1.25, 1.6); a.renderOrder = 3; b.userData.dark = 1; g.add(a, b); }
    root.add(g); return { g, mt, b: .30 + k * .07 }; });
  // Burst sparks rising out of the chevrons
  const bits = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.28, v = V(Math.cos(a) * 1.2, 1.6 + R() * .9, Math.sin(a) * 1.2), b = .3 + R() * .08, L = .3 + .15 * R();
    return t => { const q = t - b, n = q / L; if (q < 0 || n > 1) return null; const p = V(0, 2.1, 0).addScaledVector(v, (1 - Math.exp(-3 * q)) / 3); return { p, v, s: .05 * (1 - n * .3), len: .15 * (1 - n * .5), heat: 1 - n * .6 }; }; });
  const B = new Bits(root, bits, G);
  return t => {
    rings.forEach(r => { const q = t - r.b, s = q < 0 ? 0 : 1; r.m.visible = q > 0 && t < r.e + .26; r.m.position.y = lerp(.02, r.y, easeOut(q / .22, 3));
      r.m.scale.setScalar(s * (1 + .15 * Math.exp(-q * 12))); r.m.material.uniforms.cut.value = clamp((t - r.e) / .26) * 1.1 - .05; r.m.userData.o.visible = t < r.e; });
    chev.forEach(c => { const q = t - c.b; c.g.visible = q > 0 && q < .5; const u = easeOut(q / .2, 3);
      c.g.position.y = 1.8 + (c.b - .3) * 4.4 + u * .35; c.g.scale.setScalar(Math.max(.01, lerp(.3, 1, u))); c.mt.uniforms.cut.value = clamp((q - .22) / .26) * 1.1 - .05; c.g.children.forEach(m => { if (m.userData.dark) m.visible = q < .22; }); });
    B.update(t);
  };
}
