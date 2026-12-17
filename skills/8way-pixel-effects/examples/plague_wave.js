import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Plague wave: nine rats scurry outward from the caster on top of a thin sickly green ring, then each one bursts into puffs of green rot.
export const info = { title: 'Plague wave', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .2, 0], time: i => .02 + i * .05 };
const L = 'normalize(vec3(-.55, .62, .50))';
// Push every vertex out along its averaged normal: the dark back face one dot larger behind each solid
const fat = (g, d) => { g = g.index ? g.toNonIndexed() : g.clone(); g.computeVertexNormals(); const p = g.attributes.position, nn = g.attributes.normal, m = new Map(), keys = [];
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(3)).join(), a = m.get(k) || [0, 0, 0]; a[0] += nn.getX(i); a[1] += nn.getY(i); a[2] += nn.getZ(i); m.set(k, a); keys.push(k); }
  keys.forEach((k, i) => { const a = m.get(k), l = Math.hypot(...a) || 1; p.setXYZ(i, p.getX(i) + a[0] / l * d, p.getY(i) + a[1] / l * d, p.getZ(i) + a[2] / l * d); }); return g; };
export function create(root) {
  const RT = { A: rgb(.09, .06, .08), B: rgb(.42, .35, .36), C: rgb(.66, .58, .55), D: rgb(.90, .84, .74) };
  const GR = { A: rgb(.08, .18, .05), B: rgb(.36, .58, .12), C: rgb(.66, .88, .26), D: rgb(.92, 1., .62), rad: { value: 0 }, fade: { value: 0 } };
  const solid = layer(RT, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, ${L});
      gl_FragColor = vec4(ramp(A, B, C, D, l < .1 ? .2 : l < .45 ? .4 : l < .8 ? .62 : .86), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
  const back = layer({ A: RT.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide });
  // One rat, nose along +X: egg body, cone head, disc ears, a curling tail and four feet
  const T = (g, x, y, z) => g.translate(x, y, z), tailSeg = (a, b, w) => { const d = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(w * .8, w, d.length(), 5);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); return T(g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
  const P = (x, y, z) => new THREE.Vector3(x, y, z), tp = [P(-.26, .14, 0), P(-.44, .1, .07), P(-.6, .13, .16), P(-.72, .22, .14)];
  const parts = [T(new THREE.IcosahedronGeometry(1, 1).scale(.27, .15, .17), -.02, .16, 0), T(new THREE.ConeGeometry(.13, .28, 6).rotateZ(-Math.PI / 2), .33, .17, 0),
    ...[-1, 1].map(s => T(new THREE.CylinderGeometry(.075, .075, .035, 7).rotateZ(Math.PI / 2), .24, .3, s * .09)),
    tailSeg(tp[0], tp[1], .055), tailSeg(tp[1], tp[2], .045), tailSeg(tp[2], tp[3], .038)];
  const feet = [[.13, -1], [.13, 1], [-.14, -1], [-.14, 1]].map(([x, s]) => T(new THREE.BoxGeometry(.1, .06, .07), x, .03, s * .11));
  const pairs = [...parts, ...feet].map(g => [g, fat(g, .036)]);
  const R = rng(29), rats = Array.from({ length: 9 }, (_, i) => { const grp = new THREE.Group(), fm = [];
    pairs.forEach(([g, o], j) => { const a = new THREE.Mesh(g, solid), b = new THREE.Mesh(o, back); a.renderOrder = 3; b.renderOrder = 2; if (j >= parts.length) { const f = new THREE.Group(); f.add(a, b); grp.add(f); fm.push(f); } else grp.add(a, b); });
    root.add(grp); return { grp, fm, a: (i + .3 * R()) / 9 * 6.283, ph: R() * 6.28, die: .42 + .022 * ((i * 4) % 9), sp: .9 + .2 * R() }; });
  // Thin green ring under the rats
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8).rotateX(-Math.PI / 2), layer(GR, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float rad, fade; varying vec2 q;
    void main(){ float r = length(q), n = fbm(q * 3. + 5.), d = .09 - abs(r - rad) + (n - .5) * .06; if (n < fade * 1.2 - .05) discard;
      if (d < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, d < .03 ? .1 : .45 + .3 * step(.55, n)), 1.); }`));
  ring.renderOrder = 1; root.add(ring);
  // Rot puffs: each rat bursts into four
  const geo = new THREE.IcosahedronGeometry(1, 1), N = 36, heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const puffs = new THREE.InstancedMesh(geo, layer(GR, `attribute float iHeat; varying float h; varying vec3 n; void main(){ h = iHeat; n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h; varying vec3 n; void main(){ if (n.z < 0.) discard; float l = dot(normalize(n), ${L}); gl_FragColor = vec4(ramp(A, B, C, D, clamp((n.z < .3 ? .1 : l < .3 ? .4 : .7) * h, 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  puffs.frustumCulled = false; puffs.renderOrder = 5; root.add(puffs);
  const pv = Array.from({ length: N }, () => [R() * .8 - .2, .5 + .9 * R(), (R() - .5) * 2.4, .16 + .08 * R()]);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  return t => { const rr = .5 + .8 * easeOut(t / .5, 1.7); GR.rad.value = rr - .05; GR.fade.value = clamp((t - .5) / .3);
    rats.forEach((r, i) => { const alive = t < r.die, run = rr * r.sp, c = Math.cos(r.a), s = Math.sin(r.a);
      r.grp.visible = alive; r.grp.position.set(c * run, .03 * Math.abs(Math.sin(t * 38 + r.ph)), s * run); r.grp.rotation.y = -r.a + .12 * Math.sin(t * 22 + r.ph); r.grp.scale.setScalar(1.15 * Math.min(1, .6 + t * 5));
      r.fm.forEach((f, j) => { f.position.x = .05 * Math.sin(t * 40 + r.ph + j * Math.PI * .5 + (j & 1) * Math.PI); });
      for (let k = 0; k < 4; k++) { const q = t - r.die, n = q / .22, id = i * 4 + k, v = pv[id];
        if (q < 0 || n > 1) { puffs.setMatrixAt(id, M.makeScale(0, 0, 0)); continue; }
        const lx = .15 - k * .17 + v[0] * q * 1.6, lz = (k % 2 ? .1 : -.1) + v[2] * q * 1.4, u = v[3] * (q < .04 ? .6 + q * 10 : 1) * (1 - n ** 1.5);
        V.set(c * (run + lx) - s * lz, .12 + v[1] * q, s * (run + lx) + c * lz); puffs.setMatrixAt(id, M.compose(V, Q, S.set(u, u * .85, u))); heat.setX(id, 1 - n * .4); } });
    puffs.instanceMatrix.needsUpdate = heat.needsUpdate = true; };
}
