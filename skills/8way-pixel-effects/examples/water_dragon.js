import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Water dragon: a long thin serpent of water bursts from a splash, coils into an S and lunges forward jaws first, then breaks into falling chunks.
export const info = { title: 'Water dragon', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [.6, .9, 0], time: i => .02 + i * .045 };
const RUN = .36, BREAK = .5, NR = 80, SEG = 10, K = 6, NF = 16;
const VS = (inst, off) => `${inst ? 'attribute float iHeat; ' : ''}uniform float k; varying vec3 v; varying float y, h0;
  void main(){ mat4 M = modelMatrix${inst ? ' * instanceMatrix' : ''}; vec4 w = M * vec4(position, 1.); y = w.y; h0 = k${inst ? ' + iHeat' : ''};
    vec4 m = viewMatrix * w; m.xyz += normalize(mat3(viewMatrix) * mat3(M) * normal) * ${off}; v = m.xyz; gl_Position = projectionMatrix * m; }`;
const LIT = `uniform vec3 A, B, C, D; varying vec3 v; varying float y, h0;
  void main(){ if (y < 0.) discard; vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
    float h = l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .64 : .9; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + h0, 0., 1.)), 1.); }`;
const LINE = `uniform vec3 A; varying vec3 v; varying float y, h0; void main(){ if (y < 0.) discard; gl_FragColor = vec4(A * .6, 1.); }`;
export function create(root) {
  const V = (...a) => new THREE.Vector3(...a), R = rng(7), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.03, .12, .34), B: rgb(.07, .42, .78), C: rgb(.36, .80, .98), D: rgb(.9, 1., 1.), k: { value: 0 } };
  const mats = inst => [layer(C, VS(inst, '0.'), LIT, { depthWrite: true, side: THREE.FrontSide }), layer(C, VS(inst, '.036'), LINE, { depthWrite: true, side: THREE.BackSide })];
  const add = (o, r) => { o.frustumCulled = false; o.renderOrder = r; return o; };
  // The S: rises from the ground, bends back, arches over, dips, then the head lunges forward
  const curve = new THREE.CatmullRomCurve3([V(-.7, -.6, -.1), V(-.42, .05, -.22), V(-.1, .85, -.3), V(.3, 1.38, -.12), V(.75, 1.12, .12), V(1.02, .5, .32), V(1.4, .66, .2), V(1.9, .86, 0)]);
  const vel = Array.from({ length: K + 1 }, () => V(RR(-.2, .8), RR(.2, .9), RR(-.8, .8)));
  const pos = new Float32Array(NR * (SEG + 1) * 3), nor = new Float32Array(pos.length), ix = [];
  for (let i = 0; i < NR - 1; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j, b = a + SEG + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix);
  const [bl, bo] = mats(false); root.add(add(new THREE.Mesh(g, bl), 3), add(new THREE.Mesh(g, bo), 2));
  // Frame along the body at path parameter s; after the break each sixth drifts and falls on its own
  const frame = (s, u, q) => { const c = clamp(s), p = curve.getPointAt(c), tg = curve.getTangentAt(c), sd = tg.clone().cross(V(0, 1, 0)).normalize(), up = sd.clone().cross(tg);
    if (q > 0) { const kk = Math.min(K, Math.floor(u * K)); p.addScaledVector(vel[kk], q); p.y -= 5 * q * q; }
    return { p, tg, sd, up }; };
  const cut = (u, q) => { if (q <= 0) return 1; const f = (u * K) % 1; return clamp((Math.min(f, 1 - f) * 2 - q * 2.2) * 5) * Math.max(0, 1 - q * 2.4); };
  // Spiky dorsal fin along the whole back
  const cone = new THREE.ConeGeometry(1, 1, 4).translate(0, .5, 0), fh = new THREE.InstancedBufferAttribute(new Float32Array(NF), 1); cone.setAttribute('iHeat', fh);
  const [fl, fo] = mats(true), fin = add(new THREE.InstancedMesh(cone, fl, NF), 3), fino = add(new THREE.InstancedMesh(cone, fo, NF), 2); fino.instanceMatrix = fin.instanceMatrix; root.add(fin, fino);
  // Head: wedge skull, open jaws, two swept-back horns
  const hd = new THREE.Group(); root.add(hd); const [hl, ho] = mats(false);
  const wedge = new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2), box = new THREE.BoxGeometry(1, 1, 1);
  const part = (geo, p, s, rz = 0, ry = 0) => { for (const [m, r] of [[hl, 5], [ho, 4]]) { const o = add(new THREE.Mesh(geo, m), r); o.position.set(...p); o.scale.set(...s); o.rotation.set(0, ry, rz); hd.add(o); } };
  part(box, [-.05, .02, 0], [.32, .28, .3]);                    // skull
  part(wedge, [.3, .1, 0], [.55, .2, .28], .3);              // upper jaw
  part(wedge, [.16, -.2, 0], [.5, .13, .22], -.85);              // lower jaw, open
  for (const z of [-1, 1]) part(new THREE.ConeGeometry(1, 1, 5).rotateZ(Math.PI / 2), [-.34, .28, z * .11], [.55, .075, .075], -.55, z * .3);   // horns
  // Splash where it leaves the ground
  let gs = 0; for (let i = 0; i < 100; i++) if (curve.getPointAt(i / 100).y > 0) { gs = i / 100; break; }
  const G = curve.getPointAt(gs);
  const W = { A: C.A, B: C.B, C: C.C, D: C.D };
  const drops = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 6.28 + RR(-.2, .2), sp = RR(1.3, 2.2), v = V(Math.cos(a) * sp * .55, RR(2.4, 3.4), Math.sin(a) * sp * .55), s = RR(.07, .1), b = RR(0, .06);
    return t => { const q = t - b, n = q / .42; if (q < 0 || n > 1) return null; const p = V(G.x + Math.cos(a) * .2, .05, G.z + Math.sin(a) * .2).addScaledVector(v, q); p.y -= 7 * q * q; if (p.y < 0) return null;
      return { p, v: V(v.x, v.y - 14 * q, v.z), s: s * (1 - n * .4), len: s * 2.6, heat: .75 - n * .3 }; }; });
  const Bt = new Bits(root, drops, W);
  const ring = add(new THREE.Mesh(new THREE.TorusGeometry(1, .09, 4, 24).rotateX(Math.PI / 2), hl), 1); ring.position.set(G.x, .02, G.z); root.add(ring);
  const M = new THREE.Matrix4(), Mb = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    const h = easeOut(t / RUN, 2), q = Math.max(0, t - BREAK);
    for (let i = 0; i < NR; i++) { const u = i / (NR - 1), s = h - 1 + u, r = (.06 + .16 * u ** 1.3) * cut(u, q), f = frame(s, u, q);
      for (let j = 0; j <= SEG; j++) { const a = j / SEG * 6.2832, n = f.sd.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.up, Math.sin(a)), o = (i * (SEG + 1) + j) * 3;
        nor.set([n.x, n.y, n.z], o); pos.set([f.p.x + n.x * r, f.p.y + n.y * r, f.p.z + n.z * r], o); } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    for (let i = 0; i < NF; i++) { const u = .12 + .8 * i / (NF - 1), s = h - 1 + u, f = frame(s, u, q), r = (.06 + .16 * u ** 1.3), c = cut(u, q), ht = (.1 + r * 1.1) * c * (s > 0 ? 1 : 0);
      const dir = f.up.clone().addScaledVector(f.tg, -.7).normalize(), base = f.p.clone().addScaledVector(f.up, r * .7 * c);
      Mb.makeBasis(f.tg.clone().multiplyScalar(.09 * c), dir.multiplyScalar(ht), f.sd.clone().multiplyScalar(.045 * c)).setPosition(base); fin.setMatrixAt(i, Mb); fh.setX(i, i % 2 ? .08 : 0); }
    fin.instanceMatrix.needsUpdate = fh.needsUpdate = true;
    const f = frame(h, 1, q), lvl = f.tg.clone(); lvl.y *= .2; lvl.normalize(); Q.setFromUnitVectors(V(1, 0, 0), lvl);
    hd.position.copy(f.p).addScaledVector(lvl, .12); hd.quaternion.copy(Q); const hs = clamp(h * 5) * Math.max(0, 1 - q * 2.6); hd.scale.setScalar(hs * 1.35); hd.visible = hs > .3;
    const rq = clamp(t / .4); ring.scale.setScalar((.25 + .6 * easeOut(rq)) * (1 - rq * .4)); ring.visible = rq < 1;
    Bt.update(t);
  };
}
