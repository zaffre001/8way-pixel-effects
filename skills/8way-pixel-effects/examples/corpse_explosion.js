import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Corpse explosion: a heap of bones with a skull on top swells with green light from inside, then bursts, flinging bones, ribs and the skull out in a green flash.
export const info = { title: 'Corpse explosion', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [0, .7, 0], time: i => .02 + i * .04 };
const POP = .22, G = 12;
const BONE = { A: rgb(.24, .18, .14), B: rgb(.62, .55, .44), C: rgb(.84, .80, .68), D: rgb(.98, .97, .88) };
const GLOW = { A: rgb(.04, .22, .10), B: rgb(.16, .66, .22), C: rgb(.52, .98, .34), D: rgb(.90, 1, .74) };
// Join a few simple shapes into one geometry (positions and normals only)
function join(...gs) { const P = [], N = []; gs.forEach(g => { g = g.toNonIndexed(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; }
// A solid piece: one flat tone per face, glowing green by k, and a dark back face one dot fatter behind it
function solid(geo, C, out = .035) {
  const U = { ...C, G: GLOW.C, k: { value: 0 } }, g = new THREE.Group();
  const f = new THREE.Mesh(geo, layer(U, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D, G; uniform float k; varying vec3 v;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      vec3 c = l < .1 ? B : l < .5 ? C : D; if (l < -.3) c = A; gl_FragColor = vec4(mix(c, G * (l < .3 ? .7 : 1.), k), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: C.A }, `void main(){ float s = length(modelViewMatrix[0].xyz); vec4 m = modelViewMatrix * vec4(position + normal * ${out} / s, 1.); gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .7, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  f.renderOrder = 3; o.renderOrder = 2; f.frustumCulled = o.frustumCulled = false; g.add(o, f); g.U = U; return g;
}
export function create(root, forward) {
  const R = rng(13), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const ball = (r, x, y, z) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z);
  // Bone: a straight shaft with two knobs at each end
  const boneGeo = join(new THREE.CylinderGeometry(.07, .07, .62, 6).rotateZ(Math.PI / 2), ball(.1, .33, 0, .07), ball(.1, .33, 0, -.07), ball(.1, -.33, 0, .07), ball(.1, -.33, 0, -.07));
  const ribGeo = new THREE.TorusGeometry(.3, .065, 5, 10, Math.PI * 1.1);
  const all = new THREE.Group(), heap = new THREE.Group(); all.scale.setScalar(1.5); all.add(heap); root.add(all);
  const parts = [];
  const add = (geo, p, rot, v, spin) => { const m = solid(geo, BONE); m.position.copy(p); m.rotation.set(...rot); heap.add(m); parts.push({ m, p: p.clone(), r: new THREE.Euler(...rot), v, spin }); };
  for (let i = 0; i < 7; i++) { const a = i * 2.2 + RR(-.3, .3), low = i < 4, r = low ? .26 : .12, y = low ? .1 : .24;
    add(boneGeo, V(Math.cos(a) * r, y, Math.sin(a) * r), [RR(-.3, .3), a + 1.4, RR(-.25, .25)], V(Math.cos(a) * RR(1.8, 2.6), RR(2.2, 3.2), Math.sin(a) * RR(1.8, 2.6)), V(RR(-9, 9), RR(-6, 6), RR(-12, 12))); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5;
    add(ribGeo, V(Math.cos(a) * .2, .3, Math.sin(a) * .2), [RR(-.4, .4), a, RR(.8, 1.2)], V(Math.cos(a) * RR(1.5, 2.2), RR(2.6, 3.4), Math.sin(a) * RR(1.5, 2.2)), V(RR(-10, 10), RR(-6, 6), RR(-10, 10))); }
  // Skull: cranium, muzzle and two eye sockets, turned to face the viewer
  const skull = new THREE.Group(), cran = solid(join(new THREE.IcosahedronGeometry(.3, 1).scale(1, .92, .95), new THREE.BoxGeometry(.26, .16, .3).translate(.12, -.2, 0)), BONE);
  const eyes = solid(join(ball(.1, .2, .0, .12), ball(.1, .2, .0, -.12), ball(.055, .27, -.12, 0)), { A: rgb(.02, .05, .03), B: rgb(.05, .08, .06), C: rgb(.07, .1, .08), D: rgb(.09, .12, .1) }, .01);
  skull.add(cran, eyes); heap.add(skull);
  const yaw = Math.atan2(-forward.z, forward.x), view = V(0, 0, 1).applyAxisAngle(V(0, 1, 0), -yaw);
  const sk = { p: V(0, .58, 0), face: Math.atan2(-view.z, view.x) + .45, v: V(.5, 3.6, .3).applyAxisAngle(V(0, 1, 0), RR(0, 6.28)) };
  // Green light: overlapping balls, the hottest wins; it leaks between the bones, then blows out
  const NG = 6, gg = new THREE.IcosahedronGeometry(1, 2), H = new THREE.InstancedBufferAttribute(new Float32Array(NG + 8), 1); gg.setAttribute('iHeat', H);
  const glow = new THREE.InstancedMesh(gg, layer(GLOW, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize(mat3(modelViewMatrix * instanceMatrix) * normal).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; float g = h * (.15 + .95 * pow(e, .7)); gl_FragColor = vec4(g < .3 ? A : g < .55 ? B : g < .8 ? C : D, 1.); }`, { blendEquation: THREE.MaxEquation }), NG + 8);
  glow.frustumCulled = false; glow.renderOrder = 4; all.add(glow);
  const gp = Array.from({ length: NG }, (_, i) => V(Math.cos(i * 2.4) * .22, .15 + (i % 3) * .14, Math.sin(i * 2.4) * .22));
  const rays = Array.from({ length: 8 }, (_, i) => { const a = i * .785 + .2; return V(Math.cos(a), i % 2 ? .9 : .35, Math.sin(a)).normalize(); });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Y = V(0, 1, 0);
  const fly = (p, v, q) => { const y = p.y + v.y * q - G * .5 * q * q; if (y > .08) return V(p.x + v.x * q, y, p.z + v.z * q);
    const tl = (v.y + Math.sqrt(v.y * v.y + 2 * G * (p.y - .08))) / G; return V(p.x + v.x * tl, .08, p.z + v.z * tl); };
  return t => {
    const g = easeOut(t / POP, 1.6), q = t - POP, out = q >= 0, gone = clamp((t - .46) / .16), shake = out ? 0 : .04 * g * Math.sin(t * 90);
    heap.scale.setScalar(out ? 1 : 1 + .14 * g); heap.position.set(shake, 0, -shake * .7);
    const k = out ? Math.max(0, .9 - q * 5) : g * .55;
    parts.forEach(b => { if (!out) { b.m.position.copy(b.p); b.m.rotation.copy(b.r); }
      else { const p = fly(b.p, b.v, q), air = Math.min(q, (b.v.y + Math.sqrt(b.v.y ** 2 + 2 * G * (b.p.y - .08))) / G); b.m.position.copy(p); b.m.rotation.set(b.r.x + b.spin.x * air, b.r.y + b.spin.y * air, b.r.z + b.spin.z * air); }
      b.m.scale.setScalar(1.15 * (1 - gone * .6)); b.m.children[1].material.uniforms.k.value = k * .5; });
    skull.position.copy(out ? fly(sk.p, sk.v, q) : sk.p); skull.rotation.set(out ? -q * .8 : 0, sk.face, out ? q * 1.2 : 0); skull.scale.setScalar(1.3 * (1 - gone * .5));
    cran.U.k.value = k * .3; eyes.U.k.value = out ? Math.max(0, 1 - q * 6) : clamp(.3 + g * 1.6);
    gp.forEach((p, i) => { const s = out ? (q < .1 ? .3 + q * 6 : 0) * (i === 0 ? 1 : 0) : (.14 + .22 * g) * (1 + .15 * Math.sin(t * 50 + i)); M.compose(p, Q.identity(), V(s, s, s)); glow.setMatrixAt(i, M); H.setX(i, out ? 1.05 - q * 4 : .55 + .5 * g); });
    rays.forEach((d, i) => { const n = q / .16, L = out && n < 1 ? (1.1 + .5 * (i % 2)) * easeOut(n * 2.5) : 0, w = .12 * (1 - n * .6);
      Q.setFromUnitVectors(Y, d); M.compose(V(0, .35, 0).addScaledVector(d, L * .5), Q, L > 0 ? V(w, L * .5, w) : V(0, 0, 0)); glow.setMatrixAt(NG + i, M); H.setX(NG + i, .95 - n * .5); });
    glow.instanceMatrix.needsUpdate = H.needsUpdate = true;
  };
}
