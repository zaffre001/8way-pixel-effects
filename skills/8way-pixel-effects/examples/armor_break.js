import { THREE, Bits, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Armor break: bronze plates wrapped round the body peel off in every direction, spinning, while rivets pop out and the plates shrink away.
export const info = { title: 'Armor break', place: 'target', split: .95, cell: 128, frames: 16, fps: 20, loop: false, center: [0, .95, 0], time: i => .01 + i * .034 };
export function create(root) {
  const C = { A: rgb(.20, .08, .04), B: rgb(.62, .34, .14), C: rgb(.90, .64, .30), D: rgb(1., .93, .70) };
  const R = rng(13), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const FS = `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
    float l = dot(n, normalize(vec3(-.55, .62, .5))), h = l < .12 ? .14 : l < .45 ? .40 : l < .8 ? .64 : .92; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`;
  const OV = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .045; gl_Position = projectionMatrix * m; }`;
  const mat = layer(C, VS, FS, { depthWrite: true, side: THREE.FrontSide }), omat = layer({ A: C.A }, OV, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .55, 1.); }`, { depthWrite: true, side: THREE.BackSide });
  // One curved plate: a thin slice of a ring, bent to the body (radius .62)
  const plateGeo = new THREE.CylinderGeometry(.66, .66, .42, 6, 1, false, -.5, 1.0).translate(0, 0, 0);
  const thick = new THREE.CylinderGeometry(.56, .56, .42, 6, 1, false, -.5, 1.0);
  const plates = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
    const a = (i + row * .5) / 4 * 6.28 + RR(-.2, .2), y = .55 + row * .46, g = new THREE.Group(), body = new THREE.Group();
    [plateGeo, thick].forEach(G => { const m = new THREE.Mesh(G, mat), o = new THREE.Mesh(G, omat); m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; body.add(o, m); });
    body.position.z = -.61; g.add(body); root.add(g);   // pivot at the plate's middle
    plates.push({ g, a, y, b: row * .03 + RR(0, .05), v: RR(2.2, 3.2), up: RR(.4, 2.), spin: V(RR(-12, 12), RR(-4, 4), RR(-12, 12)), d: RR(.30, .42) });
  }
  // Rivets: chunky dark-gold studs that pop out first
  const rv = []; plates.forEach(p => { for (const s of [-1, 1]) { const a = p.a + s * .3, dir = V(Math.sin(a), RR(.2, 1.2), Math.cos(a)).normalize().multiplyScalar(RR(2.4, 3.6)), sz = RR(.06, .08);
    rv.push(t => { const q = t - p.b, n = q / .3; if (q < 0 || n > 1) return null; const pos = V(Math.sin(a) * .66, p.y + s * .12, Math.cos(a) * .66).addScaledVector(dir, q); pos.y -= 3 * q * q;
      return { p: pos, v: V(1, 0, 0), s: sz * (1 - n * .4), len: sz * 1.1, heat: .55 - n * .3 }; }); } });
  const B = new Bits(root, rv, C);
  return t => {
    plates.forEach(p => { const q = Math.max(0, t - p.b), e = (1 - Math.exp(-3.5 * q)) / 3.5, r = .66 * 0 + p.v * e, sc = 1 - clamp((t - p.d) / .16) * .85;
      p.g.position.set(Math.sin(p.a) * r, p.y + p.up * e - 2.5 * q * q, Math.cos(p.a) * r); p.g.rotation.set(p.spin.x * e, p.a + p.spin.y * e, p.spin.z * e);
      p.g.scale.setScalar(sc); p.g.visible = sc > .2; });
    B.update(t);
  };
}
