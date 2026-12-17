import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Shield break: a curved steel plate takes the blow, cracks along jagged seams and bursts into six big shards that tumble away and shrink.
export const info = { title: 'Shield break', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [.75, .95, 0], time: i => .01 + i * .036 };
const CRACK = .08;
export function create(root) {
  const C = { A: rgb(.08, .10, .22), B: rgb(.30, .40, .62), C: rgb(.64, .76, .90), D: rgb(1., .96, .78) };
  const R = rng(7), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const FS = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
    float l = dot(n, normalize(vec3(-.55, .62, .5))), h = l < .12 ? .14 : l < .45 ? .40 : l < .8 ? .64 : .9; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
  const OV = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .045; gl_Position = projectionMatrix * m; }`;
  // The plate is a slice of a cylinder (axis vertical, behind the target) facing the attacker; each shard is a box bent onto it.
  const RAD = 1.3, AX = .95, cols = [[-64, -20], [-20, 22], [22, 64]], rows = [.1, .95, 1.95];
  const shards = [];
  cols.forEach(([a0, a1], ci) => { const cut = RR(.8, 1.1); [[rows[0], cut], [cut, rows[2]]].forEach(([y0, y1], ri) => {
    const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 1), p = g.attributes.position, sk = RR(-.12, .12);
    const mid = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, w = p.getY(i) + .5, r = RAD + p.getZ(i) * .13;
      const a = (lerp(a0, a1, u) + (w - .5) * sk * 40) * Math.PI / 180, y = lerp(y0, y1, w) + (u - .5) * sk;
      p.setXYZ(i, AX - Math.cos(a) * r, y, Math.sin(a) * r); }
    g.computeBoundingBox(); g.boundingBox.getCenter(mid); g.translate(-mid.x, -mid.y, -mid.z); g.computeVertexNormals();
    const grp = new THREE.Group(), k = { value: 0 };
    const m = new THREE.Mesh(g, layer({ ...C, k }, VS, FS, { depthWrite: true, side: THREE.FrontSide })), o = new THREE.Mesh(g, layer({ A: C.A }, OV, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
    m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; grp.add(o, m); root.add(grp);
    const out = V(mid.x - AX, 0, mid.z).normalize();
    shards.push({ grp, k, mid, v: V(RR(3.2, 4.6), RR(.6, 1.8) + ri * .6, out.z * RR(1.4, 2.4)), spin: V(RR(-9, 9), RR(-6, 6), RR(-9, 9)), d: RR(.30, .44) }); }); });
  // Hot sparks from the point of impact
  const sp = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.28 + R(), v = V(RR(-.4, 1.2), Math.sin(a) * 2.6, Math.cos(a) * 2.6), s = RR(.05, .07);
    return t => { const n = t / .22; if (n > 1) return null; return { p: V(-.3, 1.0, 0).addScaledVector(v, t), v, s, len: .2 * (1 - n) + .06, heat: 1 - n * .6 }; }; });
  const B = new Bits(root, sp, C);
  return t => {
    const q = Math.max(0, t - CRACK);
    shards.forEach(s => { const e = (1 - Math.exp(-4 * q)) / 4, sc = 1 - clamp((t - s.d) / .2) * .85;
      s.grp.position.copy(s.mid).addScaledVector(s.mid.clone().setY(0).sub(V(AX, 0, 0)).normalize(), t < CRACK ? t * .3 : .03).addScaledVector(s.v, e); s.grp.position.y -= 2.5 * q * q;
      s.grp.rotation.set(s.spin.x * e, s.spin.y * e, s.spin.z * e); s.grp.scale.setScalar(sc); s.grp.visible = sc > .2; s.k.value = t < .05 ? .35 : 0; });
    B.update(t);
  };
}
